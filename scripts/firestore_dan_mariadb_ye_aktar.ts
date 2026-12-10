import fs from 'node:fs';
import path from 'node:path';

interface FirestoreConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

interface FirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number | string;
  booleanValue?: boolean;
  nullValue?: null;
  timestampValue?: string;
  referenceValue?: string;
  geoPointValue?: { latitude?: number; longitude?: number };
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
}

interface FirestoreBelge {
  name: string;
  fields?: Record<string, FirestoreValue>;
}

const TUM_KOLEKSIYONLAR = [
  'kategoriler',
  'alt_kategoriler',
  'mutfaklar',
  'yemekler',
  'coklu_menuler',
  'gel_al_subeleri',
  'sube_stoklari',
  'kampanyalar',
  'genel_ayarlar',
  'reklam_ayarlari',
  'sozlesmeler',
  'komisyon_ayarlari',
  'mutfak_afisleri',
  'kullanicilar',
  'misafir_kullanicilar',
  'musteri_adresleri',
  'musteri_favorileri',
  'sepet_elemanlari',
  'ortak_sepetler',
  'ortak_sepet_elemanlari',
  'ortak_sepet_katilimcilari',
  'siparisler',
  'sube_siparisleri',
  'tamamlanan_siparisler',
  'kacirilan_siparisler',
  'kurye_konumlari',
  'degerlendirmeler',
  'kupon_kullanimlari',
  'tedarikci_hakedisleri',
  'hakedis_talepleri',
  'hakedis_hareketleri',
  'faturalar',
  'hukuki_onay_loglari',
  'patron_bildirimleri',
  'paytr_oturumlari',
];

function argumanDegeriAl(ad: string): string | undefined {
  const onek = `--${ad}=`;
  const bulunan = process.argv.find((a) => a.startsWith(onek));
  return bulunan ? bulunan.slice(onek.length).trim() : undefined;
}

function firestoreDegeriniCoz(deger: FirestoreValue): unknown {
  if ('stringValue' in deger) return deger.stringValue ?? '';
  if ('booleanValue' in deger) return Boolean(deger.booleanValue);
  if ('nullValue' in deger) return null;
  if ('integerValue' in deger) return Number(deger.integerValue ?? 0);
  if ('doubleValue' in deger) return Number(deger.doubleValue ?? 0);
  if ('timestampValue' in deger) return deger.timestampValue ?? '';
  if ('referenceValue' in deger) return deger.referenceValue ?? '';
  if ('geoPointValue' in deger) {
    return {
      latitude: Number(deger.geoPointValue?.latitude ?? 0),
      longitude: Number(deger.geoPointValue?.longitude ?? 0),
    };
  }
  if ('arrayValue' in deger) {
    const elemanlar = deger.arrayValue?.values ?? [];
    return elemanlar.map(firestoreDegeriniCoz);
  }
  if ('mapValue' in deger) {
    const alanlar = deger.mapValue?.fields ?? {};
    return firestoreAlanlariniCoz(alanlar);
  }
  return null;
}

function firestoreAlanlariniCoz(
  alanlar: Record<string, FirestoreValue> = {}
): Record<string, unknown> {
  const sonuc: Record<string, unknown> = {};
  for (const [anahtar, deger] of Object.entries(alanlar)) {
    sonuc[anahtar] = firestoreDegeriniCoz(deger);
  }
  return sonuc;
}

async function firestoreKoleksiyonuCek(
  config: FirestoreConfig,
  koleksiyon: string
): Promise<Array<Record<string, unknown>>> {
  const temelUrl = `https://firestore.googleapis.com/v1/projects/${config.projectId}/databases/${config.firestoreDatabaseId}/documents/${encodeURIComponent(koleksiyon)}`;
  const belgeler: Array<Record<string, unknown>> = [];
  let sonrakiSayfa = '';

  do {
    const parametreler = new URLSearchParams({ pageSize: '300' });
    if (config.apiKey) parametreler.set('key', config.apiKey);
    if (sonrakiSayfa) parametreler.set('pageToken', sonrakiSayfa);

    const yanit = await fetch(`${temelUrl}?${parametreler.toString()}`);
    if (yanit.status === 429) {
      throw new Error('FIRESTORE_KOTA_DOLU');
    }
    if (!yanit.ok) {
      const metin = await yanit.text();
      throw new Error(`Firestore HTTP ${yanit.status}: ${metin}`);
    }

    const veri = (await yanit.json()) as {
      documents?: FirestoreBelge[];
      nextPageToken?: string;
    };

    for (const doc of veri.documents ?? []) {
      const parcalar = doc.name.split('/');
      const belgeId = parcalar[parcalar.length - 1];
      const cozulmus = firestoreAlanlariniCoz(doc.fields);
      belgeler.push({ ...cozulmus, id: cozulmus.id || belgeId });
    }

    sonrakiSayfa = veri.nextPageToken || '';
  } while (sonrakiSayfa);

  return belgeler;
}

