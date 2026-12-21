import { useEffect, useRef } from 'react';
import { GelAlSubesi, Mutfak, Yemek } from '@/src/veritabani/VeriTipleri';
import { useYemekler } from './YemekCekmecesi';
import { kategorileriGetir } from './kategorileriGetir';
import {
  CozulenUrlHedefi,
  kategoriSlugAl,
  kategoriYoluOlustur,
  mevcutAdresiCoz,
  mutfakSlugAl,
  mutfakYoluOlustur,
  subeSlugAl,
  subeYoluOlustur,
  turkceSlugOlustur,
  yemekSlugAl,
  yemekYoluOlustur,
  yolKorunuyorMu,
} from '@/src/GirisKapisi/AdresUretici';
import {
  anasayfaSeoVerisiAl,
  kategoriSeoVerisiOlustur,
  mutfakSeoVerisiOlustur,
  sayfaSeoBilgisiniUygula,
  subeSeoVerisiOlustur,
  yemekSeoVerisiOlustur,
} from '@/src/GirisKapisi/SayfaBaslikYoneticisi';

interface UrlSenkronizasyonGirdisi {
  goruntulenenPanel: 'vitrin' | 'musteri';
  panelDegistir: (panel: 'vitrin' | 'musteri') => void;
  seciliMutfak: Mutfak | null;
  setSeciliMutfak: (m: Mutfak | null) => void;
  seciliYemekModal: Yemek | null;
  setSeciliYemekModal: (y: Yemek | null) => void;
  seciliSube: GelAlSubesi | null;
  setSeciliSube: (s: GelAlSubesi | null) => void;
  aktifKategori?: string;
  kategoriSec: (kategoriAdi: string) => void;
  mutfaklarListesi: Mutfak[];
  gelAlSubeleri: GelAlSubesi[];
}

