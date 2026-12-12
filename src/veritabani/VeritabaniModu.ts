export type VeritabaniKaynagi = 'firebase' | 'php_api' | 'hibrit';

const VARSAYILAN_VERITABANI_KAYNAGI: VeritabaniKaynagi = 'hibrit';
const VARSAYILAN_PHP_API_ADRESI = 'https://api.afyonevlezzetleri.com.tr/api.php';

export const ANLIK_FIREBASE_KOLEKSIYONLARI = new Set<string>([
  'siparisler',
  'sube_siparisleri',
  'kacirilan_siparisler',
  'kurye_konumlari',
  'ortak_sepetler',
  'ortak_sepet_elemanlari',
  'ortak_sepet_katilimcilari',
  'sepet_elemanlari',
  'patron_bildirimleri',
  'canli_trafik',
]);

function ortamDegiskeniOku(anahtar: string): string | undefined {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
    if (metaEnv && typeof metaEnv[anahtar] === 'string' && metaEnv[anahtar]?.trim()) {
      return metaEnv[anahtar]?.trim();
    }
  } catch {
    // İstemci ortamı değil
  }

  if (typeof process !== 'undefined' && process.env && typeof process.env[anahtar] === 'string') {
    const deger = process.env[anahtar]?.trim();
    if (deger) return deger;
  }

  return undefined;
}

export function aktifVeritabaniKaynagi(): VeritabaniKaynagi {
  const istemciSecimi = ortamDegiskeniOku('VITE_VERITABANI_KAYNAGI');
  const sunucuSecimi = ortamDegiskeniOku('VERITABANI_KAYNAGI');
  const secim = (istemciSecimi || sunucuSecimi || VARSAYILAN_VERITABANI_KAYNAGI).toLowerCase();
  if (secim === 'php_api') return 'php_api';
  if (secim === 'hibrit') return 'hibrit';
  return 'firebase';
}

export function phpApiModuAktifMi(): boolean {
  return aktifVeritabaniKaynagi() === 'php_api';
}

export function hibritModuAktifMi(): boolean {
  return aktifVeritabaniKaynagi() === 'hibrit';
}

export function koleksiyonIcinPhpApiKullan(koleksiyonAdi: string): boolean {
  const mod = aktifVeritabaniKaynagi();
  if (mod === 'php_api') return true;
  if (mod === 'firebase') return false;
  return !ANLIK_FIREBASE_KOLEKSIYONLARI.has(koleksiyonAdi);
}

export function phpApiAdresiAl(): string {
  return (
    ortamDegiskeniOku('VITE_PHP_API_URL') ||
    ortamDegiskeniOku('PHP_API_URL') ||
    VARSAYILAN_PHP_API_ADRESI
  );
}
