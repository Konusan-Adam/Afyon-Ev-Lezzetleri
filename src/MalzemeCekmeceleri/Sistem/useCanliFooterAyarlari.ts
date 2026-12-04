import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { firebaseVeritabani, canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { firestoreHatasiniYonet, IslemTipi } from '@/src/veritabani/FirebaseHataYoneticisi';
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

    try {
      const belgeRef = doc(firebaseVeritabani, 'genel_ayarlar', 'footer_ayarlari');
      const abonelikDurdur = onSnapshot(
        belgeRef,
        (snap) => {
          if (snap.exists()) {
            const veri = snap.data() as Partial<FooterAyar>;
            setFooterAyari(footerAyariniBirlestir(veri));
          } else {
            setFooterAyari(VARSAYILAN_FOOTER_AYARI);
          }
          setYukleniyor(false);
        },
        (hata) => {
          const mesaj = hata instanceof Error ? hata.message : String(hata);
          if (mesaj.includes('permission') || mesaj.includes('insufficient')) {
            firestoreHatasiniYonet(hata, IslemTipi.GET, 'genel_ayarlar/footer_ayarlari');
          }
          console.warn('Footer ayarları canlı dinleme hatası:', hata);
          setYukleniyor(false);
        }
      );

      return () => abonelikDurdur();
    } catch (hata) {
      console.warn('Footer ayarları dinleyici başlatma hatası:', hata);
      setYukleniyor(false);
    }
  }, []);

  return { footerAyari, yukleniyor };
};
