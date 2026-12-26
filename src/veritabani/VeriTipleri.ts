export type BelgeOnayDurumu = 'yuklenmedi' | 'beklemede' | 'onaylandi' | 'reddedildi';
export type BelgeBeyanTipi = 'var' | 'alacagim';
export type VergiBelgeTipi = 'vergi_levhali' | 'gvk_onayli';
export type SaticiTuru = 'ticari_isletme' | 'sube_alti_uretici';

export const VERGI_BELGE_TIPI_ETIKETLERI: Record<VergiBelgeTipi, string> = {
  vergi_levhali: 'Vergi Levhalı',
  gvk_onayli: 'GVK Onaylı',
};

export const SATICI_TURU_ETIKETLERI: Record<SaticiTuru, string> = {
  ticari_isletme: 'Ticari İşletme / Belgeli Mutfak',
  sube_alti_uretici: 'Şube Altı Üretici / Şef',
};

export interface MutfakBelgeleriTipi {
  // MEB Hijyen Eğitimi Sertifikası
  hijyenBeyan?: BelgeBeyanTipi;
  hijyenBelgesiVarMi?: boolean;
  hijyenBarkodNo?: string;
  hijyenKurum?: string;
  hijyenVerilisTarihi?: string;
  hijyenBelgeGorseliUrl?: string;
  hijyenOnayDurumu?: BelgeOnayDurumu;

  // Vergi / Muafiyet (Vergi Levhalı veya GVK 9/10 Esnaf Vergi Muafiyeti)
  vergiBelgeTipi?: VergiBelgeTipi;
  vergiLevhasiVarMi?: boolean;
  vergiNo?: string;
  muafiyetBeyan?: BelgeBeyanTipi;
  esnafMuafiyetVarMi?: boolean;
  vergiMuafiyetNo?: string;
  vergiDairesi?: string;
  muafiyetVerilisTarihi?: string;
  muafiyetBelgeGorseliUrl?: string;
  muafiyetOnayDurumu?: BelgeOnayDurumu;

  // Gıda Kayıt / İşletme Belgesi (Tarım Md.)
  gidaKayitBeyan?: BelgeBeyanTipi;
  gidaKayitVarMi?: boolean;
  gidaKayitNo?: string;
  gidaKayitKurum?: string;
  gidaKayitTarihi?: string;
  gidaKayitBelgeGorseliUrl?: string;
  gidaKayitOnayDurumu?: BelgeOnayDurumu;
}

export interface MutfakTipi {
  id: string;
  kimlik?: string;
  ad: string;
  mutfak_adi?: string;
  aciklama?: string;
  adres?: string;
  ilce?: string;
  mahalle?: string;
  min_siparis_tutari?: number;
  teslimat_ucreti?: number;
  puan: number;
  degerlendirme_sayisi?: number;
  gorsel_url?: string;
  hijyen_onayli_mi?: boolean;
  esnaf_muafiyet_onayli_mi?: boolean;
  vergi_levhasi_onayli_mi?: boolean;
  vergi_belge_tipi?: VergiBelgeTipi;
  satici_turu?: SaticiTuru;
  gida_kayit_onayli_mi?: boolean;
  onayli_mi?: boolean;
  onay_durumu?: string;
  acik_mi?: boolean;
  mola_durumu?: boolean;
  mola_bitis_zamani?: string;
  mola_bitis_saati?: string;
  calisma_saatleri?: string;
  hazirlanma_suresi?: string;
  belgeler?: MutfakBelgeleriTipi;
  tip?: string;
  askida_mi?: boolean;
}

export interface YemekTipi {
  id: string;
  mutfak_id: string;
  baslik: string;
  aciklama: string;
  fiyat: number;
  birim?: string; // Porsiyon, Adet, Kg, Gram, Litre, Dilim, Tepsi, Kavanoz, Tabak, Paket
  gunluk_stok?: number;
  kalan_stok?: number;
  sinirsiz_stok?: boolean;
  kategori: string;
  alt_kategori?: string;
  gorsel_url: string;
  populer?: boolean;
  puan: number;
  hazirlanma_suresi?: string;
  stokta_var_mi?: boolean;
  secenek_gruplari?: any[];
  tukendi_mi?: boolean;
  onay_durumu?: string;
  onayli_mi?: boolean;
  alerjenler?: string[];
  kalori_bilgisi?: {
    kalori: number;
    protein?: number;
    karbonhidrat?: number;
    yag?: number;
    porsiyon_bilgisi?: string;
  };
  tarif?: string;
  malzemeler?: string[];
}

