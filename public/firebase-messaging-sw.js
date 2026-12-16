// Afyon Ev Lezzetleri — Yüksek Öncelikli FCM Arka Plan Bildirim Servis İşçisi
/* eslint-disable no-undef */

const IZINLI_ALAN_ADI_MI = (() => {
  try {
    const host = (self.location && self.location.hostname ? self.location.hostname : '').toLowerCase();
    return (
      host === 'afyonevlezzetleri.com.tr' ||
      host.endsWith('.afyonevlezzetleri.com.tr') ||
      host === 'localhost' ||
      host === '127.0.0.1'
    );
  } catch {
    return false;
  }
})();

if (IZINLI_ALAN_ADI_MI) {
  importScripts('https://www.gstatic.com/firebasejs/13.0.0/firebase-app-compat.js');
  importScripts('https://www.gstatic.com/firebasejs/13.0.0/firebase-messaging-compat.js');

  firebase.initializeApp({
    apiKey: 'AIzaSyA51ZkBX48fqkZMVeFzojgDIOXkgdVZRW0',
    authDomain: 'afyon-ev-lezzetleri-54dfc.firebaseapp.com',
    projectId: 'afyon-ev-lezzetleri-54dfc',
    storageBucket: 'afyon-ev-lezzetleri-54dfc.firebasestorage.app',
    messagingSenderId: '110249498303',
    appId: '1:110249498303:web:5d3f8e5a99397d4daf980a',
  });

  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    const notification = payload && payload.notification ? payload.notification : {};
    const data = payload && payload.data ? payload.data : {};

    const baslik = notification.title || data.title || 'Yeni Sipariş Bildirimi — Afyon Ev Lezzetleri';
    const icerik = notification.body || data.body || 'Yeni bir canlı sipariş güncellendi. Kontrol etmek için dokunun.';
    const etiket = data.tag || data.siparis_id || 'afyon-fcm-siparis';
    const hedefUrl = data.url || '/';

    const bildirimPromise = self.registration.showNotification(baslik, {
      body: icerik,
      icon: '/favicon.png',
      badge: '/favicon.png',
      tag: etiket,
      renotify: true,
      requireInteraction: true,
      silent: false,
      vibrate: [350, 120, 350, 120, 500],
      data: { ...data, url: hedefUrl },
    });

    const sesSinyaliPromise = self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((istemciler) => {
        istemciler.forEach((istemci) => {
          istemci.postMessage({
            type: 'FCM_SESLI_UYARI',
            baslik,
            icerik,
            data,
          });
        });
      })
      .catch(() => {});

    return Promise.all([bildirimPromise, sesSinyaliPromise]);
  });
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const hedefUrl =
    event.notification && event.notification.data && event.notification.data.url
      ? event.notification.data.url
      : '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((istemciler) => {
      for (const istemci of istemciler) {
        if ('focus' in istemci) {
          return istemci.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(hedefUrl);
      }
      return undefined;
    })
  );
});
