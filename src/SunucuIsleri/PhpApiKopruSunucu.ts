import { Router } from 'express';
import { phpApiAdresiAl } from '../veritabani/VeritabaniModu';

const router = Router();

const IZINLI_ISLEMLER = new Set([
  'saglik',
  'koleksiyon_getir',
  'sorgula',
  'belge_getir',
  'belge_kaydet',
  'belge_ekle',
  'belge_sil',
  'sube_stok_dus',
  'sube_stok_iade',
]);

const SADECE_OKUMA_KOLEKSIYONLAR = new Set([
  'kategoriler',
  'alt_kategoriler',
  'mutfaklar',
  'yemekler',
  'coklu_menuler',
  'gel_al_subeleri',
  'sube_stoklari',
  'kampanyalar',
  'genel_ayarlar',
  'reklam_ayarlari',
  'sozlesmeler',
  'mutfak_afisleri',
  'komisyon_ayarlari',
]);

const MUSTERI_AKIS_KOLEKSIYONLAR = new Set([
  'siparisler',
  'sube_siparisleri',
  'kacirilan_siparisler',
  'kurye_konumlari',
  'sepet_elemanlari',
  'ortak_sepetler',
  'ortak_sepet_elemanlari',
  'ortak_sepet_katilimcilari',
  'patron_bildirimleri',
  'musteri_adresleri',
  'musteri_favorileri',
  'misafir_kullanicilar',
  'kullanicilar',
  'kupon_kullanimlari',
  'hukuki_onay_loglari',
  'degerlendirmeler',
  'hakedis_hareketleri',
]);

function islemYetkiliMi(islem: string, koleksiyon: string): boolean {
  if (!IZINLI_ISLEMLER.has(islem)) return false;
  if (islem === 'saglik') return true;
  if (!koleksiyon) return false;

  if (koleksiyon === 'canli_trafik') {
    return islem === 'belge_kaydet';
  }
  if (islem === 'sube_stok_dus' || islem === 'sube_stok_iade') {
    return koleksiyon === 'sube_stoklari';
  }
  if (SADECE_OKUMA_KOLEKSIYONLAR.has(koleksiyon)) {
    return islem === 'koleksiyon_getir' || islem === 'sorgula' || islem === 'belge_getir';
  }
  return MUSTERI_AKIS_KOLEKSIYONLAR.has(koleksiyon);
}

function kullaniciHassasVeriyiTemizle(kayit: unknown): unknown {
  if (!kayit || typeof kayit !== 'object' || Array.isArray(kayit)) return kayit;
  const kopya = { ...(kayit as Record<string, unknown>) };
  delete kopya.sifre;
  delete kopya.sifre_ozeti;
  delete kopya.guvenlik_cevabi;
  return kopya;
}

function yanitHassasAlanlariTemizle(koleksiyon: string, yanit: Record<string, unknown>): Record<string, unknown> {
  if (koleksiyon !== 'kullanicilar') return yanit;
  const temiz = { ...yanit };
  if (temiz.veri) {
    temiz.veri = kullaniciHassasVeriyiTemizle(temiz.veri);
  }
  if (Array.isArray(temiz.veriler)) {
    temiz.veriler = temiz.veriler.map(kullaniciHassasVeriyiTemizle);
  }
  return temiz;
}

async function phpApiyeIlet(
  metot: 'GET' | 'POST',
  sorguParametreleri: Record<string, string>,
  govde?: unknown
): Promise<{ kod: number; veri: Record<string, unknown> }> {
  const arama = new URLSearchParams(sorguParametreleri);
  const hedefUrl = `${phpApiAdresiAl()}?${arama.toString()}`;
  const basliklar: Record<string, string> = {
    'X-Api-Key': process.env.PHP_API_GIZLI_ANAHTARI?.trim() || '5v2rJMA9-afyonevlezzetleri-5v2rJMA9',
  };
  if (metot === 'POST') {
    basliklar['Content-Type'] = 'application/json';
  }

  const yanit = await fetch(hedefUrl, {
    method: metot,
    headers: basliklar,
    body: metot === 'POST' ? JSON.stringify(govde || {}) : undefined,
    cache: 'no-store',
  });
  const json = (await yanit.json()) as Record<string, unknown>;
  return { kod: yanit.status, veri: json };
}

router.get('/veritabani', async (req, res) => {
  const islem = String(req.query.islem || '').trim();
  const koleksiyon = String(req.query.koleksiyon || '').trim();
  if (!islemYetkiliMi(islem, koleksiyon)) {
    return res.status(403).json({ durum: 'hata', mesaj: 'Bu işlem veya koleksiyon için yetki yok.' });
  }
  try {
    const parametreler: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.query)) {
      if (typeof v === 'string') parametreler[k] = v;
    }
    const { kod, veri } = await phpApiyeIlet('GET', parametreler);
    return res.status(kod).json(yanitHassasAlanlariTemizle(koleksiyon, veri));
  } catch {
    return res.status(502).json({ durum: 'hata', mesaj: 'Veritabanı köprüsüne ulaşılamadı.' });
  }
});

router.post('/veritabani', async (req, res) => {
  let govde: Record<string, unknown> = {};
  if (typeof req.body === 'string') {
    try {
      const ayrilmis = JSON.parse(req.body);
      if (ayrilmis && typeof ayrilmis === 'object' && !Array.isArray(ayrilmis)) {
        govde = ayrilmis as Record<string, unknown>;
      }
    } catch {
      return res.status(400).json({ durum: 'hata', mesaj: 'Geçersiz JSON gövdesi.' });
    }
  } else if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    govde = req.body as Record<string, unknown>;
  }

  const islem = String(req.query.islem || govde.islem || '').trim();
  const koleksiyon = String(req.query.koleksiyon || govde.koleksiyon || '').trim();
  if (!islemYetkiliMi(islem, koleksiyon)) {
    return res.status(403).json({ durum: 'hata', mesaj: 'Bu işlem veya koleksiyon için yetki yok.' });
  }
  try {
    const parametreler: Record<string, string> = { islem };
    if (koleksiyon) parametreler.koleksiyon = koleksiyon;
    const belgeId = String(req.query.belge_id || govde.belge_id || '').trim();
    if (belgeId) parametreler.belge_id = belgeId;
    const { kod, veri } = await phpApiyeIlet('POST', parametreler, govde);
    return res.status(kod).json(yanitHassasAlanlariTemizle(koleksiyon, veri));
  } catch {
    return res.status(502).json({ durum: 'hata', mesaj: 'Veritabanı köprüsüne ulaşılamadı.' });
  }
});

export default router;
