import fs from 'node:fs';
import path from 'node:path';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  getDocs,
  query,
  limit,
  startAfter,
  type Query,
  type QuerySnapshot,
  type QueryDocumentSnapshot,
  type DocumentData,
} from 'firebase/firestore';

interface FirestoreConfig {
  projectId: string;
  apiKey: string;
  authDomain?: string;
  appId?: string;
  firestoreDatabaseId: string;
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

function firestoreDegerNormalizeEt(deger: unknown): unknown {
  if (deger === null || deger === undefined) return null;
  if (typeof deger !== 'object') return deger;

  const nesne = deger as Record<string, unknown>;

  if (typeof (nesne as { toDate?: () => Date }).toDate === 'function') {
    return (nesne as { toDate: () => Date }).toDate().toISOString();
  }

  if (
    'seconds' in nesne &&
    'nanoseconds' in nesne &&
    typeof nesne.seconds === 'number' &&
    typeof nesne.nanoseconds === 'number'
  ) {
    return new Date(nesne.seconds * 1000).toISOString();
  }

  if (
    'latitude' in nesne &&
    'longitude' in nesne &&
    typeof nesne.latitude === 'number' &&
    typeof nesne.longitude === 'number'
  ) {
    return { latitude: nesne.latitude, longitude: nesne.longitude };
  }

  if ('path' in nesne && 'firestore' in nesne && typeof nesne.path === 'string') {
    return nesne.path;
  }

  if (Array.isArray(deger)) {
    return deger.map(firestoreDegerNormalizeEt);
  }

  const sonuc: Record<string, unknown> = {};
  for (const [anahtar, altDeger] of Object.entries(nesne)) {
    if (altDeger !== undefined) {
      sonuc[anahtar] = firestoreDegerNormalizeEt(altDeger);
    }
  }
  return sonuc;
}

async function firestoreKoleksiyonuCek(
  db: ReturnType<typeof getFirestore>,
  koleksiyon: string
): Promise<Array<Record<string, unknown>>> {
  const belgeler: Array<Record<string, unknown>> = [];
  const sayfaBoyutu = 300;
  let sonBelge: QueryDocumentSnapshot<DocumentData> | null = null;

  try {
    while (true) {
      const sorgu: Query<DocumentData> = sonBelge
        ? query(collection(db, koleksiyon), startAfter(sonBelge), limit(sayfaBoyutu))
        : query(collection(db, koleksiyon), limit(sayfaBoyutu));

      const snap: QuerySnapshot<DocumentData> = await getDocs(sorgu);
      if (snap.empty) break;

      for (const d of snap.docs) {
        const cozulmus = firestoreDegerNormalizeEt(d.data()) as Record<string, unknown>;
        belgeler.push({ ...cozulmus, id: cozulmus.id || d.id });
      }

      if (snap.docs.length < sayfaBoyutu) break;
      sonBelge = snap.docs[snap.docs.length - 1];
    }
  } catch (hata: unknown) {
    const kod = (hata as { code?: string })?.code || '';
    const mesaj = hata instanceof Error ? hata.message : String(hata);
    if (kod === 'resource-exhausted' || mesaj.includes('Quota exceeded') || mesaj.includes('429')) {
      throw new Error('FIRESTORE_KOTA_DOLU');
    }
    throw new Error(`Firestore ${kod || 'HATA'}: ${mesaj}`);
  }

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

  const uygulama = getApps().length > 0 ? getApp() : initializeApp(config);
  const db = getFirestore(uygulama, config.firestoreDatabaseId);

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
      const belgeler = await firestoreKoleksiyonuCek(db, koleksiyon);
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
          '\n[DURDURULDU] Firestore günlük okuma kotası henüz doludur (429). Kota sıfırlandığında aynı komutu yeniden çalıştırın.'
        );
        process.exit(2);
      }
      console.error(`! ${koleksiyon} aktarılırken hata:`, mesaj);
    }
  }

  console.log(`\nTamamlandı! Toplam ${genelToplam} belge MariaDB veritabanına aktarıldı.`);
  process.exit(0);
}

calistir().catch((hata) => {
  console.error('Beklenmeyen aktarım hatası:', hata);
  process.exit(1);
});
