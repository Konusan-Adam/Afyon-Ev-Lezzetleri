import { getToken, onMessage } from 'firebase/messaging';
import {
  FCM_VAPID_ANAHTARI,
  fcmAlanAdiUygunMu,
  fcmMessagingAl,
} from '@/src/veritabani/FirebaseIstemcisi';
import { phpFcmTokenKaydet } from '@/src/veritabani/PhpApiYazmaServisi';

export type FcmHedefTablo = 'mutfaklar' | 'gel_al_subeleri' | 'kullanicilar';

let onDinleyiciBaslatildiMi = false;

export function rolIcinFcmHedefiCoz(rol?: string): FcmHedefTablo {
  const temizRol = String(rol || '').trim().toLowerCase();
  if (
    temizRol === 'ev_mutfagi' ||
    temizRol === 'ticari_restoran' ||
    temizRol === 'mutfak' ||
    temizRol === 'mutfak_sahibi'
  ) {
    return 'mutfaklar';
  }
  if (
    temizRol === 'sube' ||
    temizRol === 'gel_al_sube' ||
    temizRol === 'sube_yetkilisi'
  ) {
    return 'gel_al_subeleri';
  }
  return 'kullanicilar';
}

export function fcmBildirimSesiCal(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioSinifi = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioSinifi) return;

    const baglam = new AudioSinifi();
    if (baglam.state === 'suspended') {
      void baglam.resume().catch(() => {});
    }

    const simdi = baglam.currentTime;
    const notalar = [880, 1174.66, 1318.51];

    notalar.forEach((frekans, indeks) => {
      const osilator = baglam.createOscillator();
      const kazanc = baglam.createGain();

      osilator.type = 'triangle';
      osilator.frequency.setValueAtTime(frekans, simdi + indeks * 0.14);

      kazanc.gain.setValueAtTime(0.001, simdi + indeks * 0.14);
      kazanc.gain.exponentialRampToValueAtTime(0.28, simdi + indeks * 0.14 + 0.03);
      kazanc.gain.exponentialRampToValueAtTime(0.001, simdi + indeks * 0.14 + 0.35);

      osilator.connect(kazanc);
      kazanc.connect(baglam.destination);

      osilator.start(simdi + indeks * 0.14);
      osilator.stop(simdi + indeks * 0.14 + 0.36);
    });

    setTimeout(() => {
      void baglam.close().catch(() => {});
    }, 1500);
  } catch {
    // Tarayıcı ses politikası engellerse sessiz devam edilir
  }
}

export async function fcmServiceWorkerKaydet(): Promise<ServiceWorkerRegistration | null> {
  if (
    typeof window === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !fcmAlanAdiUygunMu()
  ) {
    return null;
  }

  try {
    return await navigator.serviceWorker.register('/firebase-messaging-sw.js', { scope: '/' });
  } catch (hata) {
    console.warn('FCM Service Worker kayıt uyarısı:', hata);
    return null;
  }
}

export async function fcmTokenAlVeKaydet(
  hedefId: string,
  rol?: string
): Promise<string | null> {
  if (typeof window === 'undefined' || !hedefId || !fcmAlanAdiUygunMu()) {
    return null;
  }
  if (!('Notification' in window)) {
    return null;
  }

  try {
    const mevcutIzin = Notification.permission;
    const izinSonucu = mevcutIzin === 'granted'
      ? 'granted'
      : await Notification.requestPermission();

    if (izinSonucu !== 'granted') {
      return null;
    }

    const [messaging, swKayit] = await Promise.all([
      fcmMessagingAl(),
      fcmServiceWorkerKaydet(),
    ]);

    if (!messaging) return null;

    const token = await getToken(messaging, {
      vapidKey: FCM_VAPID_ANAHTARI,
      serviceWorkerRegistration: swKayit || undefined,
    });

    if (!token) return null;

    const hedefTablo = rolIcinFcmHedefiCoz(rol);
    await phpFcmTokenKaydet({
      koleksiyon: hedefTablo,
      hedef_tablo: hedefTablo,
      hedef_id: hedefId,
      fcm_token: token,
    });

    return token;
  } catch (hata) {
    console.warn('FCM token alma/kaydetme uyarısı:', hata);
    return null;
  }
}

export async function fcmOnDinlemeBaslat(): Promise<() => void> {
  if (typeof window === 'undefined' || onDinleyiciBaslatildiMi || !fcmAlanAdiUygunMu()) {
    return () => {};
  }
  onDinleyiciBaslatildiMi = true;

  const swMesajDinleyici = (olay: MessageEvent) => {
    if (olay.data && olay.data.type === 'FCM_SESLI_UYARI') {
      fcmBildirimSesiCal();
    }
  };

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', swMesajDinleyici);
  }

  const messaging = await fcmMessagingAl();
  if (!messaging) {
    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', swMesajDinleyici);
      }
      onDinleyiciBaslatildiMi = false;
    };
  }

  const fcmDurdur = onMessage(messaging, (payload) => {
    fcmBildirimSesiCal();

    const baslik = payload.notification?.title || payload.data?.title || 'Yeni Sipariş Bildirimi';
    const icerik = payload.notification?.body || payload.data?.body || 'Yeni bir sipariş güncellendi.';

    if ('Notification' in window && Notification.permission === 'granted') {
      const bildirimSecenekleri: NotificationOptions & { renotify?: boolean; vibrate?: number[] } = {
        body: icerik,
        icon: '/favicon.png',
        badge: '/favicon.png',
        tag: payload.data?.tag || 'afyon-onplan-fcm',
        renotify: true,
        requireInteraction: true,
        silent: false,
        vibrate: [300, 120, 300],
      };
      void navigator.serviceWorker?.ready
        .then((reg) => reg.showNotification(baslik, bildirimSecenekleri))
        .catch(() => {
          try {
            new Notification(baslik, {
              body: icerik,
              icon: '/favicon.png',
              requireInteraction: true,
              silent: false,
            });
          } catch {
            // Yoksay
          }
        });
    }

    window.dispatchEvent(new CustomEvent('afyon_fcm_bildirim', { detail: payload }));
  });

  return () => {
    fcmDurdur();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.removeEventListener('message', swMesajDinleyici);
    }
    onDinleyiciBaslatildiMi = false;
  };
}
