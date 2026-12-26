import { phpBelgeGetir, phpKoleksiyonSorgulaGetir } from '../veritabani/PhpApiOkumaServisi';
import { phpBelgeKaydet } from '../veritabani/PhpApiYazmaServisi';

export interface SunucuKullaniciKaydi {
  id?: string;
  kimlik?: string;
  telefon?: string;
  ad_soyad?: string;
  eposta?: string;
  rol?: string;
  sifre?: string;
  sifre_ozeti?: string;
  guvenlik_sorusu?: string;
  guvenlik_cevabi?: string;
  [anahtar: string]: unknown;
}

export function kullaniciHassasAlanlariAyikla<T extends Record<string, unknown>>(
  kayit: T
): Omit<
  T,
  | 'sifre'
  | 'sifre_ozeti'
  | 'guvenlik_cevabi'
  | 'sifre_sifirlama_kodu_ozet'
  | 'sifre_sifirlama_son_kullanma'
  | 'sifre_sifirlama_deneme'
  | 'sifre_sifirlama_son_gonderim'
> {
  const {
    sifre: _s,
    sifre_ozeti: _so,
    guvenlik_cevabi: _gc,
    sifre_sifirlama_kodu_ozet: _ssko,
    sifre_sifirlama_son_kullanma: _sssk,
    sifre_sifirlama_deneme: _ssd,
    sifre_sifirlama_son_gonderim: _sssg,
    ...temiz
  } = kayit;
  return temiz;
}

export function telefonVaryantlariniUret(hamTelefon: string): {
  onlu: string;
  standart: string;
  belgeId: string;
} {
  const rakamlar = String(hamTelefon || '').replace(/\D/g, '');
  let cekirdek = rakamlar;
  if (cekirdek.startsWith('90') && cekirdek.length >= 12) {
    cekirdek = cekirdek.slice(2);
  } else if (cekirdek.startsWith('0') && cekirdek.length === 11) {
    cekirdek = cekirdek.slice(1);
  }
  const onlu = cekirdek.slice(-10);
  const standart = onlu ? `0${onlu}` : '';
  return {
    onlu,
    standart,
    belgeId: standart ? `${standart}_musteri` : '',
  };
}

export async function sunucuKullaniciKaydiniBul(hamTelefon: string): Promise<{
  musteri: SunucuKullaniciKaydi | null;
  personelVarMi: boolean;
}> {
  const { onlu, standart, belgeId } = telefonVaryantlariniUret(hamTelefon);

  if (belgeId) {
    const dogrudan = await phpBelgeGetir<SunucuKullaniciKaydi>('kullanicilar', belgeId);
    if (dogrudan && dogrudan.rol === 'musteri') {
      return { musteri: dogrudan, personelVarMi: false };
    }
  }

  const adaylar = Array.from(new Set([onlu, standart, hamTelefon.trim()].filter(Boolean)));
  const sonuclar = await Promise.all(
    adaylar.map((deger) => phpKoleksiyonSorgulaGetir<SunucuKullaniciKaydi>('kullanicilar', 'telefon', deger, 10))
  );
  const duzListe = sonuclar.flat();
  const musteri = duzListe.find((k) => k.rol === 'musteri') || null;
  const personelVarMi = duzListe.some((k) => Boolean(k.rol && k.rol !== 'musteri'));
  return { musteri, personelVarMi };
}

export async function sunucuKullaniciAlanlariniGuncelle(
  kimlikId: string,
  alanlar: Record<string, unknown>
): Promise<boolean> {
  if (!kimlikId) return false;
  return phpBelgeKaydet('kullanicilar', kimlikId, alanlar);
}
