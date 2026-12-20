import crypto from 'crypto';

const FIREBASE_PROJE_ID = 'afyon-ev-lezzetleri-54dfc';
const GOOGLE_SERTIFIKA_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let onbellekSertifikalar: Record<string, string> = {};
let onbellekBitisMs = 0;

function base64UrlCoz(parca: string): Buffer {
  const standart = parca.replace(/-/g, '+').replace(/_/g, '/');
  const dolgu = standart.length % 4 === 0 ? '' : '='.repeat(4 - (standart.length % 4));
  return Buffer.from(standart + dolgu, 'base64');
}

async function googleSertifikalariniAl(): Promise<Record<string, string>> {
  const simdi = Date.now();
  if (simdi < onbellekBitisMs && Object.keys(onbellekSertifikalar).length > 0) {
    return onbellekSertifikalar;
  }

  const yanit = await fetch(GOOGLE_SERTIFIKA_URL);
  if (!yanit.ok) {
    throw new Error('Google doğrulama sertifikaları alınamadı.');
  }

  const sertifikalar = (await yanit.json()) as Record<string, string>;
  const cacheControl = yanit.headers.get('cache-control') || '';
  const maxAgeEslesme = cacheControl.match(/max-age=(\d+)/i);
  const sureSn = maxAgeEslesme ? Math.min(3600, Number(maxAgeEslesme[1]) || 600) : 600;

  onbellekSertifikalar = sertifikalar;
  onbellekBitisMs = simdi + sureSn * 1000;
  return sertifikalar;
}

export interface DogrulanmisGoogleKullanici {
  uid: string;
  eposta: string;
}

export async function firebaseGoogleTokenDogrula(
  idToken: string
): Promise<DogrulanmisGoogleKullanici | null> {
  try {
    const parcalar = String(idToken || '').split('.');
    if (parcalar.length !== 3) return null;

    const [baslikB64, yukB64, imzaB64] = parcalar;
    const baslik = JSON.parse(base64UrlCoz(baslikB64).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    if (baslik.alg !== 'RS256' || !baslik.kid) return null;

    const sertifikalar = await googleSertifikalariniAl();
    const sertifika = sertifikalar[baslik.kid];
    if (!sertifika) return null;

    const dogrulayici = crypto.createVerify('RSA-SHA256');
    dogrulayici.update(`${baslikB64}.${yukB64}`);
    dogrulayici.end();
    const imzaGecerli = dogrulayici.verify(sertifika, base64UrlCoz(imzaB64));
    if (!imzaGecerli) return null;

    const yuk = JSON.parse(base64UrlCoz(yukB64).toString('utf8')) as {
      aud?: string;
      iss?: string;
      exp?: number;
      sub?: string;
      email?: string;
      email_verified?: boolean;
    };

    const simdiSn = Math.floor(Date.now() / 1000);
    if (
      yuk.aud !== FIREBASE_PROJE_ID ||
      yuk.iss !== `https://securetoken.google.com/${FIREBASE_PROJE_ID}` ||
      !yuk.exp ||
      yuk.exp <= simdiSn ||
      !yuk.sub ||
      typeof yuk.sub !== 'string' ||
      !yuk.email ||
      typeof yuk.email !== 'string' ||
      yuk.email_verified !== true
    ) {
      return null;
    }

    return {
      uid: yuk.sub,
      eposta: yuk.email.trim().toLowerCase(),
    };
  } catch (hata) {
    console.warn('[Google Token Doğrulama Hatası]:', hata);
    return null;
  }
}
