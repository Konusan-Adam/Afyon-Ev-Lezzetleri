import { useState, useEffect } from 'react';
import { GelAlSubesi } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeKaydet, belgeSil } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { ortakKoleksiyonDinle, anlikOrtakKoleksiyonVerisiAl } from '@/src/veritabani/OrtakKoleksiyonAboneligi';
import { onbellektenVeriAl, onbellegeVeriYaz, tumOnbellegiTemizle } from '@/src/MalzemeCekmeceleri/sistemOnbellekServisi';

export const BASLANGIC_GEL_AL_SUBELERI: GelAlSubesi[] = [];
export const MIN_VITRIN_SUBE_SAYISI = 3;

export function gelAlSubeleriGetir(): {
  subeler: GelAlSubesi[];
  yukleniyor: boolean;
  subeEkle: (yeniSube: Omit<GelAlSubesi, 'id' | 'kimlik'>) => Promise<boolean>;
  subeGuncelle: (subeId: string, guncelVeri: Partial<GelAlSubesi>) => Promise<boolean>;
  subeSil: (subeId: string) => Promise<boolean>;
} {
  const onbellekSubeler = onbellektenVeriAl<GelAlSubesi>('gel_al_subeleri');
  const baslangic = onbellekSubeler || anlikOrtakKoleksiyonVerisiAl<GelAlSubesi>('gel_al_subeleri');

  const [subeler, setSubeler] = useState<GelAlSubesi[]>(baslangic || []);
  const [yukleniyor, setYukleniyor] = useState<boolean>(!onbellekSubeler && canliFirebaseAktifMi() && baslangic === null);

  useEffect(() => {
    if (onbellekSubeler && onbellekSubeler.length > 0) {
      setYukleniyor(false);
    }

    if (!canliFirebaseAktifMi()) {
      setYukleniyor(false);
      return;
    }

    return ortakKoleksiyonDinle<GelAlSubesi>(
      'gel_al_subeleri',
      (guncelSubeler) => {
        if (guncelSubeler && guncelSubeler.length > 0) {
          setSubeler(guncelSubeler);
          onbellegeVeriYaz('gel_al_subeleri', guncelSubeler);
        }
        setYukleniyor(false);
      },
      100
    );
  }, []);

  const subeEkle = async (yeniSube: Omit<GelAlSubesi, 'id' | 'kimlik'>): Promise<boolean> => {
    const id = `sube-${Date.now()}`;
    const veri: GelAlSubesi = {
      ...yeniSube,
      id,
      kimlik: id,
      acik_mi: yeniSube.acik_mi !== false,
    };

    if (canliFirebaseAktifMi()) {
      const basarili = await belgeKaydet('gel_al_subeleri', id, veri);
      if (basarili) {
        setSubeler((eski) => {
          const yeniListe = [...eski, veri];
          onbellegeVeriYaz('gel_al_subeleri', yeniListe);
          return yeniListe;
        });
        tumOnbellegiTemizle();
        return true;
      }
      return false;
    } else {
      setSubeler((eski) => [...eski, veri]);
      return true;
    }
  };

  const subeGuncelle = async (subeId: string, guncelVeri: Partial<GelAlSubesi>): Promise<boolean> => {
    if (canliFirebaseAktifMi()) {
      const basarili = await belgeKaydet('gel_al_subeleri', subeId, guncelVeri);
      if (basarili) {
        setSubeler((eski) => {
          const yeniListe = eski.map((s) => (s.id === subeId || s.kimlik === subeId ? { ...s, ...guncelVeri } : s));
          onbellegeVeriYaz('gel_al_subeleri', yeniListe);
          return yeniListe;
        });
        tumOnbellegiTemizle();
        return true;
      }
      return false;
    } else {
      setSubeler((eski) => eski.map((s) => (s.id === subeId || s.kimlik === subeId ? { ...s, ...guncelVeri } : s)));
      return true;
    }
  };

  const subeSil = async (subeId: string): Promise<boolean> => {
    if (canliFirebaseAktifMi()) {
      const basarili = await belgeSil('gel_al_subeleri', subeId);
      if (basarili) {
        setSubeler((eski) => {
          const yeniListe = eski.filter((s) => s.id !== subeId && s.kimlik !== subeId);
          onbellegeVeriYaz('gel_al_subeleri', yeniListe);
          return yeniListe;
        });
        tumOnbellegiTemizle();
        return true;
      }
      return false;
    } else {
      setSubeler((eski) => eski.filter((s) => s.id !== subeId && s.kimlik !== subeId));
      return true;
    }
  };

  return { subeler, yukleniyor, subeEkle, subeGuncelle, subeSil };
}
