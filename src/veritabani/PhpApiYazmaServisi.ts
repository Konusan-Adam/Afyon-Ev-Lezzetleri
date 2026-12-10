import { phpPostIstegi } from './PhpApiIstekYardimcisi';
import { phpKoleksiyonDegisikligiBildir } from './PhpApiOlayVeriyolu';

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

export async function phpSubeStokDus(
  kalemler: Array<{ urunId: string; adet: number }>
): Promise<void> {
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

export async function phpSubeStokIade(
  kalemler: Array<{ urunId: string; adet: number }>
): Promise<void> {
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
