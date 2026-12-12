export interface YasalAlerjenTanimi {
  kod: string;
  ad: string;
  kisaAd: string;
  ikon: string;
  aciklama: string;
  renkSinifi: string;
}

export interface KaloriBilgisi {
  kalori: number;
  protein?: number;
  karbonhidrat?: number;
  yag?: number;
  porsiyon_bilgisi?: string;
}

export const YASAL_14_ALERJEN: Record<string, YasalAlerjenTanimi> = {
  gluten: {
    kod: 'gluten',
    ad: 'Gluten İçeren Tahıllar',
    kisaAd: 'Gluten',
    ikon: '🌾',
    aciklama: 'Buğday, çavdar, arpa, yulaf veya bunların melezlenmiş suşları.',
    renkSinifi: 'bg-amber-950/80 text-amber-300 border-amber-600/60',
  },
  kabuklular: {
    kod: 'kabuklular',
    ad: 'Kabuklular ve Ürünleri',
    kisaAd: 'Kabuklu',
    ikon: '🦐',
    aciklama: 'Karides, yengeç, ıstakoz vb. kabuklu deniz ürünleri.',
    renkSinifi: 'bg-red-950/80 text-red-300 border-red-600/60',
  },
  yumurta: {
    kod: 'yumurta',
    ad: 'Yumurta ve Ürünleri',
    kisaAd: 'Yumurta',
    ikon: '🥚',
    aciklama: 'Tavuk, bıldırcın vb. kanatlı yumurtası ve türevleri.',
    renkSinifi: 'bg-yellow-950/80 text-yellow-300 border-yellow-600/60',
  },
  balik: {
    kod: 'balik',
    ad: 'Balık ve Balık Ürünleri',
    kisaAd: 'Balık',
    ikon: '🐟',
    aciklama: 'Tüm taze, dondurulmuş veya işlenmiş balık çeşitleri.',
    renkSinifi: 'bg-blue-950/80 text-blue-300 border-blue-600/60',
  },
  yer_fistigi: {
    kod: 'yer_fistigi',
    ad: 'Yer Fıstığı ve Ürünleri',
    kisaAd: 'Yer Fıstığı',
    ikon: '🥜',
    aciklama: 'Yer fıstığı, yer fıstığı ezmesi ve yağı.',
    renkSinifi: 'bg-orange-950/80 text-orange-300 border-orange-600/60',
  },
  soya: {
    kod: 'soya',
    ad: 'Soya Fasulyesi ve Ürünleri',
    kisaAd: 'Soya',
    ikon: '🫘',
    aciklama: 'Soya unu, soya sütü, tofu ve soya sosu.',
    renkSinifi: 'bg-emerald-950/80 text-emerald-300 border-emerald-600/60',
  },
  sut_laktoz: {
    kod: 'sut_laktoz',
    ad: 'Süt ve Süt Ürünleri (Laktoz)',
    kisaAd: 'Süt / Laktoz',
    ikon: '🥛',
    aciklama: 'İnek, koyun, keçi sütü, yoğurt, peynir, tereyağı ve kaymak.',
    renkSinifi: 'bg-sky-950/80 text-sky-300 border-sky-600/60',
  },
  kuruyemis: {
    kod: 'kuruyemis',
    ad: 'Sert Kabuklu Meyveler',
    kisaAd: 'Kuruyemiş',
    ikon: '🌰',
    aciklama: 'Badem, fındık, ceviz, kaju, antep fıstığı, çam fıstığı vb.',
    renkSinifi: 'bg-amber-900/80 text-amber-200 border-amber-500/60',
  },
  kereviz: {
    kod: 'kereviz',
    ad: 'Kereviz ve Ürünleri',
    kisaAd: 'Kereviz',
    ikon: '🥬',
    aciklama: 'Kereviz kökü, yaprağı, tohumu ve kereviz tuzu.',
    renkSinifi: 'bg-green-950/80 text-green-300 border-green-600/60',
  },
  hardal: {
    kod: 'hardal',
    ad: 'Hardal ve Ürünleri',
    kisaAd: 'Hardal',
    ikon: '🟡',
    aciklama: 'Hardal tohumu, tozu, sosu ve türevleri.',
    renkSinifi: 'bg-yellow-900/80 text-yellow-200 border-yellow-500/60',
  },
  susam: {
    kod: 'susam',
    ad: 'Susam Tohumu ve Ürünleri',
    kisaAd: 'Susam / Tahin',
    ikon: '🥯',
    aciklama: 'Susam tohumu, tahin, susam yağı ve helva.',
    renkSinifi: 'bg-stone-900/80 text-amber-200 border-amber-700/60',
  },
  kukurt_dioksit: {
    kod: 'kukurt_dioksit',
    ad: 'Kükürt Dioksit ve Sülfitler',
    kisaAd: 'Sülfit',
    ikon: '🧪',
    aciklama: 'Kurutulmuş meyveler, şıra ve sirke koruyucuları (10 mg/kg üzeri).',
    renkSinifi: 'bg-purple-950/80 text-purple-300 border-purple-600/60',
  },
  aci_bakla: {
    kod: 'aci_bakla',
    ad: 'Acı Bakla (Lüpen) ve Ürünleri',
    kisaAd: 'Acı Bakla',
    ikon: '🌿',
    aciklama: 'Lüpen tohumu, lüpen unu ve ekmek katkıları.',
    renkSinifi: 'bg-teal-950/80 text-teal-300 border-teal-600/60',
  },
  yumusakcalar: {
    kod: 'yumusakcalar',
    ad: 'Yumuşakçalar ve Ürünleri',
    kisaAd: 'Yumuşakça',
    ikon: '🦪',
    aciklama: 'Midye, ahtapot, kalamar, salyangoz ve istiridye.',
    renkSinifi: 'bg-indigo-950/80 text-indigo-300 border-indigo-600/60',
  },
};

export function alerjenBilgisiGetir(kod: string): YasalAlerjenTanimi {
  const temiz = kod.toLowerCase().trim();
  if (YASAL_14_ALERJEN[temiz]) {
    return YASAL_14_ALERJEN[temiz];
  }
  return {
    kod: temiz,
    ad: temiz.charAt(0).toUpperCase() + temiz.slice(1),
    kisaAd: temiz,
    ikon: '⚠️',
    aciklama: 'Yasal alerjen uyarısı kapsamındaki bileşen.',
    renkSinifi: 'bg-stone-900/80 text-gray-200 border-gray-700/60',
  };
}

export function yemekAlerjenListesiCoz(kodlar?: string[]): YasalAlerjenTanimi[] {
  if (!Array.isArray(kodlar) || kodlar.length === 0) return [];
  const tekil = Array.from(new Set(kodlar.map((k) => String(k).trim()).filter(Boolean)));
  return tekil.map(alerjenBilgisiGetir);
}
