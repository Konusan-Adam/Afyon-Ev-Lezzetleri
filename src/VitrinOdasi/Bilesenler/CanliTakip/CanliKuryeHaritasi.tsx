import React, { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  kuryeEtiketliIkonuOlustur,
  musteriEtiketliIkonuOlustur,
} from '@/src/MalzemeCekmeceleri/CanliTakip/HaritaIkonlari';
import { KuryeCanliKonumBilgisi } from '@/src/MalzemeCekmeceleri/CanliTakip/CanliTakipTipleri';
import { gercekMesafeMetreHesapla } from '@/src/MalzemeCekmeceleri/CanliTakip/mesafeVeSureHesaplayici';
import { HaritaUstKontrolCubugu } from './HaritaUstKontrolCubugu';

const SOKAK_KATMANI_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
const YEDEK_SOKAK_KATMANI_URL =
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const UYDU_KATMANI_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const VARSAYILAN_ZOOM = 14;
const MAKS_ODAK_ZOOM = 15;
const GUVENLI_FIT_SECENEKLERI: L.FitBoundsOptions = {
  paddingTopLeft: [100, 90],
  paddingBottomRight: [100, 55],
  maxZoom: MAKS_ODAK_ZOOM,
  animate: false,
};

interface CanliKuryeHaritasiProps {
  bilgi: KuryeCanliKonumBilgisi;
  tamEkran?: boolean;
  onTamEkranDegistir?: (tamEkran: boolean) => void;
}

function kuryeDurumEtiketiAl(bilgi: KuryeCanliKonumBilgisi): string {
  if (bilgi.tamamlandi_mi) return 'Teslim Edildi';
  if (bilgi.kapida_mi) return 'Kapınızda';
  if (bilgi.gps_aktif_mi) return 'Yolda';
  return 'Sinyal Bekleniyor';
}

function sokakKatmaniOlustur(
  harita: L.Map,
  yedekKullan: boolean,
  onOtomatikYedek: () => void
): L.TileLayer {
  const katman = L.tileLayer(
    yedekKullan ? YEDEK_SOKAK_KATMANI_URL : SOKAK_KATMANI_URL,
    {
      maxZoom: 19,
      maxNativeZoom: yedekKullan ? 19 : 18,
      keepBuffer: 6,
      updateWhenIdle: false,
      attribution: yedekKullan
        ? '&copy; OpenStreetMap'
        : '&copy; Esri &copy; OpenStreetMap',
    }
  );

  if (!yedekKullan) {
    let yuklenenSayisi = 0;
    let hataSayisi = 0;
    let gecildi = false;

    katman.on('tileload', () => {
      yuklenenSayisi += 1;
    });
    katman.on('tileerror', () => {
      hataSayisi += 1;
      if (!gecildi && yuklenenSayisi === 0 && hataSayisi >= 4) {
        gecildi = true;
        onOtomatikYedek();
      }
    });
  }

  return katman.addTo(harita);
}

function noktalarGuvenliAlandaMi(
  harita: L.Map,
  kuryeKonum: [number, number],
  musteriKonum: [number, number]
): boolean {
  const boyut = harita.getSize();
  if (boyut.x < 180 || boyut.y < 140) return true;
  const k = harita.latLngToContainerPoint(kuryeKonum);
  const m = harita.latLngToContainerPoint(musteriKonum);
  const guvenliMi = (p: L.Point) =>
    p.x >= 80 && p.x <= boyut.x - 80 && p.y >= 70 && p.y <= boyut.y - 40;
  return guvenliMi(k) && guvenliMi(m);
}

