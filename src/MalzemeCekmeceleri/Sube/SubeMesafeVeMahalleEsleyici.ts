import { GelAlSubesi } from '@/src/veritabani/SubeTipleri';

/**
 * Müşterinin seçtiği mahalleye en yakın veya hizmet veren canlı şubeyi tespit eder.
 */
export function mahalleyeEnYakinSubeyiBul(
  seciliMahalle: string | undefined | null,
  subeler: GelAlSubesi[]
): GelAlSubesi | null {
  if (!subeler || subeler.length === 0) return null;
  if (!seciliMahalle) return subeler.find((s) => s.acik_mi !== false) || subeler[0];

  const temizMahalle = seciliMahalle
    .toLowerCase()
    .replace(/\s*mah(alle)?\.?/gi, '')
    .trim();

  const dogrudanBulunan = subeler.find(
    (s) =>
      s.mahalle?.toLowerCase().includes(temizMahalle) ||
      temizMahalle.includes(s.mahalle?.toLowerCase().replace(/\s*mah(alle)?\.?/gi, '').trim() || '') ||
      s.adres?.toLowerCase().includes(temizMahalle)
  );
  if (dogrudanBulunan) return dogrudanBulunan;

  return subeler.find((s) => s.acik_mi !== false) || subeler[0];
}
