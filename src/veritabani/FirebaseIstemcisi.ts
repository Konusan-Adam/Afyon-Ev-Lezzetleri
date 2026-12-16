import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getMessaging, isSupported, type Messaging } from 'firebase/messaging';
import { phpSaglikKontrolu } from './PhpApiIstekYardimcisi';

export const FCM_FIREBASE_AYARLARI = {
  apiKey: 'AIzaSyA51ZkBX48fqkZMVeFzojgDIOXkgdVZRW0',
  authDomain: 'afyon-ev-lezzetleri-54dfc.firebaseapp.com',
  projectId: 'afyon-ev-lezzetleri-54dfc',
  storageBucket: 'afyon-ev-lezzetleri-54dfc.firebasestorage.app',
  messagingSenderId: '110249498303',
  appId: '1:110249498303:web:5d3f8e5a99397d4daf980a',
};

export const FCM_VAPID_ANAHTARI =
  'BBqRZpgpMude63aOxOUOBOIQX0HDpmEau4vmGeirFT7pHjZ9GQmXWKAZ8uFpM1sRuAL2CfU1keXV8lu6hKjuNiU';

let bildirimUygulamasi: FirebaseApp | null = null;
let bildirimMesajlasma: Messaging | null = null;

export function fcmAlanAdiUygunMu(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host === 'afyonevlezzetleri.com.tr' ||
    host.endsWith('.afyonevlezzetleri.com.tr') ||
    host === 'localhost' ||
    host === '127.0.0.1'
  );
}

export function fcmUygulamaAl(): FirebaseApp {
  if (!bildirimUygulamasi) {
    bildirimUygulamasi = getApps().length > 0 ? getApp() : initializeApp(FCM_FIREBASE_AYARLARI);
  }
  return bildirimUygulamasi;
}

export async function fcmMessagingAl(): Promise<Messaging | null> {
  if (typeof window === 'undefined' || !fcmAlanAdiUygunMu()) {
    return null;
  }
  if (bildirimMesajlasma) return bildirimMesajlasma;

  try {
    const destekleniyorMu = await isSupported();
    if (!destekleniyorMu) return null;
    bildirimMesajlasma = getMessaging(fcmUygulamaAl());
    return bildirimMesajlasma;
  } catch (hata) {
    console.warn('FCM başlatma uyarısı:', hata);
    return null;
  }
}

// Veritabanı %100 PHP/MySQL API üzerinden çalışır
export const canliFirebaseAktifMi = (): boolean => true;

if (typeof window !== 'undefined') {
  void phpSaglikKontrolu();
}
