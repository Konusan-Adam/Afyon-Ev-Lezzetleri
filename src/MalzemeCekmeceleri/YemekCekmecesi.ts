import { useState, useEffect, useMemo } from 'react';
import { YemekTipi } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { ortakKoleksiyonDinle, anlikOrtakKoleksiyonVerisiAl } from '@/src/veritabani/OrtakKoleksiyonAboneligi';
import { onbellektenVeriAl, onbellegeVeriYaz } from '@/src/MalzemeCekmeceleri/sistemOnbellekServisi';

export const useYemekler = (secilenKategoriSlug?: string) => {
  const onbellektekiVeri = onbellektenVeriAl<YemekTipi>('yemekler');
  const baslangic = onbellektekiVeri || anlikOrtakKoleksiyonVerisiAl<YemekTipi>('yemekler');
  
  const [tumYemekler, setTumYemekler] = useState<YemekTipi[]>(baslangic || []);
  const [yukleniyor, setYukleniyor] = useState(baslangic === null || baslangic.length === 0);
  const [hata] = useState<string | null>(null);

  useEffect(() => {
    if (onbellektekiVeri && onbellektekiVeri.length > 0) {
      setYukleniyor(false);
    }

    if (!canliFirebaseAktifMi()) {
      if (!onbellektekiVeri) setTumYemekler([]);
      setYukleniyor(false);
      return;
    }

    return ortakKoleksiyonDinle<YemekTipi>(
      'yemekler',
      (guncelFb) => {
        if (guncelFb && guncelFb.length > 0) {
          setTumYemekler(guncelFb);
          onbellegeVeriYaz('yemekler', guncelFb);
        }
        setYukleniyor(false);
      },
      300
    );
  }, []);

  const yemekler = useMemo(() => {
    const yayindakiYemekler = tumYemekler.filter((y: any) => {
      if (y.stokta_var_mi === false) return false;
      if (y.tukendi_mi === true) return false;
      if (y.onay_durumu === 'beklemede' || y.onay_durumu === 'reddedildi') return false;
      if (y.onayli_mi === false) return false;
      return true;
    });
    if (!secilenKategoriSlug || secilenKategoriSlug === 'tumu') {
      return yayindakiYemekler;
    }
    return yayindakiYemekler.filter((y) => y.kategori === secilenKategoriSlug);
  }, [tumYemekler, secilenKategoriSlug]);

  return { yemekler, yukleniyor, hata };
};