export interface KategoriTipi {
  id: string;
  ad: string;
  slug: string;
  ikon: string;
  aciklama?: string;
  sira?: number;
}

export interface KampanyaTipi {
  id: string;
  baslik: string;
  aciklama: string;
  gorsel_url: string;
  gorselTipi?: 'arka_plan' | 'sag_taraf';
  link: string;
  aktif_mi: boolean;
}

export interface SepetElemaniTipi {
  id: string;
  yemek: YemekTipi;
  adet: number;
  birim_fiyat: number;
}

export type Yemek = YemekTipi;
export type Mutfak = MutfakTipi;

export interface OrtakSepet {
  kimlik: string;
  sepet_kodu: string;
  olusturan_musteri_kimligi: string;
  durum: 'aktif' | 'siparis_verildi' | 'iptal';
  olusturulma_tarihi?: string;
}

export interface OrtakSepetKatilimci {
  kimlik: string;
  ortak_sepet_kimligi: string;
  katilimci_adi: string;
  katilma_tarihi?: string;
}

export interface OrtakSepetElemani {
  kimlik: string;
  ortak_sepet_kimligi: string;
  ekleyen_katilimci_adi?: string;
  katilimci_adi?: string;
  katilimci_kimligi?: string;
  yemek_kimligi: string;
  yemek_basligi?: string;
  adet: number;
  birim_fiyat?: number;
  fiyat: number;
  yemek?: YemekTipi;
}

export interface MusteriAdresi {
  id?: string;
  kimlik?: string;
  musteri_kimligi?: string;
  baslik?: string;
  adres_basligi?: string;
  adres_tarifi?: string;
  acik_adres_tarifi?: string;
  mahalle?: string;
  cadde_sokak?: string;
  ilce?: string;
  il?: string;
  bina_no?: string;
  kat?: string;
  daire_no?: string;
  telefon?: string;
  varsayilan_mi?: boolean;
  olusturma_tarihi?: string;
  enlem?: number;
  boylam?: number;
}

export interface GelAlSubesi {
  id?: string;
  kimlik?: string;
  ad: string;
  adres: string;
  ilce?: string;
  mahalle?: string;
  telefon?: string;
  acik_mi?: boolean;
  calisma_saatleri?: string;
  hazirlanma_suresi?: string;
  enlem?: number;
  boylam?: number;
  // 🎥 Şubeye Özel YouTube Canlı Yayın ve Vitrin Alanları (Sadece Şube İçindir)
  youtube_canli_yayin_linki?: string;
  canli_yayin_aktif_mi?: boolean;
  gorsel?: string;
  aciklama?: string;
  puan?: number;
  degerlendirme_sayisi?: number;
  acilis_saati?: string;
  kapanis_saati?: string;
  hijyen_puani?: number;
}

export interface Kullanici {
  id?: string;
  kimlik?: string;
  firebase_uid?: string;
  ad_soyad: string;
  telefon: string;
  eposta?: string;
  rol: string;
  isletme_adi?: string;
  sube_id?: string;
  arac_tipi?: string;
  plaka?: string;
  ilce?: string;
  guvenlik_sorusu?: string;
  guvenlik_cevabi?: string;
  onayli_mi?: boolean;
  olusturma_tarihi?: string;
}

export type KullaniciRolu = 'musteri' | 'asci' | 'kurye' | 'yonetici' | 'sube_admin' | 'ev_mutfagi' | 'ticari_restoran' | string;

export interface SepetElemani {
  id: string;
  musteri_id?: string;
  yemek_id?: string;
  yemek?: YemekTipi;
  adet: number;
  birim_fiyat: number;
  secilen_ekstralar?: any[];
  mutfak_id?: string;
  mutfak?: MutfakTipi;
  eklenme_tarihi?: string;
  coklu_menu_mu?: boolean;
  coklu_menu_baslik?: string;
  coklu_menu_gorsel?: string;
  secilen_ogeler?: Array<{
    id: string;
    baslik: string;
    not?: string;
  }>;
  varyasyon?: string;
}

