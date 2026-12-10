import { useEffect } from 'react';
import { aktifSayfaYoluAl, trafikBildirimiGonder } from './Trafik/canliTrafikGonderici';

const NABIZ_ARALIGI_MS = 60_000;

export function useCanliTrafikBildirici(): void {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    let sonSayfa = aktifSayfaYoluAl();
    let cikisBildirildi = false;

    trafikBildirimiGonder('giris');

    const sayfaDegisiminiKontrolEt = () => {
      const guncelSayfa = aktifSayfaYoluAl();
      if (guncelSayfa !== sonSayfa) {
        sonSayfa = guncelSayfa;
        trafikBildirimiGonder('sayfa');
      }
    };

    const orijinalPushState = window.history.pushState.bind(window.history);
    const orijinalReplaceState = window.history.replaceState.bind(window.history);

    window.history.pushState = (...args) => {
      orijinalPushState(...args);
      sayfaDegisiminiKontrolEt();
    };
    window.history.replaceState = (...args) => {
      orijinalReplaceState(...args);
      sayfaDegisiminiKontrolEt();
    };

    const cikisiBildir = () => {
      if (cikisBildirildi) return;
      cikisBildirildi = true;
      trafikBildirimiGonder('cikis', true);
    };

    const sayfayaDonus = () => {
      cikisBildirildi = false;
    };

    const oturumDegisimiBildir = () => {
      trafikBildirimiGonder('nabiz');
    };

    window.addEventListener('popstate', sayfaDegisiminiKontrolEt);
    window.addEventListener('hashchange', sayfaDegisiminiKontrolEt);
    window.addEventListener('pagehide', cikisiBildir);
    window.addEventListener('beforeunload', cikisiBildir);
    window.addEventListener('pageshow', sayfayaDonus);
    window.addEventListener('afyon_oturum_degisti', oturumDegisimiBildir);

    const nabizZamanlayicisi = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        trafikBildirimiGonder('nabiz');
      }
    }, NABIZ_ARALIGI_MS);

    return () => {
      window.clearInterval(nabizZamanlayicisi);
      window.history.pushState = orijinalPushState;
      window.history.replaceState = orijinalReplaceState;
      window.removeEventListener('popstate', sayfaDegisiminiKontrolEt);
      window.removeEventListener('hashchange', sayfaDegisiminiKontrolEt);
      window.removeEventListener('pagehide', cikisiBildir);
      window.removeEventListener('beforeunload', cikisiBildir);
      window.removeEventListener('pageshow', sayfayaDonus);
      window.removeEventListener('afyon_oturum_degisti', oturumDegisimiBildir);
    };
  }, []);
}
