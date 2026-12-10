import { belgeCanliDinle, canliFirebaseAktifMi } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { PaytrCanliAyarlari, VARSAYILAN_PAYTR_AYARLARI } from './paytrAyarTipleri';

type PaytrAyarDinleyici = (ayar: PaytrCanliAyarlari, yukleniyor: boolean) => void;

let onbellekAyar: PaytrCanliAyarlari = VARSAYILAN_PAYTR_AYARLARI;
let yuklemeDurumu = true;
let abonelikDurdur: (() => void) | null = null;
const aboneler = new Set<PaytrAyarDinleyici>();

function tumAbonelereBildir() {
  aboneler.forEach((cb) => cb(onbellekAyar, yuklemeDurumu));
}

function canliDinlemeyiBaslat() {
  if (abonelikDurdur) return;
  if (!canliFirebaseAktifMi()) {
    yuklemeDurumu = false;
    tumAbonelereBildir();
    return;
  }

  abonelikDurdur = belgeCanliDinle<Partial<PaytrCanliAyarlari>>(
    'genel_ayarlar',
    'paytr_ayarlari',
    (veri) => {
      onbellekAyar = veri
        ? { ...VARSAYILAN_PAYTR_AYARLARI, ...veri }
        : VARSAYILAN_PAYTR_AYARLARI;
      yuklemeDurumu = false;
      tumAbonelereBildir();
    }
  );
}

export function paytrAyarAboneligiEkle(cb: PaytrAyarDinleyici): () => void {
  aboneler.add(cb);
  canliDinlemeyiBaslat();
  cb(onbellekAyar, yuklemeDurumu);

  return () => {
    aboneler.delete(cb);
    if (aboneler.size === 0 && abonelikDurdur) {
      abonelikDurdur();
      abonelikDurdur = null;
    }
  };
}

export function anlikPaytrAyarlariniAl() {
  return { ayarlar: onbellekAyar, yukleniyor: yuklemeDurumu };
}
