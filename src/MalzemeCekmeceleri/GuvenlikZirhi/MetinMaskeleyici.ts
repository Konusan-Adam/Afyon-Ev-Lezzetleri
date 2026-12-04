export const isimMaskele = (adSoyad: string): string => {
  if (!adSoyad || !adSoyad.trim()) return 'Müşteri';
  const parcalar = adSoyad.trim().split(/\s+/);
  return parcalar
    .map((p) => (p.length > 1 ? `${p[0]}***` : p))
    .join(' ');
};

export const telefonMaskele = (telefon: string): string => {
  if (!telefon) return '***';
  const rakamlar = telefon.replace(/\D/g, '');
  if (rakamlar.length < 7) return '***';
  const bas = rakamlar.startsWith('0')
    ? rakamlar.substring(0, 4)
    : `0${rakamlar.substring(0, 3)}`;
  return `${bas} *** ** ${rakamlar.slice(-2)}`;
};

export const mahalleAyikla = (
  adresMetni?: string,
  seciliMahalle?: string,
  teslimatTipi?: 'gel_al' | 'teslimat'
): string => {
  if (teslimatTipi === 'gel_al' || adresMetni?.startsWith('[GEL AL')) {
    return 'Gel-Al Şube Teslimat';
  }
  if (seciliMahalle && seciliMahalle.trim()) {
    return seciliMahalle.trim();
  }
  if (!adresMetni || !adresMetni.trim()) {
    return 'Afyonkarahisar / Merkez';
  }
  const mahEslesme = adresMetni.match(/([^,\n]*?Mah(?:allesi|\.)?)/i);
  if (mahEslesme?.[1]) {
    return mahEslesme[1].trim();
  }
  const parcalar = adresMetni.split(',');
  return parcalar[0]?.trim() || 'Afyonkarahisar / Merkez';
};

export const adresGizle = (acikAdres: string): string => mahalleAyikla(acikAdres);
