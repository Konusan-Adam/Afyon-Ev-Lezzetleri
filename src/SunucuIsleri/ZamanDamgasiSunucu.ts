import crypto from 'crypto';
import { Router } from 'express';
import { istemciIpAl } from './PaytrYardimciServisi';
import { hukukiKayitDamgala, sunucuImzasiUret } from './ZamanDamgasiServisi';
import { phpPostIstegi } from '../veritabani/PhpApiIstekYardimcisi';

const router = Router();
const GECERLI_KIMLIK_DESENI = /^[a-zA-Z0-9_-]{3,128}$/;

function metinSinirla(deger: unknown, maks: number): string {
  return typeof deger === 'string' ? deger.trim().slice(0, maks) : '';
}

function duzNesneMi(deger: unknown): deger is Record<string, unknown> {
  return Boolean(deger) && typeof deger === 'object' && !Array.isArray(deger);
}

router.post('/zaman-damgasi/damgala', async (req, res) => {
  try {
    const { olayTuru, cihazBilgisi, veri, kaydet } = req.body || {};
    if (!olayTuru || typeof olayTuru !== 'string') {
      return res.status(400).json({ basarili: false, hata: 'Geçerli bir olayTuru alanı zorunludur.' });
    }

    const gercekIp = istemciIpAl(req);
    const cihaz = typeof cihazBilgisi === 'string'
      ? cihazBilgisi.slice(0, 180)
      : String(req.headers['user-agent'] || '').slice(0, 180);
    const temizOlayTuru = olayTuru.trim().slice(0, 50);
    const guvenliVeri = duzNesneMi(veri) ? veri : {};

    const sonuc = await hukukiKayitDamgala({
      olayTuru: temizOlayTuru,
      ipAdresi: gercekIp,
      cihazBilgisi: cihaz,
      veri: guvenliVeri,
    });

    let veritabaninaKaydedildi = false;
    if (kaydet === true) {
      const hamKimlik = metinSinirla(guvenliVeri.kimlik, 128);
      const kimlik = GECERLI_KIMLIK_DESENI.test(hamKimlik)
        ? hamKimlik
        : `log_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

      const sozlesmeTuru = metinSinirla(guvenliVeri.sozlesmeTuru, 100);
      const sozlesmeVersiyonu = metinSinirla(guvenliVeri.sozlesmeVersiyonu, 30) || '1.0.0';
      if (sozlesmeTuru) {
        const belgeVerisi: Record<string, unknown> = {
          kimlik,
          sozlesmeTuru,
          sozlesmeVersiyonu,
          kullaniciKimlik: metinSinirla(guvenliVeri.kullaniciKimlik, 128),
          kullaniciTelefon: metinSinirla(guvenliVeri.kullaniciTelefon, 40),
          kullaniciAdSoyad: metinSinirla(guvenliVeri.kullaniciAdSoyad, 150),
          islemTuru: temizOlayTuru,
          tarihSaat: sonuc.sunucuYerelTr.slice(0, 64),
          sunucuUtc: sonuc.sunucuUtc.slice(0, 64),
          ipAdresi: sonuc.ipAdresi.slice(0, 100),
          cihazBilgisi: cihaz.slice(0, 250),
          onaylandiMi: guvenliVeri.onaylandiMi !== false,
          ozetHash: sonuc.ozetHash.slice(0, 128),
          sozlesmeMetinHash: metinSinirla(guvenliVeri.sozlesmeMetinHash, 128),
          tsaSaglayici: sonuc.tsaSaglayici.slice(0, 120),
          tsaTokenBase64: sonuc.tsaTokenBase64.slice(0, 20000),
          damgaDurumu: sonuc.damgaDurumu.slice(0, 30),
          sunucuImzasi: sonuc.sunucuImzasi.slice(0, 128),
          ilgiliKayitId: metinSinirla(guvenliVeri.ilgiliKayitId, 128),
          sunucuKayitZamani: sonuc.sunucuUtc,
        };
        if (duzNesneMi(guvenliVeri.ekDetay)) {
          belgeVerisi.ekDetay = guvenliVeri.ekDetay;
        }
        try {
          const kayitYaniti = await phpPostIstegi(
            'belge_kaydet',
            {
              koleksiyon: 'hukuki_onay_loglari',
              belge_id: kimlik,
              veri: belgeVerisi,
              merge: true,
            },
            { zamanAsimiMs: 3500 }
          );
          veritabaninaKaydedildi = kayitYaniti.durum === 'basarili';
          if (!veritabaninaKaydedildi) {
            console.warn(
              `[Zaman Damgası]: hukuki_onay_loglari kaydı reddedildi (${kayitYaniti.mesaj || 'bilinmeyen hata'}).`
            );
          }
        } catch (kayitHatasi: unknown) {
          const hataMesaji =
            kayitHatasi instanceof Error ? kayitHatasi.message : 'bağlantı hatası';
          console.warn(
            `[Zaman Damgası]: hukuki_onay_loglari sunucusuna şu an ulaşılamadı (${hataMesaji}).`
          );
        }
      }
    }

    return res.json({
      basarili: true,
      ...sonuc,
      veritabaninaKaydedildi,
    });
  } catch (hata: unknown) {
    return res.status(500).json({
      basarili: false,
      hata: hata instanceof Error ? hata.message : 'Zaman damgası oluşturulamadı.',
    });
  }
});

router.post('/zaman-damgasi/dogrula', (req, res) => {
  const { ozetHash, sunucuUtc, ipAdresi, sunucuImzasi } = req.body || {};
  if (!ozetHash || !sunucuUtc || !ipAdresi || !sunucuImzasi) {
    return res.status(400).json({ basarili: false, gecerli: false, hata: 'Doğrulama alanları eksik.' });
  }
  const beklenenImza = sunucuImzasiUret(String(ozetHash), String(sunucuUtc), String(ipAdresi));
  return res.json({
    basarili: true,
    gecerli: beklenenImza === String(sunucuImzasi),
  });
});

export default router;
