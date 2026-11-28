import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { canliFirebaseAktifMi, firebaseVeritabani } from '@/src/veritabani/FirebaseIstemcisi';
import { HukukiSozlesme } from './tipler';

export type SozlesmeEkrani = 'musteri_kayit' | 'musteri_siparis' | 'tumu';

let canliHarita: Record<string, HukukiSozlesme> = {};
let ilkYuklemeTamamlandi = false;
let canliHata: string | null = null;
let dinleyiciKapat: (() => void) | null = null;
const aboneler = new Set<() => void>();

function abonelereBildir() {
  aboneler.forEach((cb) => cb());
}

function belgeyiNormalizeEt(id: string, veri: Record<string, unknown>): HukukiSozlesme {
  const tur = typeof veri.tur === 'string' && veri.tur.trim() ? veri.tur.trim() : id;
  return {
    tur,
    baslik: String(veri.baslik || tur),
    kisaBaslik: String(veri.kisaBaslik || veri.baslik || tur),
    icerik: String(veri.icerik || ''),
    versiyon: String(veri.versiyon || '1.0.0'),
    guncellenmeTarihi: String(veri.guncellenmeTarihi || ''),
    konum: typeof veri.konum === 'string' ? veri.konum : undefined,
    zorunluMu: veri.zorunluMu !== false,
    aktifMi: veri.aktifMi !== false,
    hedefRoller: Array.isArray(veri.hedefRoller)
      ? veri.hedefRoller.filter((r): r is string => typeof r === 'string')
      : undefined,
    silinebilirMi: veri.silinebilirMi !== false,
  };
}

function merkeziDinleyiciyiBaslat() {
  if (dinleyiciKapat) return;
  if (!canliFirebaseAktifMi()) {
    ilkYuklemeTamamlandi = true;
    canliHata = 'Firebase bağlantısı yapılandırılmamış.';
    return;
  }

  const kolRef = collection(firebaseVeritabani, 'sozlesmeler');
  dinleyiciKapat = onSnapshot(
    kolRef,
    (snap) => {
      const yeniHarita: Record<string, HukukiSozlesme> = {};
      snap.docs.forEach((belge) => {
        const s = belgeyiNormalizeEt(belge.id, belge.data() as Record<string, unknown>);
        yeniHarita[s.tur] = s;
      });
      canliHarita = yeniHarita;
      ilkYuklemeTamamlandi = true;
      canliHata = null;
      abonelereBildir();
    },
    (err) => {
      console.warn('Firestore sozlesmeler canlı dinleme hatası:', err);
      ilkYuklemeTamamlandi = true;
      canliHata = 'Sözleşmeler yüklenirken bağlantı hatası oluştu.';
      abonelereBildir();
    }
  );
}

export function canliSozlesmeHaritasiGetir(): Record<string, HukukiSozlesme> {
  return canliHarita;
}

export function canliSozlesmeBul(tur: string): HukukiSozlesme | undefined {
  return canliHarita[tur];
}

export function sozlesmeAnahtariOlustur(sozlesme: HukukiSozlesme): string {
  return `${sozlesme.tur}@${sozlesme.versiyon || '1.0.0'}`;
}

export function sozlesmeEkranaUygunMu(
  sozlesme: HukukiSozlesme,
  ekran: SozlesmeEkrani
): boolean {
  if (sozlesme.aktifMi === false) return false;
  if (ekran === 'tumu') return true;

  if (sozlesme.tur === 'cerez_politikasi') return false;

  if (Array.isArray(sozlesme.hedefRoller) && sozlesme.hedefRoller.length > 0) {
    if (!sozlesme.hedefRoller.includes('musteri')) return false;
  }

  const konum = String(sozlesme.konum || '').trim().toLowerCase();

  if (ekran === 'musteri_kayit') {
    return (
      konum === 'kayit' ||
      konum === 'genel' ||
      konum === 'tumu' ||
      (!konum && Array.isArray(sozlesme.hedefRoller) && sozlesme.hedefRoller.includes('musteri'))
    );
  }

  if (ekran === 'musteri_siparis') {
    return konum === 'siparis';
  }

  return false;
}

export function useCanliSozlesmeler(ekran: SozlesmeEkrani = 'tumu') {
  const [, setYenileSayaci] = useState(0);

  useEffect(() => {
    const abone = () => setYenileSayaci((n) => n + 1);
    aboneler.add(abone);
    merkeziDinleyiciyiBaslat();
    return () => {
      aboneler.delete(abone);
      if (aboneler.size === 0 && dinleyiciKapat) {
        dinleyiciKapat();
        dinleyiciKapat = null;
      }
    };
  }, []);

  const tumAktifSozlesmeler = Object.values(canliHarita).filter((s) => s.aktifMi !== false);
  const sozlesmeler = tumAktifSozlesmeler
    .filter((s) => sozlesmeEkranaUygunMu(s, ekran))
    .sort((a, b) => {
      const aZorunlu = a.zorunluMu !== false ? 0 : 1;
      const bZorunlu = b.zorunluMu !== false ? 0 : 1;
      if (aZorunlu !== bZorunlu) return aZorunlu - bZorunlu;
      return a.baslik.localeCompare(b.baslik, 'tr');
    });

  return {
    sozlesmeler,
    tumAktifSozlesmeler,
    sozlesmeHaritasi: canliHarita,
    yukleniyor: !ilkYuklemeTamamlandi,
    hata: canliHata,
  };
}
