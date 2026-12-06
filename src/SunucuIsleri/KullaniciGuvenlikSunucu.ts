import crypto from 'crypto';
import { Router } from 'express';

const router = Router();
const SCRYPT_ONEK = 'scrypt$';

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

  // Eski düz metin kayıtlar için zamanlamaya karşı güvenli eşitlik ve otomatik scrypt göçü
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

export default router;
