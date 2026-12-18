import { YemekTipi } from '@/src/veritabani/VeriTipleri';
import { OneriSecenek } from './LezzetDanismaniTipleri';

export interface SepetKomutu {
  yemek: YemekTipi;
  adet: number;
}

const SEPET_ETIKET_DESENI = /\[SEPET_EKLE:([^:\]]+)(?::(\d+))?\]/gi;

function metniNormallestir(metin: string): string {
  return metin
    .toLocaleLowerCase('tr')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function yemekBul(isim: string, yemekler: YemekTipi[]): YemekTipi | undefined {
  const aranan = metniNormallestir(isim);
  if (!aranan) return undefined;
  return (
    yemekler.find((y) => metniNormallestir(y.baslik || '') === aranan) ||
    yemekler.find((y) => {
      const baslik = metniNormallestir(y.baslik || '');
      return baslik.length > 2 && (baslik.includes(aranan) || aranan.includes(baslik));
    })
  );
}

function yaziAdetiniCoz(metin: string, yemekBasligi: string): number {
  const normMetin = metniNormallestir(metin);
  const normAd = metniNormallestir(yemekBasligi);
  const idx = normMetin.indexOf(normAd);
  const oncesi = idx > 0 ? normMetin.slice(Math.max(0, idx - 18), idx) : normMetin;
  const sayiEslesme = oncesi.match(/(\d+)\s*(?:tane|adet|porsiyon)?\s*$/);
  if (sayiEslesme) {
    return Math.min(20, Math.max(1, Number(sayiEslesme[1])));
  }
  const sozel: Record<string, number> = {
    bir: 1,
    iki: 2,
    uc: 3,
    dort: 4,
    bes: 5,
    alti: 6,
  };
  for (const [kelime, deger] of Object.entries(sozel)) {
    if (new RegExp(`\\b${kelime}\\s*(?:tane|adet|porsiyon)?\\s*$`).test(oncesi)) {
      return deger;
    }
  }
  return 1;
}

export function danismanYanitiniCoz(
  hamCevap: string,
  kullaniciMesaji: string,
  yemekler: YemekTipi[]
): {
  temizCevap: string;
  sepetKomutlari: SepetKomutu[];
  onerilenYemekler: YemekTipi[];
} {
  const sepetKomutlari: SepetKomutu[] = [];
  const eklenenIdler = new Set<string>();

  const etiketEslesmeleri = [...hamCevap.matchAll(SEPET_ETIKET_DESENI)];
  for (const eslesme of etiketEslesmeleri) {
    const yemek = yemekBul(eslesme[1], yemekler);
    const adet = Math.min(20, Math.max(1, Number(eslesme[2]) || 1));
    if (yemek && !eklenenIdler.has(yemek.id)) {
      eklenenIdler.add(yemek.id);
      sepetKomutlari.push({ yemek, adet });
    }
  }

  const temizCevap = hamCevap.replace(SEPET_ETIKET_DESENI, '').replace(/\s{2,}/g, ' ').trim();
  const normKullanici = metniNormallestir(kullaniciMesaji);
  const kullaniciSepetIstedi =
    normKullanici.includes('sepete ekle') ||
    normKullanici.includes('sepete at') ||
    normKullanici.includes('sepete koy') ||
    normKullanici.includes('sepetime ekle') ||
    normKullanici.includes('sepetime at') ||
    /(?:^|\s)ekler misin/.test(normKullanici);

  if (kullaniciSepetIstedi && sepetKomutlari.length === 0) {
    for (const y of yemekler) {
      const normAd = metniNormallestir(y.baslik || '');
      if (normAd.length > 2 && normKullanici.includes(normAd) && !eklenenIdler.has(y.id)) {
        eklenenIdler.add(y.id);
        sepetKomutlari.push({ yemek: y, adet: yaziAdetiniCoz(kullaniciMesaji, y.baslik || '') });
      }
    }
  }

  const normCevap = metniNormallestir(temizCevap);
  const onerilenYemekler: YemekTipi[] = [];
  const gorulenIdler = new Set<string>();

  for (const y of yemekler) {
    const normAd = metniNormallestir(y.baslik || '');
    if (normAd.length > 2 && (normCevap.includes(normAd) || normKullanici.includes(normAd))) {
      if (!gorulenIdler.has(y.id)) {
        gorulenIdler.add(y.id);
        onerilenYemekler.push(y);
        if (onerilenYemekler.length >= 3) break;
      }
    }
  }

  return { temizCevap, sepetKomutlari, onerilenYemekler };
}

export function sepetAcSecenegiOlustur(): OneriSecenek {
  return {
    id: `sepeti-ac-${Date.now()}`,
    etiket: '🛒 Sepeti Aç ve Görüntüle',
    secimMetni: '',
    aksiyonTipi: 'sepeti_ac',
  };
}