export const CanliKuryeHaritasi: React.FC<CanliKuryeHaritasiProps> = ({
  bilgi,
  tamEkran,
  onTamEkranDegistir,
}) => {
  const [uyduModuMu, setUyduModuMu] = useState(false);
  const [yedekHaritaKullan, setYedekHaritaKullan] = useState(false);
  const [yerelTamEkran, setYerelTamEkran] = useState(false);
  const tamEkranMi = typeof tamEkran === 'boolean' ? tamEkran : yerelTamEkran;

  const haritaKutusuRef = useRef<HTMLDivElement>(null);
  const haritaRef = useRef<L.Map | null>(null);
  const katmanRef = useRef<L.TileLayer | null>(null);
  const aktifKatmanImzasiRef = useRef<string>('');
  const kuryeIsaretciRef = useRef<L.Marker | null>(null);
  const musteriIsaretciRef = useRef<L.Marker | null>(null);
  const rotaCizgisiRef = useRef<L.Polyline | null>(null);
  const ilkGpsOdaklandiRef = useRef(false);
  const kullaniciOynattiRef = useRef(false);

  const musteriEnlem = bilgi.musteri_konum?.enlem || 38.7585;
  const musteriBoylam = bilgi.musteri_konum?.boylam || 30.5445;
  const kuryeEnlem = bilgi.anlik_konum.enlem;
  const kuryeBoylam = bilgi.anlik_konum.boylam;
  const durumEtiketi = kuryeDurumEtiketiAl(bilgi);

  const tumunuGoster = useCallback(() => {
    const harita = haritaRef.current;
    if (!harita) return;
    kullaniciOynattiRef.current = false;
    harita.invalidateSize({ animate: false, pan: false });

    const kuryeKonum: [number, number] = [kuryeEnlem, kuryeBoylam];
    const musteriKonum: [number, number] = [musteriEnlem, musteriBoylam];
    const mesafe = gercekMesafeMetreHesapla(
      kuryeEnlem,
      kuryeBoylam,
      musteriEnlem,
      musteriBoylam
    );

    if (mesafe < 40 || !bilgi.gps_aktif_mi) {
      harita.setView(musteriKonum, VARSAYILAN_ZOOM, { animate: false });
      return;
    }

    harita.fitBounds(
      L.latLngBounds([kuryeKonum, musteriKonum]),
      GUVENLI_FIT_SECENEKLERI
    );
  }, [kuryeEnlem, kuryeBoylam, musteriEnlem, musteriBoylam, bilgi.gps_aktif_mi]);

  const tamEkranDegistir = useCallback(() => {
    const yeniDeger = !tamEkranMi;
    if (onTamEkranDegistir) {
      onTamEkranDegistir(yeniDeger);
    } else {
      setYerelTamEkran(yeniDeger);
    }
  }, [tamEkranMi, onTamEkranDegistir]);

  // Harita ilk kurulum
  useEffect(() => {
    const kutu = haritaKutusuRef.current;
    if (!kutu || haritaRef.current) return;

    const kuryeKonum: [number, number] = [kuryeEnlem, kuryeBoylam];
    const musteriKonum: [number, number] = [musteriEnlem, musteriBoylam];

    const harita = L.map(kutu, {
      zoomControl: false,
      attributionControl: true,
      fadeAnimation: false,
    }).setView(musteriKonum, VARSAYILAN_ZOOM);

    L.control.zoom({ position: 'topleft' }).addTo(harita);

    harita.on('dragstart zoomstart', () => {
      kullaniciOynattiRef.current = true;
    });

    const temelKatman = sokakKatmaniOlustur(harita, false, () => {
      setYedekHaritaKullan(true);
    });
    aktifKatmanImzasiRef.current = 'sokak_esri';

    const musteriIsaretci = L.marker(musteriKonum, {
      icon: musteriEtiketliIkonuOlustur(),
      zIndexOffset: 200,
    }).addTo(harita);

    const kuryeIsaretci = L.marker(kuryeKonum, {
      icon: kuryeEtiketliIkonuOlustur(
        bilgi.ad_soyad,
        durumEtiketi,
        bilgi.gps_aktif_mi,
        bilgi.kapida_mi
      ),
      zIndexOffset: 500,
    }).addTo(harita);

    const rotaCizgisi = L.polyline([kuryeKonum, musteriKonum], {
      color: '#0284C7',
      weight: 3,
      opacity: bilgi.gps_aktif_mi ? 0.85 : 0,
      dashArray: '8, 8',
    }).addTo(harita);

    katmanRef.current = temelKatman;
    musteriIsaretciRef.current = musteriIsaretci;
    kuryeIsaretciRef.current = kuryeIsaretci;
    rotaCizgisiRef.current = rotaCizgisi;
    haritaRef.current = harita;

    const baslangicMesafesi = gercekMesafeMetreHesapla(
      kuryeEnlem,
      kuryeBoylam,
      musteriEnlem,
      musteriBoylam
    );
    if (bilgi.gps_aktif_mi && baslangicMesafesi >= 40) {
      harita.fitBounds(
        L.latLngBounds([kuryeKonum, musteriKonum]),
        GUVENLI_FIT_SECENEKLERI
      );
      ilkGpsOdaklandiRef.current = true;
    }

    const boyutGozlemci =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            harita.invalidateSize({ animate: false, pan: false });
          })
        : null;
    boyutGozlemci?.observe(kutu);

    const boyutuYenile = setTimeout(() => {
      harita.invalidateSize({ animate: false, pan: false });
      katmanRef.current?.redraw();
    }, 100);

    return () => {
      clearTimeout(boyutuYenile);
      boyutGozlemci?.disconnect();
      harita.remove();
      haritaRef.current = null;
      katmanRef.current = null;
      aktifKatmanImzasiRef.current = '';
      kuryeIsaretciRef.current = null;
      musteriIsaretciRef.current = null;
      rotaCizgisiRef.current = null;
      ilkGpsOdaklandiRef.current = false;
      kullaniciOynattiRef.current = false;
    };
  }, []);

  // Sokak (Esri / Yedek OSM) <-> Uydu katmanı geçişi
  useEffect(() => {
    const harita = haritaRef.current;
    if (!harita) return;

    const hedefImza = uyduModuMu
      ? 'uydu'
      : yedekHaritaKullan
        ? 'sokak_osm'
        : 'sokak_esri';
    if (aktifKatmanImzasiRef.current === hedefImza) return;

    if (katmanRef.current) {
      harita.removeLayer(katmanRef.current);
    }

    if (uyduModuMu) {
      katmanRef.current = L.tileLayer(UYDU_KATMANI_URL, {
        maxZoom: 19,
        maxNativeZoom: 18,
        keepBuffer: 6,
        updateWhenIdle: false,
        attribution: '&copy; Esri',
      }).addTo(harita);
    } else {
      katmanRef.current = sokakKatmaniOlustur(harita, yedekHaritaKullan, () => {
        setYedekHaritaKullan(true);
      });
    }

    aktifKatmanImzasiRef.current = hedefImza;
    harita.invalidateSize({ animate: false, pan: false });
  }, [uyduModuMu, yedekHaritaKullan]);

  // Canlı GPS konum ve etiket güncellemesi + etiketleri harita sınırları içinde tutan otomatik kadraj
  useEffect(() => {
    const harita = haritaRef.current;
    const kuryeIsaretci = kuryeIsaretciRef.current;
    const musteriIsaretci = musteriIsaretciRef.current;
    const rotaCizgisi = rotaCizgisiRef.current;
    if (!harita || !kuryeIsaretci || !musteriIsaretci || !rotaCizgisi) return;

    const kuryeKonum: [number, number] = [kuryeEnlem, kuryeBoylam];
    const musteriKonum: [number, number] = [musteriEnlem, musteriBoylam];

    kuryeIsaretci.setLatLng(kuryeKonum);
    kuryeIsaretci.setIcon(
      kuryeEtiketliIkonuOlustur(
        bilgi.ad_soyad,
        durumEtiketi,
        bilgi.gps_aktif_mi,
        bilgi.kapida_mi
      )
    );
    musteriIsaretci.setLatLng(musteriKonum);

    const mesafe = gercekMesafeMetreHesapla(
      kuryeEnlem,
      kuryeBoylam,
      musteriEnlem,
      musteriBoylam
    );
    rotaCizgisi.setLatLngs([kuryeKonum, musteriKonum]);
    rotaCizgisi.setStyle({
      opacity: bilgi.gps_aktif_mi && !bilgi.tamamlandi_mi && mesafe >= 40 ? 0.85 : 0,
    });

    if (!bilgi.gps_aktif_mi) return;

    const yenidenSigdirGerekli =
      !ilkGpsOdaklandiRef.current ||
      (!kullaniciOynattiRef.current &&
        mesafe >= 40 &&
        !noktalarGuvenliAlandaMi(harita, kuryeKonum, musteriKonum));

    if (yenidenSigdirGerekli) {
      ilkGpsOdaklandiRef.current = true;
      harita.invalidateSize({ animate: false, pan: false });
      if (mesafe >= 40) {
        harita.fitBounds(
          L.latLngBounds([kuryeKonum, musteriKonum]),
          GUVENLI_FIT_SECENEKLERI
        );
      } else {
        harita.setView(kuryeKonum, VARSAYILAN_ZOOM, { animate: false });
      }
    }
  }, [
    kuryeEnlem,
    kuryeBoylam,
    musteriEnlem,
    musteriBoylam,
    bilgi.ad_soyad,
    bilgi.gps_aktif_mi,
    bilgi.kapida_mi,
    bilgi.tamamlandi_mi,
    durumEtiketi,
  ]);

  // Tam ekran geçişinde Leaflet boyutunu yenile, döşemeleri yeniden çiz ve Escape tuşunu dinle
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      haritaRef.current?.invalidateSize({ animate: false, pan: false });
    });
    const zamanlayici = setTimeout(() => {
      const harita = haritaRef.current;
      if (!harita) return;
      harita.invalidateSize({ animate: false, pan: false });
      katmanRef.current?.redraw();
      if (!kullaniciOynattiRef.current && bilgi.gps_aktif_mi) {
        const mesafe = gercekMesafeMetreHesapla(
          kuryeEnlem,
          kuryeBoylam,
          musteriEnlem,
          musteriBoylam
        );
        if (mesafe >= 40) {
          harita.fitBounds(
            L.latLngBounds([
              [kuryeEnlem, kuryeBoylam],
              [musteriEnlem, musteriBoylam],
            ]),
            GUVENLI_FIT_SECENEKLERI
          );
        }
      }
    }, 100);

    if (!tamEkranMi) {
      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(zamanlayici);
      };
    }

    const tusDinle = (olay: KeyboardEvent) => {
      if (olay.key === 'Escape') {
        if (onTamEkranDegistir) {
          onTamEkranDegistir(false);
        } else {
          setYerelTamEkran(false);
        }
      }
    };
    window.addEventListener('keydown', tusDinle);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(zamanlayici);
      window.removeEventListener('keydown', tusDinle);
    };
  }, [tamEkranMi, onTamEkranDegistir]);

  return (
    <div
      className={`relative isolate w-full overflow-hidden border border-[#521E5C] shadow-xl bg-[#E5E7EB] flex flex-col ${
        tamEkranMi ? 'h-full flex-1 min-h-0 rounded-none border-0' : 'rounded-2xl'
      }`}
    >
      <HaritaUstKontrolCubugu
        gpsAktifMi={bilgi.gps_aktif_mi}
        uyduModuMu={uyduModuMu}
        tamEkranMi={tamEkranMi}
        onUyduDegistir={() => setUyduModuMu((onceki) => !onceki)}
        onTumunuGoster={tumunuGoster}
        onTamEkranDegistir={tamEkranDegistir}
      />
      <div
        className={`relative z-0 w-full overflow-hidden isolate bg-[#E5E7EB] ${
          tamEkranMi ? 'flex-1 min-h-0' : 'h-72 sm:h-80'
        }`}
      >
        <div
          ref={haritaKutusuRef}
          className="w-full h-full overflow-hidden bg-[#E5E7EB]"
        />
      </div>
    </div>
  );
};
