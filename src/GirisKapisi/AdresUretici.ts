import { GelAlSubesi, Mutfak, Yemek } from '@/src/veritabani/VeriTipleri';
import { Kategori } from '@/src/MalzemeCekmeceleri/kategorileriGetir';

export type CozulenUrlHedefi =
  | { tur: 'anasayfa' }
  | { tur: 'musteri' }
  | { tur: 'mutfak'; slug: string }
  | { tur: 'yemek'; slug: string }
  | { tur: 'kategori'; slug: string }
  | { tur: 'sube'; slug: string };

const KORUNAN_YOLLAR = [
  '/gizlilik-politikasi',
  '/kullanim-kosullari',
  '/api',
  '/sitemap.xml',
  '/robots.txt',
  '/llms.txt',
  '/urun-seo',
];

export function turkceSlugOlustur(metin?: string): string {
  if (!metin) return '';
  return String(metin)
    .replace(/Ğ/g, 'g')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u')
    .replace(/ü/g, 'u')
    .replace(/Ş/g, 's')
    .replace(/ş/g, 's')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/Ö/g, 'o')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'c')
    .replace(/ç/g, 'c')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function kisaEkOlustur(id?: string): string {
  const temiz = turkceSlugOlustur(id || '').replace(/-/g, '');
  return temiz.slice(-4);
}

export function mutfakSlugAl(mutfak: Pick<Mutfak, 'id' | 'ad' | 'mutfak_adi'> & { slug?: string }, tumMutfaklar?: Mutfak[]): string {
  if (mutfak.slug && turkceSlugOlustur(mutfak.slug)) {
    return turkceSlugOlustur(mutfak.slug);
  }
  const ad = mutfak.mutfak_adi || mutfak.ad || mutfak.id;
  const temel = turkceSlugOlustur(ad) || turkceSlugOlustur(mutfak.id) || 'mutfak';
  if (tumMutfaklar && tumMutfaklar.length > 1) {
    const ayniAdliSayisi = tumMutfaklar.filter(
      (m) => turkceSlugOlustur(m.mutfak_adi || m.ad) === temel
    ).length;
    if (ayniAdliSayisi > 1) {
      const ek = kisaEkOlustur(mutfak.id);
      return ek ? `${temel}-${ek}` : temel;
    }
  }
  return temel;
}

export function yemekSlugAl(yemek: Pick<Yemek, 'id' | 'baslik'> & { slug?: string }, tumYemekler?: Yemek[]): string {
  if (yemek.slug && turkceSlugOlustur(yemek.slug)) {
    return turkceSlugOlustur(yemek.slug);
  }
  const temel = turkceSlugOlustur(yemek.baslik) || turkceSlugOlustur(yemek.id) || 'yemek';
  if (tumYemekler && tumYemekler.length > 1) {
    const ayniAdliSayisi = tumYemekler.filter(
      (y) => turkceSlugOlustur(y.baslik) === temel
    ).length;
    if (ayniAdliSayisi > 1) {
      const ek = kisaEkOlustur(yemek.id);
      return ek ? `${temel}-${ek}` : temel;
    }
  }
  return temel;
}

export function subeSlugAl(sube: Pick<GelAlSubesi, 'id' | 'kimlik' | 'ad'> & { slug?: string }): string {
  if (sube.slug && turkceSlugOlustur(sube.slug)) {
    return turkceSlugOlustur(sube.slug);
  }
  return turkceSlugOlustur(sube.ad) || turkceSlugOlustur(sube.id || sube.kimlik) || 'sube';
}

export function kategoriSlugAl(kategori: Pick<Kategori, 'ad' | 'slug'> | string): string {
  if (typeof kategori === 'string') {
    return turkceSlugOlustur(kategori);
  }
  return turkceSlugOlustur(kategori.slug || kategori.ad);
}

export function mutfakYoluOlustur(mutfak: Mutfak, tumMutfaklar?: Mutfak[]): string {
  return `/mutfak/${mutfakSlugAl(mutfak, tumMutfaklar)}`;
}

export function urunYoluOlustur(yemek: Yemek, tumYemekler?: Yemek[]): string {
  return `/urun/${yemekSlugAl(yemek, tumYemekler)}`;
}

export function yemekYoluOlustur(yemek: Yemek, tumYemekler?: Yemek[]): string {
  return urunYoluOlustur(yemek, tumYemekler);
}

export function subeYoluOlustur(sube: GelAlSubesi): string {
  return `/sube/${subeSlugAl(sube)}`;
}

export function kategoriYoluOlustur(kategori: string | Kategori): string {
  const slug = kategoriSlugAl(kategori);
  if (!slug || slug === 'tumu' || slug === 'hepsi') return '/';
  return `/kategori/${slug}`;
}

export function yolKorunuyorMu(pathname: string): boolean {
  const temiz = pathname.toLowerCase();
  return KORUNAN_YOLLAR.some((onEk) => temiz === onEk || temiz.startsWith(`${onEk}/`));
}

export function mevcutAdresiCoz(pathname?: string): CozulenUrlHedefi {
  const hamYol = pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  const temizYol = hamYol.replace(/\/+$/, '') || '/';
  const kucuk = temizYol.toLowerCase();

  if (kucuk === '/' || yolKorunuyorMu(kucuk)) {
    return { tur: 'anasayfa' };
  }
  if (kucuk === '/musteri' || kucuk.startsWith('/musteri/')) {
    return { tur: 'musteri' };
  }

  const parcalar = temizYol.split('/').filter(Boolean);
  if (parcalar.length >= 2) {
    const bolum = parcalar[0].toLowerCase();
    const hedefSlug = decodeURIComponent(parcalar.slice(1).join('-'));
    if (bolum === 'mutfak') return { tur: 'mutfak', slug: turkceSlugOlustur(hedefSlug) };
    if (bolum === 'urun' || bolum === 'yemek') return { tur: 'yemek', slug: turkceSlugOlustur(hedefSlug) };
    if (bolum === 'kategori') return { tur: 'kategori', slug: turkceSlugOlustur(hedefSlug) };
    if (bolum === 'sube') return { tur: 'sube', slug: turkceSlugOlustur(hedefSlug) };
  }

  return { tur: 'anasayfa' };
}
