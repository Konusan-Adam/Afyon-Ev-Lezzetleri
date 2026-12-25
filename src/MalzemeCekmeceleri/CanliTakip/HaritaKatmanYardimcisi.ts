import L from 'leaflet';

export const SOKAK_KATMANI_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
export const YEDEK_SOKAK_KATMANI_URL =
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const UYDU_KATMANI_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

export function haritaSokakKatmaniOlustur(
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

export function haritaUyduKatmaniOlustur(harita: L.Map): L.TileLayer {
  return L.tileLayer(UYDU_KATMANI_URL, {
    maxZoom: 19,
    maxNativeZoom: 18,
    keepBuffer: 6,
    updateWhenIdle: false,
    attribution: '&copy; Esri',
  }).addTo(harita);
}