async function mariadbTopluAktar(
  apiUrl: string,
  koleksiyon: string,
  belgeler: Array<Record<string, unknown>>,
  aktarimAnahtari?: string
): Promise<number> {
  let toplamKaydedilen = 0;
  const parcaBoyutu = 50;

  for (let i = 0; i < belgeler.length; i += parcaBoyutu) {
    const parca = belgeler.slice(i, i + parcaBoyutu);
    const govde: Record<string, unknown> = {
      koleksiyon,
      belgeler: parca,
    };
    if (aktarimAnahtari) {
      govde.anahtar = aktarimAnahtari;
    }

    const yanit = await fetch(`${apiUrl}?islem=toplu_aktar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(govde),
    });
    const sonuc = (await yanit.json()) as {
      durum?: string;
      kaydedilen?: number;
      mesaj?: string;
    };

    if (sonuc.durum !== 'basarili') {
      throw new Error(sonuc.mesaj || `${koleksiyon} toplu aktarım hatası.`);
    }
    toplamKaydedilen += Number(sonuc.kaydedilen ?? parca.length);
  }

  return toplamKaydedilen;
}

async function calistir() {
  const configYolu = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const config = JSON.parse(fs.readFileSync(configYolu, 'utf8')) as FirestoreConfig;

  const apiUrl =
    argumanDegeriAl('api') ||
    process.env.PHP_API_URL ||
    process.env.VITE_PHP_API_URL ||
    'https://api.afyonevlezzetleri.com.tr/api.php';

  const aktarimAnahtari =
    argumanDegeriAl('anahtar') || process.env.PHP_API_AKTARIM_ANAHTARI || '';

  const sadeceParam = argumanDegeriAl('sadece');
  const hedefKoleksiyonlar = sadeceParam
    ? sadeceParam.split(',').map((s) => s.trim()).filter(Boolean)
    : TUM_KOLEKSIYONLAR;

  console.log(`Hedef PHP API: ${apiUrl}`);
  const saglikYanit = await fetch(`${apiUrl}?islem=saglik&_t=${Date.now()}`);
  const saglikJson = (await saglikYanit.json()) as { durum?: string; mesaj?: string };
  if (saglikJson.durum !== 'basarili') {
    console.error('PHP API veya MariaDB erişilemedi:', saglikJson);
    process.exit(1);
  }
  console.log(`API Bağlantısı Tamam: ${saglikJson.mesaj}`);

  let genelToplam = 0;

  for (const koleksiyon of hedefKoleksiyonlar) {
    try {
      const belgeler = await firestoreKoleksiyonuCek(config, koleksiyon);
      if (belgeler.length === 0) {
        console.log(`- ${koleksiyon}: 0 kayıt (atlandı)`);
        continue;
      }

      const aktarilan = await mariadbTopluAktar(
        apiUrl,
        koleksiyon,
        belgeler,
        aktarimAnahtari || undefined
      );
      genelToplam += aktarilan;
      console.log(`+ ${koleksiyon}: ${aktarilan}/${belgeler.length} kayıt aktarıldı`);
    } catch (hata) {
      const mesaj = hata instanceof Error ? hata.message : String(hata);
      if (mesaj.includes('FIRESTORE_KOTA_DOLU')) {
        console.error(
          '\n[DURDURULDU] Firestore günlük okuma kotası henüz doludur (HTTP 429). Kota sıfırlandığında aynı komutu yeniden çalıştırın.'
        );
        process.exit(2);
      }
      console.error(`! ${koleksiyon} aktarılırken hata:`, mesaj);
    }
  }

  console.log(`\nTamamlandı! Toplam ${genelToplam} belge MariaDB veritabanına aktarıldı.`);
}

calistir().catch((hata) => {
  console.error('Beklenmeyen aktarım hatası:', hata);
  process.exit(1);
});
