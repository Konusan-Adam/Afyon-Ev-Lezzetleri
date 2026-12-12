import {
  collection,
  getDocs,
  getDoc,
  doc,
  setDoc,
  addDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  limit,
  documentId,
} from 'firebase/firestore';
import { firebaseVeritabani, canliFirebaseAktifMi } from './FirebaseIstemcisi';
import { firestoreHatasiniYonet, IslemTipi } from './FirebaseHataYoneticisi';
import { koleksiyonIcinPhpApiKullan } from './VeritabaniModu';
import {
  phpBelgeGetir,
  phpKoleksiyonBelgeIdleriyleGetir,
  phpKoleksiyonCokluSorgulaGetir,
  phpKoleksiyonGetir,
  phpKoleksiyonSorgulaGetir,
} from './PhpApiOkumaServisi';
import { phpBelgeEkle, phpBelgeKaydet, phpBelgeSil } from './PhpApiYazmaServisi';
import {
  phpBelgeCanliDinle,
  phpKoleksiyonBelgeIdleriyleDinle,
  phpKoleksiyonCokluFiltreliDinle,
  phpKoleksiyonuCanliDinle,
  phpKoleksiyonuFiltreliDinle,
} from './PhpApiCanliDinlemeServisi';
export { canliFirebaseAktifMi };

function yetkiHatasiMi(hata: unknown): boolean {
  if (!hata) return false;
  const mesaj = hata instanceof Error ? hata.message : String(hata);
  return mesaj.includes('permission') || mesaj.includes('insufficient') || (hata as any)?.code === 'permission-denied';
}

