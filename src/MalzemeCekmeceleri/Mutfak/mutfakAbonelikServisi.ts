import { MutfakTipi } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import {
  ortakKoleksiyonDinle,
  anlikOrtakKoleksiyonVerisiAl,
} from '@/src/veritabani/OrtakKoleksiyonAboneligi';
import { onayliMutfaklariSirala } from './mutfakFiltrelemeYardimcisi';

type Dinleyici = (mutfaklar: MutfakTipi[], yukleniyor: boolean, hata: string | null) => void;

export function mutfakAboneligiEkle(cb: Dinleyici): () => void {
  if (!canliFirebaseAktifMi()) {
    cb([], false, null);
    return () => {};
  }

  return ortakKoleksiyonDinle<MutfakTipi>(
    'mutfaklar',
    (guncel) => {
      cb(onayliMutfaklariSirala(guncel || []), false, null);
    },
    300
  );
}

export function anlikOnbellekMutfaklariAl() {
  const onbellek = anlikOrtakKoleksiyonVerisiAl<MutfakTipi>('mutfaklar');
  if (onbellek !== null) {
    return {
      mutfaklar: onayliMutfaklariSirala(onbellek),
      yukleniyor: false,
      hata: null as string | null,
    };
  }
  return {
    mutfaklar: [] as MutfakTipi[],
    yukleniyor: canliFirebaseAktifMi(),
    hata: null as string | null,
  };
}
