import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDocFromServer,
  type Firestore,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { hibritModuAktifMi, phpApiModuAktifMi } from './VeritabaniModu';
import { phpSaglikKontrolu } from './PhpApiIstekYardimcisi';

const firebaseUygulamasi = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function firestoreIstemcisiOlustur(uygulama: FirebaseApp): Firestore {
  try {
    const ayarlar =
      typeof window !== 'undefined'
        ? { experimentalForceLongPolling: true, ignoreUndefinedProperties: true }
        : { ignoreUndefinedProperties: true };
    return initializeFirestore(uygulama, ayarlar, firebaseConfig.firestoreDatabaseId);
  } catch {
    return getFirestore(uygulama, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = firestoreIstemcisiOlustur(firebaseUygulamasi);
export const firebaseVeritabani = db;
export const auth = getAuth(firebaseUygulamasi);

export const canliFirebaseAktifMi = (): boolean => {
  if (phpApiModuAktifMi() || hibritModuAktifMi()) return true;
  return Boolean(firebaseConfig.projectId && firebaseConfig.apiKey);
};

async function baglantiTestiYap() {
  if (phpApiModuAktifMi() || hibritModuAktifMi()) {
    await phpSaglikKontrolu();
    return;
  }

  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (hata) {
    if (hata instanceof Error && hata.message.includes('the client is offline')) {
      console.warn('Firebase çevrimdışı, lütfen yapılandırmanızı kontrol ediniz.');
    }
  }
}

if (typeof window !== 'undefined') {
  baglantiTestiYap();
}
