import { Router } from 'express';
import {
  paytrAnahtarlariniOku,
  paytrOidUret,
  istemciIpAl,
  uygulamaUrlAl,
  paytrCallbackDogrula,
} from './PaytrYardimciServisi';
import { paytrGetTokenCagir } from './PaytrApiIstekServisi';
import {
  paytrOturumuOlustur,
  paytrOturumDurumGuncelle,
  paytrOturumDurumAl,
} from './PaytrDurumDeposu';
import { paytrIadeIslemiYap } from './PaytrIadeServisi';
import {
  sunucuSepetVeFiyatDogrula,
  sunucuIadeYetkisiDogrula,
} from './SiparisDogrulamaSunucuServisi';

const router = Router();
const GECERLI_OID_DESENI = /^[a-zA-Z0-9_-]{3,80}$/;

router.post('/paytr/token', async (req, res) => {
  const {
    tutar,
    sepet = [],
    musteri = {},
    ayarlar = {},
    teslimatTipi,
    teslimatUcreti,
    kuponKodu,
    kuponIndirimTutari,
  } = req.body || {};

  const dogrulama = await sunucuSepetVeFiyatDogrula({
    tutar: Number(tutar || 0),
    sepet,
    teslimatTipi: typeof teslimatTipi === 'string' ? teslimatTipi : undefined,
    teslimatUcreti: Number(teslimatUcreti || 0),
    kuponKodu: typeof kuponKodu === 'string' ? kuponKodu : undefined,
    kuponIndirimTutari: Number(kuponIndirimTutari || 0),
    musteriTelefon: typeof musteri?.telefon === 'string' ? musteri.telefon : undefined,
  });

  if (!dogrulama.gecerli || dogrulama.dogrulanmisTutarKurus <= 0) {
    return res.status(400).json({
      basarili: false,
      hata: dogrulama.hata || 'Geçerli bir ödeme tutarı gereklidir.',
    });
  }

  const tutarKurus = dogrulama.dogrulanmisTutarKurus;
  const merchantOid = paytrOidUret();
  const { hazirMi } = paytrAnahtarlariniOku();
  const demoSimulasyonAktif = Boolean(ayarlar?.demoSimulasyonAktif ?? true);

  if (!hazirMi) {
    if (!demoSimulasyonAktif) {
      return res.status(400).json({ basarili: false, hata: 'PayTR sunucu anahtarları tanımlı değil.' });
    }
    await paytrOturumuOlustur(merchantOid, tutarKurus, true);
    return res.json({ basarili: true, demoMod: true, merchantOid, tutarKurus });
  }

  const temizTelefon = String(musteri.telefon || '').trim();
  if (!temizTelefon) {
    return res.status(400).json({ basarili: false, hata: 'Ödeme işlemi için geçerli bir müşteri telefon numarası gereklidir.' });
  }

  try {
    const appUrl = uygulamaUrlAl(req);
    const sonuc = await paytrGetTokenCagir({
      merchantOid,
      userIp: istemciIpAl(req),
      email: String(musteri.eposta || 'bilgi@afyonevlezzetleri.com.tr'),
      tutarKurus,
      adSoyad: String(musteri.adSoyad || 'Misafir Müşteri'),
      adres: String(musteri.adres || 'Afyonkarahisar'),
      telefon: temizTelefon,
      sepet,
      testModu: Boolean(ayarlar?.testModu ?? true),
      taksitAktif: Boolean(ayarlar?.taksitAktif ?? false),
      maksimumTaksit: Number(ayarlar?.maksimumTaksit || 0),
      basariliUrl: `${appUrl}/?paytr=basarili&oid=${merchantOid}`,
      hataliUrl: `${appUrl}/?paytr=hata&oid=${merchantOid}`,
    });
    if (sonuc.status === 'success' && sonuc.token) {
      await paytrOturumuOlustur(merchantOid, tutarKurus, false);
      return res.json({
        basarili: true,
        demoMod: false,
        merchantOid,
        token: sonuc.token,
        iframeUrl: `https://www.paytr.com/odeme/guvenli/${sonuc.token}`,
      });
    }
    return res.status(400).json({ basarili: false, hata: sonuc.reason || 'PayTR iFrame oturumu başlatılamadı.' });
  } catch (err: unknown) {
    return res.status(500).json({ basarili: false, hata: err instanceof Error ? err.message : 'Sunucu ödeme hatası.' });
  }
});

