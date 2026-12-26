import { useState, useEffect, useCallback } from 'react';
import {
  belgeCanliDinle,
  belgeGetir,
  canliFirebaseAktifMi,
} from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { SistemDurumuAyari } from '@/src/veritabani/VeriTipleri';

const VARSAYILAN_BASLIK = 'Kısa Bir Bakım Arasındayız';
const VARSAYILAN_MESAJ =
  'Sizlere daha hızlı ve lezzetli bir deneyim sunmak için sistemimizi yeniliyoruz. Kısa süre içinde tekrar yayındayız.';

const VARSAYILAN_SISTEM_DURUMU: SistemDurumuAyari = {
  id: 'sistem_durumu',
  bakim_modu_aktif: false,
  baslik: VARSAYILAN_BASLIK,
  mesaj: VARSAYILAN_MESAJ,
  tahmini_sure: '',
};

function bakimModuAktifMiCoz(deger: unknown): boolean {
  return (
    deger === true ||
    deger === 1 ||
    deger === '1' ||
    String(deger).toLowerCase() === 'true'
  );
}

function sistemDurumuDonustur(veri: Partial<SistemDurumuAyari> | null | undefined): SistemDurumuAyari {
  if (!veri) return VARSAYILAN_SISTEM_DURUMU;

  return {
    id: veri.id || 'sistem_durumu',
    bakim_modu_aktif: bakimModuAktifMiCoz((veri as Record<string, unknown>).bakim_modu_aktif),
    baslik: typeof veri.baslik === 'string' && veri.baslik.trim() ? veri.baslik.trim() : VARSAYILAN_BASLIK,
    mesaj: typeof veri.mesaj === 'string' && veri.mesaj.trim() ? veri.mesaj.trim() : VARSAYILAN_MESAJ,
    tahmini_sure: typeof veri.tahmini_sure === 'string' ? veri.tahmini_sure.trim() : '',
    guncellenme_tarihi: veri.guncellenme_tarihi,
  };
}

export const useCanliSistemDurumu = () => {
  const [sistemDurumu, setSistemDurumu] = useState<SistemDurumuAyari>(VARSAYILAN_SISTEM_DURUMU);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [kontrolEdiliyor, setKontrolEdiliyor] = useState<boolean>(false);

  useEffect(() => {
    if (!canliFirebaseAktifMi()) {
      setYukleniyor(false);
      return;
    }

    const abonelikDurdur = belgeCanliDinle<SistemDurumuAyari>(
      'genel_ayarlar',
      'sistem_durumu',
      (veri) => {
        setSistemDurumu(sistemDurumuDonustur(veri));
        setYukleniyor(false);
      }
    );

    return () => abonelikDurdur();
  }, []);

  const yenidenKontrolEt = useCallback(async () => {
    if (!canliFirebaseAktifMi()) return;
    setKontrolEdiliyor(true);
    try {
      const veri = await belgeGetir<SistemDurumuAyari>('genel_ayarlar', 'sistem_durumu');
      setSistemDurumu(sistemDurumuDonustur(veri));
    } finally {
      setKontrolEdiliyor(false);
    }
  }, []);

  return { sistemDurumu, yukleniyor, kontrolEdiliyor, yenidenKontrolEt };
};
