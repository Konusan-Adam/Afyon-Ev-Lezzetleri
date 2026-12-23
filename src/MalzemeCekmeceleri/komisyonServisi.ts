import { KomisyonAyarTipi } from '@/src/veritabani/VeriTipleri';

export interface KomisyonHesapSonucu {
  urunTutari: number;
  komisyonOrani: number;
  komisyonTutari: number;
  platformBedeli: number;
  netHakedis: number;
}

export const urunBedeliHesapla = (toplamTutar: number, teslimatUcreti: number = 0): number => {
  const toplam = Math.max(0, Number(toplamTutar) || 0);
  const teslimat = Math.max(0, Number(teslimatUcreti) || 0);
  return Math.max(0, Math.round((toplam - teslimat) * 100) / 100);
};

export const komisyonHesapla = (
  toplamTutar: number,
  ayarlar: KomisyonAyarTipi[],
  mutfakId: string,
  teslimatUcreti: number = 0
): KomisyonHesapSonucu => {
  const urunTutari = urunBedeliHesapla(toplamTutar, teslimatUcreti);
  const temizMutfakId = String(mutfakId || '').trim();

  // Şube siparişlerinde mutfak_id boş bırakılır; yalnızca kurye payı hesaplanır, mutfak hakedişi yazılmaz.
  if (!temizMutfakId) {
    return {
      urunTutari,
      komisyonOrani: 0,
      komisyonTutari: 0,
      platformBedeli: 0,
      netHakedis: 0,
    };
  }

  const mutfakAyari = ayarlar.find((a) => a.tip === 'mutfak' && a.hedefId === temizMutfakId && a.aktif_mi);
  const genelAyar = ayarlar.find((a) => a.tip === 'genel' && a.aktif_mi);
  const aktifAyar = mutfakAyari || genelAyar;

  if (!aktifAyar) {
    return {
      urunTutari,
      komisyonOrani: 0,
      komisyonTutari: 0,
      platformBedeli: 0,
      netHakedis: urunTutari,
    };
  }

  const komisyonOrani = Math.max(0, Number(aktifAyar.oran) || 0);
  const komisyonTutari = Math.round(((urunTutari * komisyonOrani) / 100) * 100) / 100;
  const platformBedeli = Math.max(0, Number(aktifAyar.platformSabitUcret) || 0);
  const netHakedis = Math.max(0, Math.round((urunTutari - komisyonTutari - platformBedeli) * 100) / 100);

  return {
    urunTutari,
    komisyonOrani,
    komisyonTutari,
    platformBedeli,
    netHakedis,
  };
};

