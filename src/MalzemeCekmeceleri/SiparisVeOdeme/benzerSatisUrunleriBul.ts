import { MutfakTipi, YemekTipi } from '@/src/veritabani/VeriTipleri';
import { mutfakYasalOnayliMi } from '@/src/MalzemeCekmeceleri/Mutfak/mutfakBelgeOnayKontrolu';
import { mutfakMolaDurumuGetir } from '@/src/MalzemeCekmeceleri/OnSiparisVePorsiyon/yemekStokDurumu';

export interface EngelliUrunOzeti {
  baslik?: string;
  kategori?: string;
  alt_kategori?: string;
}

export interface BenzerSatisUrunu {
  yemek: YemekTipi;
  mutfakId: string;
  mutfakAdi: string;
  puan: number;
}

function metniNormallestir(metin?: string): string {
  if (!metin) return '';
  return metin
    .toLocaleLowerCase('tr')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function benzerSatisUrunleriBul(
  tumYemekler: YemekTipi[],
  tumMutfaklar: MutfakTipi[],
  engelliMutfakIdleri: string[],
  engelliUrunler: EngelliUrunOzeti[],
  limit: number = 4
): BenzerSatisUrunu[] {
  const engelliSet = new Set(engelliMutfakIdleri);
  const onayliMutfakHaritasi = new Map<string, MutfakTipi>();

  for (const m of tumMutfaklar) {
    const id = m.id || m.kimlik;
    if (!id || engelliSet.has(id)) continue;
    if (!mutfakYasalOnayliMi(m)) continue;
    if (mutfakMolaDurumuGetir(m).siparisEngelliMi) continue;
    onayliMutfakHaritasi.set(id, m);
    if (m.kimlik && m.kimlik !== id) {
      onayliMutfakHaritasi.set(m.kimlik, m);
    }
  }

  if (onayliMutfakHaritasi.size === 0) return [];

  const hedefKategoriler = new Set<string>();
  const hedefAltKategoriler = new Set<string>();
  const hedefKelimeler = new Set<string>();

  for (const u of engelliUrunler) {
    const kat = metniNormallestir(u.kategori);
    const altKat = metniNormallestir(u.alt_kategori);
    if (kat) hedefKategoriler.add(kat);
    if (altKat) hedefAltKategoriler.add(altKat);
    metniNormallestir(u.baslik)
      .split(' ')
      .filter((k) => k.length >= 3)
      .forEach((k) => hedefKelimeler.add(k));
  }

  const adaylar: BenzerSatisUrunu[] = [];
  for (const y of tumYemekler as any[]) {
    if (!y?.id || !y?.mutfak_id) continue;
    if (engelliSet.has(y.mutfak_id)) continue;
    if (y.stokta_var_mi === false || y.tukendi_mi === true) continue;
    if (y.onayli_mi === false) continue;
    if (y.onay_durumu === 'beklemede' || y.onay_durumu === 'reddedildi') continue;

    const mutfak = onayliMutfakHaritasi.get(y.mutfak_id);
    if (!mutfak) continue;

    let puan = 0;
    const kat = metniNormallestir(y.kategori);
    const altKat = metniNormallestir(y.alt_kategori);
    const kelimeler = metniNormallestir(y.baslik).split(' ');

    if (kat && hedefKategoriler.has(kat)) puan += 4;
    if (altKat && hedefAltKategoriler.has(altKat)) puan += 5;
    for (const k of kelimeler) {
      if (k.length >= 3 && hedefKelimeler.has(k)) puan += 3;
    }

    adaylar.push({
      yemek: y as YemekTipi,
      mutfakId: mutfak.id || mutfak.kimlik || y.mutfak_id,
      mutfakAdi: mutfak.ad || 'Onaylı Ev Mutfağı',
      puan,
    });
  }

  return adaylar
    .sort((a, b) => b.puan - a.puan || Number(b.yemek.puan || 0) - Number(a.yemek.puan || 0))
    .slice(0, limit);
}
