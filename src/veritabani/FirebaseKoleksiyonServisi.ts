import { canliFirebaseAktifMi } from './FirebaseIstemcisi';
import {
  phpAktifSiparisleriGetir,
  phpBelgeGetir,
  phpKoleksiyonBelgeIdleriyleGetir,
  phpKoleksiyonCokluSorgulaGetir,
  phpKoleksiyonGetir,
  phpKoleksiyonSorgulaGetir,
} from './PhpApiOkumaServisi';
import {
  phpBelgeEkle,
  phpBelgeKaydet,
  phpBelgeSil,
  phpSiparisOlusturAtomik,
  phpFcmTokenKaydet,
} from './PhpApiYazmaServisi';
import {
  phpAktifSiparisleriDinle,
  phpBelgeCanliDinle,
  phpKoleksiyonBelgeIdleriyleDinle,
  phpKoleksiyonCokluFiltreliDinle,
  phpKoleksiyonuCanliDinle,
  phpKoleksiyonuFiltreliDinle,
} from './PhpApiCanliDinlemeServisi';
import { tanimsizAlanlariTemizle } from './PhpApiIstekYardimcisi';

export {
  canliFirebaseAktifMi,
  phpAktifSiparisleriGetir,
  phpAktifSiparisleriDinle,
  phpSiparisOlusturAtomik,
  phpFcmTokenKaydet,
};

export async function koleksiyonGetir<T>(koleksiyonAdi: string, maks: number = 300): Promise<T[]> {
  return phpKoleksiyonGetir<T>(koleksiyonAdi, maks);
}

export async function koleksiyonSorgulaGetir<T>(
  koleksiyonAdi: string,
  alan: string,
  deger: string | number | boolean,
  maks: number = 50
): Promise<T[]> {
  return phpKoleksiyonSorgulaGetir<T>(koleksiyonAdi, alan, deger, maks);
}

export async function koleksiyonCokluSorgulaGetir<T>(
  koleksiyonAdi: string,
  alan: string,
  degerler: Array<string | number | boolean>,
  maks: number = 50
): Promise<T[]> {
  return phpKoleksiyonCokluSorgulaGetir<T>(koleksiyonAdi, alan, degerler, maks);
}

export async function koleksiyonBelgeIdleriyleGetir<T>(
  koleksiyonAdi: string,
  belgeIdleri: string[],
  maks: number = 10
): Promise<T[]> {
  return phpKoleksiyonBelgeIdleriyleGetir<T>(koleksiyonAdi, belgeIdleri, maks);
}

export function koleksiyonuCanliDinle<T>(
  koleksiyonAdi: string,
  geriCagirim: (veriler: T[]) => void,
  maks: number = 300
): () => void {
  return phpKoleksiyonuCanliDinle<T>(koleksiyonAdi, geriCagirim, maks);
}

export function koleksiyonuFiltreliDinle<T>(
  koleksiyonAdi: string,
  alan: string,
  deger: string | number | boolean,
  geriCagirim: (veriler: T[]) => void,
  maks: number = 50
): () => void {
  return phpKoleksiyonuFiltreliDinle<T>(koleksiyonAdi, alan, deger, geriCagirim, maks);
}

export function koleksiyonCokluFiltreliDinle<T>(
  koleksiyonAdi: string,
  alan: string,
  degerler: Array<string | number | boolean>,
  geriCagirim: (veriler: T[]) => void,
  maks: number = 50
): () => void {
  return phpKoleksiyonCokluFiltreliDinle<T>(koleksiyonAdi, alan, degerler, geriCagirim, maks);
}

export function koleksiyonBelgeIdleriyleDinle<T>(
  koleksiyonAdi: string,
  belgeIdleri: string[],
  geriCagirim: (veriler: T[]) => void,
  maks: number = 10
): () => void {
  return phpKoleksiyonBelgeIdleriyleDinle<T>(koleksiyonAdi, belgeIdleri, geriCagirim, maks);
}

export function belgeCanliDinle<T>(
  koleksiyonAdi: string,
  belgeId: string,
  geriCagirim: (veri: T | null) => void
): () => void {
  return phpBelgeCanliDinle<T>(koleksiyonAdi, belgeId, geriCagirim);
}

export async function belgeKaydet(
  koleksiyonAdi: string,
  belgeId: string,
  veri: Record<string, unknown> | object
): Promise<boolean> {
  const temizVeri = tanimsizAlanlariTemizle(veri as Record<string, unknown>);
  return phpBelgeKaydet(koleksiyonAdi, belgeId, temizVeri);
}

export async function belgeGetir<T>(koleksiyonAdi: string, belgeId: string): Promise<T | null> {
  return phpBelgeGetir<T>(koleksiyonAdi, belgeId);
}

export async function belgeSil(koleksiyonAdi: string, belgeId: string): Promise<boolean> {
  return phpBelgeSil(koleksiyonAdi, belgeId);
}

export async function belgeEkle(
  koleksiyonAdi: string,
  veri: Record<string, unknown> | object
): Promise<string | null> {
  const temizVeri = tanimsizAlanlariTemizle(veri as Record<string, unknown>);
  return phpBelgeEkle(koleksiyonAdi, temizVeri);
}
