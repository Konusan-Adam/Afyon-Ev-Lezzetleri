import { phpPostIstegi } from './PhpApiIstekYardimcisi';
import { phpKoleksiyonDegisikligiBildir } from './PhpApiOlayVeriyolu';

export interface StokDusumKalemi {
  urunId: string;
  adet: number;
}

export interface FcmTokenKayitBilgisi {
  koleksiyon: 'mutfaklar' | 'gel_al_subeleri' | 'kullanicilar';
  hedef_tablo: 'mutfaklar' | 'gel_al_subeleri' | 'kullanicilar';
  hedef_id: string;
  fcm_token: string;
}

export async function phpBelgeKaydet(
  koleksiyonAdi: string,
  belgeId: string,
  veri: Record<string, unknown>
): Promise<boolean> {
  try {
    const yanit = await phpPostIstegi('belge_kaydet', {
      koleksiyon: koleksiyonAdi,
      belge_id: belgeId,
      veri,
      merge: true,
    });
    if (yanit.durum === 'basarili') {
      phpKoleksiyonDegisikligiBildir(koleksiyonAdi);
      return true;
    }
    console.error(`PHP API ${koleksiyonAdi} yazma hatası:`, yanit.mesaj);
    return false;
  } catch (hata) {
    console.error(`PHP API ${koleksiyonAdi} yazma hatası:`, hata);
    return false;
  }
}

export async function phpSiparisOlusturAtomik(
  koleksiyonAdi: string,
  belgeId: string,
  veri: Record<string, unknown>,
  stokKalemleri?: StokDusumKalemi[]
): Promise<boolean> {
  const govde: Record<string, unknown> = {
    koleksiyon: koleksiyonAdi,
    belge_id: belgeId,
    veri,
  };
  if (Array.isArray(stokKalemleri) && stokKalemleri.length > 0) {
    govde.stok_kalemleri = stokKalemleri;
  }

  const yanit = await phpPostIstegi('siparis_olustur_atomik', govde);
  if (yanit.durum === 'basarili') {
    phpKoleksiyonDegisikligiBildir(koleksiyonAdi);
    if (Array.isArray(stokKalemleri) && stokKalemleri.length > 0) {
      phpKoleksiyonDegisikligiBildir('sube_stoklari');
    }
    return true;
  }
  throw new Error(yanit.mesaj || 'Sipariş atomik olarak oluşturulamadı.');
}

export async function phpFcmTokenKaydet(bilgi: FcmTokenKayitBilgisi): Promise<boolean> {
  try {
    const yanit = await phpPostIstegi('fcm_token_kaydet', {
      koleksiyon: bilgi.koleksiyon,
      hedef_tablo: bilgi.hedef_tablo,
      hedef_id: bilgi.hedef_id,
      fcm_token: bilgi.fcm_token,
    });
    if (yanit.durum === 'basarili') {
      return true;
    }
    console.warn(`PHP API fcm_token_kaydet uyarısı (${bilgi.hedef_tablo}):`, yanit.mesaj);
    return false;
  } catch (hata) {
    console.warn('PHP API fcm_token_kaydet hatası:', hata);
    return false;
  }
}

export async function phpBelgeEkle(
  koleksiyonAdi: string,
  veri: Record<string, unknown>
): Promise<string | null> {
  try {
    const yanit = await phpPostIstegi('belge_ekle', {
      koleksiyon: koleksiyonAdi,
      veri,
    });
    if (yanit.durum === 'basarili' && yanit.id) {
      phpKoleksiyonDegisikligiBildir(koleksiyonAdi);
      return yanit.id;
    }
    console.error(`PHP API ${koleksiyonAdi} ekleme hatası:`, yanit.mesaj);
    return null;
  } catch (hata) {
    console.error(`PHP API ${koleksiyonAdi} ekleme hatası:`, hata);
    return null;
  }
}

export async function phpBelgeSil(
  koleksiyonAdi: string,
  belgeId: string
): Promise<boolean> {
  try {
    const yanit = await phpPostIstegi('belge_sil', {
      koleksiyon: koleksiyonAdi,
      belge_id: belgeId,
    });
    if (yanit.durum === 'basarili') {
      phpKoleksiyonDegisikligiBildir(koleksiyonAdi);
      return true;
    }
    console.error(`PHP API ${koleksiyonAdi} silme hatası:`, yanit.mesaj);
    return false;
  } catch (hata) {
    console.error(`PHP API ${koleksiyonAdi} silme hatası:`, hata);
    return false;
  }
}

export async function phpSubeStokDus(kalemler: StokDusumKalemi[]): Promise<void> {
  if (kalemler.length === 0) return;
  const yanit = await phpPostIstegi('sube_stok_dus', {
    koleksiyon: 'sube_stoklari',
    kalemler,
  });
  if (yanit.durum !== 'basarili') {
    throw new Error(yanit.mesaj || 'Şube stoku düşülemedi.');
  }
  phpKoleksiyonDegisikligiBildir('sube_stoklari');
}

export async function phpSubeStokIade(kalemler: StokDusumKalemi[]): Promise<void> {
  if (kalemler.length === 0) return;
  try {
    await phpPostIstegi('sube_stok_iade', {
      koleksiyon: 'sube_stoklari',
      kalemler,
    });
    phpKoleksiyonDegisikligiBildir('sube_stoklari');
  } catch (hata) {
    console.warn('PHP API şube stok geri yükleme uyarısı:', hata);
  }
}
