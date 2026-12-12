import { doc, setDoc } from 'firebase/firestore';
import { firebaseVeritabani } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonIcinPhpApiKullan } from '@/src/veritabani/VeritabaniModu';
import { cihazVeBotBilgisiTopla } from './cihazVeBotAnalizi';
import {
  EtkilesimTipi,
  aktifSayfaYoluAl,
  oturumDurumuAl,
  oturumDurumuSakla,
  oturumaEtkilesimIsle,
} from './oturumDurumDeposu';

export type TrafikOlayi = 'giris' | 'sayfa' | 'nabiz' | 'cikis';

const VARSAYILAN_TRAFIK_URL =
  'https://ais-pre-ixp2vkhfb35yhfpjwym6ig-546261314622.europe-west2.run.app/api/trafik/bildir';
const TOPLU_YAZIM_ARALIGI_MS = 6500;

let kuyrukZamanlayici: number | null = null;
let bekleyenEtkilesimVar = false;

function hedefTrafikAdresiAl(): string {
  const ortamUrl = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env
    ?.VITE_TRAFIK_BILDIR_URL;
  return typeof ortamUrl === 'string' && ortamUrl.trim() ? ortamUrl.trim() : VARSAYILAN_TRAFIK_URL;
}

function tanimsizlariSil(nesne: Record<string, unknown>): Record<string, unknown> {
  const temiz: Record<string, unknown> = {};
  for (const [anahtar, deger] of Object.entries(nesne)) {
    if (deger !== undefined) temiz[anahtar] = deger;
  }
  return temiz;
}

function zamanlayiciyiTemizle(): void {
  if (kuyrukZamanlayici !== null && typeof window !== 'undefined') {
    window.clearTimeout(kuyrukZamanlayici);
    kuyrukZamanlayici = null;
  }
}

function topluPaketiGonder(olay: TrafikOlayi, cikisMi: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    zamanlayiciyiTemizle();
    bekleyenEtkilesimVar = false;

    const simdi = Date.now();
    const sonSayfa = aktifSayfaYoluAl();
    const oturum = oturumDurumuAl();
    oturum.istekSayisi = oturum.istekSayisi + 1;
    oturumDurumuSakla(oturum);

    const cihazBilgisi = cihazVeBotBilgisiTopla();
    const geldigiYer = ((typeof document !== 'undefined' && document.referrer) || 'Doğrudan').slice(0, 350);

    const yuk = tanimsizlariSil({
      oturumId: oturum.oturumId,
      kaynak: 'vitrin',
      tur: cihazBilgisi.tur,
      durum: cikisMi || olay === 'cikis' ? 'cikti' : 'aktif',
      cihaz: cihazBilgisi.cihaz,
      tarayici: cihazBilgisi.tarayici,
      isletimSistemi: cihazBilgisi.isletimSistemi,
      ekran: cihazBilgisi.ekran,
      dil: cihazBilgisi.dil,
      sonSayfa,
      gezilenSayfalar: oturum.gezilenSayfalar.slice(-10),
      geldigiYer,
      kullaniciEtiketi: cihazBilgisi.kullaniciEtiketi,
      userAgent: cihazBilgisi.userAgent,
      sonEtkilesim: oturum.sonEtkilesim,
      sonEtkilesimler: oturum.sonEtkilesimler.slice(-25),
      tiklamaSayisi: oturum.tiklamaSayisi,
      sayfaSayisi: oturum.sayfaSayisi,
      istekSayisi: oturum.istekSayisi,
      ilkGirisMs: oturum.ilkGirisMs,
      sonGorulmeMs: simdi,
      cikisMs: olay === 'cikis' ? simdi : undefined,
      olay,
    });

    if (!koleksiyonIcinPhpApiKullan('canli_trafik')) {
      try {
        void setDoc(doc(firebaseVeritabani, 'canli_trafik', oturum.oturumId), yuk, {
          merge: true,
        }).catch(() => {});
      } catch {
        // Hata veya kota durumunda vitrin çalışmaya devam eder
      }
    }

    const hedefUrl = hedefTrafikAdresiAl();
    const govde = JSON.stringify(yuk);

    if (cikisMi && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const veri = new Blob([govde], { type: 'text/plain;charset=UTF-8' });
      if (navigator.sendBeacon(hedefUrl, veri)) return;
    }

    void fetch(hedefUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: govde,
      keepalive: cikisMi,
    }).catch(() => {});
  } catch {
    // Takip katmanı vitrini asla etkilemez
  }
}

export function etkilesimKuyrugaEkle(tip: EtkilesimTipi, ozet: string): void {
  if (typeof window === 'undefined') return;
  oturumaEtkilesimIsle(tip, ozet);
  bekleyenEtkilesimVar = true;

  if (kuyrukZamanlayici === null) {
    kuyrukZamanlayici = window.setTimeout(() => {
      kuyrukZamanlayici = null;
      if (bekleyenEtkilesimVar) {
        topluPaketiGonder('nabiz', false);
      }
    }, TOPLU_YAZIM_ARALIGI_MS);
  }
}

export function trafikBildirimiGonder(olay: TrafikOlayi, cikisMi: boolean = false): void {
  if (olay === 'giris') {
    oturumaEtkilesimIsle('giris', `Giriş: ${aktifSayfaYoluAl()}`);
  } else if (olay === 'sayfa') {
    oturumaEtkilesimIsle('sayfa', `Sayfa: ${aktifSayfaYoluAl()}`);
  } else if (olay === 'cikis') {
    oturumaEtkilesimIsle('cikis', `Çıkış: ${aktifSayfaYoluAl()}`);
  }
  topluPaketiGonder(olay, cikisMi);
}
