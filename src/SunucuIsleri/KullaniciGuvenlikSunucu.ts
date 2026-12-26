import crypto from 'crypto';
import { Router } from 'express';
import {
  kullaniciHassasAlanlariAyikla,
  sunucuKullaniciAlanlariniGuncelle,
  sunucuKullaniciKaydiniBul,
  telefonVaryantlariniUret,
} from './PhpVeritabaniKopruServisi';
import { phpBelgeKaydet } from '../veritabani/PhpApiYazmaServisi';
import { phpKoleksiyonSorgulaGetir } from '../veritabani/PhpApiOkumaServisi';
import { phpPostIstegi } from '../veritabani/PhpApiIstekYardimcisi';
import { firebaseGoogleTokenDogrula } from './GoogleTokenDogrulayici';

const router = Router();
const SCRYPT_ONEK = 'scrypt$';
const PERSONEL_HESABI_MESAJI =
  'Bu bilgiler bir personel hesabına aittir. Sipariş vermek için lütfen müşteri kaydı oluşturun.';

export function parolaOzetle(hamMetin: string): string {
  const temiz = String(hamMetin || '').trim();
  const tuz = crypto.randomBytes(16).toString('hex');
  const ozet = crypto.scryptSync(temiz, tuz, 64).toString('hex');
  return `${SCRYPT_ONEK}${tuz}$${ozet}`;
}

export function parolaDogrula(
  girilenMetin: string,
  kayitliDeger: string
): { gecerli: boolean; yenidenOzetleGerekli: boolean; yeniOzet?: string } {
  const temizGirilen = String(girilenMetin || '').trim();
  const temizKayitli = String(kayitliDeger || '').trim();
  if (!temizGirilen || !temizKayitli) {
    return { gecerli: false, yenidenOzetleGerekli: false };
  }

  if (temizKayitli.startsWith(SCRYPT_ONEK)) {
    const parcalar = temizKayitli.split('$');
    if (parcalar.length !== 3) {
      return { gecerli: false, yenidenOzetleGerekli: false };
    }
    const [, tuz, beklenenHex] = parcalar;
    if (!tuz || !beklenenHex) {
      return { gecerli: false, yenidenOzetleGerekli: false };
    }
    const hesaplananTampon = crypto.scryptSync(temizGirilen, tuz, 64);
    const beklenenTampon = Buffer.from(beklenenHex, 'hex');
    if (hesaplananTampon.length !== beklenenTampon.length) {
      return { gecerli: false, yenidenOzetleGerekli: false };
    }
    const eslesti = crypto.timingSafeEqual(hesaplananTampon, beklenenTampon);
    return { gecerli: eslesti, yenidenOzetleGerekli: false };
  }

  const a = Buffer.from(temizGirilen, 'utf8');
  const b = Buffer.from(temizKayitli, 'utf8');
  const eslesti = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!eslesti) {
    return { gecerli: false, yenidenOzetleGerekli: false };
  }
  return {
    gecerli: true,
    yenidenOzetleGerekli: true,
    yeniOzet: parolaOzetle(temizGirilen),
  };
}

router.post('/kullanici/sifre-ozetle', (req, res) => {
  const { sifre, guvenlikCevabi } = req.body || {};
  if (sifre !== undefined && (typeof sifre !== 'string' || sifre.trim().length < 4 || sifre.trim().length > 128)) {
    return res.status(400).json({ basarili: false, hata: 'Şifre en az 4 en fazla 128 karakter olmalıdır.' });
  }
  if (guvenlikCevabi !== undefined && (typeof guvenlikCevabi !== 'string' || guvenlikCevabi.trim().length > 120)) {
    return res.status(400).json({ basarili: false, hata: 'Güvenlik cevabı geçersiz.' });
  }

  const sifreOzet = typeof sifre === 'string' && sifre.trim() ? parolaOzetle(sifre.trim()) : '';
  const guvenlikCevapOzet =
    typeof guvenlikCevabi === 'string' && guvenlikCevabi.trim()
      ? parolaOzetle(guvenlikCevabi.trim().toLowerCase())
      : '';

  return res.json({ basarili: true, sifreOzet, guvenlikCevapOzet });
});

