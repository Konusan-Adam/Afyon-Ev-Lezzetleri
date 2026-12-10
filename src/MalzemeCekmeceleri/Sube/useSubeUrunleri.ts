import { useState, useEffect, useMemo } from 'react';
import { GelAlSubesi, SubeUrunu } from '@/src/veritabani/SubeTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { ortakKoleksiyonDinle, anlikOrtakKoleksiyonVerisiAl } from '@/src/veritabani/OrtakKoleksiyonAboneligi';

export function useSubeUrunleri(subeId?: string | null) {
  const baslangicUrun = anlikOrtakKoleksiyonVerisiAl<SubeUrunu>('sube_stoklari');
  const baslangicSube = anlikOrtakKoleksiyonVerisiAl<GelAlSubesi>('gel_al_subeleri');

  const [tumHamUrunler, setTumHamUrunler] = useState<SubeUrunu[]>(baslangicUrun || []);
  const [subeler, setSubeler] = useState<GelAlSubesi[]>(baslangicSube || []);
  const [yukleniyor, setYukleniyor] = useState<boolean>(
    canliFirebaseAktifMi() && (baslangicUrun === null || baslangicSube === null)
  );

  useEffect(() => {
    if (!canliFirebaseAktifMi()) {
      setYukleniyor(false);
      return;
    }

    let urunGeldi = baslangicUrun !== null;
    let subeGeldi = baslangicSube !== null;
    const bitirKontrol = () => {
      if (urunGeldi && subeGeldi) setYukleniyor(false);
    };

    const subeDurdur = ortakKoleksiyonDinle<GelAlSubesi>(
      'gel_al_subeleri',
      (guncelSubeler) => {
        setSubeler(guncelSubeler || []);
        subeGeldi = true;
        bitirKontrol();
      },
      100
    );

    const urunDurdur = ortakKoleksiyonDinle<SubeUrunu>(
      'sube_stoklari',
      (guncelUrunler) => {
        setTumHamUrunler(guncelUrunler || []);
        urunGeldi = true;
        bitirKontrol();
      },
      300
    );

    return () => {
      subeDurdur();
      urunDurdur();
    };
  }, []);

  const aktifSubeIdleri = useMemo(() => {
    const idSeti = new Set<string>();
    (subeler || []).forEach((s) => {
      if (s.id) idSeti.add(s.id);
      if (s.kimlik) idSeti.add(s.kimlik);
    });
    return idSeti;
  }, [subeler]);

  const gecerliTumUrunler = useMemo(() => {
    if (aktifSubeIdleri.size === 0) return [];
    return tumHamUrunler.filter((u) => Boolean(u.sube_id) && aktifSubeIdleri.has(u.sube_id));
  }, [tumHamUrunler, aktifSubeIdleri]);

  const seciliSubeUrunleri = useMemo(() => {
    return subeId ? gecerliTumUrunler.filter((u) => u.sube_id === subeId) : gecerliTumUrunler;
  }, [gecerliTumUrunler, subeId]);

  return {
    urunler: seciliSubeUrunleri,
    tumUrunler: gecerliTumUrunler,
    yukleniyor,
  };
}
