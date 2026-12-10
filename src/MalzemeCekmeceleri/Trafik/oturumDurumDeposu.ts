export type EtkilesimTipi = 'giris' | 'sayfa' | 'tiklama' | 'arama' | 'sepet' | 'cikis';

export interface TrafikOturumDurumu {
  oturumId: string;
  ilkGirisMs: number;
  gezilenSayfalar: string[];
  sonEtkilesim?: string;
  sonEtkilesimler: string[];
  sayfaSayisi: number;
  tiklamaSayisi: number;
  istekSayisi: number;
}

const OTURUM_DEPOLAMA_ANAHTARI = 'afyon_canli_trafik_durum_v3';
let bellekOturumu: TrafikOturumDurumu | null = null;

export function aktifSayfaYoluAl(): string {
  if (typeof window === 'undefined') return '/';
  const yol = `${window.location.pathname || '/'}${window.location.search || ''}${window.location.hash || ''}`;
  return (yol || '/').slice(0, 250);
}

function yeniOturumIdUret(): string {
  const rastgele = Math.random().toString(36).slice(2, 8).replace(/[^a-zA-Z0-9_-]/g, 'x');
  return `vit_${Date.now()}_${rastgele}`;
}

function duzMetinTemizle(metin: string, maksUzunluk: number): string {
  return String(metin || '')
    .replace(/[\r\n|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maksUzunluk);
}

export function oturumDurumuAl(): TrafikOturumDurumu {
  if (bellekOturumu) return bellekOturumu;
  const baslangicSayfasi = aktifSayfaYoluAl();
  try {
    const kayitli = sessionStorage.getItem(OTURUM_DEPOLAMA_ANAHTARI);
    if (kayitli) {
      const cozulmus = JSON.parse(kayitli) as Partial<TrafikOturumDurumu>;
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
          sonEtkilesim: typeof cozulmus.sonEtkilesim === 'string' ? cozulmus.sonEtkilesim : undefined,
          sonEtkilesimler: Array.isArray(cozulmus.sonEtkilesimler)
            ? cozulmus.sonEtkilesimler.slice(-25)
            : [],
          sayfaSayisi: Math.max(0, Number(cozulmus.sayfaSayisi) || 0),
          tiklamaSayisi: Math.max(0, Number(cozulmus.tiklamaSayisi) || 0),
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
    sonEtkilesimler: [],
    sayfaSayisi: 0,
    tiklamaSayisi: 0,
    istekSayisi: 0,
  };
  return bellekOturumu;
}

export function oturumDurumuSakla(durum: TrafikOturumDurumu): void {
  bellekOturumu = durum;
  try {
    sessionStorage.setItem(OTURUM_DEPOLAMA_ANAHTARI, JSON.stringify(durum));
  } catch {
    // Sessiz geç
  }
}

export function oturumaEtkilesimIsle(
  tip: EtkilesimTipi,
  hedef: string,
  zamanMs: number = Date.now()
): TrafikOturumDurumu {
  const oturum = oturumDurumuAl();
  const sayfa = aktifSayfaYoluAl();
  const temizHedef = duzMetinTemizle(hedef, 180) || sayfa;
  const temizSayfa = duzMetinTemizle(sayfa, 120) || '/';

  if (tip === 'giris' || tip === 'sayfa') {
    oturum.sayfaSayisi = oturum.sayfaSayisi + 1;
    if (oturum.gezilenSayfalar[oturum.gezilenSayfalar.length - 1] !== sayfa) {
      oturum.gezilenSayfalar = [...oturum.gezilenSayfalar, sayfa].slice(-10);
    }
  } else if (tip === 'tiklama' || tip === 'sepet' || tip === 'arama') {
    oturum.tiklamaSayisi = oturum.tiklamaSayisi + 1;
  }

  const kayitSatiri = `${zamanMs}|${tip}|${temizSayfa}|${temizHedef}`;
  oturum.sonEtkilesim = duzMetinTemizle(hedef, 250);
  oturum.sonEtkilesimler = [...oturum.sonEtkilesimler, kayitSatiri].slice(-25);
  oturumDurumuSakla(oturum);
  return oturum;
}
