import { canliFirebaseAktifMi, koleksiyonuCanliDinle } from './FirebaseKoleksiyonServisi';

type AboneGeriCagirim<T> = (veriler: T[]) => void;

interface KoleksiyonKanali {
  veriler: unknown[];
  yuklendiMi: boolean;
  dinleyiciKapat: (() => void) | null;
  kapatmaZamanlayicisi: ReturnType<typeof setTimeout> | null;
  aboneler: Set<AboneGeriCagirim<any>>;
}

const kanallar = new Map<string, KoleksiyonKanali>();

function kanalAl(koleksiyonAdi: string): KoleksiyonKanali {
  let kanal = kanallar.get(koleksiyonAdi);
  if (!kanal) {
    kanal = {
      veriler: [],
      yuklendiMi: false,
      dinleyiciKapat: null,
      kapatmaZamanlayicisi: null,
      aboneler: new Set(),
    };
    kanallar.set(koleksiyonAdi, kanal);
  }
  return kanal;
}

export function ortakKoleksiyonDinle<T>(
  koleksiyonAdi: string,
  geriCagirim: AboneGeriCagirim<T>,
  maks: number = 300
): () => void {
  const kanal = kanalAl(koleksiyonAdi);
  if (kanal.kapatmaZamanlayicisi) {
    clearTimeout(kanal.kapatmaZamanlayicisi);
    kanal.kapatmaZamanlayicisi = null;
  }

  kanal.aboneler.add(geriCagirim);

  if (kanal.yuklendiMi) {
    geriCagirim(kanal.veriler as T[]);
  } else if (!canliFirebaseAktifMi()) {
    kanal.yuklendiMi = true;
    geriCagirim([]);
  }

  if (!kanal.dinleyiciKapat && canliFirebaseAktifMi()) {
    kanal.dinleyiciKapat = koleksiyonuCanliDinle<T>(
      koleksiyonAdi,
      (gelenler) => {
        kanal.veriler = gelenler || [];
        kanal.yuklendiMi = true;
        kanal.aboneler.forEach((cb) => cb(kanal.veriler));
      },
      maks
    );
  }

  return () => {
    kanal.aboneler.delete(geriCagirim);
    if (kanal.aboneler.size === 0 && kanal.dinleyiciKapat) {
      kanal.kapatmaZamanlayicisi = setTimeout(() => {
        if (kanal.aboneler.size === 0 && kanal.dinleyiciKapat) {
          kanal.dinleyiciKapat();
          kanal.dinleyiciKapat = null;
          kanal.yuklendiMi = false;
        }
        kanal.kapatmaZamanlayicisi = null;
      }, 5000);
    }
  };
}

export function anlikOrtakKoleksiyonVerisiAl<T>(koleksiyonAdi: string): T[] | null {
  const kanal = kanallar.get(koleksiyonAdi);
  return kanal?.yuklendiMi ? (kanal.veriler as T[]) : null;
}