router.post('/kullanici/sifre-dogrula', (req, res) => {
  const { girilen, kayitli, kucukHarfNormalize } = req.body || {};
  if (typeof girilen !== 'string' || typeof kayitli !== 'string') {
    return res.status(400).json({ basarili: false, gecerli: false, hata: 'Doğrulama alanları eksik.' });
  }
  const islenenGirilen = kucukHarfNormalize ? girilen.trim().toLowerCase() : girilen.trim();
  const sonuc = parolaDogrula(islenenGirilen, kayitli);
  return res.json({ basarili: true, ...sonuc });
});

router.post('/kullanici/giris', async (req, res) => {
  const { telefon, sifre } = req.body || {};
  if (typeof telefon !== 'string' || typeof sifre !== 'string' || !sifre.trim()) {
    return res.status(400).json({
      basarili: false,
      sebep: 'gecersiz_giris',
      mesaj: 'Telefon numarası ve şifre gereklidir.',
    });
  }

  try {
    const { musteri, personelVarMi } = await sunucuKullaniciKaydiniBul(telefon);
    if (musteri) {
      const kayitliSifre = String(musteri.sifre || musteri.sifre_ozeti || '').trim();
      if (!kayitliSifre) {
        return res.status(401).json({
          basarili: false,
          sebep: 'hatali_bilgi',
          mesaj: 'Giriş başarısız. Telefon numaranızı veya şifrenizi kontrol ediniz.',
        });
      }

      const dogrulama = parolaDogrula(sifre.trim(), kayitliSifre);
      if (!dogrulama.gecerli) {
        return res.status(401).json({
          basarili: false,
          sebep: 'hatali_bilgi',
          mesaj: 'Giriş başarısız. Telefon numaranızı veya şifrenizi kontrol ediniz.',
        });
      }

      const { belgeId } = telefonVaryantlariniUret(telefon);
      const kimlikId = String(musteri.id || musteri.kimlik || belgeId);
      if (dogrulama.yenidenOzetleGerekli && dogrulama.yeniOzet && kimlikId) {
        sunucuKullaniciAlanlariniGuncelle(kimlikId, { sifre: dogrulama.yeniOzet }).catch(() => {});
      }

      return res.json({
        basarili: true,
        kullanici: kullaniciHassasAlanlariAyikla(musteri),
      });
    }

    if (personelVarMi) {
      return res.status(403).json({
        basarili: false,
        sebep: 'personel_hesabi',
        mesaj: PERSONEL_HESABI_MESAJI,
      });
    }

    return res.status(401).json({
      basarili: false,
      sebep: 'hatali_bilgi',
      mesaj: 'Giriş başarısız. Telefon numaranızı veya şifrenizi kontrol ediniz.',
    });
  } catch (hata) {
    console.warn('[Sunucu Giriş Hatası]:', hata);
    return res.status(500).json({
      basarili: false,
      sebep: 'hatali_bilgi',
      mesaj: 'Giriş işlemi sırasında sunucu hatası oluştu.',
    });
  }
});

router.post('/kullanici/guvenlik-sorusu', async (req, res) => {
  const { telefon } = req.body || {};
  if (typeof telefon !== 'string' || !telefon.trim()) {
    return res.status(400).json({ durum: 'bulunamadi', mesaj: 'Lütfen geçerli bir cep telefonu numarası giriniz.' });
  }

  try {
    const { musteri, personelVarMi } = await sunucuKullaniciKaydiniBul(telefon);
    if (musteri) {
      if (typeof musteri.guvenlik_sorusu === 'string' && musteri.guvenlik_sorusu.trim()) {
        const { belgeId } = telefonVaryantlariniUret(telefon);
        return res.json({
          durum: 'bulundu',
          kimlik: String(musteri.id || musteri.kimlik || belgeId),
          soru: musteri.guvenlik_sorusu.trim(),
        });
      }
      return res.json({
        durum: 'bulunamadi',
        mesaj: 'Bu müşteri hesabında kayıtlı bir güvenlik sorusu bulunamadı.',
      });
    }

    if (personelVarMi) {
      return res.json({ durum: 'personel_hesabi', mesaj: PERSONEL_HESABI_MESAJI });
    }
  } catch (hata) {
    console.warn('[Sunucu Güvenlik Sorusu Hatası]:', hata);
  }

  return res.json({
    durum: 'bulunamadi',
    mesaj: 'Bu telefon numarasına ait aktif bir müşteri hesabı veya güvenlik sorusu bulunamadı.',
  });
});

