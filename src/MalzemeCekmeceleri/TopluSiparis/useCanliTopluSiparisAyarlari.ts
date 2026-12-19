import { useEffect, useState } from 'react';
import { belgeCanliDinle, canliFirebaseAktifMi } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import {
  TopluSiparisAyarlari,
  VARSAYILAN_TOPLU_SIPARIS_AYARLARI,
  topluAyarlariBirlestir,
} from './OlcuSozlugu';

export function useCanliTopluSiparisAyarlari() {
  const [ayar, setAyar] = useState<TopluSiparisAyarlari>(VARSAYILAN_TOPLU_SIPARIS_AYARLARI);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);

  useEffect(() => {
    if (!canliFirebaseAktifMi()) {
      setYukleniyor(false);
      return;
    }

    const durdur = belgeCanliDinle<Partial<TopluSiparisAyarlari>>(
      'genel_ayarlar',
      'toplu_siparis_ayarlari',
      (veri) => {
        setAyar(topluAyarlariBirlestir(veri));
        setYukleniyor(false);
      }
    );

    return () => durdur();
  }, []);

  return { ayar, yukleniyor };
}
