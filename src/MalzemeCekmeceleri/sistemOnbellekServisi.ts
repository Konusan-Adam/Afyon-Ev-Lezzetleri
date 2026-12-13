/**
 * Afyon Ev Lezzetleri — Sistem Önbellek Servisi (Caching)
 * Firebase Firestore okuma maliyetlerini minimuma indirmek için menü, kategori ve şube verilerini
 * 15 dakika boyunca tarayıcıda saklar. Sipariş verildiğinde veya admin panelinde güncellendiğinde temizlenir.
 */

const ONBELLEK_SURE_MS = 15 * 60 * 1000; // 15 dakika

export interface OnbellekKaydi<T> {
  zaman: number;
  veriler: T[];
}

export function onbellektenVeriAl<T>(anahtar: string): T[] | null {
  try {
    const hamVeri = localStorage.getItem(`afyon_cache_${anahtar}`);
    if (!hamVeri) return null;
    const kayit: OnbellekKaydi<T> = JSON.parse(hamVeri);
    if (Date.now() - kayit.zaman < ONBELLEK_SURE_MS) {
      return kayit.veriler;
    }
    localStorage.removeItem(`afyon_cache_${anahtar}`);
  } catch {
    // Hata durumunda önbelleği yut
  }
  return null;
}

export function onbellegeVeriYaz<T>(anahtar: string, veriler: T[]): void {
  try {
    const kayit: OnbellekKaydi<T> = {
      zaman: Date.now(),
      veriler,
    };
    localStorage.setItem(`afyon_cache_${anahtar}`, JSON.stringify(kayit));
  } catch {
    // Hata durumunda önbelleği yut
  }
}

export function tumOnbellegiTemizle(): void {
  try {
    const anahtarlar = ['yemekler', 'kategoriler', 'alt_kategoriler', 'gel_al_subeleri', 'mutfaklar'];
    for (const anahtar of anahtarlar) {
      localStorage.removeItem(`afyon_cache_${anahtar}`);
    }
  } catch {
    // Hata durumunda önbelleği yut
  }
}
