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
    basliklar['X-Api-Key'] = process.env.PHP_API_GIZLI_ANAHTARI?.trim() || '5v2rJMA9-afyonevlezzetleri-5v2rJMA9';
  }
  return basliklar;
}

let kopruKullanilabilir: boolean | null = null;

async function kopruVeyaDogrudanIstek(
  metot: 'GET' | 'POST',
  sorguMetni: string,
  govde?: string
): Promise<Response> {
  if (typeof window === 'undefined') {
    return fetch(`${phpApiAdresiAl()}?${sorguMetni}`, {
      method: metot,
      headers: sunucuPhpApiBasliklari(metot === 'POST' ? { 'Content-Type': 'application/json' } : {}),
      body: govde,
      cache: 'no-store',
    });
  }

  if (kopruKullanilabilir !== false) {
    try {
      const kopruYaniti = await fetch(`/api/veritabani?${sorguMetni}`, {
        method: metot,
        headers: metot === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
        body: govde,
        cache: 'no-store',
      });
      if (kopruYaniti.status !== 404) {
        kopruKullanilabilir = true;
        return kopruYaniti;
      }
      kopruKullanilabilir = false;
    } catch {
      // Sunucu köprüsü yoksa doğrudan PHP API'ye düş
    }
  }

  return fetch(`${phpApiAdresiAl()}?${sorguMetni}`, {
    method: metot,
    headers: metot === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
    body: govde,
    cache: 'no-store',
  });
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

  const yanit = await kopruVeyaDogrudanIstek('GET', arama.toString());
  return (await yanit.json()) as PhpApiYaniti<T>;
}

export async function phpPostIstegi<T = unknown>(
  islem: string,
  govde: Record<string, unknown>
): Promise<PhpApiYaniti<T>> {
  const temizGovde = tanimsizAlanlariTemizle(govde);
  const arama = new URLSearchParams({ islem });
  if (typeof temizGovde.koleksiyon === 'string' && temizGovde.koleksiyon) {
    arama.set('koleksiyon', temizGovde.koleksiyon);
  }
  if (typeof temizGovde.belge_id === 'string' && temizGovde.belge_id) {
    arama.set('belge_id', temizGovde.belge_id);
  }
  const yanit = await kopruVeyaDogrudanIstek('POST', arama.toString(), JSON.stringify(temizGovde));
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
