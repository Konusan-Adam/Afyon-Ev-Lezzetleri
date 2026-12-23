import { GelAlSubesi, Mutfak, Yemek } from '@/src/veritabani/VeriTipleri';

export interface SayfaSeoVerisi {
  baslik: string;
  aciklama: string;
  ogBaslik?: string;
  ogAciklama?: string;
  ogTip?: string;
  gorsel?: string;
  kanonikYol?: string;
  kanonikUrl?: string;
  anahtarKelimeler?: string[];
  sema?: Record<string, unknown> | null;
}

const VARSAYILAN_BASLIK = 'Afyon Ev Lezzetleri - Afyonkarahisar Ev Yemekleri, Bükme, Katmer ve Tatlı Siparişi';
const VARSAYILAN_ACIKLAMA =
  'Afyonkarahisar yöresel ev yemekleri, haşhaşlı ve mercimekli bükme, katmer, keşkek ve ekmek kadayıfını doğrulanmış yöresel mutfaklardan kapınıza sipariş edin.';
const VARSAYILAN_GORSEL = '/marka_logosu.jpg';
const SEMA_SCRIPT_ID = 'afyon-dinamik-seo-sema';

function guvenliDisUrlCoz(hamDeger: string | undefined, varsayilan: string): string {
  const temiz = String(hamDeger || '').trim();
  if (!temiz) return `${window.location.origin}${varsayilan}`;
  if (temiz.startsWith('https://') || temiz.startsWith('http://')) return temiz;
  if (temiz.startsWith('/') && !temiz.startsWith('//')) {
    return `${window.location.origin}${temiz}`;
  }
  return `${window.location.origin}${varsayilan}`;
}

function metaEtiketiGuncelle(secici: string, nitelikAdi: 'name' | 'property', anahtar: string, deger: string): void {
  if (typeof document === 'undefined') return;
  let etiket = document.head.querySelector<HTMLMetaElement>(secici);
  if (!etiket) {
    etiket = document.createElement('meta');
    etiket.setAttribute(nitelikAdi, anahtar);
    document.head.appendChild(etiket);
  }
  etiket.setAttribute('content', deger);
}

function kanonikBaglantiyiGuncelle(tamUrl: string): void {
  if (typeof document === 'undefined') return;
  let baglanti = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!baglanti) {
    baglanti = document.createElement('link');
    baglanti.setAttribute('rel', 'canonical');
    document.head.appendChild(baglanti);
  }
  baglanti.setAttribute('href', tamUrl);
}

function yapisalVeriGuncelle(sema?: Record<string, unknown> | null): void {
  if (typeof document === 'undefined') return;
  const mevcut = document.getElementById(SEMA_SCRIPT_ID);
  if (!sema) {
    if (mevcut) mevcut.remove();
    return;
  }
  const script = mevcut || document.createElement('script');
  script.id = SEMA_SCRIPT_ID;
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(sema);
  if (!mevcut) {
    document.head.appendChild(script);
  }
}

export function sayfaSeoBilgisiniUygula(veri: SayfaSeoVerisi): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const baslik = veri.baslik || VARSAYILAN_BASLIK;
  const aciklama = (veri.aciklama || VARSAYILAN_ACIKLAMA).slice(0, 160);
  const ogBaslik = veri.ogBaslik || baslik;
  const ogAciklama = (veri.ogAciklama || aciklama).slice(0, 180);
  const ogTip = veri.ogTip || 'website';
  const gorsel = guvenliDisUrlCoz(veri.gorsel, VARSAYILAN_GORSEL);
  const kanonikYol = veri.kanonikYol || window.location.pathname || '/';
  const kanonikUrl = veri.kanonikUrl && (veri.kanonikUrl.startsWith('https://') || veri.kanonikUrl.startsWith('http://'))
    ? veri.kanonikUrl
    : `${window.location.origin}${kanonikYol.startsWith('/') ? kanonikYol : `/${kanonikYol}`}`;

  document.title = baslik;
  metaEtiketiGuncelle('meta[name="description"]', 'name', 'description', aciklama);
  if (Array.isArray(veri.anahtarKelimeler) && veri.anahtarKelimeler.length > 0) {
    metaEtiketiGuncelle('meta[name="keywords"]', 'name', 'keywords', veri.anahtarKelimeler.join(', '));
  }
  metaEtiketiGuncelle('meta[property="og:type"]', 'property', 'og:type', ogTip);
  metaEtiketiGuncelle('meta[property="og:site_name"]', 'property', 'og:site_name', 'Afyon Ev Lezzetleri');
  metaEtiketiGuncelle('meta[property="og:title"]', 'property', 'og:title', ogBaslik);
  metaEtiketiGuncelle('meta[property="og:description"]', 'property', 'og:description', ogAciklama);
  metaEtiketiGuncelle('meta[property="og:url"]', 'property', 'og:url', kanonikUrl);
  metaEtiketiGuncelle('meta[property="og:image"]', 'property', 'og:image', gorsel);
  metaEtiketiGuncelle('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
  metaEtiketiGuncelle('meta[name="twitter:title"]', 'name', 'twitter:title', ogBaslik);
  metaEtiketiGuncelle('meta[name="twitter:description"]', 'name', 'twitter:description', ogAciklama);
  metaEtiketiGuncelle('meta[name="twitter:image"]', 'name', 'twitter:image', gorsel);
  kanonikBaglantiyiGuncelle(kanonikUrl);
  yapisalVeriGuncelle(veri.sema);
}