router.post('/kullanici/sifre-sifirla', async (req, res) => {
  const { telefon, cevap, yeniSifre } = req.body || {};
  if (
    typeof telefon !== 'string' ||
    typeof cevap !== 'string' ||
    typeof yeniSifre !== 'string' ||
    !cevap.trim() ||
    yeniSifre.trim().length < 4 ||
    yeniSifre.trim().length > 128
  ) {
    return res.status(400).json({ basarili: false });
  }

  try {
    const { musteri } = await sunucuKullaniciKaydiniBul(telefon);
    if (!musteri || typeof musteri.guvenlik_cevabi !== 'string' || !musteri.guvenlik_cevabi.trim()) {
      return res.status(401).json({ basarili: false });
    }

    const girilenCevap = cevap.trim().toLowerCase();
    const kontrol = parolaDogrula(girilenCevap, musteri.guvenlik_cevabi.trim());
    if (!kontrol.gecerli) {
      return res.status(401).json({ basarili: false });
    }

    const { belgeId } = telefonVaryantlariniUret(telefon);
    const kimlikId = String(musteri.id || musteri.kimlik || belgeId);
    const guncelleme: Record<string, unknown> = {
      sifre: parolaOzetle(yeniSifre.trim()),
    };
    if (kontrol.yenidenOzetleGerekli) {
      guncelleme.guvenlik_cevabi = parolaOzetle(girilenCevap);
    }

    const basarili = await sunucuKullaniciAlanlariniGuncelle(kimlikId, guncelleme);
    return res.json({ basarili });
  } catch (hata) {
    console.warn('[Sunucu Şifre Sıfırlama Hatası]:', hata);
    return res.status(500).json({ basarili: false });
  }
});

const SIFIRLAMA_KOD_DAKIKA = 15;
const SIFIRLAMA_TEKRAR_BEKLEME_MS = 60 * 1000;
const SIFIRLAMA_MAKS_DENEME = 5;

