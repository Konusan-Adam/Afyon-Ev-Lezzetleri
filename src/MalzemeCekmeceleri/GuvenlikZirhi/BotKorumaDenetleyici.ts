export interface BotKorumaAyarlari {
  islemAnahtari: string;
  tuzakDegeri?: string;
  acilisZamaniMs?: number;
  minSureMs?: number;
  maksDeneme?: number;
  pencereMs?: number;
  kilitMs?: number;
}

export interface BotKorumaSonucu {
  izinVerildi: boolean;
  hataMesaji?: string;
}

interface DenemeKaydi {
  denemeler: number[];
  kilitBitisMs: number;
}

const DEPO_ONEKI = 'afyon_bot_koruma_';
const bellekYedegi = new Map<string, DenemeKaydi>();

const kayitOku = (anahtar: string): DenemeKaydi => {
  try {
    const ham = window.localStorage.getItem(`${DEPO_ONEKI}${anahtar}`);
    if (ham) return JSON.parse(ham) as DenemeKaydi;
  } catch {
    // Depolama erişimi kısıtlıysa bellek yedeğine düş
  }
  return bellekYedegi.get(anahtar) || { denemeler: [], kilitBitisMs: 0 };
};

const kayitYaz = (anahtar: string, kayit: DenemeKaydi) => {
  bellekYedegi.set(anahtar, kayit);
  try {
    window.localStorage.setItem(`${DEPO_ONEKI}${anahtar}`, JSON.stringify(kayit));
  } catch {
    // Sessizce yoksay
  }
};

export const botDenemeTemizle = (islemAnahtari: string) => {
  bellekYedegi.delete(islemAnahtari);
  try {
    window.localStorage.removeItem(`${DEPO_ONEKI}${islemAnahtari}`);
  } catch {
    // Sessizce yoksay
  }
};

export const botKorumaKontrolEt = ({
  islemAnahtari,
  tuzakDegeri = '',
  acilisZamaniMs,
  minSureMs = 1200,
  maksDeneme = 5,
  pencereMs = 60000,
  kilitMs = 45000,
}: BotKorumaAyarlari): BotKorumaSonucu => {
  if (tuzakDegeri.trim().length > 0) {
    return {
      izinVerildi: false,
      hataMesaji: 'Güvenlik doğrulaması başarısız oldu. Lütfen sayfayı yenileyip tekrar deneyiniz.',
    };
  }

  const simdi = Date.now();
  if (acilisZamaniMs && simdi - acilisZamaniMs < minSureMs) {
    return {
      izinVerildi: false,
      hataMesaji: 'İşlem çok hızlı gönderildi. Lütfen bilgilerinizi kontrol edip tekrar deneyiniz.',
    };
  }

  const kayit = kayitOku(islemAnahtari);
  if (kayit.kilitBitisMs > simdi) {
    const kalanSn = Math.max(1, Math.ceil((kayit.kilitBitisMs - simdi) / 1000));
    return {
      izinVerildi: false,
      hataMesaji: `Çok fazla işlem denendi. Lütfen ${kalanSn} saniye bekleyip tekrar deneyiniz.`,
    };
  }

  const guncelDenemeler = kayit.denemeler.filter((zaman) => simdi - zaman < pencereMs);
  guncelDenemeler.push(simdi);

  if (guncelDenemeler.length > maksDeneme) {
    const kilitBitisMs = simdi + kilitMs;
    kayitYaz(islemAnahtari, { denemeler: [], kilitBitisMs });
    const kalanSn = Math.ceil(kilitMs / 1000);
    return {
      izinVerildi: false,
      hataMesaji: `Çok fazla işlem denendi. Güvenlik nedeniyle ${kalanSn} saniye bekleyiniz.`,
    };
  }

  kayitYaz(islemAnahtari, { denemeler: guncelDenemeler, kilitBitisMs: 0 });
  return { izinVerildi: true };
};
