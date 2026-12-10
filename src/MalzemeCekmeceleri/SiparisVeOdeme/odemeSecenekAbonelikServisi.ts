import { belgeCanliDinle, canliFirebaseAktifMi } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import {
  OdemeSecenekleriAyari,
  VARSAYILAN_ODEME_SECENEKLERI,
} from './odemeSecenekTipleri';

type SecenekDinleyici = (ayar: OdemeSecenekleriAyari, yukleniyor: boolean) => void;

let onbellekSecenekler: OdemeSecenekleriAyari = VARSAYILAN_ODEME_SECENEKLERI;
let yuklemeDurumu = true;
let abonelikDurdur: (() => void) | null = null;
const aboneler = new Set<SecenekDinleyici>();

function tumAbonelereBildir() {
  aboneler.forEach((cb) => cb(onbellekSecenekler, yuklemeDurumu));
}

function canliDinlemeyiBaslat() {
  if (abonelikDurdur) return;
  if (!canliFirebaseAktifMi()) {
    yuklemeDurumu = false;
    tumAbonelereBildir();
    return;
  }

  abonelikDurdur = belgeCanliDinle<Partial<OdemeSecenekleriAyari>>(
    'genel_ayarlar',
    'odeme_secenekleri',
    (veri) => {
      onbellekSecenekler = veri
        ? { ...VARSAYILAN_ODEME_SECENEKLERI, ...veri }
        : VARSAYILAN_ODEME_SECENEKLERI;
      yuklemeDurumu = false;
      tumAbonelereBildir();
    }
  );
}

export function odemeSecenekAboneligiEkle(cb: SecenekDinleyici): () => void {
  aboneler.add(cb);
  canliDinlemeyiBaslat();
  cb(onbellekSecenekler, yuklemeDurumu);
  return () => {
    aboneler.delete(cb);
    if (aboneler.size === 0 && abonelikDurdur) {
      abonelikDurdur();
      abonelikDurdur = null;
    }
  };
}

export function anlikOdemeSecenekleriniAl() {
  return { secenekler: onbellekSecenekler, yukleniyor: yuklemeDurumu };
}
