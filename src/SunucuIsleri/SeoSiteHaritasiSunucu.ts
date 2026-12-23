import { Router, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { phpKoleksiyonGetir } from '../veritabani/PhpApiOkumaServisi';
import { turkceSlugOlustur } from '../GirisKapisi/AdresUretici';

const seoSiteHaritasiRouter = Router();

const SITE_TABAN = 'https://afyonevlezzetleri.com.tr';
const PHP_API_TABAN = 'https://api.afyonevlezzetleri.com.tr/api.php';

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

async function canliPhpCiktisiCek(
  islem: 'sitemap_xml' | 'robots_txt' | 'llms_txt'
): Promise<string | null> {
  const kontrol = new AbortController();
  const zamanlayici = setTimeout(() => kontrol.abort(), 3500);
  try {
    const hedefUrl = `${PHP_API_TABAN}?islem=${islem}`;
    const yanit = await fetch(hedefUrl, {
      method: 'GET',
      signal: kontrol.signal,
      headers: { Accept: 'text/plain, application/xml, */*' },
    });
    if (!yanit.ok) return null;
    const metin = await yanit.text();
    const icerikTipi = (yanit.headers.get('content-type') || '').toLowerCase();
    // Eski PHP sürümünde bilinmeyen işlem JSON hata döndürebilir — bunu yedekle geç
    if (icerikTipi.includes('application/json') || metin.trim().startsWith('{"durum":"hata"')) {
      return null;
    }
    if (islem === 'sitemap_xml' && !metin.includes('<urlset')) return null;
    if (islem === 'robots_txt' && !metin.toLowerCase().includes('user-agent')) return null;
    if (islem === 'llms_txt' && !metin.includes('#')) return null;
    return metin;
  } catch {
    return null;
  } finally {
    clearTimeout(zamanlayici);
  }
}

async function katalogVerileriniTopla() {
  const [kategoriler, mutfaklar, yemekler, subeler] = await Promise.all([
    phpKoleksiyonGetir<Record<string, unknown>>('kategoriler', 100).catch(() => []),
    phpKoleksiyonGetir<Record<string, unknown>>('mutfaklar', 300).catch(() => []),
    phpKoleksiyonGetir<Record<string, unknown>>('yemekler', 500).catch(() => []),
    phpKoleksiyonGetir<Record<string, unknown>>('gel_al_subeleri', 100).catch(() => []),
  ]);
  return { kategoriler, mutfaklar, yemekler, subeler };
}

function statikDosyaOku(dosyaAdi: string): string | null {
  const adaylar = [
    path.resolve('dist', dosyaAdi),
    path.resolve('public', dosyaAdi),
  ];
  for (const yol of adaylar) {
    if (fs.existsSync(yol)) {
      return fs.readFileSync(yol, 'utf8');
    }
  }
  return null;
}

seoSiteHaritasiRouter.get('/sitemap.xml', async (_req, res: Response) => {
  const canliXml = await canliPhpCiktisiCek('sitemap_xml');
  if (canliXml) {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=1800');
    res.status(200).send(canliXml);
    return;
  }

  const adresler: Array<{ loc: string; changefreq: string; priority: string }> = [
    { loc: `${SITE_TABAN}/`, changefreq: 'daily', priority: '1.0' },
    { loc: `${SITE_TABAN}/llms.txt`, changefreq: 'weekly', priority: '0.5' },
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
    const { kategoriler, mutfaklar, yemekler, subeler } = await katalogVerileriniTopla();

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
      ekle(`/urun/${slug}`, 'daily', '0.9');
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

seoSiteHaritasiRouter.get('/robots.txt', async (_req, res: Response) => {
  const canliRobots = await canliPhpCiktisiCek('robots_txt');
  if (canliRobots) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.status(200).send(canliRobots);
    return;
  }

  const statik = statikDosyaOku('robots.txt');
  const icerik =
    statik ||
    [
      'User-agent: *',
      'Allow: /',
      'Allow: /urun/',
      'Allow: /urun-seo/',
      'Allow: /yemek/',
      'Allow: /mutfak/',
      'Allow: /kategori/',
      'Allow: /sube/',
      'Allow: /llms.txt',
      'Disallow: /api/',
      'Disallow: /musteri',
      '',
      `Sitemap: ${SITE_TABAN}/sitemap.xml`,
      '',
    ].join('\n');

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.status(200).send(icerik);
});

seoSiteHaritasiRouter.get('/llms.txt', async (_req, res: Response) => {
  const canliLlms = await canliPhpCiktisiCek('llms_txt');
  if (canliLlms) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=1800');
    res.status(200).send(canliLlms);
    return;
  }

  const satirlar: string[] = [
    '# Afyon Ev Lezzetleri',
    '',
    '> Afyonkarahisar yöresel ev yemekleri, haşhaşlı ve mercimekli bükme, katmer, keşkek ve ekmek kadayıfını doğrulanmış yöresel mutfaklardan adrese teslimat veya Gel-Al olarak sunan yerel sipariş platformu.',
    '',
    '## Temel Bağlantılar',
    `- [Ana Sayfa](${SITE_TABAN}/)`,
    `- [Site Haritası](${SITE_TABAN}/sitemap.xml)`,
    `- [Gizlilik Politikası](${SITE_TABAN}/gizlilik-politikasi/)`,
    `- [Kullanım Koşulları](${SITE_TABAN}/kullanim-kosullari/)`,
    '',
  ];

  try {
    const { kategoriler, mutfaklar, yemekler } = await katalogVerileriniTopla();

    if (kategoriler.length > 0) {
      satirlar.push('## Kategoriler');
      for (const k of kategoriler.slice(0, 30)) {
        const ad = String(k.ad || '').trim();
        const slug = turkceSlugOlustur(String(k.slug || ad));
        if (ad && slug && slug !== 'tumu') {
          satirlar.push(`- [${ad}](${SITE_TABAN}/kategori/${slug})`);
        }
      }
      satirlar.push('');
    }

    const aktifMutfaklar = mutfaklar
      .filter((m) => m.askida_mi !== true && m.onayli_mi !== false && m.onay_durumu !== 'reddedildi')
      .slice(0, 40);
    if (aktifMutfaklar.length > 0) {
      satirlar.push('## Yöresel Mutfaklar ve İşletmeler');
      for (const m of aktifMutfaklar) {
        const ad = String(m.mutfak_adi || m.ad || '').trim();
        const slug = turkceSlugOlustur(String(m.slug || ad || m.id || ''));
        if (ad && slug) {
          satirlar.push(`- [${ad}](${SITE_TABAN}/mutfak/${slug})`);
        }
      }
      satirlar.push('');
    }

    const aktifYemekler = yemekler
      .filter((y) => y.stokta_var_mi !== false && y.tukendi_mi !== true && y.onayli_mi !== false)
      .slice(0, 80);
    if (aktifYemekler.length > 0) {
      satirlar.push('## Öne Çıkan Ürünler');
      for (const y of aktifYemekler) {
        const ad = String(y.baslik || '').trim();
        const slug = turkceSlugOlustur(String(y.slug || ad || y.id || ''));
        const fiyat = Number(y.fiyat || 0);
        if (ad && slug) {
          const fiyatMetni = fiyat > 0 ? ` — ${fiyat.toFixed(2)} TL` : '';
          satirlar.push(`- [${ad}](${SITE_TABAN}/urun/${slug})${fiyatMetni}`);
        }
      }
      satirlar.push('');
    }
  } catch {
    // Bağlantı yoksa statik llms.txt döner
  }

  const cikti = satirlar.length > 10 ? satirlar.join('\n') : (statikDosyaOku('llms.txt') || satirlar.join('\n'));
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=1800');
  res.status(200).send(cikti);
});

export default seoSiteHaritasiRouter;
