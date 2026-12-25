import L from 'leaflet';

function htmlKacis(metin: string): string {
  return String(metin || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function kuryeEtiketliIkonuOlustur(
  kuryeAdi: string,
  durumMetni: string,
  gpsAktifMi: boolean,
  kapidaMi?: boolean
): L.DivIcon {
  const guvenliAd = htmlKacis(kuryeAdi || 'Saha Kuryesi');
  const guvenliDurum = htmlKacis(durumMetni || 'Yolda');
  const noktaRengi = kapidaMi
    ? '#10B981'
    : gpsAktifMi
      ? '#38BDF8'
      : '#F59E0B';
  const halkaRengi = kapidaMi
    ? 'rgba(16,185,129,0.35)'
    : gpsAktifMi
      ? 'rgba(56,189,248,0.35)'
      : 'rgba(245,158,11,0.35)';
  const cerceveRengi = kapidaMi
    ? '#10B981'
    : gpsAktifMi
      ? '#38BDF8'
      : '#F59E0B';

  return L.divIcon({
    className: 'harita-kurye-etiketli-ikon',
    html: `
      <div style="display:flex; flex-direction:column; align-items:center; width:max-content; transform:translate(-50%, -100%); pointer-events:auto;">
        <div style="background:#140B24; color:#FFFFFF; border:1.5px solid ${cerceveRengi}; border-radius:9999px; padding:3px 10px; font-size:11px; font-weight:800; line-height:1.25; white-space:nowrap; box-shadow:0 6px 16px rgba(0,0,0,0.45); margin-bottom:5px; font-family:system-ui,-apple-system,sans-serif;">
          ${guvenliAd} <span style="opacity:0.75;">•</span> ${guvenliDurum}
        </div>
        <div style="width:18px; height:18px; border-radius:50%; background:${noktaRengi}; border:3px solid #FFFFFF; box-shadow:0 0 0 4px ${halkaRengi}, 0 3px 10px rgba(0,0,0,0.4);"></div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, -9],
  });
}

export function musteriEtiketliIkonuOlustur(): L.DivIcon {
  return L.divIcon({
    className: 'harita-musteri-etiketli-ikon',
    html: `
      <div style="display:flex; flex-direction:column; align-items:center; width:max-content; transform:translate(-50%, -100%); pointer-events:auto;">
        <div style="background:#14532D; color:#DCFCE7; border:1.5px solid #4ADE80; border-radius:9999px; padding:2px 9px; font-size:10px; font-weight:800; line-height:1.25; white-space:nowrap; box-shadow:0 6px 14px rgba(0,0,0,0.4); margin-bottom:4px; font-family:system-ui,-apple-system,sans-serif;">
          Teslimat Adresiniz
        </div>
        <div style="width:16px; height:16px; border-radius:50%; background:#22C55E; border:3px solid #FFFFFF; box-shadow:0 0 0 4px rgba(34,197,94,0.3), 0 3px 10px rgba(0,0,0,0.35);"></div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, -8],
  });
}

export function haritaIkonlariOlustur() {
  const mutfakIkonu = L.divIcon({
    className: 'harita-mutfak-ikonu',
    html: `
      <div style="background:#521E5C; width:34px; height:34px; border-radius:50%; border:2px solid #CFA353; display:flex; align-items:center; justify-content:center; box-shadow:0 4px 12px rgba(0,0,0,0.6);">
        <span style="font-size:16px;">👩‍🍳</span>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });

  const kuryeIkonu = kuryeEtiketliIkonuOlustur('Saha Kuryesi', 'Yolda', true, false);
  const musteriIkonu = musteriEtiketliIkonuOlustur();

  return { mutfakIkonu, kuryeIkonu, musteriIkonu };
}
