import { Router } from 'express';
import {
  kullaniciHassasAlanlariAyikla,
  sunucuKullaniciAlanlariniGuncelle,
  sunucuKullaniciKaydiniBul,
  telefonVaryantlariniUret,
} from './PhpVeritabaniKopruServisi';
import { parolaDogrula, parolaOzetle } from './KullaniciGuvenlikSunucu';

const router = Router();

router.post('/kullanici/profil-guncelle', async (req, res) => {
  const { kimlik, mevcutTelefon, adSoyad, eposta } = req.body || {};
  const temizKimlik = typeof kimlik === 'string' ? kimlik.trim() : '';
  const temizAd = typeof adSoyad === 'string' ? adSoyad.trim() : '';
  const temizEposta = typeof eposta === 'string' ? eposta.trim().toLowerCase() : '';

  if (!temizKimlik || typeof mevcutTelefon !== 'string' || !mevcutTelefon.trim()) {
    return res.status(400).json({ basarili: false, mesaj: 'Oturum doğrulama bilgileri eksik.' });
  }

  if (!temizAd || temizAd.length < 2 || temizAd.length > 120) {
    return res.status(400).json({ basarili: false, mesaj: 'Lütfen geçerli bir ad soyad giriniz.' });
  }

  if (temizEposta && (temizEposta.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(temizEposta))) {
    return res.status(400).json({ basarili: false, mesaj: 'Lütfen geçerli bir e-posta adresi giriniz.' });
  }

  try {
    const { musteri } = await sunucuKullaniciKaydiniBul(mevcutTelefon);
    const kayitKimlik = musteri ? String(musteri.id || musteri.kimlik || '') : '';
    const belgeId = telefonVaryantlariniUret(mevcutTelefon).belgeId;

    if (!musteri || (kayitKimlik !== temizKimlik && belgeId !== temizKimlik)) {
      return res.status(404).json({ basarili: false, mesaj: 'Müşteri hesabı doğrulanamadı.' });
    }

    const guncelAlanlar: Record<string, unknown> = {
      ad_soyad: temizAd,
      guncelleme_tarihi: new Date().toISOString(),
    };
    if (temizEposta) {
      guncelAlanlar.eposta = temizEposta;
    }

    const hedefId = kayitKimlik || belgeId;
    const kaydedildi = await sunucuKullaniciAlanlariniGuncelle(hedefId, guncelAlanlar);
    if (!kaydedildi) {
      return res.status(502).json({ basarili: false, mesaj: 'Profil bilgileri şu an kaydedilemedi.' });
    }

    return res.json({
      basarili: true,
      kullanici: kullaniciHassasAlanlariAyikla({
        ...musteri,
        ...guncelAlanlar,
      }),
    });
  } catch (hata) {
    console.warn('[Profil Güncelleme Hatası]:', hata);
    return res.status(500).json({ basarili: false, mesaj: 'Profil güncellenirken sunucu hatası oluştu.' });
  }
});

router.post('/kullanici/sifre-degistir', async (req, res) => {
  const { kimlik, mevcutTelefon, mevcutSifre, yeniSifre } = req.body || {};
  const temizKimlik = typeof kimlik === 'string' ? kimlik.trim() : '';
  const temizYeniSifre = typeof yeniSifre === 'string' ? yeniSifre.trim() : '';

  if (!temizKimlik || typeof mevcutTelefon !== 'string' || !mevcutTelefon.trim()) {
    return res.status(400).json({ basarili: false, mesaj: 'Oturum doğrulama bilgileri eksik.' });
  }

  if (temizYeniSifre.length < 4 || temizYeniSifre.length > 128) {
    return res.status(400).json({ basarili: false, mesaj: 'Yeni şifreniz en az 4 en fazla 128 karakter olmalıdır.' });
  }

  try {
    const { musteri } = await sunucuKullaniciKaydiniBul(mevcutTelefon);
    const kayitKimlik = musteri ? String(musteri.id || musteri.kimlik || '') : '';
    const belgeId = telefonVaryantlariniUret(mevcutTelefon).belgeId;

    if (!musteri || (kayitKimlik !== temizKimlik && belgeId !== temizKimlik)) {
      return res.status(404).json({ basarili: false, mesaj: 'Müşteri hesabı doğrulanamadı.' });
    }

    const kayitliSifre = String(musteri.sifre || musteri.sifre_ozeti || '').trim();
    if (kayitliSifre) {
      if (typeof mevcutSifre !== 'string' || !mevcutSifre.trim()) {
        return res.status(400).json({ basarili: false, mesaj: 'Lütfen mevcut şifrenizi giriniz.' });
      }
      const dogrulama = parolaDogrula(mevcutSifre.trim(), kayitliSifre);
      if (!dogrulama.gecerli) {
        return res.status(401).json({ basarili: false, mesaj: 'Mevcut şifreniz hatalı.' });
      }
    }

    const hedefId = kayitKimlik || belgeId;
    const kaydedildi = await sunucuKullaniciAlanlariniGuncelle(hedefId, {
      sifre: parolaOzetle(temizYeniSifre),
      guncelleme_tarihi: new Date().toISOString(),
    });

    if (!kaydedildi) {
      return res.status(502).json({ basarili: false, mesaj: 'Yeni şifre şu an kaydedilemedi.' });
    }

    return res.json({ basarili: true, mesaj: 'Şifreniz başarıyla güncellendi.' });
  } catch (hata) {
    console.warn('[Şifre Değiştirme Hatası]:', hata);
    return res.status(500).json({ basarili: false, mesaj: 'Şifre değiştirilirken sunucu hatası oluştu.' });
  }
});

export default router;
