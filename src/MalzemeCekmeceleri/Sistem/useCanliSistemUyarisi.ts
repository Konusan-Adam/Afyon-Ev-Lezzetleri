import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { firebaseVeritabani, canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { SistemUyariBandiAyar } from '@/src/veritabani/VeriTipleri';

const VARSAYILAN_UYARI: SistemUyariBandiAyar = {
  id: 'sistem_uyari_bandi',
  aktif_mi: true,
  metin: '⚠️ CANLI TEST YAYINI: Sitemiz şu anda test aşamasındadır. Gerçek sipariş kabul edilmemektedir.',
  vurgu_tipi: 'uyari',
};

export const useCanliSistemUyarisi = () => {
  const [uyariAyari, setUyariAyari] = useState<SistemUyariBandiAyar>(VARSAYILAN_UYARI);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);

  useEffect(() => {
    if (!canliFirebaseAktifMi()) {
      setYukleniyor(false);
      return;
    }

    try {
      const docRef = doc(firebaseVeritabani, 'genel_ayarlar', 'sistem_uyari_bandi');
      const abonelikDurdur = onSnapshot(
        docRef,
        (snap) => {
          if (snap.exists()) {
            const veri = snap.data() as SistemUyariBandiAyar;
            setUyariAyari({
              id: snap.id,
              aktif_mi: veri.aktif_mi !== false,
              metin: veri.metin || VARSAYILAN_UYARI.metin,
              vurgu_tipi: veri.vurgu_tipi || 'uyari',
              guncellenme_tarihi: veri.guncellenme_tarihi,
            });
          } else {
            setUyariAyari(VARSAYILAN_UYARI);
          }
          setYukleniyor(false);
        },
        (hata) => {
          console.warn('Sistem uyarı bandı canlı dinleme hatası:', hata);
          setYukleniyor(false);
        }
      );

      return () => abonelikDurdur();
    } catch (hata) {
      console.warn('Sistem uyarı bandı başlatma hatası:', hata);
      setYukleniyor(false);
    }
  }, []);

  return { uyariAyari, yukleniyor };
};
