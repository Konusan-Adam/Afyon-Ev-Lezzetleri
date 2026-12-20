import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, type Auth } from 'firebase/auth';
import { Kullanici } from '@/src/veritabani/VeriTipleri';
import { FCM_FIREBASE_AYARLARI } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonSorgulaGetir } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { telefonGecerliMi } from '@/src/MalzemeCekmeceleri/Dogrulama/telefonDogrulayici';
import { veritabaninaMusteriKaydetDetayli, type MusteriKayitYaniti } from './kullaniciKayitServisi';
import { PERSONEL_HESABI_UYARISI } from './kullaniciGirisServisi';
import { kullaniciHassasAlanlariTemizle } from './sifreGuvenlikIstemcisi';

export interface GoogleKullaniciTaslagi {
  uid: string;
  idToken: string;
  adSoyad: string;
  eposta: string;
  telefon?: string;
}

export type GoogleGirisSonucu =
  | { durum: 'giris_basarili'; kullanici: Kullanici }
  | { durum: 'telefon_gerekli'; taslak: GoogleKullaniciTaslagi }
  | { durum: 'hata'; hataMesaji: string };

const GOOGLE_AUTH_UYGULAMA_ADI = 'musteri-google-auth';

function googleAuthIstemcisiAl(): Auth {
  const mevcut = getApps().find((uyg: FirebaseApp) => uyg.name === GOOGLE_AUTH_UYGULAMA_ADI);
  const uygulama = mevcut || initializeApp(FCM_FIREBASE_AYARLARI, GOOGLE_AUTH_UYGULAMA_ADI);
  return getAuth(uygulama);
}

export async function googleIleOturumAc(): Promise<GoogleGirisSonucu> {
  try {
    const auth = googleAuthIstemcisiAl();
    const saglayici = new GoogleAuthProvider();
    const sonuc = await signInWithPopup(auth, saglayici);
    const user = sonuc.user;

    if (!user || !user.email) {
      return { durum: 'hata', hataMesaji: 'Google hesabından kullanıcı bilgisi alınamadı.' };
    }

    const idToken = await user.getIdToken();
    const epostaTemiz = user.email.trim().toLowerCase();
    const [uidEslesenler, epostaEslesenler, orijinalEpostaEslesenler] = await Promise.all([
      koleksiyonSorgulaGetir<Kullanici>('kullanicilar', 'firebase_uid', user.uid, 10),
      koleksiyonSorgulaGetir<Kullanici>('kullanicilar', 'eposta', epostaTemiz, 10),
      epostaTemiz !== user.email.trim()
        ? koleksiyonSorgulaGetir<Kullanici>('kullanicilar', 'eposta', user.email.trim(), 10)
        : Promise.resolve([]),
    ]);

    const tekilHarita = new Map<string, Kullanici>();
    [...uidEslesenler, ...epostaEslesenler, ...orijinalEpostaEslesenler].forEach((k) => {
      const anahtar = k.id || k.kimlik || k.telefon;
      if (anahtar) tekilHarita.set(anahtar, k);
    });
    const eslesenler = Array.from(tekilHarita.values());

    const mevcutMusteri = eslesenler.find((k) => k.rol === 'musteri');
    if (mevcutMusteri && telefonGecerliMi(mevcutMusteri.telefon).gecerli) {
      return { durum: 'giris_basarili', kullanici: kullaniciHassasAlanlariTemizle(mevcutMusteri) };
    }

    const personelKaydi = eslesenler.find((k) => k.rol && k.rol !== 'musteri');
    if (!mevcutMusteri && personelKaydi) {
      return {
        durum: 'hata',
        hataMesaji: PERSONEL_HESABI_UYARISI,
      };
    }

    return {
      durum: 'telefon_gerekli',
      taslak: {
        uid: user.uid,
        idToken,
        adSoyad: user.displayName?.trim() || '',
        eposta: user.email.trim(),
        telefon: user.phoneNumber || '',
      },
    };
  } catch (hata: any) {
    const kod = String(hata?.code || '');
    if (kod === 'auth/popup-closed-by-user' || kod === 'auth/cancelled-popup-request') {
      return { durum: 'hata', hataMesaji: 'Google giriş penceresi kapatıldı.' };
    }
    if (kod === 'auth/popup-blocked') {
      return { durum: 'hata', hataMesaji: 'Tarayıcı açılır pencereyi engelledi. Lütfen izin verip tekrar deneyiniz.' };
    }
    if (kod === 'auth/unauthorized-domain') {
      return { durum: 'hata', hataMesaji: 'Bu alan adı Google girişi için henüz yetkilendirilmemiş.' };
    }
    if (kod === 'auth/operation-not-allowed') {
      return { durum: 'hata', hataMesaji: 'Google giriş yöntemi henüz etkinleştirilmemiş.' };
    }
    if (kod === 'auth/network-request-failed') {
      return { durum: 'hata', hataMesaji: 'Bağlantı hatası oluştu. İnternetinizi kontrol edip tekrar deneyiniz.' };
    }
    console.warn('Google giriş hatası:', hata);
    return {
      durum: 'hata',
      hataMesaji: kod
        ? `Google ile giriş yapılamadı (${kod}).`
        : 'Google ile giriş yapılamadı. Lütfen tekrar deneyiniz.',
    };
  }
}

export async function googleKaydiniTamamla(bilgiler: {
  uid: string;
  idToken?: string;
  adSoyad: string;
  eposta: string;
  telefon: string;
  guvenlikSorusu?: string;
  guvenlikCevabi?: string;
}): Promise<MusteriKayitYaniti> {
  return veritabaninaMusteriKaydetDetayli({
    firebase_uid: bilgiler.uid,
    google_id_token: bilgiler.idToken || '',
    ad_soyad: bilgiler.adSoyad.trim(),
    telefon: bilgiler.telefon.trim(),
    eposta: bilgiler.eposta.trim(),
    guvenlik_sorusu: bilgiler.guvenlikSorusu || '',
    guvenlik_cevabi: bilgiler.guvenlikCevabi || '',
  });
}