router.post('/paytr/callback', async (req, res) => {
  const { merchant_oid, status, total_amount, hash, failed_reason_msg } = req.body || {};
  if (!merchant_oid || !status || !total_amount || !hash) {
    return res.status(400).send('MISSING_FIELDS');
  }
  const temizOid = String(merchant_oid).trim();
  if (!GECERLI_OID_DESENI.test(temizOid)) {
    return res.status(400).send('INVALID_OID');
  }
  if (!paytrCallbackDogrula(temizOid, String(status), String(total_amount), String(hash))) {
    return res.status(400).send('BAD_HASH');
  }
  const yeniDurum = status === 'success' ? 'odendi' : 'hata';
  await paytrOturumDurumGuncelle(temizOid, yeniDurum, failed_reason_msg ? String(failed_reason_msg) : undefined);
  return res.type('text/plain').send('OK');
});

router.post('/paytr/demo-sonuc', async (req, res) => {
  const { hazirMi } = paytrAnahtarlariniOku();
  if (hazirMi) {
    return res.status(403).json({
      basarili: false,
      hata: 'Canlı PayTR anahtarları aktifken demo ödeme onaylanamaz.',
    });
  }

  const { merchantOid, sonuc, hataMesaji } = req.body || {};
  const temizOid = typeof merchantOid === 'string' ? merchantOid.trim() : '';
  if (!GECERLI_OID_DESENI.test(temizOid) || (sonuc !== 'odendi' && sonuc !== 'hata')) {
    return res.status(400).json({ basarili: false, hata: 'Geçersiz demo ödeme sonucu.' });
  }

  const mevcutKayit = await paytrOturumDurumAl(temizOid);
  if (!mevcutKayit || !mevcutKayit.demoMod || mevcutKayit.durum !== 'bekliyor') {
    return res.status(403).json({
      basarili: false,
      hata: 'Bu ödeme oturumu demo doğrulaması için uygun değil.',
    });
  }

  const kayit = await paytrOturumDurumGuncelle(temizOid, sonuc, hataMesaji ? String(hataMesaji) : undefined);
  return res.json({ basarili: true, kayit });
});

router.get('/paytr/durum/:merchantOid', async (req, res) => {
  const temizOid = String(req.params.merchantOid || '').trim();
  if (!GECERLI_OID_DESENI.test(temizOid)) {
    return res.status(400).json({ basarili: false, durum: 'hata', hata: 'Geçersiz ödeme kodu.' });
  }
  const kayit = await paytrOturumDurumAl(temizOid);
  if (!kayit) {
    return res.status(404).json({ basarili: false, durum: 'bekliyor', hata: 'Ödeme oturumu bulunamadı.' });
  }
  return res.json({
    basarili: true,
    durum: kayit.durum,
    paytrOid: kayit.merchantOid,
    demoMod: kayit.demoMod,
    hataMesaji: kayit.hataMesaji,
    iadeDurumu: kayit.iadeDurumu,
    iadeReferans: kayit.iadeReferans,
    iadeMesaji: kayit.iadeMesaji,
  });
});

router.post('/paytr/iade', async (req, res) => {
  const { merchantOid, tutar, referansNo, siparisId, musteriId, musteriTelefon } = req.body || {};
  const temizOid = typeof merchantOid === 'string' ? merchantOid.trim() : '';
  const sayisalTutar = Number(tutar || 0);
  if (!GECERLI_OID_DESENI.test(temizOid) || !Number.isFinite(sayisalTutar) || sayisalTutar <= 0) {
    return res.status(400).json({ basarili: false, iadeDurumu: 'hata', mesaj: 'Geçerli sipariş ödeme kodu ve tutar gereklidir.' });
  }

  const yetki = await sunucuIadeYetkisiDogrula({
    merchantOid: temizOid,
    siparisId: typeof siparisId === 'string' ? siparisId.trim() : undefined,
    musteriId: typeof musteriId === 'string' ? musteriId.trim() : undefined,
    musteriTelefon: typeof musteriTelefon === 'string' ? musteriTelefon.trim() : undefined,
    authBasligi: req.headers.authorization,
  });

  if (!yetki.yetkiliMi) {
    return res.status(403).json({
      basarili: false,
      iadeDurumu: 'hata',
      mesaj: yetki.hata || 'Bu işlem için iade yetkisi bulunmuyor.',
    });
  }

  const sonuc = await paytrIadeIslemiYap(temizOid, sayisalTutar, typeof referansNo === 'string' ? referansNo : undefined);
  return res.status(sonuc.basarili ? 200 : 400).json(sonuc);
});

export default router;
