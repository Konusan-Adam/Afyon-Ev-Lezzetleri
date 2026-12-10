import { useState, useEffect, useCallback } from 'react';
import { TestSiparis } from '@/src/veritabani/CanliVeriYardimcisi';
import {
  yerelSiparisleriGetir,
  yerelSiparisKaydet,
  yerelSiparisDurumGuncelle,
  aktifMisafirSiparisSayisiGetir,
} from './SiparisVeOdeme/yerelSiparisDeposu';
import { siparisAktifMi } from './SiparisVeOdeme/siparisDurumYardimcisi';
import {
  musteriSiparisAboneligiEkle,
  musteriSiparisleriniYenile,
} from './SiparisVeOdeme/musteriSiparisAbonelikServisi';

export {
  yerelSiparisleriGetir,
  yerelSiparisKaydet,
  yerelSiparisDurumGuncelle,
  aktifMisafirSiparisSayisiGetir,
};

export function useMusteriSiparisleri(musteriId?: string, musteriTelefon?: string) {
  const [siparisler, setSiparisler] = useState<TestSiparis[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [hata] = useState<string | null>(null);

  useEffect(() => {
    setYukleniyor(true);
    return musteriSiparisAboneligiEkle(musteriId, musteriTelefon, (yeniListe, yukleme) => {
      setSiparisler(yeniListe);
      setYukleniyor(yukleme);
    });
  }, [musteriId, musteriTelefon]);

  const yenile = useCallback(async () => {
    await musteriSiparisleriniYenile(musteriId, musteriTelefon);
  }, [musteriId, musteriTelefon]);

  return { siparisler, yukleniyor, hata, yenile };
}

export function useAktifSiparisSayisi(musteriId?: string, musteriTelefon?: string): number {
  const { siparisler } = useMusteriSiparisleri(musteriId, musteriTelefon);
  return siparisler.filter((s) => siparisAktifMi(s.durum)).length;
}
