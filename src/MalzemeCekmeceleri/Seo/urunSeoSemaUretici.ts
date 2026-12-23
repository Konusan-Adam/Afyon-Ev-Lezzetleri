import { CozulenUrunSeoPaketi, UrunSeoKaydi, UrunSssOgesi } from './UrunSeoTipleri';

export const VARSAYILAN_SITE_TABAN = 'https://afyonevlezzetleri.com.tr';
export const VARSAYILAN_SEO_GORSEL = `${VARSAYILAN_SITE_TABAN}/marka_logosu.jpg`;

export interface UrunSeoTemelBilgisi {
  id: string;
  baslik: string;
  aciklama?: string;
  kategori?: string;
  fiyat?: number;
  birim?: string;
  gorsel_url?: string;
  mutfak_adi?: string;
  puan?: number;
  degerlendirme_sayisi?: number;
  tukendi_mi?: boolean;
  alerjenler?: string[];
  kalori?: number;
  hazirlanma_suresi?: string;
  slug?: string;
}

export function guvenliSeoUrlAl(hamUrl?: string, tabanUrl: string = VARSAYILAN_SITE_TABAN): string {
  const temiz = String(hamUrl || '').trim();
  if (!temiz) return VARSAYILAN_SEO_GORSEL;
  if (temiz.startsWith('https://') || temiz.startsWith('http://')) {
    return temiz;
  }
  if (temiz.startsWith('/') && !temiz.startsWith('//')) {
    return `${tabanUrl.replace(/\/+$/, '')}${temiz}`;
  }
  return VARSAYILAN_SEO_GORSEL;
}

export function guvenliKanonikUrlAl(hamUrl?: string, varsayilanYol: string = '/'): string {
  const temiz = String(hamUrl || '').trim();
  if (temiz.startsWith('https://') || temiz.startsWith('http://')) {
    return temiz;
  }
  const yol = temiz.startsWith('/') && !temiz.startsWith('//')
    ? temiz
    : varsayilanYol.startsWith('/')
      ? varsayilanYol
      : `/${varsayilanYol}`;
  return `${VARSAYILAN_SITE_TABAN}${yol}`;
}

function metinKirp(metin: string, maks: number): string {
  const temiz = String(metin || '').replace(/\s+/g, ' ').trim();
  if (temiz.length <= maks) return temiz;
  return `${temiz.slice(0, Math.max(0, maks - 1)).trim()}…`;
}

function anahtarKelimeCoz(girdi?: string | string[]): string[] {
  if (Array.isArray(girdi)) {
    return girdi.map((k) => String(k || '').trim()).filter(Boolean).slice(0, 20);
  }
  if (typeof girdi === 'string' && girdi.trim()) {
    return girdi
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean)
      .slice(0, 20);
  }
  return [];
}

function sssOgeleriniNormallestir(liste: unknown): UrunSssOgesi[] {
  if (!Array.isArray(liste)) return [];
  const sonuc: UrunSssOgesi[] = [];
  for (const oge of liste) {
    if (!oge || typeof oge !== 'object') continue;
    const kayit = oge as Record<string, unknown>;
    const soru = String(kayit.soru ?? kayit.question ?? '').trim();
    const cevap = String(kayit.cevap ?? kayit.answer ?? '').trim();
    if (soru && cevap) {
      sonuc.push({ soru, cevap });
    }
  }
  return sonuc.slice(0, 12);
}

export function urunSssListesiCoz(
  urun: UrunSeoTemelBilgisi,
  seoKaydi?: UrunSeoKaydi | null
): UrunSssOgesi[] {
  const kayitSss = sssOgeleriniNormallestir(seoKaydi?.sss ?? seoKaydi?.faq);
  if (kayitSss.length > 0) return kayitSss;

  if (typeof seoKaydi?.sss_json === 'string' && seoKaydi.sss_json.trim()) {
    try {
      const cozulmus = sssOgeleriniNormallestir(JSON.parse(seoKaydi.sss_json));
      if (cozulmus.length > 0) return cozulmus;
    } catch {
      // Geçersiz JSON ise varsayılan SSS kullanılır
    }
  }

  const fiyatMetni = Number(urun.fiyat || 0) > 0
    ? `${Number(urun.fiyat).toFixed(2).replace('.', ',')} TL (${urun.birim || 'porsiyon'})`
    : 'güncel fiyat ürün sayfasında yer almaktadır';
  const mutfakMetni = urun.mutfak_adi || 'doğrulanmış Afyonkarahisar yöresel mutfakları';
  const sureMetni = urun.hazirlanma_suresi || 'günlük taze hazırlık süresine göre';

  return [
    {
      soru: `${urun.baslik} fiyatı nedir ve nasıl sipariş verilir?`,
      cevap: `${urun.baslik}, Afyon Ev Lezzetleri üzerinde ${fiyatMetni} olarak sunulmaktadır. Adrese teslimat veya Gel-Al seçeneğiyle online sipariş verebilirsiniz.`,
    },
    {
      soru: `${urun.baslik} nerede hazırlanır?`,
      cevap: `Ürün ${mutfakMetni} tarafından hijyenik koşullarda, günlük ve taze olarak hazırlanır (${sureMetni}).`,
    },
    {
      soru: `${urun.baslik} Afyonkarahisar dışına gönderiliyor mu?`,
      cevap: 'Siparişler tazeliği korumak amacıyla öncelikli olarak Afyonkarahisar merkez ve çevresindeki teslimat bölgelerine iletilmektedir.',
    },
  ];
}

