import { useState, useEffect } from 'react';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeCanliDinle } from '@/src/veritabani/FirebaseKoleksiyonServisi';

export interface AdminKuponAyarTipi {
  kod: string;
  baslik: string;
  indirimTipi: 'yuzde' | 'tutar';
  indirimOrani: number;
  minSepetTutari: number;
  maksimumIndirim: number;
  aktif: boolean;
  tekKullanimlikMi: boolean;
}

const VARSAYILAN_KUPON: AdminKuponAyarTipi = {
  kod: 'AFYONLEZZET',
  baslik: 'İlk Siparişe Özel %20 İndirim',
  indirimTipi: 'yuzde',
  indirimOrani: 20,
  minSepetTutari: 150,
  maksimumIndirim: 100,
  aktif: true,
  tekKullanimlikMi: true,
};

const KUPON_ANAHTARI = 'afyon_admin_kupon_ayari';

function yerelKuponOku(): AdminKuponAyarTipi {
  try {
    const kayitli = localStorage.getItem(KUPON_ANAHTARI);
    return kayitli ? { ...VARSAYILAN_KUPON, ...JSON.parse(kayitli) } : VARSAYILAN_KUPON;
  } catch {
    return VARSAYILAN_KUPON;
  }
}

let onbellekKupon: AdminKuponAyarTipi = yerelKuponOku();
const aboneler = new Set<(kupon: AdminKuponAyarTipi) => void>();
let ortakDinlemeDurdur: (() => void) | null = null;
let kapatmaZamanlayicisi: ReturnType<typeof setTimeout> | null = null;

function kuponAboneliginiBaslat() {
  if (ortakDinlemeDurdur || !canliFirebaseAktifMi()) return;
  ortakDinlemeDurdur = belgeCanliDinle<any>('genel_ayarlar', 'kupon_ayari', (fbKupon) => {
    if (fbKupon && fbKupon.kod) {
      onbellekKupon = { ...VARSAYILAN_KUPON, ...fbKupon };
      try {
        localStorage.setItem(KUPON_ANAHTARI, JSON.stringify(onbellekKupon));
      } catch {}
      aboneler.forEach((cb) => cb(onbellekKupon));
    }
  });
}

export const useAdminKuponu = () => {
  const [kupon, setKupon] = useState<AdminKuponAyarTipi>(() => onbellekKupon);

  useEffect(() => {
    if (kapatmaZamanlayicisi) {
      clearTimeout(kapatmaZamanlayicisi);
      kapatmaZamanlayicisi = null;
    }
    aboneler.add(setKupon);
    setKupon(onbellekKupon);
    kuponAboneliginiBaslat();

    return () => {
      aboneler.delete(setKupon);
      if (aboneler.size === 0 && ortakDinlemeDurdur) {
        kapatmaZamanlayicisi = setTimeout(() => {
          if (aboneler.size === 0 && ortakDinlemeDurdur) {
            ortakDinlemeDurdur();
            ortakDinlemeDurdur = null;
          }
          kapatmaZamanlayicisi = null;
        }, 5000);
      }
    };
  }, []);

  return { kupon };
};
