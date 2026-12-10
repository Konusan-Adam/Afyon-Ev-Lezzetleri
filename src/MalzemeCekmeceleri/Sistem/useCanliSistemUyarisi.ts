import { useState, useEffect } from 'react';
import { belgeCanliDinle, canliFirebaseAktifMi } from '@/src/veritabani/FirebaseKoleksiyonServisi';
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

    const abonelikDurdur = belgeCanliDinle<SistemUyariBandiAyar>(
      'genel_ayarlar',
      'sistem_uyari_bandi',
      (veri) => {
        if (veri) {
          setUyariAyari({
            id: veri.id || 'sistem_uyari_bandi',
            aktif_mi: veri.aktif_mi !== false,
            metin: veri.metin || VARSAYILAN_UYARI.metin,
            vurgu_tipi: veri.vurgu_tipi || 'uyari',
            guncellenme_tarihi: veri.guncellenme_tarihi,
          });
        } else {
          setUyariAyari(VARSAYILAN_UYARI);
        }
        setYukleniyor(false);
      }
    );

    return () => abonelikDurdur();
  }, []);

  return { uyariAyari, yukleniyor };
};
