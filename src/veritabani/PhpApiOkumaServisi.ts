import { phpGetIstegi, phpPostIstegi } from './PhpApiIstekYardimcisi';

export interface AktifSiparislerYaniti<T> {
  degisiklikVar: boolean;
  sunucuZamani: string;
  veriler?: T[];
}

export async function phpAktifSiparisleriGetir<T>(
  koleksiyonAdi: string,
  sonZaman: string = '',
  hataFirlat: boolean = false
): Promise<AktifSiparislerYaniti<T>> {
  try {
    const parametreler: Record<string, string> = {
      koleksiyon: koleksiyonAdi,
    };
    if (sonZaman) {
      parametreler.son_zaman = sonZaman;
    }
    const yanit = await phpGetIstegi<T>('aktif_siparisler_getir', parametreler);
    if (yanit.durum !== 'basarili') {
      if (hataFirlat) {
        throw new Error(yanit.mesaj || `${koleksiyonAdi} okunamadı`);
      }
      return { degisiklikVar: false, sunucuZamani: sonZaman };
    }
    const degisiklikVar = Boolean(yanit.degisiklik_var);
    const sunucuZamani = typeof yanit.sunucu_zamani === 'string' && yanit.sunucu_zamani
      ? yanit.sunucu_zamani
      : sonZaman;
    return {
      degisiklikVar,
      sunucuZamani,
      veriler: Array.isArray(yanit.veriler) ? yanit.veriler : undefined,
    };
  } catch (hata) {
    if (hataFirlat) throw hata;
    console.warn(`PHP API ${koleksiyonAdi} aktif sipariş okuma hatası:`, hata);
    return { degisiklikVar: false, sunucuZamani: sonZaman };
  }
}

export async function phpKoleksiyonGetir<T>(
  koleksiyonAdi: string,
  maks: number = 300,
  hataFirlat: boolean = false
): Promise<T[]> {
  try {
    const yanit = await phpGetIstegi<T>('koleksiyon_getir', {
      koleksiyon: koleksiyonAdi,
      maks,
    });
    if (yanit.durum !== 'basarili' || !Array.isArray(yanit.veriler)) {
      if (hataFirlat) {
        throw new Error(yanit.mesaj || `${koleksiyonAdi} okunamadı`);
      }
      return [];
    }
    return yanit.veriler;
  } catch (hata) {
    if (hataFirlat) throw hata;
    console.warn(`PHP API ${koleksiyonAdi} okuma hatası:`, hata);
    return [];
  }
}

export async function phpKoleksiyonSorgulaGetir<T>(
  koleksiyonAdi: string,
  alan: string,
  deger: string | number | boolean,
  maks: number = 50,
  hataFirlat: boolean = false
): Promise<T[]> {
  try {
    const yanit = await phpPostIstegi<T>('sorgula', {
      koleksiyon: koleksiyonAdi,
      alan,
      deger,
      maks,
    });
    if (yanit.durum !== 'basarili' || !Array.isArray(yanit.veriler)) {
      if (hataFirlat) {
        throw new Error(yanit.mesaj || `${koleksiyonAdi} sorgulanamadı`);
      }
      return [];
    }
    return yanit.veriler;
  } catch (hata) {
    if (hataFirlat) throw hata;
    console.warn(`PHP API ${koleksiyonAdi} sorgulama hatası:`, hata);
    return [];
  }
}

export async function phpKoleksiyonCokluSorgulaGetir<T>(
  koleksiyonAdi: string,
  alan: string,
  degerler: Array<string | number | boolean>,
  maks: number = 50,
  hataFirlat: boolean = false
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
    if (yanit.durum !== 'basarili' || !Array.isArray(yanit.veriler)) {
      if (hataFirlat) {
        throw new Error(yanit.mesaj || `${koleksiyonAdi} çoklu sorgulanamadı`);
      }
      return [];
    }
    return yanit.veriler;
  } catch (hata) {
    if (hataFirlat) throw hata;
    console.warn(`PHP API ${koleksiyonAdi} çoklu sorgu hatası:`, hata);
    return [];
  }
}

export async function phpKoleksiyonBelgeIdleriyleGetir<T>(
  koleksiyonAdi: string,
  belgeIdleri: string[],
  maks: number = 10,
  hataFirlat: boolean = false
): Promise<T[]> {
  const temiz = belgeIdleri.filter(Boolean).slice(0, 10);
  if (temiz.length === 0) return [];
  try {
    const yanit = await phpPostIstegi<T>('sorgula', {
      koleksiyon: koleksiyonAdi,
      belge_idleri: temiz,
      maks,
    });
    if (yanit.durum !== 'basarili' || !Array.isArray(yanit.veriler)) {
      if (hataFirlat) {
        throw new Error(yanit.mesaj || `${koleksiyonAdi} kimlik sorgulanamadı`);
      }
      return [];
    }
    return yanit.veriler;
  } catch (hata) {
    if (hataFirlat) throw hata;
    console.warn(`PHP API ${koleksiyonAdi} kimlik sorgu hatası:`, hata);
    return [];
  }
}

export async function phpBelgeGetir<T>(
  koleksiyonAdi: string,
  belgeId: string,
  hataFirlat: boolean = false
): Promise<T | null> {
  if (!belgeId) return null;
  try {
    const yanit = await phpGetIstegi<T>('belge_getir', {
      koleksiyon: koleksiyonAdi,
      belge_id: belgeId,
    });
    if (yanit.durum !== 'basarili') {
      if (hataFirlat) {
        throw new Error(yanit.mesaj || `${koleksiyonAdi}/${belgeId} okunamadı`);
      }
      return null;
    }
    return yanit.veri ?? null;
  } catch (hata) {
    if (hataFirlat) throw hata;
    console.warn(`PHP API ${koleksiyonAdi}/${belgeId} okuma hatası:`, hata);
    return null;
  }
}
