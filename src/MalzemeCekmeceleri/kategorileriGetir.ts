import { useState, useEffect, useCallback } from 'react';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonGetir } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { ortakKoleksiyonDinle } from '@/src/veritabani/OrtakKoleksiyonAboneligi';
import { onbellektenVeriAl, onbellegeVeriYaz } from '@/src/MalzemeCekmeceleri/sistemOnbellekServisi';

export interface AltKategori {
  id: string;
  ust_kategori_id?: string;
  ad: string;
  resim_url?: string;
  ikon?: string;
  sira?: number;
}

export interface Kategori {
  id: string;
  ad: string;
  ikon: string;
  slug?: string;
  resim_url?: string;
  sira?: number;
}

function tekilKategorileriAyarla(liste: Kategori[]): Kategori[] {
  const gorulenIdler = new Set<string>();
  const gorulenAdlar = new Set<string>();
  const sonuc: Kategori[] = [];

  for (const kat of liste) {
    if (!kat || !kat.id) continue;
    const adNormalize = kat.ad?.trim().toLowerCase();

    if (kat.id === 'hepsi' || kat.ad === 'Tümü' || adNormalize === 'tümü' || kat.id === 'kat-1') {
      if (gorulenAdlar.has('tümü')) continue;
      gorulenAdlar.add('tümü');
      gorulenIdler.add('hepsi');
      sonuc.push({
        id: 'hepsi',
        ad: 'Tümü',
        ikon: kat.ikon || '🍽️',
        resim_url: kat.resim_url || 'https://pngimg.com/uploads/plate/plate_PNG5337.png',
        sira: 1,
      });
      continue;
    }

    if (gorulenIdler.has(kat.id) || (adNormalize && gorulenAdlar.has(adNormalize))) {
      continue;
    }

    gorulenIdler.add(kat.id);
    if (adNormalize) gorulenAdlar.add(adNormalize);
    sonuc.push(kat);
  }

  return sonuc.sort((a, b) => (a.sira ?? 0) - (b.sira ?? 0));
}

function tekilAltKategorileriAyarla(liste: AltKategori[]): AltKategori[] {
  const gorulenAltlar = new Set<string>();
  const tekilAltlar = (liste || []).filter((alt) => {
    if (!alt?.id || gorulenAltlar.has(alt.id)) return false;
    gorulenAltlar.add(alt.id);
    return true;
  });
  return [...tekilAltlar].sort((a, b) => (a.sira ?? 0) - (b.sira ?? 0));
}

export const kategorileriGetir = () => {
  const onbellekKat = onbellektenVeriAl<Kategori>('kategoriler');
  const onbellekAlt = onbellektenVeriAl<AltKategori>('alt_kategoriler');

  const [kategoriler, setKategoriler] = useState<Kategori[]>(onbellekKat ? tekilKategorileriAyarla(onbellekKat) : []);
  const [altKategoriler, setAltKategoriler] = useState<AltKategori[]>(onbellekAlt ? tekilAltKategorileriAyarla(onbellekAlt) : []);
  const [yukleniyor, setYukleniyor] = useState<boolean>(!onbellekKat || onbellekKat.length === 0);

  const verileriYenile = useCallback(async () => {
    if (canliFirebaseAktifMi()) {
      try {
        const [fbKat, fbAlt] = await Promise.all([
          koleksiyonGetir<Kategori>('kategoriler', 100),
          koleksiyonGetir<AltKategori>('alt_kategoriler', 200),
        ]);
        if (fbKat.length > 0) {
          const islenmisKat = tekilKategorileriAyarla(fbKat);
          setKategoriler(islenmisKat);
          onbellegeVeriYaz('kategoriler', islenmisKat);
        }
        if (fbAlt.length > 0) {
          const islenmisAlt = tekilAltKategorileriAyarla(fbAlt);
          setAltKategoriler(islenmisAlt);
          onbellegeVeriYaz('alt_kategoriler', islenmisAlt);
        }
      } catch (hata) {
        console.warn('Firebase kategori okuma hatası:', hata);
      }
    }
    setYukleniyor(false);
  }, []);

  useEffect(() => {
    if (onbellekKat && onbellekKat.length > 0) {
      setYukleniyor(false);
    }

    if (!canliFirebaseAktifMi()) {
      setYukleniyor(false);
      return;
    }

    const durdur1 = ortakKoleksiyonDinle<Kategori>(
      'kategoriler',
      (fbKat) => {
        if (fbKat && fbKat.length > 0) {
          const islenmis = tekilKategorileriAyarla(fbKat);
          setKategoriler(islenmis);
          onbellegeVeriYaz('kategoriler', islenmis);
        }
        setYukleniyor(false);
      },
      100
    );

    const durdur2 = ortakKoleksiyonDinle<AltKategori>(
      'alt_kategoriler',
      (fbAlt) => {
        if (fbAlt && fbAlt.length > 0) {
          const islenmis = tekilAltKategorileriAyarla(fbAlt);
          setAltKategoriler(islenmis);
          onbellegeVeriYaz('alt_kategoriler', islenmis);
        }
        setYukleniyor(false);
      },
      200
    );

    return () => {
      durdur1();
      durdur2();
    };
  }, []);

  return {
    kategoriler,
    altKategoriler,
    yukleniyor,
    yenile: verileriYenile,
  };
};
