import { useState, useEffect } from 'react';
import { GelAlSubesi } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonGetir, koleksiyonuCanliDinle, belgeKaydet, belgeSil } from '@/src/veritabani/FirebaseKoleksiyonServisi';

export const BASLANGIC_GEL_AL_SUBELERI: GelAlSubesi[] = [];

export function gelAlSubeleriGetir(): {
  subeler: GelAlSubesi[];
  yukleniyor: boolean;
  subeEkle: (yeniSube: Omit<GelAlSubesi, 'id' | 'kimlik'>) => Promise<boolean>;
  subeGuncelle: (subeId: string, guncelVeri: Partial<GelAlSubesi>) => Promise<boolean>;
  subeSil: (subeId: string) => Promise<boolean>;
} {
  const [subeler, setSubeler] = useState<GelAlSubesi[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);

  useEffect(() => {
    let iptal = false;
    let dinlemeDurdur = () => {};

    async function yukle() {
      if (canliFirebaseAktifMi()) {
        try {
          const fbSubeler = await koleksiyonGetir<GelAlSubesi>('gel_al_subeleri');
          if (iptal) return;
          if (fbSubeler) {
            setSubeler(fbSubeler);
          }

          // Canlı dinleme başlat
          dinlemeDurdur = koleksiyonuCanliDinle<GelAlSubesi>('gel_al_subeleri', (guncelSubeler) => {
            if (guncelSubeler) {
              setSubeler(guncelSubeler);
            }
          });
        } catch (hata) {
          console.warn("Gel-Al şubeleri çekilirken hata:", hata);
        } finally {
          if (!iptal) setYukleniyor(false);
        }
      } else {
        setYukleniyor(false);
      }
    }

    yukle();
    return () => {
      iptal = true;
      dinlemeDurdur();
    };
  }, []);

  const subeEkle = async (yeniSube: Omit<GelAlSubesi, 'id' | 'kimlik'>): Promise<boolean> => {
    const id = `sube-${Date.now()}`;
    const veri: GelAlSubesi = {
      ...yeniSube,
      id,
      kimlik: id,
      acik_mi: yeniSube.acik_mi !== false
    };

    if (canliFirebaseAktifMi()) {
      const basarili = await belgeKaydet('gel_al_subeleri', id, veri);
      if (basarili) {
        setSubeler(eski => [...eski, veri]);
        return true;
      }
      return false;
    } else {
      setSubeler(eski => [...eski, veri]);
      return true;
    }
  };

  const subeGuncelle = async (subeId: string, guncelVeri: Partial<GelAlSubesi>): Promise<boolean> => {
    if (canliFirebaseAktifMi()) {
      const basarili = await belgeKaydet('gel_al_subeleri', subeId, guncelVeri);
      if (basarili) {
        setSubeler(eski => eski.map(s => (s.id === subeId || s.kimlik === subeId) ? { ...s, ...guncelVeri } : s));
        return true;
      }
      return false;
    } else {
      setSubeler(eski => eski.map(s => (s.id === subeId || s.kimlik === subeId) ? { ...s, ...guncelVeri } : s));
      return true;
    }
  };

  const subeSil = async (subeId: string): Promise<boolean> => {
    if (canliFirebaseAktifMi()) {
      const basarili = await belgeSil('gel_al_subeleri', subeId);
      if (basarili) {
        setSubeler(eski => eski.filter(s => s.id !== subeId && s.kimlik !== subeId));
        return true;
      }
      return false;
    } else {
      setSubeler(eski => eski.filter(s => s.id !== subeId && s.kimlik !== subeId));
      return true;
    }
  };

  return { subeler, yukleniyor, subeEkle, subeGuncelle, subeSil };
}
