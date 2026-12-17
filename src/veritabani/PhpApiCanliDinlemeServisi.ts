import { phpDegisiklikDinle } from './PhpApiOlayVeriyolu';
import {
  phpAktifSiparisleriGetir,
  phpBelgeGetir,
  phpKoleksiyonBelgeIdleriyleGetir,
  phpKoleksiyonCokluSorgulaGetir,
  phpKoleksiyonGetir,
  phpKoleksiyonSorgulaGetir,
} from './PhpApiOkumaServisi';

const HIZLI_KOLEKSIYONLAR = new Set([
  'siparisler',
  'sube_siparisleri',
  'kurye_konumlari',
  'ortak_sepetler',
  'ortak_sepet_elemanlari',
  'ortak_sepet_katilimcilari',
  'sepet_elemanlari',
  'patron_bildirimleri',
]);

// Aktif sipariş ve teslimat takibi sekme arka plandayken de kesintisiz yoklanır
const ARKA_PLANDA_SUREN_KOLEKSIYONLAR = new Set([
  'siparisler',
  'sube_siparisleri',
  'kurye_konumlari',
  'patron_bildirimleri',
]);

const ORTA_KOLEKSIYONLAR = new Set([
  'sube_stoklari',
  'mutfaklar',
  'yemekler',
  'coklu_menuler',
]);

const SABIT_KATALOG_KOLEKSIYONLAR = new Set([
  'kategoriler',
  'alt_kategoriler',
  'genel_ayarlar',
  'reklam_ayarlari',
  'sozlesmeler',
  'kampanyalar',
  'gel_al_subeleri',
  'mutfak_afisleri',
  'degerlendirmeler',
]);

function yenilemeSuresiAl(koleksiyonAdi: string): number | null {
  if (HIZLI_KOLEKSIYONLAR.has(koleksiyonAdi)) return 1_000;
  if (ORTA_KOLEKSIYONLAR.has(koleksiyonAdi)) return 10_000;
  if (SABIT_KATALOG_KOLEKSIYONLAR.has(koleksiyonAdi)) return 30_000;
  return 2_000;
}

function akilliDinleyiciBaslat<T>(
  koleksiyonAdi: string,
  cekici: () => Promise<T>,
  geriCagirim: (veri: T) => void
): () => void {
  let kapandi = false;
  let sonOzet: string | null = null;
  let devamEden = false;
  const arkaPlandaSurdur = ARKA_PLANDA_SUREN_KOLEKSIYONLAR.has(koleksiyonAdi);

  const calistir = async (zorlaBildir = false) => {
    if (kapandi || devamEden) return;
    devamEden = true;
    try {
      const veri = await cekici();
      if (kapandi) return;
      const yeniOzet = JSON.stringify(veri);
      if (zorlaBildir || yeniOzet !== sonOzet) {
        sonOzet = yeniOzet;
        geriCagirim(veri);
      }
    } catch {
      // Bağlantı kesintisinde mevcut veri korunur
    } finally {
      devamEden = false;
    }
  };

  void calistir(true);

  const sureMs = yenilemeSuresiAl(koleksiyonAdi);
  let zamanlayici: ReturnType<typeof setInterval> | null = null;

  if (sureMs !== null && sureMs > 0) {
    zamanlayici = setInterval(() => {
      if (!arkaPlandaSurdur && typeof document !== 'undefined' && document.hidden) {
        return;
      }
      void calistir(false);
    }, sureMs);
  }

  const gorunurlukDinle = () => {
    if (!arkaPlandaSurdur && typeof document !== 'undefined' && !document.hidden && sureMs !== null) {
      void calistir(false);
    }
  };

  if (typeof document !== 'undefined' && !arkaPlandaSurdur) {
    document.addEventListener('visibilitychange', gorunurlukDinle);
  }

  const olayCikis = phpDegisiklikDinle(koleksiyonAdi, () => {
    void calistir(false);
  });

  return () => {
    kapandi = true;
    if (zamanlayici !== null) {
      clearInterval(zamanlayici);
    }
    if (typeof document !== 'undefined' && !arkaPlandaSurdur) {
      document.removeEventListener('visibilitychange', gorunurlukDinle);
    }
    olayCikis();
  };
}

