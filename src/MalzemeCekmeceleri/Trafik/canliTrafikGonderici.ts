import { doc, setDoc } from 'firebase/firestore';
import { firebaseVeritabani } from '@/src/veritabani/FirebaseIstemcisi';
import { cihazVeBotBilgisiTopla } from './cihazVeBotAnalizi';

export type TrafikOlayi = 'giris' | 'sayfa' | 'nabiz' | 'cikis';

const VARSAYILAN_TRAFIK_URL =
  'https://ais-pre-ixp2vkhfb35yhfpjwym6ig-546261314622.europe-west2.run.app/api/trafik/bildir';
const OTURUM_DEPOLAMA_ANAHTARI = 'afyon_canli_trafik_durum_v2';

interface OturumDurumu {
  oturumId: string;
  ilkGirisMs: number;
  gezilenSayfalar: string[];
  sayfaSayisi: number;
  istekSayisi: number;
}

let bellekOturumu: OturumDurumu | null = null;

function hedefTrafikAdresiAl(): string {
  const ortamUrl = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env
    ?.VITE_TRAFIK_BILDIR_URL;
  return typeof ortamUrl === 'string' && ortamUrl.trim() ? ortamUrl.trim() : VARSAYILAN_TRAFIK_URL;
}

export function aktifSayfaYoluAl(): string {
  if (typeof window === 'undefined') return '/';
  const yol = `${window.location.pathname || '/'}${window.location.search || ''}${window.location.hash || ''}`;
  return (yol || '/').slice(0, 250);
}

function yeniOturumIdUret(): string {
  const rastgele = Math.random().toString(36).slice(2, 8).replace(/[^a-zA-Z0-9_-]/g, 'x');
  return `vit_${Date.now()}_${rastgele}`;
}

function oturumDurumuAl(): OturumDurumu {
  if (bellekOturumu) return bellekOturumu;
  const baslangicSayfasi = aktifSayfaYoluAl();
  try {
    const kayitli = sessionStorage.getItem(OTURUM_DEPOLAMA_ANAHTARI);
    if (kayitli) {
      const cozulmus = JSON.parse(kayitli) as Partial<OturumDurumu>;
      if (
        typeof cozulmus.oturumId === 'string' &&
        /^vit_[a-zA-Z0-9_-]{4,120}$/.test(cozulmus.oturumId)
      ) {
        bellekOturumu = {
          oturumId: cozulmus.oturumId,
          ilkGirisMs: Number(cozulmus.ilkGirisMs) || Date.now(),
          gezilenSayfalar: Array.isArray(cozulmus.gezilenSayfalar)
            ? cozulmus.gezilenSayfalar.slice(-10)
            : [baslangicSayfasi],
          sayfaSayisi: Math.max(0, Number(cozulmus.sayfaSayisi) || 0),
          istekSayisi: Math.max(0, Number(cozulmus.istekSayisi) || 0),
        };
        return bellekOturumu;
      }
    }
  } catch {
    // sessionStorage kapalıysa bellek oturumu kullanılır
  }

  bellekOturumu = {
    oturumId: yeniOturumIdUret(),
    ilkGirisMs: Date.now(),
    gezilenSayfalar: [baslangicSayfasi],
    sayfaSayisi: 0,
    istekSayisi: 0,
  };
  return bellekOturumu;
}

function oturumDurumuSakla(durum: OturumDurumu): void {
  bellekOturumu = durum;
  try {
    sessionStorage.setItem(OTURUM_DEPOLAMA_ANAHTARI, JSON.stringify(durum));
  } catch {
    // Sessiz geç
  }
}

function tanimsizlariSil(nesne: Record<string, unknown>): Record<string, unknown> {
  const temiz: Record<string, unknown> = {};
  for (const [anahtar, deger] of Object.entries(nesne)) {
    if (deger !== undefined) {
      temiz[anahtar] = deger;
    }
  }
  return temiz;
}

export function trafikBildirimiGonder(olay: TrafikOlayi, cikisMi: boolean = false): void {
  if (typeof window === 'undefined') return;

  try {
    const oturum = oturumDurumuAl();
    const simdi = Date.now();
    const sonSayfa = aktifSayfaYoluAl();

    if (olay === 'giris' || olay === 'sayfa') {
      oturum.sayfaSayisi = oturum.sayfaSayisi + 1;
      if (oturum.gezilenSayfalar[oturum.gezilenSayfalar.length - 1] !== sonSayfa) {
        oturum.gezilenSayfalar = [...oturum.gezilenSayfalar, sonSayfa].slice(-10);
      }
    }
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
      ilkGirisMs: oturum.ilkGirisMs,
      sonGorulmeMs: simdi,
      cikisMs: olay === 'cikis' ? simdi : undefined,
      sayfaSayisi: oturum.sayfaSayisi,
      istekSayisi: oturum.istekSayisi,
      olay,
    });

    try {
      void setDoc(doc(firebaseVeritabani, 'canli_trafik', oturum.oturumId), yuk, {
        merge: true,
      }).catch(() => {});
    } catch {
      // Firestore hata veya kota durumunda vitrin akışını bozmaz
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
    // Takip kancası vitrini asla etkilemez
  }
}
