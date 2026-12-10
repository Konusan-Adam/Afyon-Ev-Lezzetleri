import { phpGetIstegi, phpPostIstegi } from './PhpApiIstekYardimcisi';

export async function phpKoleksiyonGetir<T>(
  koleksiyonAdi: string,
  maks: number = 300
): Promise<T[]> {
  try {
    const yanit = await phpGetIstegi<T>('koleksiyon_getir', {
      koleksiyon: koleksiyonAdi,
      maks,
    });
    return yanit.durum === 'basarili' && Array.isArray(yanit.veriler) ? yanit.veriler : [];
  } catch (hata) {
    console.warn(`PHP API ${koleksiyonAdi} okuma hatası:`, hata);
    return [];
  }
}

export async function phpKoleksiyonSorgulaGetir<T>(
  koleksiyonAdi: string,
  alan: string,
  deger: string | number | boolean,
  maks: number = 50
): Promise<T[]> {
  try {
    const yanit = await phpPostIstegi<T>('sorgula', {
      koleksiyon: koleksiyonAdi,
      alan,
      deger,
      maks,
    });
    return yanit.durum === 'basarili' && Array.isArray(yanit.veriler) ? yanit.veriler : [];
  } catch (hata) {
    console.warn(`PHP API ${koleksiyonAdi} sorgulama hatası:`, hata);
    return [];
  }
}

export async function phpKoleksiyonCokluSorgulaGetir<T>(
  koleksiyonAdi: string,
  alan: string,
  degerler: Array<string | number | boolean>,
  maks: number = 50
): Promise<T[]> {
  const temiz = degerler.slice(0, 10);
  if (temiz.length === 0) return [];
  try {
    const yanit = await phpPostIstegi<T>('sorgula', {
      koleksiyon: koleksiyonAdi,
      alan,
      degerler: temiz,
      maks,
    });
    return yanit.durum === 'basarili' && Array.isArray(yanit.veriler) ? yanit.veriler : [];
  } catch (hata) {
    console.warn(`PHP API ${koleksiyonAdi} çoklu sorgu hatası:`, hata);
    return [];
  }
}

export async function phpKoleksiyonBelgeIdleriyleGetir<T>(
  koleksiyonAdi: string,
  belgeIdleri: string[],
  maks: number = 10
): Promise<T[]> {
  const temiz = belgeIdleri.filter(Boolean).slice(0, 10);
  if (temiz.length === 0) return [];
  try {
    const yanit = await phpPostIstegi<T>('sorgula', {
      koleksiyon: koleksiyonAdi,
      belge_idleri: temiz,
      maks,
    });
    return yanit.durum === 'basarili' && Array.isArray(yanit.veriler) ? yanit.veriler : [];
  } catch (hata) {
    console.warn(`PHP API ${koleksiyonAdi} kimlik sorgu hatası:`, hata);
    return [];
  }
}

export async function phpBelgeGetir<T>(
  koleksiyonAdi: string,
  belgeId: string
): Promise<T | null> {
  if (!belgeId) return null;
  try {
    const yanit = await phpGetIstegi<T>('belge_getir', {
      koleksiyon: koleksiyonAdi,
      belge_id: belgeId,
    });
    return yanit.durum === 'basarili' && yanit.veri ? yanit.veri : null;
  } catch (hata) {
    console.warn(`PHP API ${koleksiyonAdi}/${belgeId} okuma hatası:`, hata);
    return null;
  }
}
