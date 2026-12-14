import { phpApiAdresiAl } from './VeritabaniModu';

export interface PhpApiYaniti<T = unknown> {
  durum: 'basarili' | 'hata';
  mesaj?: string;
  veri?: T | null;
  veriler?: T[];
  id?: string;
  kaydedilen?: number;
  koleksiyonlar?: string[];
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

function sunucuPhpApiBasliklari(ekBasliklar: Record<string, string> = {}): Record<string, string> {
  const basliklar: Record<string, string> = { ...ekBasliklar };
  if (typeof window === 'undefined' && typeof process !== 'undefined' && process.env) {
    const gizliAnahtar = process.env.PHP_API_GIZLI_ANAHTARI?.trim();
    if (gizliAnahtar) {
      basliklar['X-Api-Key'] = gizliAnahtar;
    }
  }
  return basliklar;
}

export async function phpGetIstegi<T = unknown>(
  islem: string,
  parametreler: Record<string, string | number> = {}
): Promise<PhpApiYaniti<T>> {
  const arama = new URLSearchParams({ islem });
  for (const [k, v] of Object.entries(parametreler)) {
    arama.set(k, String(v));
  }
  arama.set('_t', String(Date.now()));

  const yanit = await fetch(`${phpApiAdresiAl()}?${arama.toString()}`, {
    method: 'GET',
    headers: sunucuPhpApiBasliklari(),
    cache: 'no-store',
  });
  return (await yanit.json()) as PhpApiYaniti<T>;
}

export async function phpPostIstegi<T = unknown>(
  islem: string,
  govde: Record<string, unknown>
): Promise<PhpApiYaniti<T>> {
  const temizGovde = tanimsizAlanlariTemizle(govde);
  const yanit = await fetch(`${phpApiAdresiAl()}?islem=${encodeURIComponent(islem)}`, {
    method: 'POST',
    headers: sunucuPhpApiBasliklari({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(temizGovde),
    cache: 'no-store',
  });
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
