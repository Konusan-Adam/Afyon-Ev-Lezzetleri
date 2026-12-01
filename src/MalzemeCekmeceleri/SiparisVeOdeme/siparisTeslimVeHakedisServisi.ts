import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeGetir, belgeKaydet, koleksiyonGetir } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { KomisyonAyarTipi } from '@/src/veritabani/VeriTipleri';
import { komisyonHesapla } from '@/src/MalzemeCekmeceleri/komisyonServisi';
import { hakedisHareketiYazVeyaGuncelle } from './hakedisHareketiServisi';

export interface TamamlananSiparisOzeti {
  id: string;
  siparis_kodu: string;
  mutfak_id: string;
  sube_id?: string;
  toplam_tutar: number;
  teslimat_ucreti: number;
  urun_tutari: number;
  komisyon_tutari: number;
  platform_bedeli: number;
  net_hakedis: number;
  durum: 'teslim_edildi';
  teslim_tarihi: string;
}

export async function siparisTeslimVeHakedisIsle(
  siparisId: string,
  mevcutVeri?: any
): Promise<TamamlananSiparisOzeti | null> {
  const [genelSiparis, subeSiparisi] = canliFirebaseAktifMi()
    ? await Promise.all([
        belgeGetir<any>('siparisler', siparisId),
        belgeGetir<any>('sube_siparisleri', siparisId),
      ])
    : [null, null];

  const kaynak = { ...(subeSiparisi || {}), ...(mevcutVeri || {}), ...(genelSiparis || {}) };
  const toplamTutar = Math.max(
    0,
    Number(kaynak.toplam_tutar ?? kaynak.toplamTutar ?? kaynak.tutar ?? 0) || 0
  );
  const teslimatUcreti = Math.max(
    0,
    Number(kaynak.teslimat_ucreti ?? kaynak.teslimatUcreti ?? subeSiparisi?.teslimat_ucreti ?? 0) || 0
  );
  const mutfakId = String(kaynak.mutfak_id || kaynak.sube_id || subeSiparisi?.sube_id || '');
  const siparisKodu = String(kaynak.siparis_kodu || kaynak.siparisKodu || siparisId);
  const teslimTarihi = new Date().toISOString();

  const komisyonAyarlari = canliFirebaseAktifMi()
    ? await koleksiyonGetir<KomisyonAyarTipi>('komisyon_ayarlari')
    : [];
  const hesaplanan = komisyonHesapla(toplamTutar, komisyonAyarlari, mutfakId, teslimatUcreti);

  const tamamlananKayit: TamamlananSiparisOzeti = {
    id: siparisId,
    siparis_kodu: siparisKodu,
    mutfak_id: mutfakId,
    ...(kaynak.sube_id || subeSiparisi?.sube_id
      ? { sube_id: String(kaynak.sube_id || subeSiparisi?.sube_id) }
      : {}),
    toplam_tutar: toplamTutar,
    teslimat_ucreti: teslimatUcreti,
    urun_tutari: hesaplanan.urunTutari,
    komisyon_tutari: hesaplanan.komisyonTutari,
    platform_bedeli: hesaplanan.platformBedeli,
    net_hakedis: hesaplanan.netHakedis,
    durum: 'teslim_edildi',
    teslim_tarihi: teslimTarihi,
  };

  if (canliFirebaseAktifMi()) {
    await belgeKaydet('tamamlanan_siparisler', siparisId, {
      ...tamamlananKayit,
      ...(kaynak.odeme_yontemi ? { odeme_yontemi: kaynak.odeme_yontemi } : {}),
      ...(kaynak.odemeDurumu || kaynak.odeme_durumu
        ? { odeme_durumu: kaynak.odemeDurumu || kaynak.odeme_durumu }
        : {}),
    });

    if (genelSiparis) {
      await belgeKaydet('siparisler', siparisId, {
        durum: 'teslim_edildi',
        asama: 'teslim_edildi',
        teslimat_ucreti: teslimatUcreti,
        urun_tutari: hesaplanan.urunTutari,
        komisyon_tutari: hesaplanan.komisyonTutari,
        platform_bedeli: hesaplanan.platformBedeli,
        net_hakedis: hesaplanan.netHakedis,
      });
    }

    await hakedisHareketiYazVeyaGuncelle({
      siparisId,
      siparisKodu,
      mutfakId,
      subeId: tamamlananKayit.sube_id,
      toplamTutar,
      teslimatUcreti,
      urunTutari: hesaplanan.urunTutari,
      komisyonTutari: hesaplanan.komisyonTutari,
      platformBedeli: hesaplanan.platformBedeli,
      netHakedis: hesaplanan.netHakedis,
      tarih: teslimTarihi,
    });
  }

  return tamamlananKayit;
}
