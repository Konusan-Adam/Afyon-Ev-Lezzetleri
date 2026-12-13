import { Router } from 'express';
import https from 'https';
import FormData from 'form-data';

const router = Router();
const IZINLI_KLASORLER = new Set(['yemekler', 'kategoriler', 'afisler', 'mutfaklar', 'belgeler']);
const GECERLI_DOSYA_ADI = /^[a-zA-Z0-9._-]+$/;
const GECERLI_ALT_YOL = /^[a-zA-Z0-9/_-]+\.(jpe?g|png|webp|gif)$/i;
const MAKS_GORSEL_BOYUT_BAYT = 5 * 1024 * 1024;

function gorselSihirliBaytGecerliMi(tampon: Buffer): boolean {
  if (tampon.length < 12) return false;
  const jpeg = tampon[0] === 0xff && tampon[1] === 0xd8 && tampon[2] === 0xff;
  const png = tampon[0] === 0x89 && tampon[1] === 0x50 && tampon[2] === 0x4e && tampon[3] === 0x47;
  const gif = tampon.subarray(0, 4).toString('ascii') === 'GIF8';
  const webp =
    tampon.subarray(0, 4).toString('ascii') === 'RIFF' &&
    tampon.subarray(8, 12).toString('ascii') === 'WEBP';
  return jpeg || png || gif || webp;
}

function turkceMetinDosyaAdiYap(baslik?: string, klasor: string = 'yemekler'): string {
  const simdi = Math.floor(Date.now() / 1000);
  const metin = (baslik || '').trim();
  if (!metin) return `afyon-${klasor}-${simdi}.webp`;

  const harfHaritasi: Record<string, string> = {
    'ç': 'c', 'Ç': 'c',
    'ğ': 'g', 'Ğ': 'g',
    'ı': 'i', 'I': 'i', 'İ': 'i', 'i': 'i',
    'ö': 'o', 'Ö': 'o',
    'ş': 's', 'Ş': 's',
    'ü': 'u', 'Ü': 'u',
  };

  let donusmus = '';
  for (let i = 0; i < metin.length; i++) {
    const k = metin[i];
    donusmus += harfHaritasi[k] !== undefined ? harfHaritasi[k] : k;
  }

  const slug = donusmus
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

  return `afyon-${slug || klasor}-${simdi}.webp`;
}

