import { useState, useEffect, useCallback } from 'react';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonGetir } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { ortakKoleksiyonDinle } from '@/src/veritabani/OrtakKoleksiyonAboneligi';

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
  const [kategoriler, setKategoriler] = useState<Kategori[]>([]);
  const [altKategoriler, setAltKategoriler] = useState<AltKategori[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);

  const verileriYenile = useCallback(async () => {
    if (canliFirebaseAktifMi()) {
      try {
        const [fbKat, fbAlt] = await Promise.all([
          koleksiyonGetir<Kategori>('kategoriler', 100),
          koleksiyonGetir<AltKategori>('alt_kategoriler', 200),
        ]);
        if (fbKat.length > 0) setKategoriler(tekilKategorileriAyarla(fbKat));
        if (fbAlt.length > 0) setAltKategoriler(tekilAltKategorileriAyarla(fbAlt));
      } catch (hata) {
        console.warn('Firebase kategori okuma hatası:', hata);
      }
    }
    setYukleniyor(false);
  }, []);

  useEffect(() => {
    if (!canliFirebaseAktifMi()) {
      setYukleniyor(false);
      return;
    }

    const durdur1 = ortakKoleksiyonDinle<Kategori>(
      'kategoriler',
      (fbKat) => {
        if (fbKat && fbKat.length > 0) {
          setKategoriler(tekilKategorileriAyarla(fbKat));
        }
        setYukleniyor(false);
      },
      100
    );

    const durdur2 = ortakKoleksiyonDinle<AltKategori>(
      'alt_kategoriler',
      (fbAlt) => {
        if (fbAlt && fbAlt.length > 0) {
          setAltKategoriler(tekilAltKategorileriAyarla(fbAlt));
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
