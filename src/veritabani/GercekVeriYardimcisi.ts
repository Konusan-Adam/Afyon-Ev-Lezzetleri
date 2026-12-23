// Canlı Firebase tabanlı yardımcı türler ve boş varsayılanlar (Statik test verisi içermez)

export const TEST_MUTFAKLARI: any[] = [];
export const TEST_YEMEKLERI: any[] = [];
export const TEST_MUSTERILERI: any[] = [];
export const TEST_KURYELERI: any[] = [];
export const TEST_SIPARISLERI: any[] = [];
export const TEST_KATEGORILERI: any[] = [];
export const TEST_KAMPANYALARI: any[] = [];
export const TEST_HAKEDIS_TALEPLERI: any[] = [];
export const TEST_KURYE_TESLIMATLARI: any[] = [];
export const TEST_VARYASYON_SABLONLARI: any[] = [];
export const TEST_DEGERLENDIRMELERI: any[] = [];
export const TEST_IPTAL_GEREKCELERI: any[] = [];
export const TEST_GEL_AL_SUBELERI: any[] = [];

export interface TestSiparis {
  id: string;
  siparisKodu: string;
  siparis_kodu?: string;
  musteriAdi?: string;
  tutar?: number;
  toplamTutar?: number;
  durum?: string;
  asama?: string;
  mutfak_id?: string;
  kurye_id?: string;
  adres?: string;
  pinKodu?: string;
  olusturmaTarihi?: string;
  [key: string]: any;
}

export interface TestKurye {
  id: string;
  ad_soyad: string;
  telefon: string;
  arac_tipi: string;
  plaka: string;
  mahalle?: string;
  toplam_teslimat?: number;
  tamamlanan_siparis?: number;
  puan?: number;
  aktif_konum?: { mahalle: string; enlem: number; boylam: number };
  bakiye?: number;
  durum?: 'bosta' | 'molada' | 'yolda';
  askida_mi?: boolean;
  [key: string]: any;
}

export interface TestMusteri {
  id: string;
  ad_soyad: string;
  telefon: string;
  eposta: string;
  cuzdan_bakiyesi: number;
  varsayilan_adres_id: string;
  kayit_tarihi: string;
  askida_mi?: boolean;
  [key: string]: any;
}

export interface HakedisCekimTalebi {
  id: string;
  rol_tipi?: 'mutfak' | 'kurye' | string;
  mutfak_id?: string;
  kurye_id?: string;
  mutfak_adi?: string;
  kurye_adi?: string;
  tutar: number;
  iban: string;
  banka_adi?: string;
  hesap_sahibi: string;
  durum: 'beklemede' | 'odendi' | 'reddedildi';
  talep_tarihi: string;
  not?: string;
  [key: string]: any;
}

export interface ReklamAyarlari {
  tepeBantAktif: boolean;
  tepeMetin: string;
  afisAktif: boolean;
  afisBaslik: string;
  afisAciklama: string;
  afisGorselUrl: string;
  kareReklamAktif: boolean;
  kareBaslik: string;
  kareAciklama: string;
  kareGorselUrl: string;
  anaAfisListesi: AnaAfisOgesi[];
  tepeBantListesi: TepeBantOgesi[];
  kareReklamListesi: KareReklamOgesi[];
  gorselVerisi?: string;
  baslik?: string;
  aciklama?: string;
  rozet?: string;
  butonMetni?: string;
  butonHedefi?: string;
  [key: string]: any;
}

export interface TepeBantOgesi {
  id: string;
  metin: string;
  aktif_mi?: boolean;
  aktif?: boolean;
  butonMetni?: string;
  butonHedefi?: string;
  [key: string]: any;
}

export interface KareReklamOgesi {
  id: string;
  baslik: string;
  aciklama: string;
  gorsel_url?: string;
  gorselUrl?: string;
  aktif_mi?: boolean;
  aktif?: boolean;
  rozet?: string;
  butonMetni?: string;
  butonHedefi?: string;
  [key: string]: any;
}

export interface AnaAfisOgesi {
  id: string;
  baslik: string;
  aciklama?: string;
  altBaslik?: string;
  gorsel_url?: string;
  gorselUrl?: string;
  aktif_mi?: boolean;
  aktif?: boolean;
  rozet?: string;
  gorselVerisi?: string;
  gorselTipi?: 'arka_plan' | 'sag_taraf';
  butonMetni?: string;
  butonHedefi?: string;
  sira?: number;
  [key: string]: any;
}

export type AnaAfisAyari = ReklamAyarlari;

export interface TestVaryasyonSablonu {
  id?: string;
  baslik: string;
  kategori: string;
  aciklama: string;
  secenek_gruplari: any[];
  kimlik?: string;
  ad?: string;
  secenekler?: any[];
  [key: string]: any;
}

export interface AltKategori {
  id: string;
  ust_kategori_id?: string;
  ad: string;
  slug?: string;
  sira?: number;
  [key: string]: any;
}

export interface TestKullaniciKaydi {
  kimlik: string;
  ad_soyad: string;
  telefon: string;
  sifre: string;
  rol: string;
  isletme_adi?: string;
  [key: string]: any;
}

export interface TestIptalGerekcesi {
  kimlik: string;
  baslik: string;
}

export interface TestSiparisElemani {
  id: string;
  yemek_id: string;
  baslik: string;
  yemek_baslik?: string;
  fiyat: number;
  birim_fiyat?: number;
  adet: number;
  gorsel_url?: string;
  [key: string]: any;
}
