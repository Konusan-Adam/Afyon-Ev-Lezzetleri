import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

import { geriTusuKorumasiniBaslat } from './MalzemeCekmeceleri/GeriTusuKorumasi';
import { arkaPlanCanliTutucuBaslat } from './MalzemeCekmeceleri/ArkaPlanCanliTutucu';
import { fcmOnDinlemeBaslat, fcmServiceWorkerKaydet } from './MalzemeCekmeceleri/Bildirim/FcmBildirimServisi';

// Service Worker kaydı ve FCM bildirim dinleyicisi (Yalnızca kendi alan adımızda aktif)
if (typeof window !== 'undefined') {
  geriTusuKorumasiniBaslat();
  arkaPlanCanliTutucuBaslat();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('Service Worker kayıt uyarısı:', err);
      });
      void fcmServiceWorkerKaydet();
      void fcmOnDinlemeBaslat();
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
