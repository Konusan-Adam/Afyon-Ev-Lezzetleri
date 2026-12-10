import { useState, useEffect, useMemo } from 'react';
import { Yemek } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { ortakKoleksiyonDinle, anlikOrtakKoleksiyonVerisiAl } from '@/src/veritabani/OrtakKoleksiyonAboneligi';

function mutfakIdEslesiyorMu(yemekMutfakId?: string, hedefMutfakId?: string): boolean {
  if (!yemekMutfakId || !hedefMutfakId) return false;
  if (yemekMutfakId === hedefMutfakId) return true;
  const fatmaIdleri = ['m1', 'asci_fatma_01', 'mutfak-fatma-teyze', 'mutfak-1'];
  return fatmaIdleri.includes(hedefMutfakId) && fatmaIdleri.includes(yemekMutfakId);
}

export function mutfakYemekleriGetir(mutfakId?: string) {
  const baslangic = anlikOrtakKoleksiyonVerisiAl<Yemek>('yemekler');
  const [tumYemekler, setTumYemekler] = useState<Yemek[]>(baslangic || []);
  const [yukleniyor, setYukleniyor] = useState<boolean>(Boolean(mutfakId) && baslangic === null);
  const [hata] = useState<string | null>(null);

  useEffect(() => {
    if (!mutfakId || !canliFirebaseAktifMi()) {
      setYukleniyor(false);
      return;
    }

    return ortakKoleksiyonDinle<Yemek>(
      'yemekler',
      (fbYemekler) => {
        setTumYemekler(fbYemekler || []);
        setYukleniyor(false);
      },
      300
    );
  }, [mutfakId]);

  const yemekler = useMemo(() => {
    if (!mutfakId) return [];
    return tumYemekler.filter((y: any) => {
      if (!mutfakIdEslesiyorMu(y.mutfak_id, mutfakId)) return false;
      if (y.stokta_var_mi === false) return false;
      if (y.tukendi_mi === true) return false;
      if (y.onay_durumu === 'beklemede' || y.onay_durumu === 'reddedildi') return false;
      if (y.onayli_mi === false) return false;
      return true;
    });
  }, [tumYemekler, mutfakId]);

  return { yemekler, yukleniyor, hata };
}
