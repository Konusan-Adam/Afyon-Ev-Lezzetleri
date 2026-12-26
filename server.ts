import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import gorselSunucu from './src/SunucuIsleri/GorselSunucu';
import yapayZekaSunucu from './src/SunucuIsleri/YapayZekaSunucu';
import paytrSunucu from './src/SunucuIsleri/PaytrSunucu';
import zamanDamgasiSunucu from './src/SunucuIsleri/ZamanDamgasiSunucu';
import kullaniciGuvenlikSunucu from './src/SunucuIsleri/KullaniciGuvenlikSunucu';
import kullaniciProfilSunucu from './src/SunucuIsleri/KullaniciProfilSunucu';
import epostaSozlesmeSunucu from './src/SunucuIsleri/EpostaSozlesmeSunucu';
import seoSiteHaritasiSunucu from './src/SunucuIsleri/SeoSiteHaritasiSunucu';
import urunBotKarsilamaSunucu from './src/SunucuIsleri/UrunBotKarsilamaSunucu';
import { guvenlikBasliklariAraKatmani, hizSiniriOlustur } from './src/SunucuIsleri/GuvenlikAraKatmani';
import { phpApiSunucuBaslikSaglayiciAyarla } from './src/veritabani/PhpApiIstekYardimcisi';

phpApiSunucuBaslikSaglayiciAyarla((): Record<string, string> => {
  const anahtar = process.env.PHP_API_GIZLI_ANAHTARI?.trim();
  const basliklar: Record<string, string> = {};
  if (anahtar) {
    basliklar['X-Api-Key'] = anahtar;
  }
  return basliklar;
});

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(guvenlikBasliklariAraKatmani);

function originIzinliMi(origin?: string): boolean {
  if (!origin) return true;
  try {
    const u = new URL(origin);
    const host = u.hostname.toLowerCase();
    if (
      host === 'afyonevlezzetleri.com.tr' ||
      host.endsWith('.afyonevlezzetleri.com.tr') ||
      host.endsWith('.run.app') ||
      host.endsWith('.aistudio.google.com') ||
      host === 'localhost' ||
      host === '127.0.0.1'
    ) {
      return true;
    }
    const appUrl = process.env.APP_URL?.trim();
    if (appUrl && origin === new URL(appUrl).origin) {
      return true;
    }
    const ekIzinliler = (process.env.ALLOWED_ORIGIN || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return ekIzinliler.includes(origin);
  } catch {
    return false;
  }
}

// Güvenli CORS ve Preflight Başlıkları
app.use((req, res, next) => {
  const origin = req.headers.origin;
  res.header('Vary', 'Origin');
  if (origin && originIzinliMi(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
  }
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    if (origin && !originIzinliMi(origin)) {
      return res.sendStatus(403);
    }
    return res.sendStatus(200);
  }
  next();
});

app.use(express.json({ limit: '50mb' }));
app.use(express.text({ type: 'text/plain', limit: '2mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Hız Sınırlamaları (Brute-Force ve İstek Taşkını Koruması)
const kullaniciHizSiniri = hizSiniriOlustur({
  pencereMs: 5 * 60 * 1000,
  maksIstek: 25,
  mesaj: 'Çok fazla giriş veya güvenlik denemesi yapıldı. Lütfen birkaç dakika bekleyiniz.',
});
const odemeHizSiniri = hizSiniriOlustur({
  pencereMs: 5 * 60 * 1000,
  maksIstek: 30,
  mesaj: 'Çok fazla ödeme isteği gönderildi. Lütfen kısa süre sonra tekrar deneyiniz.',
});
const genelApiHizSiniri = hizSiniriOlustur({
  pencereMs: 5 * 60 * 1000,
  maksIstek: 60,
});

app.use('/api/kullanici', kullaniciHizSiniri);
app.use('/api/paytr/token', odemeHizSiniri);
app.use('/api/gorsel-yukle', genelApiHizSiniri);
app.use('/api/yapay-zeka', genelApiHizSiniri);
app.use('/api/zaman-damgasi', genelApiHizSiniri);
app.use('/api/eposta', genelApiHizSiniri);

// Modüler Rotalar
app.use('/api', gorselSunucu);
app.use('/api', yapayZekaSunucu);
app.use('/api', paytrSunucu);
app.use('/api', zamanDamgasiSunucu);
app.use('/api', kullaniciGuvenlikSunucu);
app.use('/api', kullaniciProfilSunucu);
app.use('/api', epostaSozlesmeSunucu);

// Herkese Açık Yasal Sayfalar (Google OAuth Doğrulaması ve Doğrudan Erişim)
const yasalKokDizin = process.env.NODE_ENV === 'production' ? path.resolve('dist') : path.resolve('public');
app.get(['/gizlilik-politikasi', '/gizlilik-politikasi/'], (_req, res, next) => {
  const dosya = path.join(yasalKokDizin, 'gizlilik-politikasi', 'index.html');
  if (fs.existsSync(dosya)) {
    return res.sendFile(dosya);
  }
  return next();
});
app.get(['/kullanim-kosullari', '/kullanim-kosullari/'], (_req, res, next) => {
  const dosya = path.join(yasalKokDizin, 'kullanim-kosullari', 'index.html');
  if (fs.existsSync(dosya)) {
    return res.sendFile(dosya);
  }
  return next();
});

app.use('/', urunBotKarsilamaSunucu);
app.use('/', seoSiteHaritasiSunucu);

app.use('/assets/aistudio', (_req, res) => {
  res.status(404).end();
});

// Vite middleware entegrasyonu (dev ortamı) ve statik dosya sunumu (prodüksiyon ortamı)
if (process.env.NODE_ENV !== 'production') {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: {
      middlewareMode: true,
      hmr: false,
      ws: false,
      watch: null,
    },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  const distYolu = path.resolve('dist');
  if (fs.existsSync(distYolu)) {
    app.use(express.static(distYolu));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distYolu, 'index.html'));
    });
  }
}

// Global Hata Yakalama Middleware
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Express Hatası]:', err);
  if (!res.headersSent) {
    res.status(500).json({ basarili: false, hata: 'Sunucu içi hata oluştu.' });
  }
});

function bayrakDegeriAl(bayrak: string): string | undefined {
  const esitlikOneki = `${bayrak}=`;
  const esitlikArg = process.argv.find((arg) => arg.startsWith(esitlikOneki));
  if (esitlikArg) {
    return esitlikArg.slice(esitlikOneki.length) || undefined;
  }
  const sira = process.argv.indexOf(bayrak);
  return sira !== -1 && process.argv[sira + 1] ? process.argv[sira + 1] : undefined;
}

const cliPort = bayrakDegeriAl('--port');
const cliHost = bayrakDegeriAl('--host');

// AI Studio ortamında dev sunucusu port 3000 üzerinde dinlemelidir
const PORT = Number(cliPort) || (process.env.NODE_ENV === 'production' && process.env.PORT ? Number(process.env.PORT) : 3000);
const HOST = cliHost || '0.0.0.0';

process.on('unhandledRejection', (reason) => {
  console.warn('[Sunucu Uyarısı - Unhandled Rejection]:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[Sunucu Hatası - Uncaught Exception]:', err);
});

const sunucu = app.listen(PORT, HOST, () => {
  console.log(`[Afyon Ev Lezzetleri]: Sunucu ${HOST}:${PORT} adresinde dinlemeye başladı.`);
});

sunucu.on('error', (err: any) => {
  console.error('[Sunucu Soket Hatası]:', err);
});

