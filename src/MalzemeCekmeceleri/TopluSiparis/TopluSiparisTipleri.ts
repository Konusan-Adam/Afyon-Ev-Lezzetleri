import { TopluOlcuBirimi } from './OlcuSozlugu';

export type TopluSiparisDurumu =
  | 'acik'
  | 'kismi_alindi'
  | 'hedef_doldu'
  | 'uretimde'
  | 'teslim_edildi'
  | 'iptal';

export interface TopluSiparisPayi {
  id: string;
  talep_id: string;
  talep_kodu: string;
  mutfak_id: string;
  mutfak_adi: string;
  alinan_miktar: number;
  birim_fiyat: number;
  toplam_hakedis: number;
  komisyon_orani?: number;
  komisyon_tutari?: number;
  net_hakedis?: number;
  olcu_birimi: TopluOlcuBirimi;
  standart_onaylandi_mi: boolean;
  durum: 'ustlenildi' | 'hazirlaniyor' | 'teslime_hazir' | 'teslim_edildi' | 'iptal';
  olusturma_tarihi: string;
}

export interface TopluSiparisTalebi {
  id: string;
  talep_kodu: string;
  musteri_id: string;
  musteri_adi: string;
  musteri_telefon: string;
  urun_id: string;
  urun_adi: string;
  kategori: string;
  olcu_birimi: TopluOlcuBirimi;
  standart_aciklama: string;
  min_gramaj: number;
  en_az_miktar?: number;
  toplam_miktar: number;
  kalan_miktar: number;
  ustlenilen_miktar: number;
  alinan_miktar?: number;
  odeme_durumu?: string;
  birim_fiyat: number;
  ara_toplam?: number;
  teslimat_ucreti?: number;
  toplam_tutar: number;
  komisyon_orani?: number;
  ihale_zaman_asimi_saat?: number;
  teslim_tarihi: string;
  teslim_saati: string;
  teslimat_mahalle: string;
  teslimat_adres: string;
  notlar?: string;
  durum: TopluSiparisDurumu;
  standart_onayi: boolean;
  olusturma_tarihi: string;
  paylar?: TopluSiparisPayi[];
}

export interface YeniTopluTalepGirdisi {
  musteri_id: string;
  musteri_adi: string;
  musteri_telefon: string;
  urun_id: string;
  urun_adi: string;
  kategori: string;
  olcu_birimi: TopluOlcuBirimi;
  standart_aciklama: string;
  min_gramaj: number;
  en_az_miktar?: number;
  toplam_miktar: number;
  birim_fiyat: number;
  teslimat_ucreti?: number;
  komisyon_orani?: number;
  ihale_zaman_asimi_saat?: number;
  teslim_tarihi: string;
  teslim_saati: string;
  teslimat_mahalle: string;
  teslimat_adres: string;
  notlar?: string;
  standart_onayi: boolean;
}