export function phpAktifSiparisleriDinle<T>(
  koleksiyonAdi: string,
  geriCagirim: (veriler: T[]) => void
): () => void {
  let kapandi = false;
  let devamEden = false;
  let sonZaman = '';
  let sonOzet: string | null = null;

  const calistir = async () => {
    if (kapandi || devamEden) return;
    devamEden = true;
    try {
      const sonuc = await phpAktifSiparisleriGetir<T>(koleksiyonAdi, sonZaman);
      if (kapandi) return;
      if (sonuc.sunucuZamani) {
        sonZaman = sonuc.sunucuZamani;
      }
      if (sonuc.degisiklikVar && Array.isArray(sonuc.veriler)) {
        const yeniOzet = JSON.stringify(sonuc.veriler);
        if (yeniOzet !== sonOzet) {
          sonOzet = yeniOzet;
          geriCagirim(sonuc.veriler);
        }
      } else if (sonOzet === null) {
        const baslangicListe = sonuc.veriler ?? [];
        sonOzet = JSON.stringify(baslangicListe);
        geriCagirim(baslangicListe);
      }
    } catch {
      // Bağlantı kesintisinde mevcut liste korunur
    } finally {
      devamEden = false;
    }
  };

  void calistir();

  // Aktif sipariş dinleyicisinde sekme arka planda olsa bile yoklama kesilmez
  const zamanlayici = setInterval(() => {
    void calistir();
  }, 1_000);

  const olayCikis = phpDegisiklikDinle(koleksiyonAdi, () => {
    void calistir();
  });

  return () => {
    kapandi = true;
    clearInterval(zamanlayici);
    olayCikis();
  };
}

export function phpKoleksiyonuCanliDinle<T>(
  koleksiyonAdi: string,
  geriCagirim: (veriler: T[]) => void,
  maks: number = 300
): () => void {
  if (koleksiyonAdi === 'siparisler' || koleksiyonAdi === 'sube_siparisleri') {
    return phpAktifSiparisleriDinle<T>(koleksiyonAdi, geriCagirim);
  }
  return akilliDinleyiciBaslat(
    koleksiyonAdi,
    () => phpKoleksiyonGetir<T>(koleksiyonAdi, maks),
    geriCagirim
  );
}

export function phpKoleksiyonuFiltreliDinle<T>(
  koleksiyonAdi: string,
  alan: string,
  deger: string | number | boolean,
  geriCagirim: (veriler: T[]) => void,
  maks: number = 50
): () => void {
  return akilliDinleyiciBaslat(
    koleksiyonAdi,
    () => phpKoleksiyonSorgulaGetir<T>(koleksiyonAdi, alan, deger, maks),
    geriCagirim
  );
}

export function phpKoleksiyonCokluFiltreliDinle<T>(
  koleksiyonAdi: string,
  alan: string,
  degerler: Array<string | number | boolean>,
  geriCagirim: (veriler: T[]) => void,
  maks: number = 50
): () => void {
  const temiz = degerler.slice(0, 10);
  if (temiz.length === 0) return () => {};
  return akilliDinleyiciBaslat(
    koleksiyonAdi,
    () => phpKoleksiyonCokluSorgulaGetir<T>(koleksiyonAdi, alan, temiz, maks),
    geriCagirim
  );
}

export function phpKoleksiyonBelgeIdleriyleDinle<T>(
  koleksiyonAdi: string,
  belgeIdleri: string[],
  geriCagirim: (veriler: T[]) => void,
  maks: number = 10
): () => void {
  const temiz = belgeIdleri.filter(Boolean).slice(0, 10);
  if (temiz.length === 0) return () => {};
  return akilliDinleyiciBaslat(
    koleksiyonAdi,
    () => phpKoleksiyonBelgeIdleriyleGetir<T>(koleksiyonAdi, temiz, maks),
    geriCagirim
  );
}

export function phpBelgeCanliDinle<T>(
  koleksiyonAdi: string,
  belgeId: string,
  geriCagirim: (veri: T | null) => void
): () => void {
  return akilliDinleyiciBaslat(
    koleksiyonAdi,
    () => phpBelgeGetir<T>(koleksiyonAdi, belgeId),
    geriCagirim
  );
}
