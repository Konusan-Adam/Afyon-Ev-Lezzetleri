import { collection, getDocs, query, where } from 'firebase/firestore';
import { firebaseVeritabani, canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeKaydet } from '@/src/veritabani/FirebaseKoleksiyonServisi';

export interface HakedisHareketVerisi {
  siparisId: string;
  siparisKodu: string;
  mutfakId: string;
  subeId?: string;
  toplamTutar: number;
  teslimatUcreti: number;
  urunTutari: number;
  komisyonTutari: number;
  platformBedeli: number;
  netHakedis: number;
  tarih: string;
}

export async function hakedisHareketiYazVeyaGuncelle(veri: HakedisHareketVerisi): Promise<void> {
  if (!canliFirebaseAktifMi()) return;

  const hakedisYuk = {
    siparis_id: veri.siparisId,
    siparis_kodu: veri.siparisKodu,
    mutfak_id: veri.mutfakId,
    ...(veri.subeId ? { sube_id: veri.subeId } : {}),
    toplam_tutar: veri.toplamTutar,
    teslimat_ucreti: veri.teslimatUcreti,
    urun_tutari: veri.urunTutari,
    komisyon_tutari: veri.komisyonTutari,
    platform_bedeli: veri.platformBedeli,
    net_hakedis: veri.netHakedis,
    durum: 'tahakkuk_etti',
    tarih: veri.tarih,
  };

  try {
    const sorgu = query(
      collection(firebaseVeritabani, 'hakedis_hareketleri'),
      where('siparis_id', '==', veri.siparisId)
    );
    const snap = await getDocs(sorgu);

    if (!snap.empty) {
      await Promise.all(
        snap.docs.map((belge) =>
          belgeKaydet('hakedis_hareketleri', belge.id, {
            id: belge.id,
            ...hakedisYuk,
          })
        )
      );
      return;
    }
  } catch (hata) {
    console.warn('Mevcut hakediş hareketleri sorgulanamadı, doğrudan kayıt açılıyor:', hata);
  }

  await belgeKaydet('hakedis_hareketleri', veri.siparisId, {
    id: veri.siparisId,
    ...hakedisYuk,
  });
}