export function useUrlSenkronizasyonu({
  goruntulenenPanel,
  panelDegistir,
  seciliMutfak,
  setSeciliMutfak,
  seciliYemekModal,
  setSeciliYemekModal,
  seciliSube,
  setSeciliSube,
  aktifKategori,
  kategoriSec,
  mutfaklarListesi,
  gelAlSubeleri,
}: UrlSenkronizasyonGirdisi) {
  const { yemekler } = useYemekler();
  const { kategoriler } = kategorileriGetir();

  const bekleyenHedefRef = useRef<CozulenUrlHedefi | null>(
    typeof window !== 'undefined' ? mevcutAdresiCoz(window.location.pathname) : null
  );
  const gecmisSenkronKilidiRef = useRef<boolean>(false);

  const hedefiDurumaUygula = (hedef: CozulenUrlHedefi): boolean => {
    if (hedef.tur === 'anasayfa') {
      gecmisSenkronKilidiRef.current = true;
      setSeciliMutfak(null);
      setSeciliYemekModal(null);
      setSeciliSube(null);
      if (aktifKategori && aktifKategori !== 'Tümü') {
        kategoriSec('Tümü');
      }
      return true;
    }

    if (hedef.tur === 'musteri') {
      if (goruntulenenPanel !== 'musteri') {
        panelDegistir('musteri');
      }
      return true;
    }

    if (hedef.tur === 'mutfak') {
      const bulunan = mutfaklarListesi.find(
        (m) =>
          mutfakSlugAl(m, mutfaklarListesi) === hedef.slug ||
          turkceSlugOlustur(m.mutfak_adi || m.ad) === hedef.slug ||
          turkceSlugOlustur(m.id) === hedef.slug
      );
      if (!bulunan) return false;
      gecmisSenkronKilidiRef.current = true;
      if (goruntulenenPanel !== 'vitrin') panelDegistir('vitrin');
      setSeciliSube(null);
      setSeciliYemekModal(null);
      setSeciliMutfak(bulunan);
      return true;
    }

    if (hedef.tur === 'yemek') {
      const bulunan = yemekler.find(
        (y) =>
          yemekSlugAl(y, yemekler) === hedef.slug ||
          turkceSlugOlustur(y.baslik) === hedef.slug ||
          turkceSlugOlustur(y.id) === hedef.slug
      );
      if (!bulunan) return false;
      gecmisSenkronKilidiRef.current = true;
      if (goruntulenenPanel !== 'vitrin') panelDegistir('vitrin');
      setSeciliSube(null);
      setSeciliYemekModal(bulunan);
      return true;
    }

    if (hedef.tur === 'sube') {
      const bulunan = gelAlSubeleri.find(
        (s) =>
          subeSlugAl(s) === hedef.slug ||
          turkceSlugOlustur(s.id || s.kimlik) === hedef.slug
      );
      if (!bulunan) return false;
      gecmisSenkronKilidiRef.current = true;
      if (goruntulenenPanel !== 'vitrin') panelDegistir('vitrin');
      setSeciliMutfak(null);
      setSeciliYemekModal(null);
      setSeciliSube(bulunan);
      return true;
    }

    if (hedef.tur === 'kategori') {
      const bulunan = kategoriler.find((k) => kategoriSlugAl(k) === hedef.slug);
      if (!bulunan && kategoriler.length === 0) return false;
      gecmisSenkronKilidiRef.current = true;
      if (goruntulenenPanel !== 'vitrin') panelDegistir('vitrin');
      setSeciliMutfak(null);
      setSeciliYemekModal(null);
      setSeciliSube(null);
      kategoriSec(bulunan ? bulunan.ad : hedef.slug);
      return true;
    }

    return false;
  };

  // İlk açılışta adres çubuğundaki derin linki veri gelince otomatik aç
  useEffect(() => {
    const bekleyen = bekleyenHedefRef.current;
    if (!bekleyen) return;
    if (bekleyen.tur === 'anasayfa' || bekleyen.tur === 'musteri') {
      bekleyenHedefRef.current = null;
      return;
    }
    const cozulduMu = hedefiDurumaUygula(bekleyen);
    if (cozulduMu) {
      bekleyenHedefRef.current = null;
    }
  }, [mutfaklarListesi, yemekler, gelAlSubeleri, kategoriler]);

  // Tarayıcı İleri/Geri (popstate) dinleyicisi
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const popHandler = () => {
      if (yolKorunuyorMu(window.location.pathname)) return;
      const hedef = mevcutAdresiCoz(window.location.pathname);
      const cozulduMu = hedefiDurumaUygula(hedef);
      bekleyenHedefRef.current = cozulduMu ? null : hedef;
    };
    window.addEventListener('popstate', popHandler);
    return () => window.removeEventListener('popstate', popHandler);
  }, [mutfaklarListesi, yemekler, gelAlSubeleri, kategoriler, goruntulenenPanel]);

  // Uygulama içi seçim değiştikçe adres çubuğunu ve SEO etiketlerini güncelle
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (yolKorunuyorMu(window.location.pathname)) return;
    if (goruntulenenPanel === 'musteri') return;

    const bekleyen = bekleyenHedefRef.current;
    const kullaniciSecimYaptiMi =
      Boolean(seciliYemekModal) ||
      Boolean(seciliSube) ||
      Boolean(seciliMutfak) ||
      Boolean(aktifKategori && aktifKategori !== 'Tümü');

    if (bekleyen && !kullaniciSecimYaptiMi && bekleyen.tur !== 'anasayfa') {
      return;
    }
    bekleyenHedefRef.current = null;

    let hedefYol = '/';
    let seoVerisi = anasayfaSeoVerisiAl();

    if (seciliYemekModal) {
      hedefYol = yemekYoluOlustur(seciliYemekModal, yemekler);
      seoVerisi = yemekSeoVerisiOlustur(seciliYemekModal, hedefYol);
    } else if (seciliSube) {
      hedefYol = subeYoluOlustur(seciliSube);
      seoVerisi = subeSeoVerisiOlustur(seciliSube, hedefYol);
    } else if (seciliMutfak) {
      hedefYol = mutfakYoluOlustur(seciliMutfak, mutfaklarListesi);
      seoVerisi = mutfakSeoVerisiOlustur(seciliMutfak, hedefYol);
    } else if (aktifKategori && aktifKategori !== 'Tümü') {
      hedefYol = kategoriYoluOlustur(aktifKategori);
      seoVerisi = kategoriSeoVerisiOlustur(aktifKategori, hedefYol);
    }

    if (gecmisSenkronKilidiRef.current) {
      gecmisSenkronKilidiRef.current = false;
      if (window.location.pathname !== hedefYol) {
        window.history.replaceState({ yol: hedefYol }, '', hedefYol);
      }
    } else if (window.location.pathname !== hedefYol) {
      window.history.pushState({ yol: hedefYol }, '', hedefYol);
    }

    if (!seciliYemekModal) {
      sayfaSeoBilgisiniUygula(seoVerisi);
    }
  }, [
    goruntulenenPanel,
    seciliMutfak,
    seciliYemekModal,
    seciliSube,
    aktifKategori,
    mutfaklarListesi,
    yemekler,
  ]);
}
