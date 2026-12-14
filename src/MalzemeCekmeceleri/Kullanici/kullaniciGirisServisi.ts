import { Kullanici } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { telefonGecerliMi } from '@/src/MalzemeCekmeceleri/Dogrulama/telefonDogrulayici';
import { kullaniciHassasAlanlariTemizle } from './sifreGuvenlikIstemcisi';

export const PERSONEL_HESABI_UYARISI =
  'Bu bilgiler bir personel hesabına aittir. Sipariş vermek için lütfen müşteri kaydı oluşturun.';

export type MusteriGirisYaniti =
  | { basarili: true; kullanici: Kullanici }
  | { basarili: false; sebep: 'personel_hesabi' | 'hatali_bilgi' | 'gecersiz_giris'; mesaj: string };

export type GuvenlikSorusuYaniti =
  | { durum: 'bulundu'; kimlik: string; soru: string }
  | { durum: 'personel_hesabi'; mesaj: string }
  | { durum: 'bulunamadi'; mesaj: string };

export async function musteriGirisKontrolEt(
  telefon: string,
  sifre: string
): Promise<MusteriGirisYaniti> {
  const dogrulama = telefonGecerliMi(telefon);
  if (!dogrulama.gecerli) {
    return {
      basarili: false,
      sebep: 'gecersiz_giris',
      mesaj: dogrulama.hata || 'Lütfen geçerli bir cep telefonu numarası giriniz.',
    };
  }

  const girilenSifre = sifre.trim();
  if (!girilenSifre) {
    return {
      basarili: false,
      sebep: 'gecersiz_giris',
      mesaj: 'Lütfen şifrenizi giriniz.',
    };
  }

  if (canliFirebaseAktifMi()) {
    try {
      const yanit = await fetch('/api/kullanici/giris', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telefon, sifre: girilenSifre }),
      });
      const veri = await yanit.json();
      if (veri?.basarili && veri?.kullanici) {
        return {
          basarili: true,
          kullanici: kullaniciHassasAlanlariTemizle(veri.kullanici),
        };
      }
      if (veri?.sebep && veri?.mesaj) {
        return {
          basarili: false,
          sebep: veri.sebep,
          mesaj: veri.mesaj,
        };
      }
      if (yanit.status === 429 && veri?.hata) {
        return {
          basarili: false,
          sebep: 'hatali_bilgi',
          mesaj: veri.hata,
        };
      }
    } catch (hata) {
      console.warn('Sunucu kullanıcı giriş hatası:', hata);
    }
  }

  return {
    basarili: false,
    sebep: 'hatali_bilgi',
    mesaj: 'Giriş başarısız. Telefon numaranızı veya şifrenizi kontrol ediniz.',
  };
}

export async function veritabanindanKullaniciGirisYaptir(
  telefon: string,
  sifre: string
): Promise<Kullanici | null> {
  const sonuc = await musteriGirisKontrolEt(telefon, sifre);
  return sonuc.basarili ? sonuc.kullanici : null;
}

export async function kullaniciGuvenlikSorusuGetir(
  telefon: string
): Promise<GuvenlikSorusuYaniti> {
  const dogrulama = telefonGecerliMi(telefon);
  if (!dogrulama.gecerli) {
    return {
      durum: 'bulunamadi',
      mesaj: dogrulama.hata || 'Lütfen geçerli bir cep telefonu numarası giriniz.',
    };
  }

  if (canliFirebaseAktifMi()) {
    try {
      const yanit = await fetch('/api/kullanici/guvenlik-sorusu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telefon }),
      });
      const veri = await yanit.json();
      if (veri?.durum) {
        return veri as GuvenlikSorusuYaniti;
      }
    } catch (hata) {
      console.warn('Güvenlik sorusu getirme hatası:', hata);
    }
  }

  return {
    durum: 'bulunamadi',
    mesaj: 'Bu telefon numarasına ait aktif bir müşteri hesabı veya güvenlik sorusu bulunamadı.',
  };
}

export async function sifreSifirlaGuvenlikSorusuIle(
  telefon: string,
  cevap: string,
  yeniSifre: string
): Promise<boolean> {
  const dogrulama = telefonGecerliMi(telefon);
  if (!dogrulama.gecerli || !cevap.trim() || yeniSifre.trim().length < 4) return false;

  if (canliFirebaseAktifMi()) {
    try {
      const yanit = await fetch('/api/kullanici/sifre-sifirla', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telefon,
          cevap: cevap.trim(),
          yeniSifre: yeniSifre.trim(),
        }),
      });
      const veri = await yanit.json();
      return Boolean(veri?.basarili);
    } catch (hata) {
      console.warn('Şifre sıfırlama hatası:', hata);
    }
  }

  return false;
}
