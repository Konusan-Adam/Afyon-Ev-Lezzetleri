import { phpApiAdresiAl } from './VeritabaniModu';

export interface PhpApiYaniti<T = unknown> {
  durum: 'basarili' | 'hata';
  mesaj?: string;
  veri?: T | null;
  veriler?: T[];
  id?: string;
  kaydedilen?: number;
  koleksiyonlar?: string[];
  degisiklik_var?: boolean;
  sunucu_zamani?: string;
}

const VARSAYILAN_PHP_API_ADRESI = 'https://api.afyonevlezzetleri.com.tr/api.php';

let sunucuBaslikSaglayicisi: (() => Record<string, string>) | null = null;

export function phpApiSunucuBaslikSaglayiciAyarla(
  saglayici: (() => Record<string, string>) | null
): void {
  sunucuBaslikSaglayicisi = saglayici;
}

export function tanimsizAlanlariTemizle<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(tanimsizAlanlariTemizle) as unknown as T;
  const sonuc: Record<string, unknown> = {};
  for (const anahtar of Object.keys(obj as Record<string, unknown>)) {
    const deger = (obj as Record<string, unknown>)[anahtar];
    if (deger !== undefined) {
      sonuc[anahtar] = tanimsizAlanlariTemizle(deger);
    }
  }
  return sonuc as T;
}

function istekBasliklariOlustur(metot: 'GET' | 'POST'): Record<string, string> | undefined {
  const basliklar: Record<string, string> = {};

  if (metot === 'POST') {
    basliklar['Content-Type'] = 'application/json';
  }

  // Müşteri Ana Vitrini istemci isteklerinde yetki başlığı kesinlikle gönderilmez.
  if (typeof window === 'undefined' && sunucuBaslikSaglayicisi) {
    Object.assign(basliklar, sunucuBaslikSaglayicisi());
  }

  return Object.keys(basliklar).length > 0 ? basliklar : undefined;
}

async function dogrudanPhpIstekGonder(
  metot: 'GET' | 'POST',
  sorguMetni: string,
  govde?: string,
  zamanAsimiMs?: number
): Promise<Response> {
  const hamAdres = phpApiAdresiAl();
  const apiAdresi = hamAdres && hamAdres.startsWith('http')
    ? hamAdres
    : VARSAYILAN_PHP_API_ADRESI;

  const aktifZamanAsimi =
    typeof zamanAsimiMs === 'number' && zamanAsimiMs > 0
      ? zamanAsimiMs
      : typeof window === 'undefined'
        ? 10000
        : 0;

  if (aktifZamanAsimi <= 0) {
    return fetch(`${apiAdresi}?${sorguMetni}`, {
      method: metot,
      headers: istekBasliklariOlustur(metot),
      body: govde,
      cache: 'no-store',
    });
  }

  const denetleyici = new AbortController();
  const zamanlayici = setTimeout(() => denetleyici.abort(), aktifZamanAsimi);
  try {
    return await fetch(`${apiAdresi}?${sorguMetni}`, {
      method: metot,
      headers: istekBasliklariOlustur(metot),
      body: govde,
      cache: 'no-store',
      signal: denetleyici.signal,
    });
  } finally {
    clearTimeout(zamanlayici);
  }
}

export async function phpGetIstegi<T = unknown>(
  islem: string,
  parametreler: Record<string, string | number> = {},
  secenekler?: { zamanAsimiMs?: number }
): Promise<PhpApiYaniti<T>> {
  const arama = new URLSearchParams({ islem });
  for (const [k, v] of Object.entries(parametreler)) {
    arama.set(k, String(v));
  }
  arama.set('_t', String(Date.now()));

  const yanit = await dogrudanPhpIstekGonder(
    'GET',
    arama.toString(),
    undefined,
    secenekler?.zamanAsimiMs
  );
  return (await yanit.json()) as PhpApiYaniti<T>;
}

export async function phpPostIstegi<T = unknown>(
  islem: string,
  govde: Record<string, unknown>,
  secenekler?: { zamanAsimiMs?: number }
): Promise<PhpApiYaniti<T>> {
  const temizGovde = tanimsizAlanlariTemizle(govde);
  const arama = new URLSearchParams({ islem });
  if (typeof temizGovde.koleksiyon === 'string' && temizGovde.koleksiyon) {
    arama.set('koleksiyon', temizGovde.koleksiyon);
  }
  if (typeof temizGovde.belge_id === 'string' && temizGovde.belge_id) {
    arama.set('belge_id', temizGovde.belge_id);
  }
  const yanit = await dogrudanPhpIstekGonder(
    'POST',
    arama.toString(),
    JSON.stringify(temizGovde),
    secenekler?.zamanAsimiMs
  );
  return (await yanit.json()) as PhpApiYaniti<T>;
}

export async function phpSaglikKontrolu(): Promise<boolean> {
  try {
    const yanit = await phpGetIstegi('saglik');
    return yanit.durum === 'basarili';
  } catch (hata) {
    console.warn('PHP API sağlık kontrolü başarısız:', hata);
    return false;
  }
}
