export interface UrunSssOgesi {
  soru: string;
  cevap: string;
}

export interface UrunSeoKaydi {
  id?: string;
  urun_id?: string;
  slug?: string;
  seo_baslik?: string;
  baslik?: string;
  meta_title?: string;
  seo_aciklama?: string;
  meta_description?: string;
  aciklama?: string;
  og_baslik?: string;
  og_title?: string;
  og_aciklama?: string;
  og_description?: string;
  og_gorsel?: string;
  og_image?: string;
  gorsel_url?: string;
  kanonik_url?: string;
  canonical_url?: string;
  anahtar_kelimeler?: string | string[];
  keywords?: string | string[];
  fiyat?: number;
  birim?: string;
  mutfak_adi?: string;
  kategori?: string;
  sss?: Array<UrunSssOgesi | { question?: string; answer?: string }>;
  faq?: Array<UrunSssOgesi | { question?: string; answer?: string }>;
  sss_json?: string;
  menu_adi?: string;
  json_ld?: string | Record<string, unknown>;
  aktif_mi?: boolean | number | string;
  guncellenme_tarihi?: string;
  [anahtar: string]: unknown;
}

export interface CozulenUrunSeoPaketi {
  baslik: string;
  aciklama: string;
  ogBaslik: string;
  ogAciklama: string;
  ogGorsel: string;
  kanonikUrl: string;
  anahtarKelimeler: string[];
  sssListesi: UrunSssOgesi[];
  yapisalVeri: Record<string, unknown>;
}