function tanimsizAlanlariTemizle(obj: any): any {
  if (obj === null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(tanimsizAlanlariTemizle);
  const sonuc: any = {};
  for (const anahtar of Object.keys(obj)) {
    const deger = obj[anahtar];
    if (deger !== undefined) {
      sonuc[anahtar] = tanimsizAlanlariTemizle(deger);
    }
  }
  return sonuc;
}

export async function koleksiyonGetir<T>(koleksiyonAdi: string, maks: number = 300): Promise<T[]> {
  if (koleksiyonIcinPhpApiKullan(koleksiyonAdi)) {
    return phpKoleksiyonGetir<T>(koleksiyonAdi, maks);
  }
  try {
    const q = query(collection(firebaseVeritabani, koleksiyonAdi), limit(maks));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
  } catch (hata) {
    if (yetkiHatasiMi(hata)) {
      firestoreHatasiniYonet(hata, IslemTipi.LIST, koleksiyonAdi);
    }
    console.warn(`Firebase ${koleksiyonAdi} okuma hatası:`, hata);
    return [];
  }
}

export async function koleksiyonSorgulaGetir<T>(
  koleksiyonAdi: string,
  alan: string,
  deger: string | number | boolean,
  maks: number = 50
): Promise<T[]> {
  if (koleksiyonIcinPhpApiKullan(koleksiyonAdi)) {
    return phpKoleksiyonSorgulaGetir<T>(koleksiyonAdi, alan, deger, maks);
  }
  try {
    const q = query(collection(firebaseVeritabani, koleksiyonAdi), where(alan, '==', deger), limit(maks));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
  } catch (hata) {
    if (yetkiHatasiMi(hata)) {
      firestoreHatasiniYonet(hata, IslemTipi.LIST, koleksiyonAdi);
    }
    console.warn(`Firebase ${koleksiyonAdi} sorgulama hatası:`, hata);
    return [];
  }
}

export async function koleksiyonCokluSorgulaGetir<T>(
  koleksiyonAdi: string,
  alan: string,
  degerler: Array<string | number | boolean>,
  maks: number = 50
): Promise<T[]> {
  if (koleksiyonIcinPhpApiKullan(koleksiyonAdi)) {
    return phpKoleksiyonCokluSorgulaGetir<T>(koleksiyonAdi, alan, degerler, maks);
  }
  const temiz = degerler.slice(0, 10);
  if (temiz.length === 0) return [];
  try {
    const q = query(collection(firebaseVeritabani, koleksiyonAdi), where(alan, 'in', temiz), limit(maks));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
  } catch (hata) {
    if (yetkiHatasiMi(hata)) {
      firestoreHatasiniYonet(hata, IslemTipi.LIST, koleksiyonAdi);
    }
    console.warn(`Firebase ${koleksiyonAdi} çoklu sorgu hatası:`, hata);
    return [];
  }
}

export async function koleksiyonBelgeIdleriyleGetir<T>(
  koleksiyonAdi: string,
  belgeIdleri: string[],
  maks: number = 10
): Promise<T[]> {
  if (koleksiyonIcinPhpApiKullan(koleksiyonAdi)) {
    return phpKoleksiyonBelgeIdleriyleGetir<T>(koleksiyonAdi, belgeIdleri, maks);
  }
  const temiz = belgeIdleri.filter(Boolean).slice(0, 10);
  if (temiz.length === 0) return [];
  try {
    const q = query(collection(firebaseVeritabani, koleksiyonAdi), where(documentId(), 'in', temiz), limit(maks));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
  } catch (hata) {
    if (yetkiHatasiMi(hata)) {
      firestoreHatasiniYonet(hata, IslemTipi.LIST, koleksiyonAdi);
    }
    console.warn(`Firebase ${koleksiyonAdi} kimlik sorgu hatası:`, hata);
    return [];
  }
}

export function koleksiyonuCanliDinle<T>(
  koleksiyonAdi: string,
  geriCagirim: (veriler: T[]) => void,
  maks: number = 300
): () => void {
  if (koleksiyonIcinPhpApiKullan(koleksiyonAdi)) {
    return phpKoleksiyonuCanliDinle<T>(koleksiyonAdi, geriCagirim, maks);
  }
  try {
    const q = query(collection(firebaseVeritabani, koleksiyonAdi), limit(maks));
    return onSnapshot(
      q,
      (snap) => {
        const veriler = snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
        geriCagirim(veriler);
      },
      (hata) => {
        if (yetkiHatasiMi(hata)) {
          firestoreHatasiniYonet(hata, IslemTipi.GET, koleksiyonAdi);
        }
        console.warn(`Firebase ${koleksiyonAdi} canlı dinleme hatası:`, hata);
      }
    );
  } catch (hata) {
    console.warn(`Firebase ${koleksiyonAdi} başlatma hatası:`, hata);
    return () => {};
  }
}

export function koleksiyonuFiltreliDinle<T>(
  koleksiyonAdi: string,
  alan: string,
  deger: string | number | boolean,
  geriCagirim: (veriler: T[]) => void,
  maks: number = 50
): () => void {
  if (koleksiyonIcinPhpApiKullan(koleksiyonAdi)) {
    return phpKoleksiyonuFiltreliDinle<T>(koleksiyonAdi, alan, deger, geriCagirim, maks);
  }
  try {
    const q = query(collection(firebaseVeritabani, koleksiyonAdi), where(alan, '==', deger), limit(maks));
    return onSnapshot(
      q,
      (snap) => {
        const veriler = snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
        geriCagirim(veriler);
      },
      (hata) => {
        if (yetkiHatasiMi(hata)) {
          firestoreHatasiniYonet(hata, IslemTipi.LIST, koleksiyonAdi);
        }
        console.warn(`Firebase ${koleksiyonAdi} filtreli dinleme hatası:`, hata);
      }
    );
  } catch (hata) {
    console.warn(`Firebase ${koleksiyonAdi} filtreli dinleme başlatma hatası:`, hata);
    return () => {};
  }
}

export function koleksiyonCokluFiltreliDinle<T>(
  koleksiyonAdi: string,
  alan: string,
  degerler: Array<string | number | boolean>,
  geriCagirim: (veriler: T[]) => void,
  maks: number = 50
): () => void {
  if (koleksiyonIcinPhpApiKullan(koleksiyonAdi)) {
    return phpKoleksiyonCokluFiltreliDinle<T>(koleksiyonAdi, alan, degerler, geriCagirim, maks);
  }
  const temiz = degerler.slice(0, 10);
  if (temiz.length === 0) return () => {};
  try {
    const q = query(collection(firebaseVeritabani, koleksiyonAdi), where(alan, 'in', temiz), limit(maks));
    return onSnapshot(
      q,
      (snap) => {
        const veriler = snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
        geriCagirim(veriler);
      },
      (hata) => {
        if (yetkiHatasiMi(hata)) {
          firestoreHatasiniYonet(hata, IslemTipi.LIST, koleksiyonAdi);
        }
        console.warn(`Firebase ${koleksiyonAdi} çoklu dinleme hatası:`, hata);
      }
    );
  } catch (hata) {
    console.warn(`Firebase ${koleksiyonAdi} çoklu dinleme başlatma hatası:`, hata);
    return () => {};
  }
}

export function koleksiyonBelgeIdleriyleDinle<T>(
  koleksiyonAdi: string,
  belgeIdleri: string[],
  geriCagirim: (veriler: T[]) => void,
  maks: number = 10
): () => void {
  if (koleksiyonIcinPhpApiKullan(koleksiyonAdi)) {
    return phpKoleksiyonBelgeIdleriyleDinle<T>(koleksiyonAdi, belgeIdleri, geriCagirim, maks);
  }
  const temiz = belgeIdleri.filter(Boolean).slice(0, 10);
  if (temiz.length === 0) return () => {};
  try {
    const q = query(collection(firebaseVeritabani, koleksiyonAdi), where(documentId(), 'in', temiz), limit(maks));
    return onSnapshot(
      q,
      (snap) => {
        const veriler = snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
        geriCagirim(veriler);
      },
      (hata) => {
        if (yetkiHatasiMi(hata)) {
          firestoreHatasiniYonet(hata, IslemTipi.LIST, koleksiyonAdi);
        }
        console.warn(`Firebase ${koleksiyonAdi} kimlik dinleme hatası:`, hata);
      }
    );
  } catch (hata) {
    console.warn(`Firebase ${koleksiyonAdi} kimlik dinleme başlatma hatası:`, hata);
    return () => {};
  }
}

export function belgeCanliDinle<T>(
  koleksiyonAdi: string,
  belgeId: string,
  geriCagirim: (veri: T | null) => void
): () => void {
  if (koleksiyonIcinPhpApiKullan(koleksiyonAdi)) {
    return phpBelgeCanliDinle<T>(koleksiyonAdi, belgeId, geriCagirim);
  }
  try {
    const docRef = doc(firebaseVeritabani, koleksiyonAdi, belgeId);
    return onSnapshot(
      docRef,
      (snap) => {
        geriCagirim(snap.exists() ? ({ id: snap.id, ...snap.data() } as T) : null);
      },
      (hata) => {
        if (yetkiHatasiMi(hata)) {
          firestoreHatasiniYonet(hata, IslemTipi.GET, `${koleksiyonAdi}/${belgeId}`);
        }
      }
    );
  } catch {
    return () => {};
  }
}

export async function belgeKaydet(koleksiyonAdi: string, belgeId: string, veri: any): Promise<boolean> {
  const temizVeri = tanimsizAlanlariTemizle(veri);
  if (koleksiyonIcinPhpApiKullan(koleksiyonAdi)) {
    return phpBelgeKaydet(koleksiyonAdi, belgeId, temizVeri);
  }
  try {
    const docRef = doc(firebaseVeritabani, koleksiyonAdi, belgeId);
    await setDoc(docRef, temizVeri, { merge: true });
    return true;
  } catch (hata) {
    if (yetkiHatasiMi(hata)) {
      firestoreHatasiniYonet(hata, IslemTipi.WRITE, `${koleksiyonAdi}/${belgeId}`);
    }
    console.error(`Firebase ${koleksiyonAdi} yazma hatası:`, hata);
    return false;
  }
}

export async function belgeGetir<T>(koleksiyonAdi: string, belgeId: string): Promise<T | null> {
  if (koleksiyonIcinPhpApiKullan(koleksiyonAdi)) {
    return phpBelgeGetir<T>(koleksiyonAdi, belgeId);
  }
  try {
    const docRef = doc(firebaseVeritabani, koleksiyonAdi, belgeId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as T;
    }
    return null;
  } catch (hata) {
    if (yetkiHatasiMi(hata)) {
      firestoreHatasiniYonet(hata, IslemTipi.GET, `${koleksiyonAdi}/${belgeId}`);
    }
    console.warn(`Firebase ${koleksiyonAdi}/${belgeId} okuma hatası:`, hata);
    return null;
  }
}

export async function belgeSil(koleksiyonAdi: string, belgeId: string): Promise<boolean> {
  if (koleksiyonIcinPhpApiKullan(koleksiyonAdi)) {
    return phpBelgeSil(koleksiyonAdi, belgeId);
  }
  try {
    const docRef = doc(firebaseVeritabani, koleksiyonAdi, belgeId);
    await deleteDoc(docRef);
    return true;
  } catch (hata) {
    if (yetkiHatasiMi(hata)) {
      firestoreHatasiniYonet(hata, IslemTipi.DELETE, `${koleksiyonAdi}/${belgeId}`);
    }
    console.error(`Firebase ${koleksiyonAdi} silme hatası:`, hata);
    return false;
  }
}

export async function belgeEkle(koleksiyonAdi: string, veri: any): Promise<string | null> {
  const temizVeri = tanimsizAlanlariTemizle(veri);
  if (koleksiyonIcinPhpApiKullan(koleksiyonAdi)) {
    return phpBelgeEkle(koleksiyonAdi, temizVeri);
  }
  try {
    const kolRef = collection(firebaseVeritabani, koleksiyonAdi);
    const docRef = await addDoc(kolRef, temizVeri);
    return docRef.id;
  } catch (hata) {
    if (yetkiHatasiMi(hata)) {
      firestoreHatasiniYonet(hata, IslemTipi.CREATE, koleksiyonAdi);
    }
    console.error(`Firebase ${koleksiyonAdi} ekleme hatası:`, hata);
    return null;
  }
}
