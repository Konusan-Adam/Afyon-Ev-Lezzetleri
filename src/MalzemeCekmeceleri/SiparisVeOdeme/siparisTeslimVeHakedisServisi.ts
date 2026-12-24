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
  kurye_id?: string;
  toplam_tutar: number;
  teslimat_ucreti: number;
  kurye_payi: number;
  urun_tutari: number;
  komisyon_orani: number;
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
  const gelAlMi = kaynak.teslimat_tipi === 'gel_al';
  const teslimatUcreti = gelAlMi
    ? 0
    : Math.max(
        0,
        Number(kaynak.teslimat_ucreti ?? kaynak.teslimatUcreti ?? subeSiparisi?.teslimat_ucreti ?? 0) || 0
      );
  const kuryePayi = gelAlMi
    ? 0
    : Math.max(
        0,
        Number(kaynak.kurye_payi ?? kaynak.kuryePayi ?? teslimatUcreti) || 0
      );

  const subeId = String(kaynak.sube_id || subeSiparisi?.sube_id || '').trim();
  const hamMutfakId = String(kaynak.mutfak_id || '').trim();
  const subeSiparisiMi = Boolean(
    subeSiparisi ||
      kaynak.siparis_kaynagi === 'sube' ||
      (subeId && (!hamMutfakId || hamMutfakId === subeId || subeId.startsWith('sube')))
  );
  const mutfakId = subeSiparisiMi ? '' : hamMutfakId;
  const kuryeId = kaynak.kurye_id ? String(kaynak.kurye_id).trim() : '';
  const siparisKodu = String(kaynak.siparis_kodu || kaynak.siparisKodu || siparisId);
  const teslimTarihi = new Date().toISOString();

  const komisyonAyarlari = canliFirebaseAktifMi()
    ? await koleksiyonGetir<KomisyonAyarTipi>('komisyon_ayarlari')
    : [];
  const hesaplanan = komisyonHesapla(toplamTutar, komisyonAyarlari, mutfakId, teslimatUcreti);

  let komisyonOrani = hesaplanan.komisyonOrani;
  let komisyonTutari = hesaplanan.komisyonTutari;
  let platformBedeli = hesaplanan.platformBedeli;
  let netHakedis = hesaplanan.netHakedis;

  // Mutfak siparişinde aktif komisyon ayarı yoksa ancak sipariş üzerinde oran kayıtlıysa tutarlı koru
  if (!subeSiparisiMi && mutfakId && komisyonOrani === 0 && Number(kaynak.komisyon_orani) > 0) {
    komisyonOrani = Math.max(0, Number(kaynak.komisyon_orani) || 0);
    komisyonTutari = Math.round(((hesaplanan.urunTutari * komisyonOrani) / 100) * 100) / 100;
    platformBedeli = Math.max(0, Number(kaynak.platform_bedeli ?? platformBedeli) || 0);
    netHakedis = Math.max(0, Math.round((hesaplanan.urunTutari - komisyonTutari - platformBedeli) * 100) / 100);
  }

  const tamamlananKayit: TamamlananSiparisOzeti = {
    id: siparisId,
    siparis_kodu: siparisKodu,
    mutfak_id: mutfakId,
    ...(subeId ? { sube_id: subeId } : {}),
    ...(kuryeId ? { kurye_id: kuryeId } : {}),
    toplam_tutar: toplamTutar,
    teslimat_ucreti: teslimatUcreti,
    kurye_payi: kuryePayi,
    urun_tutari: hesaplanan.urunTutari,
    komisyon_orani: komisyonOrani,
    komisyon_tutari: komisyonTutari,
    platform_bedeli: platformBedeli,
    net_hakedis: netHakedis,
    durum: 'teslim_edildi',
    teslim_tarihi: teslimTarihi,
  };

  if (canliFirebaseAktifMi()) {
    await belgeKaydet('tamamlanan_siparisler', siparisId, {
      ...tamamlananKayit,
      ...(kaynak.musteri_eposta ? { musteri_eposta: kaynak.musteri_eposta } : {}),
      ...(kaynak.odeme_yontemi ? { odeme_yontemi: kaynak.odeme_yontemi } : {}),
      ...(kaynak.odemeDurumu || kaynak.odeme_durumu
        ? { odeme_durumu: kaynak.odemeDurumu || kaynak.odeme_durumu }
        : {}),
      ...(kaynak.teslimat_tipi ? { teslimat_tipi: kaynak.teslimat_tipi } : {}),
    });

    if (genelSiparis) {
      await belgeKaydet('siparisler', siparisId, {
        mutfak_id: mutfakId,
        ...(subeId ? { sube_id: subeId } : {}),
        ...(kuryeId ? { kurye_id: kuryeId } : {}),
        durum: 'teslim_edildi',
        asama: 'teslim_edildi',
        teslimat_ucreti: teslimatUcreti,
        kurye_payi: kuryePayi,
        urun_tutari: hesaplanan.urunTutari,
        komisyon_orani: komisyonOrani,
        komisyon_tutari: komisyonTutari,
        platform_bedeli: platformBedeli,
        net_hakedis: netHakedis,
      });
    }

    await hakedisHareketiYazVeyaGuncelle({
      siparisId,
      siparisKodu,
      mutfakId,
      subeId: tamamlananKayit.sube_id,
      kuryeId: tamamlananKayit.kurye_id,
      toplamTutar,
      teslimatUcreti,
      kuryePayi,
      urunTutari: hesaplanan.urunTutari,
      komisyonOrani,
      komisyonTutari,
      platformBedeli,
      netHakedis,
      tarih: teslimTarihi,
    });
  }

  return tamamlananKayit;
}
