import { useEffect } from 'react';

type TrafikOlayi = 'giris' | 'nabiz' | 'sayfa' | 'cikis';

const VARSAYILAN_TRAFIK_URL =
  'https://ais-pre-ixp2vkhfb35yhfpjwym6ig-546261314622.europe-west2.run.app/api/trafik/bildir';
const OTURUM_DEPOLAMA_ANAHTARI = 'afyon_canli_trafik_oturum_id';
const NABIZ_ARALIGI_MS = 25000;

let yedekOturumId: string | null = null;

function hedefTrafikAdresiAl(): string {
  const ortamUrl = (import.meta as any)?.env?.VITE_TRAFIK_BILDIR_URL;
  return typeof ortamUrl === 'string' && ortamUrl.trim() ? ortamUrl.trim() : VARSAYILAN_TRAFIK_URL;
}

function oturumKimligiAl(): string {
  if (yedekOturumId) return yedekOturumId;
  try {
    const kayitli = sessionStorage.getItem(OTURUM_DEPOLAMA_ANAHTARI);
    if (kayitli) {
      yedekOturumId = kayitli;
      return kayitli;
    }
    const yeniId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `ot_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(OTURUM_DEPOLAMA_ANAHTARI, yeniId);
    yedekOturumId = yeniId;
    return yeniId;
  } catch {
    yedekOturumId = `ot_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    return yedekOturumId;
  }
}

function aktifSayfaYoluAl(): string {
  if (typeof window === 'undefined') return '/';
  return `${window.location.pathname || '/'}${window.location.hash || ''}`;
}

export function trafikSinyaliGonder(olay: TrafikOlayi, cikisMi: boolean = false): void {
  if (typeof window === 'undefined') return;
  try {
    const hedefUrl = hedefTrafikAdresiAl();
    const govde = JSON.stringify({
      oturumId: oturumKimligiAl(),
      olay,
      sayfa: aktifSayfaYoluAl(),
      geldigiYer: (typeof document !== 'undefined' && document.referrer) || 'Doğrudan',
    });

    if (cikisMi && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const veri = new Blob([govde], { type: 'text/plain;charset=UTF-8' });
      const gonderildi = navigator.sendBeacon(hedefUrl, veri);
      if (gonderildi) return;
    }

    void fetch(hedefUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: govde,
      keepalive: cikisMi,
    }).catch(() => {});
  } catch {}
}

export function useCanliTrafikBildirici(): void {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    let sonSayfa = aktifSayfaYoluAl();
    let cikisBildirildi = false;

    trafikSinyaliGonder('giris');

    const sayfaDegisiminiKontrolEt = () => {
      const guncelSayfa = aktifSayfaYoluAl();
      if (guncelSayfa !== sonSayfa) {
        sonSayfa = guncelSayfa;
        trafikSinyaliGonder('sayfa');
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
      trafikSinyaliGonder('cikis', true);
    };

    const sayfayaDonus = () => {
      cikisBildirildi = false;
    };

    window.addEventListener('popstate', sayfaDegisiminiKontrolEt);
    window.addEventListener('hashchange', sayfaDegisiminiKontrolEt);
    window.addEventListener('pagehide', cikisiBildir);
    window.addEventListener('beforeunload', cikisiBildir);
    window.addEventListener('pageshow', sayfayaDonus);

    const nabizZamanlayicisi = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        trafikSinyaliGonder('nabiz');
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
    };
  }, []);
}