// Görsel Yükleme için Güvenli Sunucu Köprüsü
router.post('/gorsel-yukle', async (req, res) => {
  const { resimBase64, dosyaAdi, baslik, klasor = 'yemekler' } = req.body || {};

  if (!resimBase64 || typeof resimBase64 !== 'string') {
    return res.status(400).json({ basarili: false, hata: 'Resim verisi eksik veya geçersiz.' });
  }

  const temizKlasor = typeof klasor === 'string' && IZINLI_KLASORLER.has(klasor.trim()) ? klasor.trim() : null;
  if (!temizKlasor) {
    return res.status(400).json({ basarili: false, hata: 'Geçersiz yükleme klasörü.' });
  }

  try {
    const safBase64 = resimBase64.includes(',') ? resimBase64.split(',')[1] : resimBase64;
    const resimTampon = Buffer.from(safBase64, 'base64');

    if (resimTampon.length === 0 || resimTampon.length > MAKS_GORSEL_BOYUT_BAYT) {
      return res.status(400).json({ basarili: false, hata: 'Görsel boyutu 5 MB sınırını aşamaz.' });
    }
    if (!gorselSihirliBaytGecerliMi(resimTampon)) {
      return res.status(400).json({ basarili: false, hata: 'Sadece geçerli JPEG, PNG, WebP veya GIF görseller yüklenebilir.' });
    }

    const temizDosyaAdi = baslik && typeof baslik === 'string' && baslik.trim()
      ? turkceMetinDosyaAdiYap(baslik, temizKlasor)
      : typeof dosyaAdi === 'string' && dosyaAdi.trim() && GECERLI_DOSYA_ADI.test(dosyaAdi.trim())
      ? dosyaAdi.trim().slice(0, 120)
      : turkceMetinDosyaAdiYap(undefined, temizKlasor);

    const form = new FormData();
    form.append('dosya', resimTampon, {
      filename: temizDosyaAdi,
      contentType: 'image/webp',
    });
    form.append('klasor', temizKlasor);

    const formHeaders = form.getHeaders();

    form.getLength((err, length) => {
      if (!err && length) {
        formHeaders['Content-Length'] = length;
      }

      const sunucuIstegi = https.request(
        'https://yedek.pazarafyon.com.tr/yukle.php',
        {
          method: 'POST',
          headers: formHeaders,
        },
        (sunucuYaniti) => {
          let gelenVeri = '';
          sunucuYaniti.on('data', (parca) => (gelenVeri += parca));
          sunucuYaniti.on('end', () => {
            if (res.headersSent) return;
            try {
              const ayrilmisYanit = JSON.parse(gelenVeri);
              const basariliMi =
                ayrilmisYanit &&
                (ayrilmisYanit.basarili === true || ayrilmisYanit.durum === 'basarili') &&
                ayrilmisYanit.url;
              if (basariliMi) {
                const altYol =
                  String(ayrilmisYanit.url).replace(/^https?:\/\/yedek\.pazarafyon\.com\.tr\/uploads\//, '') ||
                  temizDosyaAdi;
                return res.json({
                  basarili: true,
                  url: ayrilmisYanit.url,
                  yerelUrl: `/api/uploads/${altYol}`,
                  klasor: ayrilmisYanit.klasor || temizKlasor,
                  dosyaAdi: ayrilmisYanit.dosyaAdi || temizDosyaAdi,
                  mesaj: ayrilmisYanit.mesaj || 'Görsel sunucuya başarıyla yüklendi.',
                });
              }
              return res.status(500).json({
                basarili: false,
                hata: ayrilmisYanit?.hata || 'Sunucu görseli kaydetmedi.',
              });
            } catch {
              return res.status(500).json({
                basarili: false,
                hata: 'Sunucudan geçersiz yanıt alındı.',
              });
            }
          });
        }
      );

      sunucuIstegi.on('error', (istekHatasi) => {
        console.error('[Sunucu İstek Hatası]:', istekHatasi.message);
        if (!res.headersSent) {
          res.status(502).json({
            basarili: false,
            hata: 'Görsel sunucusuna güvenli bağlantı kurulamadı.',
          });
        }
      });

      form.pipe(sunucuIstegi);
    });
  } catch (genelHata: unknown) {
    console.error('[Görsel Köprü Hatası]:', genelHata);
    return res.status(500).json({ basarili: false, hata: 'Görsel yükleme sırasında hata oluştu.' });
  }
});

// Yüklenen Görselleri Güvenli Sunma Köprüsü
router.get('/uploads/*', (req, res) => {
  const altYol = (req.params as Record<string, string>)[0];
  if (!altYol || altYol.includes('..') || !GECERLI_ALT_YOL.test(altYol)) {
    return res.status(400).send('Geçersiz dosya yolu.');
  }

  const hedefGorselUrl = `https://yedek.pazarafyon.com.tr/uploads/${altYol}`;

  const istek = https.get(hedefGorselUrl, (yanit) => {
    if (res.headersSent) return;
    if (yanit.statusCode === 200) {
      res.setHeader('Content-Type', yanit.headers['content-type'] || 'image/webp');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
      yanit.pipe(res);
    } else {
      res.status(yanit.statusCode || 404).send('Görsel bulunamadı.');
    }
  });

  istek.on('error', (err) => {
    console.error('[Görsel Getirme Hatası]:', err.message);
    if (!res.headersSent) {
      res.status(502).send('Görsele ulaşılamadı.');
    }
  });
});

export default router;
