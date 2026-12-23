const IPTAL_DURUMLARI = new Set(['iptal', 'iptal_edildi', 'reddedildi', 'cancelled', 'canceled']);
const TAMAMLANAN_DURUMLAR = new Set(['teslim_edildi', 'tamamlandi', 'teslim']);
const YOLDA_DURUMLARI = new Set(['yolda', 'kuryede', 'kurye_yolda', 'kurye_geliyor', 'dagitimda', 'kapida']);

export function durumMetniTemizle(durum?: string): string {
  return (durum || '').trim().toLowerCase();
}

export function siparisIptalMi(durum?: string): boolean {
  return IPTAL_DURUMLARI.has(durumMetniTemizle(durum));
}

export function siparisTamamlandiMi(durum?: string): boolean {
  return TAMAMLANAN_DURUMLAR.has(durumMetniTemizle(durum));
}

export function siparisYoldaMi(durum?: string, asama?: string, kuryeTeslimAldiMi?: boolean): boolean {
  const temizDurum = durumMetniTemizle(durum);
  const temizAsama = durumMetniTemizle(asama);
  if (IPTAL_DURUMLARI.has(temizDurum) || IPTAL_DURUMLARI.has(temizAsama)) return false;
  if (TAMAMLANAN_DURUMLAR.has(temizDurum) || TAMAMLANAN_DURUMLAR.has(temizAsama)) return false;
  return (
    YOLDA_DURUMLARI.has(temizDurum) ||
    YOLDA_DURUMLARI.has(temizAsama) ||
    Boolean(kuryeTeslimAldiMi)
  );
}

export function siparisAktifMi(durum?: string): boolean {
  const temiz = durumMetniTemizle(durum);
  if (!temiz) return true;
  return !IPTAL_DURUMLARI.has(temiz) && !TAMAMLANAN_DURUMLAR.has(temiz);
}

export function standartSiparisDurumuGetir(
  durum?: string,
  asama?: string,
  kuryeTeslimAldiMi?: boolean
): string {
  const temizDurum = durumMetniTemizle(durum);
  const temizAsama = durumMetniTemizle(asama);

  if (IPTAL_DURUMLARI.has(temizDurum) || IPTAL_DURUMLARI.has(temizAsama)) {
    return 'iptal';
  }
  if (TAMAMLANAN_DURUMLAR.has(temizDurum) || TAMAMLANAN_DURUMLAR.has(temizAsama)) {
    return 'teslim_edildi';
  }
  if (temizDurum === 'kapida' || temizAsama === 'kapida') {
    return 'kapida';
  }
  if (siparisYoldaMi(temizDurum, temizAsama, kuryeTeslimAldiMi)) {
    return 'yolda';
  }
  return durum?.trim() || asama?.trim() || 'beklemede';
}

export function siparisMusteriTarafindanIptalEdilebilirMi(siparis: {
  durum?: string;
  asama?: string;
  siparis_kaynagi?: string;
  sube_id?: string;
  kurye_teslim_aldi_mi?: boolean;
}): boolean {
  const durum = durumMetniTemizle(siparis.durum);
  const asama = durumMetniTemizle(siparis.asama);
  if (IPTAL_DURUMLARI.has(durum) || TAMAMLANAN_DURUMLAR.has(durum)) return false;
  if (
    siparisYoldaMi(durum, asama, siparis.kurye_teslim_aldi_mi) ||
    durum === 'teslime_hazir' ||
    asama === 'teslime_hazir'
  ) {
    return false;
  }

  const subeMi = siparis.siparis_kaynagi === 'sube' || Boolean(siparis.sube_id);
  if (subeMi) {
    return !durum || durum === 'beklemede' || durum === 'hazirlaniyor';
  }

  // Mutfak "hazirlaniyor / ocakta" aşamasına geçtiyse keyfi iptal kapanır
  if (asama === 'ocakta' || durum === 'hazirlaniyor') return false;
  return !durum || durum === 'beklemede' || durum === 'onay_bekliyor';
}