router.post('/kullanici/sifre-sifirlama-eposta', async (req, res) => {
  const { eposta } = req.body || {};
  const temizEposta = typeof eposta === 'string' ? eposta.trim().toLowerCase() : '';
  if (!temizEposta || temizEposta.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(temizEposta)) {
    return res.status(400).json({
      basarili: false,
      mesaj: 'Lütfen geçerli bir e-posta adresi giriniz.',
    });
  }

  const genelBasariMesaji =
    'Eğer bu e-posta adresine kayıtlı bir müşteri hesabı varsa 6 haneli şifre sıfırlama kodu gönderilmiştir.';

  try {
    const kayitlar = await phpKoleksiyonSorgulaGetir<Record<string, unknown>>(
      'kullanicilar',
      'eposta',
      temizEposta,
      10
    );
    const musteri = kayitlar.find((k) => k.rol === 'musteri');
    if (!musteri) {
      return res.json({ basarili: true, mesaj: genelBasariMesaji });
    }

    const sonGonderimMs = Date.parse(String(musteri.sifre_sifirlama_son_gonderim || ''));
    if (Number.isFinite(sonGonderimMs) && Date.now() - sonGonderimMs < SIFIRLAMA_TEKRAR_BEKLEME_MS) {
      return res.json({ basarili: true, mesaj: genelBasariMesaji });
    }

    const adSoyad = typeof musteri.ad_soyad === 'string' ? musteri.ad_soyad : 'Değerli Müşterimiz';
    const kullaniciId = String(musteri.id || musteri.kimlik || '');
    const telefon = typeof musteri.telefon === 'string' ? musteri.telefon : '';
    if (!kullaniciId) {
      return res.json({ basarili: true, mesaj: genelBasariMesaji });
    }

    const kod = String(crypto.randomInt(100000, 1000000));
    const simdiMs = Date.now();
    const kodKaydedildi = await sunucuKullaniciAlanlariniGuncelle(kullaniciId, {
      sifre_sifirlama_kodu_ozet: parolaOzetle(kod),
      sifre_sifirlama_son_kullanma: new Date(simdiMs + SIFIRLAMA_KOD_DAKIKA * 60 * 1000).toISOString(),
      sifre_sifirlama_deneme: 0,
      sifre_sifirlama_son_gonderim: new Date(simdiMs).toISOString(),
    });

    if (!kodKaydedildi) {
      return res.status(502).json({
        basarili: false,
        mesaj: 'Doğrulama kodu şu an oluşturulamadı. Lütfen birkaç saniye sonra tekrar deneyiniz.',
      });
    }

    const yanit = await phpPostIstegi('eposta_gonder', {
      sablon: 'sifre_sifirlama',
      alici_eposta: temizEposta,
      hedef_id: kullaniciId,
      telefon,
      alici_adi: adSoyad,
      veri: {
        ad_soyad: adSoyad,
        kod,
        gecerlilik_dakika: SIFIRLAMA_KOD_DAKIKA,
        eposta: temizEposta,
        kullanici_id: kullaniciId,
      },
    });

    if (yanit.durum !== 'basarili') {
      await sunucuKullaniciAlanlariniGuncelle(kullaniciId, {
        sifre_sifirlama_kodu_ozet: '',
        sifre_sifirlama_son_kullanma: '',
        sifre_sifirlama_deneme: 0,
      }).catch(() => {});
      console.warn('[Sunucu Şifre Sıfırlama E-posta Uyarısı]:', yanit.mesaj);
      return res.status(502).json({
        basarili: false,
        mesaj: yanit.mesaj || 'Şifre sıfırlama e-postası şu an gönderilemiyor. Lütfen daha sonra tekrar deneyiniz.',
      });
    }

    return res.json({ basarili: true, mesaj: genelBasariMesaji });
  } catch (hata) {
    console.warn('[Sunucu Şifre Sıfırlama E-posta Hatası]:', hata);
    return res.status(502).json({
      basarili: false,
      mesaj: 'E-posta sunucusuna bağlanılamadı. Lütfen birkaç saniye sonra tekrar deneyiniz.',
    });
  }
});

