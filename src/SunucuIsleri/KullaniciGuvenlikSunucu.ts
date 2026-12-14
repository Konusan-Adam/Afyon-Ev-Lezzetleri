import crypto from 'crypto';
import { Router } from 'express';
import {
  kullaniciHassasAlanlariAyikla,
  sunucuKullaniciAlanlariniGuncelle,
  sunucuKullaniciKaydiniBul,
  telefonVaryantlariniUret,
} from './PhpVeritabaniKopruServisi';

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

export default router;
