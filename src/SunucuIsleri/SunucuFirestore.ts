import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, initializeFirestore, type Firestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export function sunucuFirestoreAl(): Firestore | null {
  if (!firebaseConfig.projectId || !firebaseConfig.apiKey) return null;
  const uygulama = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  try {
    return initializeFirestore(
      uygulama,
      { ignoreUndefinedProperties: true },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(uygulama, firebaseConfig.firestoreDatabaseId);
  }
}
