import { useState, useEffect } from 'react';
import { belgeCanliDinle, canliFirebaseAktifMi } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import {
  FooterAyar,
  VARSAYILAN_FOOTER_AYARI,
  footerAyariniBirlestir,
} from '@/src/VitrinOdasi/MasaustuAltBilgi/footerVeritabani';

export const useCanliFooterAyarlari = () => {
  const [footerAyari, setFooterAyari] = useState<FooterAyar>(VARSAYILAN_FOOTER_AYARI);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);

  useEffect(() => {
    if (!canliFirebaseAktifMi()) {
      setYukleniyor(false);
      return;
    }

    const abonelikDurdur = belgeCanliDinle<Partial<FooterAyar>>(
      'genel_ayarlar',
      'footer_ayarlari',
      (veri) => {
        setFooterAyari(veri ? footerAyariniBirlestir(veri) : VARSAYILAN_FOOTER_AYARI);
        setYukleniyor(false);
      }
    );

    return () => abonelikDurdur();
  }, []);

  return { footerAyari, yukleniyor };
};