export function urunSeoPaketiOlustur(
  urun: UrunSeoTemelBilgisi,
  seoKaydi?: UrunSeoKaydi | null,
  kanonikYol?: string
): CozulenUrunSeoPaketi {
  const mutfakAdi = String(seoKaydi?.mutfak_adi || urun.mutfak_adi || 'Afyon Ev Lezzetleri').trim();
  const kategori = String(seoKaydi?.kategori || urun.kategori || 'Yöresel Ev Lezzetleri').trim();
  const fiyat = Number(seoKaydi?.fiyat ?? urun.fiyat ?? 0);
  const varsayilanYol = kanonikYol || `/urun/${urun.slug || urun.id}`;

  const baslik = metinKirp(
    String(
      seoKaydi?.seo_baslik ||
      seoKaydi?.meta_title ||
      seoKaydi?.baslik ||
      `${urun.baslik} Fiyatı & Siparişi — Afyon Ev Lezzetleri`
    ),
    70
  );

  const aciklama = metinKirp(
    String(
      seoKaydi?.seo_aciklama ||
      seoKaydi?.meta_description ||
      seoKaydi?.aciklama ||
      urun.aciklama ||
      `${urun.baslik} (${kategori}) - ${mutfakAdi} mutfağından günlük taze ev yapımı sipariş. Afyonkarahisar içi hızlı teslimat ve Gel-Al.`
    ),
    160
  );

  const ogBaslik = metinKirp(
    String(seoKaydi?.og_baslik || seoKaydi?.og_title || baslik),
    80
  );
  const ogAciklama = metinKirp(
    String(seoKaydi?.og_aciklama || seoKaydi?.og_description || aciklama),
    180
  );
  const ogGorsel = guvenliSeoUrlAl(
    String(seoKaydi?.og_gorsel || seoKaydi?.og_image || seoKaydi?.gorsel_url || urun.gorsel_url || '')
  );
  const kanonikUrl = guvenliKanonikUrlAl(
    String(seoKaydi?.kanonik_url || seoKaydi?.canonical_url || ''),
    varsayilanYol
  );
  const anahtarKelimeler = anahtarKelimeCoz(seoKaydi?.anahtar_kelimeler ?? seoKaydi?.keywords);
  const sssListesi = urunSssListesiCoz(urun, seoKaydi);

  const stokDurumu = urun.tukendi_mi
    ? 'https://schema.org/OutOfStock'
    : 'https://schema.org/InStock';

  const teklif = {
    '@type': 'Offer',
    url: kanonikUrl,
    priceCurrency: 'TRY',
    price: fiyat.toFixed(2),
    availability: stokDurumu,
    itemCondition: 'https://schema.org/NewCondition',
    seller: {
      '@type': 'FoodEstablishment',
      name: mutfakAdi,
      servesCuisine: 'Yöresel Mutfak / Ev Lezzetleri',
    },
  };

  const puanAlani =
    urun.puan && Number(urun.puan) > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(urun.puan).toFixed(1),
            reviewCount: Math.max(1, Number(urun.degerlendirme_sayisi || 1)),
          },
        }
      : {};

  const urunDugumu: Record<string, unknown> = {
    '@type': 'Product',
    '@id': `${kanonikUrl}#product`,
    name: urun.baslik,
    description: aciklama,
    category: kategori,
    image: [ogGorsel],
    sku: urun.id,
    brand: {
      '@type': 'Brand',
      name: 'Afyon Ev Lezzetleri',
    },
    offers: teklif,
    ...puanAlani,
  };

  const menuItemDugumu: Record<string, unknown> = {
    '@type': 'MenuItem',
    '@id': `${kanonikUrl}#menuitem`,
    name: urun.baslik,
    description: aciklama,
    image: ogGorsel,
    offers: teklif,
    menuAddOn: [],
    ...(Array.isArray(urun.alerjenler) && urun.alerjenler.length > 0
      ? { suitableForDiet: undefined, keywords: urun.alerjenler.join(', ') }
      : {}),
    ...(urun.kalori && Number(urun.kalori) > 0
      ? {
          nutrition: {
            '@type': 'NutritionInformation',
            calories: `${Math.round(Number(urun.kalori))} calories`,
          },
        }
      : {}),
  };

  if (Array.isArray(menuItemDugumu.menuAddOn) && menuItemDugumu.menuAddOn.length === 0) {
    delete menuItemDugumu.menuAddOn;
  }
  if (menuItemDugumu.suitableForDiet === undefined) {
    delete menuItemDugumu.suitableForDiet;
  }

  const faqDugumu: Record<string, unknown> = {
    '@type': 'FAQPage',
    '@id': `${kanonikUrl}#faq`,
    mainEntity: sssListesi.map((oge) => ({
      '@type': 'Question',
      name: oge.soru,
      acceptedAnswer: {
        '@type': 'Answer',
        text: oge.cevap,
      },
    })),
  };

  return {
    baslik,
    aciklama,
    ogBaslik,
    ogAciklama,
    ogGorsel,
    kanonikUrl,
    anahtarKelimeler,
    sssListesi,
    yapisalVeri: {
      '@context': 'https://schema.org',
      '@graph': [urunDugumu, menuItemDugumu, faqDugumu],
    },
  };
}