export interface FiltreKriterleri {
  aramaMetni?: string;
  kategori?: string;
  altKategori?: string;
  subeId?: string;
  subeAdi?: string;
  minPuan?: number;
  minFiyat?: number;
  maxFiyat?: number;
  maksFiyat?: number;
  sadecePopuler?: boolean;
  siralama?: 'varsayilan' | 'fiyat_artan' | 'fiyat_azalan' | 'puan_azalan';
}

export interface KuryeCanliKonumVerisi {
  kimlik?: string;
  siparis_id: string;
  kurye_id?: string;
  enlem: number;
  boylam: number;
  kurye_adi: string;
  kurye_telefon: string;
  arac_tipi?: string;
  plaka?: string;
  tahmini_dakika?: number;
  kalan_dakika?: number;
  kalan_metre?: number;
  anlik_hiz_kmh?: number;
  tamamlandi_mi?: boolean;
  guncellenme_zamani?: string;
  guncellenme_tarihi?: string;
}
export interface KuryeAyarlari {
  id: string; // 'genel_ayarlar' ID'si olacak
  taban_ucret: number;
  km_basi_ucret: number;
  elektrikli_bonusu: number;
  yagmurlu_hava_carpani: number;
  gece_vardiyasi_primi: number;
  ucretsiz_teslimat_aktif?: boolean;
  ucretsiz_teslimat_esigi?: number;
}

export interface KomisyonAyarTipi {
  id: string; // 'genel_komisyon' veya mutfakId bazlı
  tip: 'genel' | 'mutfak' | 'kategori' | 'urun';
  hedefId?: string; // Mutfak ID, Kategori ID veya Yemek ID
  oran: number; // Yüzde oranı (örneğin 15 için %15)
  platformSabitUcret?: number; // Ek hizmet bedeli
  aktif_mi: boolean;
  olusturma_tarihi?: string;
  guncellenme_tarihi?: string;
}

export interface MutfakAfisi {
  id?: string;
  mutfak_id: string;
  mutfak_adi: string;
  rozet?: string;
  baslik: string;
  aciklama?: string;
  gorsel_url?: string;
  aktif_mi: boolean;
  onay_durumu?: 'beklemede' | 'onaylandi' | 'reddedildi';
  onayli_mi?: boolean;
  konum_y?: number;
  sira?: number;
  red_nedeni?: string;
}

export interface CokluMenuKalemiTipi {
  id: string;
  sira: number;
  ad: string;
  aciklama: string;
  fiyat: number;
  gorsel_url: string;
  not_izinli_mi?: boolean;
  varsayilan_secili?: boolean;
  zorunlu_mu?: boolean;
  alerjenler?: string[];
  kalori_bilgisi?: {
    kalori: number;
    protein?: number;
    karbonhidrat?: number;
    yag?: number;
    porsiyon_bilgisi?: string;
  };
  tarif?: string;
  malzemeler?: string[];
}

export interface CokluMenuTipi {
  id: string;
  mutfak_id: string;
  mutfak_adi?: string;
  baslik: string;
  aciklama?: string;
  fiyat_tipi: 'paket' | 'kalem_toplam';
  fiyat: number;
  hazirlanma_suresi?: string;
  kapak_gorselleri: string[];
  kalemler: CokluMenuKalemiTipi[];
  stokta_var_mi?: boolean;
  tukendi_mi?: boolean;
  onay_durumu?: string;
  onayli_mi?: boolean;
  olusturma_tarihi?: string;
  guncellenme_tarihi?: string;
}

export interface SistemUyariBandiAyar {
  id?: string;
  aktif_mi: boolean;
  metin: string;
  vurgu_tipi?: 'uyari' | 'bilgi' | 'acil';
  guncellenme_tarihi?: string;
}

export interface SistemDurumuAyari {
  id?: string;
  bakim_modu_aktif: boolean;
  baslik?: string;
  mesaj?: string;
  tahmini_sure?: string;
  guncellenme_tarihi?: string;
}

