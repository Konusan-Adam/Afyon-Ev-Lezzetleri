import { useEffect } from 'react';
import { aktifSayfaYoluAl } from './Trafik/oturumDurumDeposu';
import { etkilesimKuyrugaEkle, trafikBildirimiGonder } from './Trafik/canliTrafikGonderici';
import { aramaTeriminiCoz, tiklamaHedefiniCoz } from './Trafik/etkilesimYakalamaci';

const NABIZ_ARALIGI_MS = 60_000;
const ARAMA_BEKLEME_MS = 900;

export function useCanliTrafikBildirici(): void {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    let sonSayfa = aktifSayfaYoluAl();
    let cikisBildirildi = false;
    let aramaZamanlayici: number | null = null;
    let sonAramaOzet = '';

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

    const tiklamayiYakala = (olay: MouseEvent) => {
      const bulunan = tiklamaHedefiniCoz(olay.target);
      if (bulunan) {
        etkilesimKuyrugaEkle(bulunan.tip, bulunan.ozet);
      }
    };

    const aramayiKuyrugaAl = (hedef: EventTarget | null, hemenMi: boolean = false) => {
      const aramaOzet = aramaTeriminiCoz(hedef);
      if (!aramaOzet || aramaOzet === sonAramaOzet) return;
      if (aramaZamanlayici !== null) {
        window.clearTimeout(aramaZamanlayici);
        aramaZamanlayici = null;
      }
      if (hemenMi) {
        sonAramaOzet = aramaOzet;
        etkilesimKuyrugaEkle('arama', aramaOzet);
        return;
      }
      aramaZamanlayici = window.setTimeout(() => {
        aramaZamanlayici = null;
        sonAramaOzet = aramaOzet;
        etkilesimKuyrugaEkle('arama', aramaOzet);
      }, ARAMA_BEKLEME_MS);
    };

    const aramaGirdisiYakala = (olay: Event) => aramayiKuyrugaAl(olay.target, false);
    const aramaEnterYakala = (olay: KeyboardEvent) => {
      if (olay.key === 'Enter') aramayiKuyrugaAl(olay.target, true);
    };

    const cikisiBildir = () => {
      if (cikisBildirildi) return;
      cikisBildirildi = true;
      trafikBildirimiGonder('cikis', true);
    };

    const sayfayaDonus = () => {
      cikisBildirildi = false;
    };

    const oturumDegisimiBildir = () => trafikBildirimiGonder('nabiz');

    document.addEventListener('click', tiklamayiYakala, true);
    document.addEventListener('input', aramaGirdisiYakala, true);
    document.addEventListener('keydown', aramaEnterYakala, true);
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
      if (aramaZamanlayici !== null) window.clearTimeout(aramaZamanlayici);
      window.clearInterval(nabizZamanlayicisi);
      window.history.pushState = orijinalPushState;
      window.history.replaceState = orijinalReplaceState;
      document.removeEventListener('click', tiklamayiYakala, true);
      document.removeEventListener('input', aramaGirdisiYakala, true);
      document.removeEventListener('keydown', aramaEnterYakala, true);
      window.removeEventListener('popstate', sayfaDegisiminiKontrolEt);
      window.removeEventListener('hashchange', sayfaDegisiminiKontrolEt);
      window.removeEventListener('pagehide', cikisiBildir);
      window.removeEventListener('beforeunload', cikisiBildir);
      window.removeEventListener('pageshow', sayfayaDonus);
      window.removeEventListener('afyon_oturum_degisti', oturumDegisimiBildir);
    };
  }, []);
}
