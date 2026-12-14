import { phpBelgeGetir, phpKoleksiyonSorgulaGetir } from '../veritabani/PhpApiOkumaServisi';
import { phpBelgeKaydet } from '../veritabani/PhpApiYazmaServisi';
import { koleksiyonIcinPhpApiKullan } from '../veritabani/VeritabaniModu';
import { sunucuFirestoreAl } from './SunucuFirestore';
import { doc, getDoc, setDoc, collection, query, where, limit, getDocs } from 'firebase/firestore';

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
): Omit<T, 'sifre' | 'sifre_ozeti' | 'guvenlik_cevabi'> {
  const { sifre: _s, sifre_ozeti: _so, guvenlik_cevabi: _gc, ...temiz } = kayit;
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
  const phpKullan = koleksiyonIcinPhpApiKullan('kullanicilar');

  if (phpKullan) {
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

  const db = sunucuFirestoreAl();
  if (!db) return { musteri: null, personelVarMi: false };

  if (belgeId) {
    const snap = await getDoc(doc(db, 'kullanicilar', belgeId));
    if (snap.exists()) {
      const veri = { id: snap.id, ...snap.data() } as SunucuKullaniciKaydi;
      if (veri.rol === 'musteri') {
        return { musteri: veri, personelVarMi: false };
      }
    }
  }

  const adaylar = Array.from(new Set([onlu, standart, hamTelefon.trim()].filter(Boolean)));
  const sonuclar = await Promise.all(
    adaylar.map(async (deger) => {
      const q = query(collection(db, 'kullanicilar'), where('telefon', '==', deger), limit(10));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() } as SunucuKullaniciKaydi));
    })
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
  if (koleksiyonIcinPhpApiKullan('kullanicilar')) {
    return phpBelgeKaydet('kullanicilar', kimlikId, alanlar);
  }
  const db = sunucuFirestoreAl();
  if (!db) return false;
  try {
    await setDoc(doc(db, 'kullanicilar', kimlikId), alanlar, { merge: true });
    return true;
  } catch {
    return false;
  }
}
