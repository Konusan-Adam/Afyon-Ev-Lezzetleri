const VARSAYILAN_VERITABANI_KAYNAGI: 'firebase' | 'php_api' = 'firebase';
const VARSAYILAN_PHP_API_ADRESI = 'https://api.afyonevlezzetleri.com.tr/api.php';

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

export function aktifVeritabaniKaynagi(): 'firebase' | 'php_api' {
  const istemciSecimi = ortamDegiskeniOku('VITE_VERITABANI_KAYNAGI');
  const sunucuSecimi = ortamDegiskeniOku('VERITABANI_KAYNAGI');
  const secim = (istemciSecimi || sunucuSecimi || VARSAYILAN_VERITABANI_KAYNAGI).toLowerCase();
  return secim === 'php_api' ? 'php_api' : 'firebase';
}

export function phpApiModuAktifMi(): boolean {
  return aktifVeritabaniKaynagi() === 'php_api';
}

export function phpApiAdresiAl(): string {
  return (
    ortamDegiskeniOku('VITE_PHP_API_URL') ||
    ortamDegiskeniOku('PHP_API_URL') ||
    VARSAYILAN_PHP_API_ADRESI
  );
}
