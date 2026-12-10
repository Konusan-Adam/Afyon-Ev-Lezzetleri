import { useState, useEffect } from 'react';
import { MutfakAfisi } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { ortakKoleksiyonDinle } from '@/src/veritabani/OrtakKoleksiyonAboneligi';

export function useMutfakAfisleri() {
  const [afisler, setAfisler] = useState<MutfakAfisi[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);

  useEffect(() => {
    if (!canliFirebaseAktifMi()) {
      setAfisler([]);
      setYukleniyor(false);
      return;
    }

    return ortakKoleksiyonDinle<MutfakAfisi>(
      'mutfak_afisleri',
      (gelenListe) => {
        const filtrelenmis = (gelenListe || [])
          .filter(
            (afis) =>
              afis.aktif_mi === true &&
              afis.onayli_mi === true &&
              afis.onay_durumu !== 'beklemede' &&
              afis.onay_durumu !== 'reddedildi'
          )
          .sort((a, b) => (a.sira ?? 999) - (b.sira ?? 999));
        setAfisler(filtrelenmis);
        setYukleniyor(false);
      },
      50
    );
  }, []);

  return { afisler, yukleniyor };
}
