import { Router, type Request, type Response } from 'express';
import { phpBelgeGetir, phpKoleksiyonGetir, phpKoleksiyonSorgulaGetir } from '../veritabani/PhpApiOkumaServisi';
import { turkceSlugOlustur } from '../GirisKapisi/AdresUretici';
import {
  urunSeoPaketiOlustur,
  VARSAYILAN_SEO_GORSEL,
  VARSAYILAN_SITE_TABAN,
} from '../MalzemeCekmeceleri/Seo/urunSeoSemaUretici';
import { UrunSeoKaydi } from '../MalzemeCekmeceleri/Seo/UrunSeoTipleri';
import { aramaVeyaAiBotuMu } from './BotAlgilamaYardimcisi';

const urunBotKarsilamaRouter = Router();

function htmlKacis(deger: unknown): string {
  return String(deger ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function guvenliJsonLdMetni(veri: unknown): string {
  return JSON.stringify(veri)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function kisaEk(id?: string): string {
  const t = turkceSlugOlustur(id || '').replace(/-/g, '');
  return t.slice(-4);
}

function bulunamadiHtmlUret(slug: string): string {
  const guvenliBaslik = 'Ürün Bulunamadı — Afyon Ev Lezzetleri';
  const guvenliAciklama =
    'Aradığınız ürün yayından kaldırılmış veya adresi değişmiş olabilir. Afyon Ev Lezzetleri ana sayfasından taze yöresel yemekleri keşfedin.';
  const kanonik = `${VARSAYILAN_SITE_TABAN}/urun/${encodeURIComponent(slug)}`;

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, follow" />
  <title>${htmlKacis(guvenliBaslik)}</title>
  <meta name="description" content="${htmlKacis(guvenliAciklama)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Afyon Ev Lezzetleri" />
  <meta property="og:title" content="${htmlKacis(guvenliBaslik)}" />
  <meta property="og:description" content="${htmlKacis(guvenliAciklama)}" />
  <meta property="og:image" content="${htmlKacis(VARSAYILAN_SEO_GORSEL)}" />
  <meta property="og:url" content="${htmlKacis(kanonik)}" />
  <link rel="canonical" href="${htmlKacis(kanonik)}" />
</head>
<body style="font-family:system-ui,-apple-system,sans-serif;background:#130713;color:#f5eff7;padding:32px;line-height:1.6;">
  <main style="max-width:720px;margin:0 auto;">
    <h1>Ürün Bulunamadı</h1>
    <p>${htmlKacis(guvenliAciklama)}</p>
    <p><a href="${htmlKacis(VARSAYILAN_SITE_TABAN)}/" style="color:#fbbf24;">Afyon Ev Lezzetleri Ana Sayfasına Dön</a></p>
  </main>
</body>
</html>`;
}

async function urunBotHtmlOlustur(hamSlug: string): Promise<{ kod: number; html: string }> {
  const temizSlug = turkceSlugOlustur(decodeURIComponent(String(hamSlug || ''))).slice(0, 140);
  if (!temizSlug) {
    return { kod: 404, html: bulunamadiHtmlUret('urun') };
  }

  // Önce urun_seo_kayitlari ve yemekler tablosundan canlı veriyi çek
  let yemekler: Array<Record<string, unknown>> = [];
  let mutfaklar: Array<Record<string, unknown>> = [];
  let dogrudanSeo: UrunSeoKaydi | null = null;

  try {
    const [yemSonuc, mutSonuc, slugSeoSonuc] = await Promise.all([
      phpKoleksiyonGetir<Record<string, unknown>>('yemekler', 500).catch(() => []),
      phpKoleksiyonGetir<Record<string, unknown>>('mutfaklar', 300).catch(() => []),
      phpKoleksiyonSorgulaGetir<UrunSeoKaydi>('urun_seo_kayitlari', 'slug', temizSlug, 3).catch(() => []),
    ]);
    yemekler = Array.isArray(yemSonuc) ? yemSonuc : [];
    mutfaklar = Array.isArray(mutSonuc) ? mutSonuc : [];
    dogrudanSeo = slugSeoSonuc.find((k) => k.aktif_mi !== false && k.aktif_mi !== 0 && k.aktif_mi !== '0') || null;
  } catch {
    // Bağlantı hatasında zarif 404 döner
  }

  const yemekSlugSayac = new Map<string, number>();
  for (const y of yemekler) {
    const s = turkceSlugOlustur(String(y.slug || y.baslik || ''));
    if (s) yemekSlugSayac.set(s, (yemekSlugSayac.get(s) || 0) + 1);
  }

  const bulunanYemek = yemekler.find((y) => {
    const idSlug = turkceSlugOlustur(String(y.id || ''));
    const temelSlug = turkceSlugOlustur(String(y.slug || y.baslik || ''));
    const cokluSlug =
      !y.slug && temelSlug && (yemekSlugSayac.get(temelSlug) || 0) > 1
        ? `${temelSlug}-${kisaEk(String(y.id || ''))}`
        : temelSlug;
    return (
      cokluSlug === temizSlug ||
      temelSlug === temizSlug ||
      idSlug === temizSlug ||
      (dogrudanSeo?.urun_id && String(y.id) === String(dogrudanSeo.urun_id))
    );
  });

  if (!bulunanYemek && !dogrudanSeo) {
    return { kod: 404, html: bulunamadiHtmlUret(temizSlug) };
  }

  const urunId = String(bulunanYemek?.id || dogrudanSeo?.urun_id || dogrudanSeo?.id || temizSlug);
  let seoKaydi: UrunSeoKaydi | null = dogrudanSeo;

  if (!seoKaydi && urunId) {
    try {
      const seoListe = await phpKoleksiyonSorgulaGetir<UrunSeoKaydi>(
        'urun_seo_kayitlari',
        'urun_id',
        urunId,
        5
      ).catch(() => []);
      seoKaydi =
        seoListe.find((k) => k.aktif_mi !== false && k.aktif_mi !== 0 && k.aktif_mi !== '0') ||
        null;
      if (!seoKaydi) {
        const tekil = await phpBelgeGetir<UrunSeoKaydi>('urun_seo_kayitlari', urunId).catch(() => null);
        if (tekil && tekil.aktif_mi !== false && tekil.aktif_mi !== 0 && tekil.aktif_mi !== '0') {
          seoKaydi = tekil;
        }
      }
    } catch {
      seoKaydi = null;
    }
  }

  const mutfakId = String(bulunanYemek?.mutfak_id || '');
  const mutfak = mutfakId
    ? mutfaklar.find((m) => String(m.id || '') === mutfakId || String(m.kimlik || '') === mutfakId)
    : undefined;

  const kaloriObj =
    bulunanYemek?.kalori_bilgisi && typeof bulunanYemek.kalori_bilgisi === 'object'
      ? (bulunanYemek.kalori_bilgisi as Record<string, unknown>)
      : undefined;

  const urunTemel = {
    id: urunId,
    baslik: String(
      bulunanYemek?.baslik ||
        seoKaydi?.baslik ||
        seoKaydi?.seo_baslik ||
        temizSlug.replace(/-/g, ' ')
    ),
    aciklama: String(bulunanYemek?.aciklama || seoKaydi?.seo_aciklama || seoKaydi?.aciklama || ''),
    kategori: String(bulunanYemek?.kategori || seoKaydi?.kategori || 'Yöresel Ev Lezzetleri'),
    fiyat: Number(bulunanYemek?.fiyat ?? seoKaydi?.fiyat ?? 0),
    birim: String(bulunanYemek?.birim || seoKaydi?.birim || 'porsiyon'),
    gorsel_url: String(bulunanYemek?.gorsel_url || seoKaydi?.og_gorsel || seoKaydi?.gorsel_url || ''),
    mutfak_adi: String(mutfak?.mutfak_adi || mutfak?.ad || seoKaydi?.mutfak_adi || 'Afyon Ev Lezzetleri'),
    puan: Number(bulunanYemek?.puan ?? 0),
    degerlendirme_sayisi: Number(mutfak?.degerlendirme_sayisi ?? 1),
    tukendi_mi: Boolean(bulunanYemek?.tukendi_mi) || bulunanYemek?.stokta_var_mi === false,
    alerjenler: Array.isArray(bulunanYemek?.alerjenler)
      ? bulunanYemek.alerjenler.map((x) => String(x))
      : undefined,
    kalori: kaloriObj?.kalori ? Number(kaloriObj.kalori) : undefined,
    hazirlanma_suresi: String(bulunanYemek?.hazirlanma_suresi || ''),
    slug: temizSlug,
  };

  const paket = urunSeoPaketiOlustur(urunTemel, seoKaydi, `/urun/${temizSlug}`);
  const fiyatEtiketi =
    urunTemel.fiyat > 0
      ? `${urunTemel.fiyat.toFixed(2).replace('.', ',')} TL / ${urunTemel.birim}`
      : 'Güncel fiyat ürün sayfasında';

  const anahtarMeta =
    paket.anahtarKelimeler.length > 0
      ? `\n  <meta name="keywords" content="${htmlKacis(paket.anahtarKelimeler.join(', '))}" />`
      : '';

  const sssHtml = paket.sssListesi
    .map(
      (s) => `      <div style="margin-bottom:14px;">
        <h3 style="margin:0 0 4px;font-size:16px;color:#fbbf24;">${htmlKacis(s.soru)}</h3>
        <p style="margin:0;color:#e9dff0;">${htmlKacis(s.cevap)}</p>
      </div>`
    )
    .join('\n');

  const html = `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${htmlKacis(paket.baslik)}</title>
  <meta name="description" content="${htmlKacis(paket.aciklama)}" />${anahtarMeta}
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <meta property="og:type" content="product" />
  <meta property="og:site_name" content="Afyon Ev Lezzetleri" />
  <meta property="og:title" content="${htmlKacis(paket.ogBaslik)}" />
  <meta property="og:description" content="${htmlKacis(paket.ogAciklama)}" />
  <meta property="og:image" content="${htmlKacis(paket.ogGorsel)}" />
  <meta property="og:url" content="${htmlKacis(paket.kanonikUrl)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${htmlKacis(paket.ogBaslik)}" />
  <meta name="twitter:description" content="${htmlKacis(paket.ogAciklama)}" />
  <meta name="twitter:image" content="${htmlKacis(paket.ogGorsel)}" />
  <link rel="canonical" href="${htmlKacis(paket.kanonikUrl)}" />
  <script type="application/ld+json">${guvenliJsonLdMetni(paket.yapisalVeri)}</script>
</head>
<body style="font-family:system-ui,-apple-system,sans-serif;background:#130713;color:#f5eff7;margin:0;padding:24px;line-height:1.6;">
  <main style="max-width:820px;margin:0 auto;">
    <nav style="font-size:13px;margin-bottom:18px;color:#c9b4d6;">
      <a href="${htmlKacis(VARSAYILAN_SITE_TABAN)}/" style="color:#fbbf24;text-decoration:none;">Afyon Ev Lezzetleri</a>
      <span> / </span>
      <span>${htmlKacis(urunTemel.kategori)}</span>
      <span> / </span>
      <span>${htmlKacis(urunTemel.baslik)}</span>
    </nav>
    <article>
      <img src="${htmlKacis(paket.ogGorsel)}" alt="${htmlKacis(urunTemel.baslik)}" style="width:100%;max-height:420px;object-fit:cover;border-radius:16px;margin-bottom:20px;" />
      <h1 style="margin:0 0 8px;font-size:28px;">${htmlKacis(urunTemel.baslik)}</h1>
      <p style="margin:0 0 12px;color:#fbbf24;font-weight:700;font-size:18px;">${htmlKacis(fiyatEtiketi)}</p>
      <p style="margin:0 0 16px;color:#e9dff0;">${htmlKacis(urunTemel.aciklama || paket.aciklama)}</p>
      <p style="margin:0 0 24px;font-size:14px;color:#c9b4d6;">
        Mutfak: <strong>${htmlKacis(urunTemel.mutfak_adi)}</strong> &middot;
        Kategori: <strong>${htmlKacis(urunTemel.kategori)}</strong> &middot;
        Durum: <strong>${urunTemel.tukendi_mi ? 'Tükendi' : 'Siparişe Açık'}</strong>
      </p>
      <section aria-label="Sıkça Sorulan Sorular" style="border-top:1px solid #3c1846;padding-top:20px;margin-top:20px;">
        <h2 style="margin:0 0 12px;font-size:20px;">Sıkça Sorulan Sorular</h2>
${sssHtml}
      </section>
      <p style="margin-top:28px;">
        <a href="${htmlKacis(paket.kanonikUrl)}" style="display:inline-block;padding:12px 22px;border-radius:12px;background:#f59e0b;color:#130713;font-weight:700;text-decoration:none;">Ürünü Canlı Vitrinde Görüntüle ve Sipariş Ver</a>
      </p>
    </article>
  </main>
</body>
</html>`;

  return { kod: 200, html };
}

async function botHtmlYanitGonder(req: Request, res: Response): Promise<void> {
  const { kod, html } = await urunBotHtmlOlustur(String(req.params.slug || ''));
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
  res.setHeader('Vary', 'User-Agent');
  res.status(kod).send(html);
}

// Doğrudan bot karşılama sayfası
urunBotKarsilamaRouter.get('/urun-seo/:slug', (req, res) => {
  void botHtmlYanitGonder(req, res);
});

// Arama motoru, AI botları ve sosyal paylaşım botları /urun/:slug veya /yemek/:slug istediğinde
// boş SPA kabuğu yerine dolu meta + Product/MenuItem/FAQPage JSON-LD içeren HTML döndür
urunBotKarsilamaRouter.get(['/urun/:slug', '/yemek/:slug'], (req, res, next) => {
  res.setHeader('Vary', 'User-Agent');
  const userAgent = req.get('user-agent') || '';
  if (!aramaVeyaAiBotuMu(userAgent)) {
    next();
    return;
  }
  void botHtmlYanitGonder(req, res);
});

export default urunBotKarsilamaRouter;
