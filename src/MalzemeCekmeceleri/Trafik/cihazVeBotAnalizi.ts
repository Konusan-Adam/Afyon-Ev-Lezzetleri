import { telefonMaskele } from '@/src/MalzemeCekmeceleri/GuvenlikZirhi/MetinMaskeleyici';

export type ZiyaretciTuru = 'musteri' | 'bot' | 'supheli_bot';
export type ZiyaretciCihazi = 'Mobil' | 'Tablet' | 'Masaüstü' | 'Bot';

export interface CihazVeBotBilgisi {
  tur: ZiyaretciTuru;
  cihaz: ZiyaretciCihazi;
  tarayici: string;
  isletimSistemi: string;
  ekran: string;
  dil: string;
  userAgent: string;
  kullaniciEtiketi?: string;
}

const BOT_IMZA_DESENI =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegrambot|discordbot|headless|phantomjs|selenium|puppeteer|playwright|lighthouse|pagespeed|curl|wget|python-requests|scrapy|httpclient/i;

function turBelirle(ua: string): ZiyaretciTuru {
  if (!ua || BOT_IMZA_DESENI.test(ua)) return 'bot';
  const nav = navigator as Navigator & { webdriver?: boolean };
  const webdriverAktif = nav.webdriver === true;
  const ekranAnomalisi =
    typeof window !== 'undefined' &&
    window.outerWidth === 0 &&
    window.outerHeight === 0 &&
    !('ontouchstart' in window);
  if (webdriverAktif || ekranAnomalisi) return 'supheli_bot';
  return 'musteri';
}

function cihazBelirle(ua: string, tur: ZiyaretciTuru): ZiyaretciCihazi {
  if (tur === 'bot') return 'Bot';
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return 'Tablet';
  if (
    typeof navigator !== 'undefined' &&
    /Macintosh/i.test(ua) &&
    Number(navigator.maxTouchPoints || 0) > 1
  ) {
    return 'Tablet';
  }
  if (/mobi|iphone|ipod|android.*mobile|windows phone|blackberry/i.test(ua)) {
    return 'Mobil';
  }
  if (
    typeof window !== 'undefined' &&
    window.innerWidth <= 768 &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches
  ) {
    return 'Mobil';
  }
  return 'Masaüstü';
}

function tarayiciBelirle(ua: string): string {
  if (/edg/i.test(ua)) return 'Edge';
  if (/opr|opera/i.test(ua)) return 'Opera';
  if (/samsungbrowser/i.test(ua)) return 'Samsung Internet';
  if (/firefox|fxios/i.test(ua)) return 'Firefox';
  if (/chrome|crios/i.test(ua)) return 'Chrome';
  if (/safari/i.test(ua)) return 'Safari';
  return 'Diğer';
}

function isletimSistemiBelirle(ua: string): string {
  if (/android/i.test(ua)) return 'Android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'iOS';
  if (/windows/i.test(ua)) return 'Windows';
  if (/mac os x|macintosh/i.test(ua)) return 'macOS';
  if (/linux/i.test(ua)) return 'Linux';
  return 'Diğer';
}

function aktifKullaniciEtiketiAl(): string | undefined {
  try {
    const ham = localStorage.getItem('afyon_oturum_kullanici');
    if (!ham) return undefined;
    const kullanici = JSON.parse(ham) as { ad_soyad?: string; telefon?: string };
    const ad = String(kullanici?.ad_soyad || '').trim();
    const maskeliTel = kullanici?.telefon ? telefonMaskele(String(kullanici.telefon)) : '';
    if (ad && maskeliTel && maskeliTel !== '***') {
      return `${ad} / ${maskeliTel}`.slice(0, 150);
    }
    if (ad) return ad.slice(0, 150);
    if (maskeliTel && maskeliTel !== '***') return maskeliTel.slice(0, 150);
    return undefined;
  } catch {
    return undefined;
  }
}

export function cihazVeBotBilgisiTopla(): CihazVeBotBilgisi {
  const ua = (typeof navigator !== 'undefined' ? navigator.userAgent : '') || '';
  const tur = turBelirle(ua);
  const ekranW = typeof window !== 'undefined' ? window.screen?.width || window.innerWidth || 0 : 0;
  const ekranH = typeof window !== 'undefined' ? window.screen?.height || window.innerHeight || 0 : 0;
  const dil = (typeof navigator !== 'undefined' ? navigator.language : 'tr-TR') || 'tr-TR';

  return {
    tur,
    cihaz: cihazBelirle(ua, tur),
    tarayici: tarayiciBelirle(ua).slice(0, 60),
    isletimSistemi: isletimSistemiBelirle(ua).slice(0, 60),
    ekran: `${ekranW}x${ekranH}`.slice(0, 40),
    dil: dil.slice(0, 30),
    userAgent: ua.slice(0, 350),
    kullaniciEtiketi: aktifKullaniciEtiketiAl(),
  };
}
