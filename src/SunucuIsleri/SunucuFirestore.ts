import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export function sunucuFirestoreAl(): Firestore | null {
  if (!firebaseConfig.projectId || !firebaseConfig.apiKey) return null;
  const uygulama = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return getFirestore(uygulama, firebaseConfig.firestoreDatabaseId);
}
