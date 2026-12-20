export type BildirimHedefRol =
  | 'tumu'
  | 'musteri'
  | 'mutfak'
  | 'sube'
  | 'kurye'
  | 'admin';

export type SistemBildirimTuru =
  | 'sistem'
  | 'kampanya'
  | 'toplu_ihale'
  | 'siparis'
  | 'uyari'
  | 'duyuru';

export type BildirimOnceligi = 'normal' | 'onemli' | 'acil';

export interface SistemBildirimi {
  id: string;
  baslik: string;
  mesaj: string;
  tur: SistemBildirimTuru;
  oncelik: BildirimOnceligi;
  hedef_rol: BildirimHedefRol;
  hedef_id?: string;
  gonderen_rol?: string;
  gonderen_adi?: string;
  tiklama_eylemi?: string;
  hedef_url?: string;
  fcm_gonderildi_mi?: boolean | number;
  aktif_mi?: boolean | number;
  bitis_tarihi?: string;
  olusturma_tarihi?: string;
}

export interface MusteriSistemBildirimi extends SistemBildirimi {
  okundu_mu: boolean;
}