router.post('/kullanici/sifre-sifirlama-kod-dogrula', async (req, res) => {
  const { eposta, kod, yeniSifre } = req.body || {};
  const temizEposta = typeof eposta === 'string' ? eposta.trim().toLowerCase() : '';
  const temizKod = typeof kod === 'string' ? kod.replace(/\D/g, '').trim() : '';
  const temizSifre = typeof yeniSifre === 'string' ? yeniSifre.trim() : '';

  if (!temizEposta || temizEposta.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(temizEposta)) {
    return res.status(400).json({ basarili: false, mesaj: 'Lütfen geçerli bir e-posta adresi giriniz.' });
  }
  if (!/^\d{6}$/.test(temizKod)) {
    return res.status(400).json({ basarili: false, mesaj: 'Lütfen e-postanıza gelen 6 haneli kodu giriniz.' });
  }
  if (temizSifre.length < 4 || temizSifre.length > 128) {
    return res.status(400).json({ basarili: false, mesaj: 'Yeni şifreniz en az 4 en fazla 128 karakter olmalıdır.' });
  }

  try {
    const kayitlar = await phpKoleksiyonSorgulaGetir<Record<string, unknown>>(
      'kullanicilar',
      'eposta',
      temizEposta,
      10
    );
    const musteri = kayitlar.find((k) => k.rol === 'musteri');
    const kullaniciId = musteri ? String(musteri.id || musteri.kimlik || '') : '';
    const kayitliOzet = musteri ? String(musteri.sifre_sifirlama_kodu_ozet || '').trim() : '';
    const sonKullanmaMs = musteri ? Date.parse(String(musteri.sifre_sifirlama_son_kullanma || '')) : NaN;
    const denemeSayisi = musteri ? Math.max(0, Number(musteri.sifre_sifirlama_deneme || 0)) : 0;

    if (!musteri || !kullaniciId || !kayitliOzet || !Number.isFinite(sonKullanmaMs)) {
      return res.status(400).json({ basarili: false, mesaj: 'Doğrulama kodu geçersiz veya süresi dolmuş.' });
    }

    if (Date.now() > sonKullanmaMs || denemeSayisi >= SIFIRLAMA_MAKS_DENEME) {
      await sunucuKullaniciAlanlariniGuncelle(kullaniciId, {
        sifre_sifirlama_kodu_ozet: '',
        sifre_sifirlama_son_kullanma: '',
        sifre_sifirlama_deneme: 0,
      }).catch(() => {});
      return res.status(400).json({
        basarili: false,
        mesaj: 'Doğrulama kodunun süresi dolmuş veya deneme limiti aşılmış. Lütfen yeni kod isteyiniz.',
      });
    }

    const kontrol = parolaDogrula(temizKod, kayitliOzet);
    if (!kontrol.gecerli) {
      const yeniDeneme = denemeSayisi + 1;
      await sunucuKullaniciAlanlariniGuncelle(
        kullaniciId,
        yeniDeneme >= SIFIRLAMA_MAKS_DENEME
          ? {
              sifre_sifirlama_kodu_ozet: '',
              sifre_sifirlama_son_kullanma: '',
              sifre_sifirlama_deneme: 0,
            }
          : { sifre_sifirlama_deneme: yeniDeneme }
      ).catch(() => {});
      return res.status(401).json({
        basarili: false,
        mesaj:
          yeniDeneme >= SIFIRLAMA_MAKS_DENEME
            ? 'Çok fazla hatalı deneme yapıldı. Lütfen yeni bir doğrulama kodu isteyiniz.'
            : 'Doğrulama kodu hatalı. Lütfen kontrol edip tekrar deneyiniz.',
      });
    }

    const guncellendi = await sunucuKullaniciAlanlariniGuncelle(kullaniciId, {
      sifre: parolaOzetle(temizSifre),
      sifre_sifirlama_kodu_ozet: '',
      sifre_sifirlama_son_kullanma: '',
      sifre_sifirlama_deneme: 0,
      sifre_sifirlama_son_gonderim: '',
    });

    if (!guncellendi) {
      return res.status(502).json({
        basarili: false,
        mesaj: 'Yeni şifre kaydedilemedi. Lütfen birkaç saniye sonra tekrar deneyiniz.',
      });
    }

    return res.json({
      basarili: true,
      telefon: typeof musteri.telefon === 'string' ? musteri.telefon : '',
    });
  } catch (hata) {
    console.warn('[Sunucu Şifre Sıfırlama Kod Doğrulama Hatası]:', hata);
    return res.status(500).json({
      basarili: false,
      mesaj: 'Şifre yenileme sırasında bir hata oluştu. Lütfen tekrar deneyiniz.',
    });
  }
});

