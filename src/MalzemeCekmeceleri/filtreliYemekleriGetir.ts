import { useState, useEffect, useMemo } from 'react';
import { Yemek, FiltreKriterleri } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { ortakKoleksiyonDinle, anlikOrtakKoleksiyonVerisiAl } from '@/src/veritabani/OrtakKoleksiyonAboneligi';

const varsayilanKriter: FiltreKriterleri = {
  kategori: 'Tümü',
  siralama: 'varsayilan',
};

export function filtreliYemekleriGetir(aramaMetni: string = '', filtreler?: FiltreKriterleri) {
  const baslangic = anlikOrtakKoleksiyonVerisiAl<Yemek>('yemekler');
  const [hamYemekler, setHamYemekler] = useState<Yemek[]>(baslangic || []);
  const [yukleniyor, setYukleniyor] = useState<boolean>(baslangic === null);
  const [hata] = useState<string | null>(null);

  const guvenliFiltre = filtreler || varsayilanKriter;
  const guvenliArama = aramaMetni || '';

  useEffect(() => {
    if (!canliFirebaseAktifMi()) {
      setHamYemekler([]);
      setYukleniyor(false);
      return;
    }

    return ortakKoleksiyonDinle<Yemek>(
      'yemekler',
      (fbYemekleri) => {
        setHamYemekler(fbYemekleri || []);
        setYukleniyor(false);
      },
      300
    );
  }, []);

  const yemekler = useMemo(() => {
    let filtrelenmis = hamYemekler.filter((y: any) => {
      if (y.stokta_var_mi === false) return false;
      if (y.tukendi_mi === true) return false;
      if (y.onay_durumu === 'beklemede' || y.onay_durumu === 'reddedildi') return false;
      if (y.onayli_mi === false) return false;
      return true;
    });

    if (guvenliArama.trim()) {
      const kucukArama = guvenliArama.toLowerCase();
      filtrelenmis = filtrelenmis.filter(
        (y) =>
          y.baslik.toLowerCase().includes(kucukArama) ||
          (y.aciklama && y.aciklama.toLowerCase().includes(kucukArama))
      );
    }

    if (guvenliFiltre?.kategori && guvenliFiltre.kategori !== 'Tümü') {
      const aranan = guvenliFiltre.kategori.toLocaleLowerCase('tr-TR').trim();
      filtrelenmis = filtrelenmis.filter((y) => {
        const yKat = (y.kategori || '').toLocaleLowerCase('tr-TR').trim();
        const yBaslik = (y.baslik || '').toLocaleLowerCase('tr-TR').trim();
        const yAciklama = (y.aciklama || '').toLocaleLowerCase('tr-TR').trim();
        return (
          yKat === aranan ||
          yKat.includes(aranan) ||
          aranan.includes(yKat) ||
          yBaslik.includes(aranan) ||
          yAciklama.includes(aranan) ||
          (aranan.includes('bükme') && (yKat.includes('bükme') || yKat.includes('hamur') || yBaslik.includes('bükme'))) ||
          (aranan.includes('mantı') && (yKat.includes('mantı') || yBaslik.includes('mantı'))) ||
          (aranan.includes('keşkek') && (yKat.includes('keşkek') || yBaslik.includes('keşkek'))) ||
          (aranan.includes('tatlı') && (yKat.includes('tatlı') || yKat.includes('kadayıf') || yBaslik.includes('tatlı') || yBaslik.includes('kadayıf'))) ||
          (aranan.includes('sucuk') && (yKat.includes('sucuk') || yKat.includes('et') || yBaslik.includes('sucuk')))
        );
      });
    }

    if (guvenliFiltre?.altKategori) {
      filtrelenmis = filtrelenmis.filter((y) => y.alt_kategori === guvenliFiltre.altKategori);
    }
    if (guvenliFiltre?.minFiyat !== undefined) {
      filtrelenmis = filtrelenmis.filter((y) => y.fiyat >= (guvenliFiltre.minFiyat ?? 0));
    }
    const ustLimit = guvenliFiltre?.maxFiyat ?? guvenliFiltre?.maksFiyat;
    if (ustLimit !== undefined) {
      filtrelenmis = filtrelenmis.filter((y) => y.fiyat <= ustLimit);
    }
    if (guvenliFiltre?.minPuan !== undefined && guvenliFiltre.minPuan > 0) {
      filtrelenmis = filtrelenmis.filter((y) => (y.puan ?? 0) >= (guvenliFiltre.minPuan ?? 0));
    }
    if (guvenliFiltre?.siralama === 'fiyat_artan') {
      filtrelenmis = [...filtrelenmis].sort((a, b) => a.fiyat - b.fiyat);
    } else if (guvenliFiltre?.siralama === 'fiyat_azalan') {
      filtrelenmis = [...filtrelenmis].sort((a, b) => b.fiyat - a.fiyat);
    } else if (guvenliFiltre?.siralama === 'puan_azalan') {
      filtrelenmis = [...filtrelenmis].sort((a, b) => (b.puan ?? 0) - (a.puan ?? 0));
    }

    return filtrelenmis;
  }, [hamYemekler, guvenliArama, guvenliFiltre]);

  return { yemekler, yukleniyor, hata };
}