export function mutfakSeoVerisiOlustur(mutfak: Mutfak, yol: string): SayfaSeoVerisi {
  const mutfakAdi = mutfak.mutfak_adi || mutfak.ad;
  const mahalle = mutfak.mahalle ? `${mutfak.mahalle}, ` : '';
  const aciklama =
    mutfak.aciklama?.trim() ||
    `${mahalle}Afyonkarahisar ${mutfakAdi} menüsünü inceleyin, ev yapımı taze lezzetleri online sipariş verin.`;

  return {
    baslik: `${mutfakAdi} — Afyon Ev Lezzetleri`,
    aciklama,
    gorsel: mutfak.gorsel_url || VARSAYILAN_GORSEL,
    kanonikYol: yol,
    sema: {
      '@context': 'https://schema.org',
      '@type': 'FoodEstablishment',
      name: mutfakAdi,
      description: aciklama,
      servesCuisine: 'Yöresel Mutfak / Ev Lezzetleri',
      image: mutfak.gorsel_url || VARSAYILAN_GORSEL,
      address: {
        '@type': 'PostalAddress',
        addressLocality: mutfak.ilce || 'Afyonkarahisar',
        addressRegion: 'Afyonkarahisar',
        addressCountry: 'TR',
      },
      ...(mutfak.puan > 0
        ? {
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: Number(mutfak.puan).toFixed(1),
              reviewCount: Math.max(1, Number(mutfak.degerlendirme_sayisi || 1)),
            },
          }
        : {}),
    },
  };
}

export function yemekSeoVerisiOlustur(yemek: Yemek, yol: string): SayfaSeoVerisi {
  const aciklama =
    yemek.aciklama?.trim() ||
    `${yemek.baslik} (${yemek.kategori}) - Afyon Ev Lezzetleri ile taze ve günlük ev yapımı sipariş.`;

  return {
    baslik: `${yemek.baslik} Fiyatı & Siparişi — Afyon Ev Lezzetleri`,
    aciklama,
    gorsel: yemek.gorsel_url || VARSAYILAN_GORSEL,
    kanonikYol: yol,
    sema: {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: yemek.baslik,
      category: yemek.kategori,
      description: aciklama,
      image: yemek.gorsel_url || VARSAYILAN_GORSEL,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'TRY',
        price: Number(yemek.fiyat || 0).toFixed(2),
        availability: yemek.tukendi_mi ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      },
      ...(yemek.puan > 0
        ? {
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: Number(yemek.puan).toFixed(1),
              reviewCount: 1,
            },
          }
        : {}),
    },
  };
}

export function subeSeoVerisiOlustur(sube: GelAlSubesi, yol: string): SayfaSeoVerisi {
  const aciklama =
    sube.aciklama?.trim() ||
    `${sube.ad} (${sube.mahalle || 'Afyonkarahisar'}) gel-al şubesinden hazır günlük ev yemeklerini hızlıca teslim alın.`;

  return {
    baslik: `${sube.ad} Gel-Al Şubesi — Afyon Ev Lezzetleri`,
    aciklama,
    gorsel: sube.gorsel || VARSAYILAN_GORSEL,
    kanonikYol: yol,
    sema: {
      '@context': 'https://schema.org',
      '@type': 'Store',
      name: sube.ad,
      description: aciklama,
      address: {
        '@type': 'PostalAddress',
        streetAddress: sube.adres,
        addressLocality: sube.ilce || 'Afyonkarahisar',
        addressCountry: 'TR',
      },
    },
  };
}

export function kategoriSeoVerisiOlustur(kategoriAdi: string, yol: string): SayfaSeoVerisi {
  return {
    baslik: `${kategoriAdi} Çeşitleri — Afyon Ev Lezzetleri`,
    aciklama: `Afyonkarahisar yöresel mutfaklarından en taze ${kategoriAdi.toLowerCase()} çeşitlerini keşfedin ve hemen sipariş verin.`,
    kanonikYol: yol,
    sema: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${kategoriAdi} — Afyon Ev Lezzetleri`,
    },
  };
}

export function anasayfaSeoVerisiAl(): SayfaSeoVerisi {
  return {
    baslik: VARSAYILAN_BASLIK,
    aciklama: VARSAYILAN_ACIKLAMA,
    kanonikYol: '/',
    sema: null,
  };
}
