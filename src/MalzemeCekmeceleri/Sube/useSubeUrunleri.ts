import { useState, useEffect } from 'react';
import { GelAlSubesi, SubeUrunu } from '@/src/veritabani/SubeTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonGetir, koleksiyonuCanliDinle } from '@/src/veritabani/FirebaseKoleksiyonServisi';

export function useSubeUrunleri(subeId?: string | null) {
  const [tumHamUrunler, setTumHamUrunler] = useState<SubeUrunu[]>([]);
  const [aktifSubeIdleri, setAktifSubeIdleri] = useState<Set<string> | null>(null);
  const [yukleniyor, setYukleniyor] = useState<boolean>(false);

  useEffect(() => {
    let iptal = false;
    let urunDinlemeDurdur: (() => void) | undefined;
    let subeDinlemeDurdur: (() => void) | undefined;

    const subeIdSetiOlustur = (subeler: GelAlSubesi[]) => {
      const idSeti = new Set<string>();
      (subeler || []).forEach((s) => {
        if (s.id) idSeti.add(s.id);
        if (s.kimlik) idSeti.add(s.kimlik);
      });
      return idSeti;
    };

    const veriGetir = async () => {
      if (!canliFirebaseAktifMi()) return;
      setYukleniyor(true);
      try {
        const [fbSubeler, fbUrunler] = await Promise.all([
          koleksiyonGetir<GelAlSubesi>('gel_al_subeleri'),
          koleksiyonGetir<SubeUrunu>('sube_stoklari'),
        ]);
        if (iptal) return;

        setAktifSubeIdleri(subeIdSetiOlustur(fbSubeler || []));
        setTumHamUrunler(fbUrunler || []);

        subeDinlemeDurdur = koleksiyonuCanliDinle<GelAlSubesi>('gel_al_subeleri', (guncelSubeler) => {
          setAktifSubeIdleri(subeIdSetiOlustur(guncelSubeler || []));
        });

        urunDinlemeDurdur = koleksiyonuCanliDinle<SubeUrunu>('sube_stoklari', (guncelUrunler) => {
          setTumHamUrunler(guncelUrunler || []);
        });
      } catch (err) {
        console.warn('Şube stokları çekilirken hata oluştu:', err);
      } finally {
        if (!iptal) setYukleniyor(false);
      }
    };

    veriGetir();
    return () => {
      iptal = true;
      if (urunDinlemeDurdur) urunDinlemeDurdur();
      if (subeDinlemeDurdur) subeDinlemeDurdur();
    };
  }, []);

  const gecerliTumUrunler = aktifSubeIdleri
    ? tumHamUrunler.filter((u) => Boolean(u.sube_id) && aktifSubeIdleri.has(u.sube_id))
    : [];

  const seciliSubeUrunleri = subeId
    ? gecerliTumUrunler.filter((u) => u.sube_id === subeId)
    : gecerliTumUrunler;

  return {
    urunler: seciliSubeUrunleri,
    tumUrunler: gecerliTumUrunler,
    yukleniyor,
  };
}
