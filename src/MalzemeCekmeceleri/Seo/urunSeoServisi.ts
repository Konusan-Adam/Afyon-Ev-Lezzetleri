import { belgeGetir, canliFirebaseAktifMi, koleksiyonSorgulaGetir } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { UrunSeoKaydi } from './UrunSeoTipleri';

const BELLEK_ONBELLEK_SURESI_MS = 5 * 60 * 1000;

interface OnbellekGirdisi {
  kayit: UrunSeoKaydi | null;
  zaman: number;
}

const urunSeoOnbellek = new Map<string, OnbellekGirdisi>();

function kayitAktifMi(kayit: UrunSeoKaydi | null): boolean {
  if (!kayit) return false;
  if (kayit.aktif_mi === false || kayit.aktif_mi === 0 || kayit.aktif_mi === '0') {
    return false;
  }
  return true;
}

export async function urunSeoKaydiniGetir(urunId?: string): Promise<UrunSeoKaydi | null> {
  const temizId = String(urunId || '').trim();
  if (!temizId || !canliFirebaseAktifMi()) {
    return null;
  }

  const onbellek = urunSeoOnbellek.get(temizId);
  if (onbellek && Date.now() - onbellek.zaman < BELLEK_ONBELLEK_SURESI_MS) {
    return onbellek.kayit;
  }

  let bulunan: UrunSeoKaydi | null = null;

  try {
    const sorguSonuclari = await koleksiyonSorgulaGetir<UrunSeoKaydi>(
      'urun_seo_kayitlari',
      'urun_id',
      temizId,
      5
    );
    const aktifSorguKaydi = sorguSonuclari.find((k) => kayitAktifMi(k)) || null;
    if (aktifSorguKaydi) {
      bulunan = aktifSorguKaydi;
    } else {
      const dogrudan = await belgeGetir<UrunSeoKaydi>('urun_seo_kayitlari', temizId);
      if (kayitAktifMi(dogrudan)) {
        bulunan = dogrudan;
      }
    }
  } catch {
    bulunan = null;
  }

  urunSeoOnbellek.set(temizId, {
    kayit: bulunan,
    zaman: Date.now(),
  });

  return bulunan;
}

export function urunSeoOnbelleginiTemizle(urunId?: string): void {
  if (urunId) {
    urunSeoOnbellek.delete(urunId.trim());
    return;
  }
  urunSeoOnbellek.clear();
}
