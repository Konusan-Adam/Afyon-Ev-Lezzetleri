import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeKaydet, koleksiyonSorgulaGetir } from '@/src/veritabani/FirebaseKoleksiyonServisi';

export interface HakedisHareketVerisi {
  siparisId: string;
  siparisKodu: string;
  mutfakId: string;
  subeId?: string;
  kuryeId?: string;
  toplamTutar: number;
  teslimatUcreti: number;
  kuryePayi?: number;
  urunTutari: number;
  komisyonOrani?: number;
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
    ...(veri.kuryeId ? { kurye_id: veri.kuryeId } : {}),
    toplam_tutar: veri.toplamTutar,
    teslimat_ucreti: veri.teslimatUcreti,
    kurye_payi: veri.kuryePayi ?? veri.teslimatUcreti,
    urun_tutari: veri.urunTutari,
    komisyon_orani: veri.komisyonOrani ?? 0,
    komisyon_tutari: veri.komisyonTutari,
    platform_bedeli: veri.platformBedeli,
    net_hakedis: veri.netHakedis,
    durum: 'tahakkuk_etti',
    tarih: veri.tarih,
  };

  try {
    const mevcutlar = await koleksiyonSorgulaGetir<{ id: string }>(
      'hakedis_hareketleri',
      'siparis_id',
      veri.siparisId,
      20
    );

    if (mevcutlar.length > 0) {
      await Promise.all(
        mevcutlar.map((belge) =>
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
