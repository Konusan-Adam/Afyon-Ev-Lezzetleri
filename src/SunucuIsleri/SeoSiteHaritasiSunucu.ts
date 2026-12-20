import { Router } from 'express';
import { phpKoleksiyonGetir } from '../veritabani/PhpApiOkumaServisi';
import { turkceSlugOlustur } from '../GirisKapisi/AdresUretici';

const seoSiteHaritasiRouter = Router();

const SITE_TABAN = 'https://afyonevlezzetleri.com.tr';

function xmlKacis(deger: string): string {
  return String(deger || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function kisaEk(id?: string): string {
  const t = turkceSlugOlustur(id || '').replace(/-/g, '');
  return t.slice(-4);
}

seoSiteHaritasiRouter.get('/sitemap.xml', async (_req, res) => {
  const adresler: Array<{ loc: string; changefreq: string; priority: string }> = [
    { loc: `${SITE_TABAN}/`, changefreq: 'daily', priority: '1.0' },
    { loc: `${SITE_TABAN}/gizlilik-politikasi/`, changefreq: 'monthly', priority: '0.3' },
    { loc: `${SITE_TABAN}/kullanim-kosullari/`, changefreq: 'monthly', priority: '0.3' },
  ];

  const eklenenYollar = new Set<string>(adresler.map((a) => a.loc));
  const ekle = (yol: string, changefreq: string, priority: string) => {
    const tam = `${SITE_TABAN}${yol}`;
    if (!eklenenYollar.has(tam)) {
      eklenenYollar.add(tam);
      adresler.push({ loc: tam, changefreq, priority });
    }
  };

  try {
    const [kategoriler, mutfaklar, yemekler, subeler] = await Promise.all([
      phpKoleksiyonGetir<Record<string, unknown>>('kategoriler', 100).catch(() => []),
      phpKoleksiyonGetir<Record<string, unknown>>('mutfaklar', 300).catch(() => []),
      phpKoleksiyonGetir<Record<string, unknown>>('yemekler', 500).catch(() => []),
      phpKoleksiyonGetir<Record<string, unknown>>('gel_al_subeleri', 100).catch(() => []),
    ]);

    for (const k of kategoriler) {
      const slug = turkceSlugOlustur(String(k.slug || k.ad || ''));
      if (slug && slug !== 'tumu' && slug !== 'hepsi') {
        ekle(`/kategori/${slug}`, 'daily', '0.8');
      }
    }

    const mutfakSlugSayac = new Map<string, number>();
    const aktifMutfaklar = mutfaklar.filter(
      (m) => m.askida_mi !== true && m.onayli_mi !== false && m.onay_durumu !== 'reddedildi'
    );
    for (const m of aktifMutfaklar) {
      const s = turkceSlugOlustur(String(m.slug || m.mutfak_adi || m.ad || ''));
      if (s) mutfakSlugSayac.set(s, (mutfakSlugSayac.get(s) || 0) + 1);
    }
    for (const m of aktifMutfaklar) {
      const temel = turkceSlugOlustur(String(m.slug || m.mutfak_adi || m.ad || m.id || ''));
      if (!temel) continue;
      const slug =
        !m.slug && (mutfakSlugSayac.get(temel) || 0) > 1
          ? `${temel}-${kisaEk(String(m.id || ''))}`
          : temel;
      ekle(`/mutfak/${slug}`, 'daily', '0.85');
    }

    const yemekSlugSayac = new Map<string, number>();
    const aktifYemekler = yemekler.filter(
      (y) =>
        y.stokta_var_mi !== false &&
        y.tukendi_mi !== true &&
        y.onayli_mi !== false &&
        y.onay_durumu !== 'beklemede' &&
        y.onay_durumu !== 'reddedildi'
    );
    for (const y of aktifYemekler) {
      const s = turkceSlugOlustur(String(y.slug || y.baslik || ''));
      if (s) yemekSlugSayac.set(s, (yemekSlugSayac.get(s) || 0) + 1);
    }
    for (const y of aktifYemekler) {
      const temel = turkceSlugOlustur(String(y.slug || y.baslik || y.id || ''));
      if (!temel) continue;
      const slug =
        !y.slug && (yemekSlugSayac.get(temel) || 0) > 1
          ? `${temel}-${kisaEk(String(y.id || ''))}`
          : temel;
      ekle(`/yemek/${slug}`, 'daily', '0.9');
    }

    for (const s of subeler) {
      if (s.acik_mi === false) continue;
      const slug = turkceSlugOlustur(String(s.slug || s.ad || s.id || ''));
      if (slug) ekle(`/sube/${slug}`, 'weekly', '0.75');
    }
  } catch {
    // Bağlantı yoksa statik çekirdek adreslerle geçerli XML üretilir
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...adresler.map(
      (a) =>
        `  <url>\n    <loc>${xmlKacis(a.loc)}</loc>\n    <changefreq>${a.changefreq}</changefreq>\n    <priority>${a.priority}</priority>\n  </url>`
    ),
    '</urlset>',
  ].join('\n');

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=1800');
  res.status(200).send(xml);
});

export default seoSiteHaritasiRouter;
