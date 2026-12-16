export type VeritabaniKaynagi = 'php_api';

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

export function aktifVeritabaniKaynagi(): VeritabaniKaynagi {
  return 'php_api';
}

export function phpApiModuAktifMi(): boolean {
  return true;
}

export function koleksiyonIcinPhpApiKullan(_koleksiyonAdi: string): boolean {
  return true;
}

export function phpApiAdresiAl(): string {
  const ham =
    ortamDegiskeniOku('VITE_PHP_API_URL') ||
    ortamDegiskeniOku('PHP_API_URL') ||
    VARSAYILAN_PHP_API_ADRESI;
  return ham.startsWith('http') ? ham : VARSAYILAN_PHP_API_ADRESI;
}
