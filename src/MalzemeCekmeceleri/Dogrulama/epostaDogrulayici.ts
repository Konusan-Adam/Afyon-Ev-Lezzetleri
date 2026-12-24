/**
 * Afyon Ev Lezzetleri — E-posta Doğrulama ve Normalizasyon Modülü
 */

const EPOSTA_DESENI = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const EPOSTA_MAKS_UZUNLUK = 160;

export function epostaNormalizeEt(eposta: string): string {
  return String(eposta || '').trim().toLowerCase();
}

export function epostaGecerliMi(eposta: string): { gecerli: boolean; hata?: string } {
  const temiz = epostaNormalizeEt(eposta);
  if (!temiz) {
    return { gecerli: false, hata: 'Lütfen e-posta adresinizi giriniz.' };
  }
  if (temiz.length > EPOSTA_MAKS_UZUNLUK) {
    return { gecerli: false, hata: 'E-posta adresi en fazla 160 karakter olabilir.' };
  }
  if (!EPOSTA_DESENI.test(temiz)) {
    return { gecerli: false, hata: 'Lütfen geçerli bir e-posta adresi giriniz (Örn: ornek@eposta.com).' };
  }
  return { gecerli: true };
}