router.post('/kullanici/kayit', async (req, res) => {
  const {
    ad_soyad,
    telefon,
    eposta,
    sifre,
    guvenlik_sorusu,
    guvenlik_cevabi,
    firebase_uid,
    google_id_token,
  } = req.body || {};

  const temizAd = typeof ad_soyad === 'string' ? ad_soyad.trim() : '';
  if (!temizAd || temizAd.length > 120) {
    return res.status(400).json({
      basarili: false,
      sebep: 'gecersiz_bilgi',
      mesaj: 'Lütfen geçerli bir ad soyad giriniz.',
    });
  }

  const { standart, belgeId } = telefonVaryantlariniUret(typeof telefon === 'string' ? telefon : '');
  if (!/^05\d{9}$/.test(standart) || !belgeId) {
    return res.status(400).json({
      basarili: false,
      sebep: 'gecersiz_bilgi',
      mesaj: 'Lütfen 11 haneli geçerli bir cep telefonu numarası giriniz (05XX XXX XX XX).',
    });
  }

  let temizEposta = typeof eposta === 'string' ? eposta.trim().toLowerCase() : '';
  let dogrulanmisUid = '';

  if (typeof google_id_token === 'string' && google_id_token.trim()) {
    const googleKullanici = await firebaseGoogleTokenDogrula(google_id_token.trim());
    if (!googleKullanici) {
      return res.status(401).json({
        basarili: false,
        sebep: 'gecersiz_google_oturumu',
        mesaj: 'Google oturumu doğrulanamadı. Lütfen Google ile tekrar giriş yapınız.',
      });
    }
    dogrulanmisUid = googleKullanici.uid;
    temizEposta = googleKullanici.eposta;
  } else if (typeof firebase_uid === 'string' && firebase_uid.trim()) {
    return res.status(401).json({
      basarili: false,
      sebep: 'gecersiz_google_oturumu',
      mesaj: 'Google doğrulama bilgisi eksik. Lütfen Google ile tekrar giriş yapınız.',
    });
  }

  if (!temizEposta || temizEposta.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(temizEposta)) {
    return res.status(400).json({
      basarili: false,
      sebep: 'gecersiz_bilgi',
      mesaj: 'Lütfen geçerli bir e-posta adresi giriniz.',
    });
  }

  let sifreOzet = '';
  if (typeof sifre === 'string' && sifre.trim()) {
    if (sifre.trim().length < 4 || sifre.trim().length > 128) {
      return res.status(400).json({
        basarili: false,
        sebep: 'gecersiz_bilgi',
        mesaj: 'Şifreniz en az 4 en fazla 128 karakter olmalıdır.',
      });
    }
    sifreOzet = parolaOzetle(sifre.trim());
  } else if (!dogrulanmisUid) {
    return res.status(400).json({
      basarili: false,
      sebep: 'gecersiz_bilgi',
      mesaj: 'Kayıt için şifre veya Google doğrulaması gereklidir.',
    });
  }

  const temizSoru = typeof guvenlik_sorusu === 'string' ? guvenlik_sorusu.trim().slice(0, 160) : '';
  const temizCevap = typeof guvenlik_cevabi === 'string' ? guvenlik_cevabi.trim().slice(0, 120) : '';
  const guvenlikCevapOzet = temizCevap ? parolaOzetle(temizCevap.toLowerCase()) : '';

  try {
    const { musteri } = await sunucuKullaniciKaydiniBul(standart);
    if (musteri) {
      return res.status(409).json({
        basarili: false,
        sebep: 'telefon_kayitli',
        mesaj: 'Bu telefon numarasına ait bir müşteri hesabı zaten kayıtlı.',
      });
    }

    const kullaniciKaydi: Record<string, unknown> = {
      id: belgeId,
      kimlik: belgeId,
      firebase_uid: dogrulanmisUid,
      ad_soyad: temizAd,
      telefon: standart,
      eposta: temizEposta,
      sifre: sifreOzet,
      rol: 'musteri',
      isletme_adi: '',
      arac_tipi: '',
      ilce: 'Merkez',
      guvenlik_sorusu: temizSoru,
      guvenlik_cevabi: guvenlikCevapOzet,
      onayli_mi: true,
      onay_durumu: 'onaylandi',
      askida_mi: false,
      olusturma_tarihi: new Date().toISOString(),
    };

    const yazildi = await phpBelgeKaydet('kullanicilar', belgeId, kullaniciKaydi);
    if (!yazildi) {
      console.warn('[Sunucu Kayıt Hatası]: phpBelgeKaydet kullanicilar başarısız (PHP_API_GIZLI_ANAHTARI kontrol edilmeli).');
      return res.status(502).json({
        basarili: false,
        sebep: 'sunucu_hatasi',
        mesaj: 'Kayıt sunucusuna şu an yazılamıyor. Lütfen kısa süre sonra tekrar deneyiniz.',
      });
    }

    return res.status(201).json({
      basarili: true,
      kullanici: kullaniciHassasAlanlariAyikla(kullaniciKaydi),
    });
  } catch (hata) {
    console.warn('[Sunucu Kullanıcı Kayıt Hatası]:', hata);
    return res.status(500).json({
      basarili: false,
      sebep: 'sunucu_hatasi',
      mesaj: 'Kayıt işlemi sırasında sunucu hatası oluştu.',
    });
  }
});

export default router;
