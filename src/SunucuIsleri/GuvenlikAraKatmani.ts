import type express from 'express';

interface HizSiniriKaydi {
  sayac: number;
  sifirlamaZamani: number;
}

export interface HizSiniriSecenekleri {
  pencereMs: number;
  maksIstek: number;
  mesaj?: string;
}

export function guvenlikBasliklariAraKatmani(
  _req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()');
  next();
}

export function hizSiniriOlustur(secenekler: HizSiniriSecenekleri): express.RequestHandler {
  const kayitlar = new Map<string, HizSiniriKaydi>();
  let sonTemizlik = Date.now();

  return (req, res, next) => {
    const simdi = Date.now();

    if (simdi - sonTemizlik > secenekler.pencereMs * 2) {
      for (const [anahtar, kayit] of kayitlar.entries()) {
        if (kayit.sifirlamaZamani <= simdi) {
          kayitlar.delete(anahtar);
        }
      }
      sonTemizlik = simdi;
    }

    const istemciAnahtari = (req.ip || req.socket.remoteAddress || 'bilinmeyen').trim();
    const mevcut = kayitlar.get(istemciAnahtari);

    if (!mevcut || mevcut.sifirlamaZamani <= simdi) {
      kayitlar.set(istemciAnahtari, {
        sayac: 1,
        sifirlamaZamani: simdi + secenekler.pencereMs,
      });
      next();
      return;
    }

    if (mevcut.sayac >= secenekler.maksIstek) {
      const kalanSaniye = Math.max(1, Math.ceil((mevcut.sifirlamaZamani - simdi) / 1000));
      res.setHeader('Retry-After', String(kalanSaniye));
      res.status(429).json({
        basarili: false,
        hata: secenekler.mesaj || 'Çok fazla istek gönderildi. Lütfen kısa süre sonra tekrar deneyiniz.',
      });
      return;
    }

    mevcut.sayac += 1;
    next();
  };
}
