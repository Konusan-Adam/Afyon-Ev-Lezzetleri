import { Kullanici, MutfakBelgeleriTipi } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeGetir, belgeKaydet, koleksiyonSorgulaGetir } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { telefonGecerliMi } from '@/src/MalzemeCekmeceleri/Dogrulama/telefonDogrulayici';
import { patronBildirimiEkle } from '@/src/MalzemeCekmeceleri/PatronBildirimServisi';
import {
  telefonStandartCekirdek,
  telefonOnluFormat,
  kullaniciBelgeIdOlustur,
} from './telefonYardimcisi';
import {
  kullaniciHassasAlanlariTemizle,
  sunucudaParolaOzetle,
} from './sifreGuvenlikIstemcisi';

export async function veritabaninaKullaniciKaydet(
  yeniKullanici: Omit<Kullanici, 'kimlik' | 'onayli_mi' | 'olusturma_tarihi'> & { sifre?: string }
): Promise<Kullanici | null> {
  if ((yeniKullanici.rol as string) === 'admin') return null;

  const dogrulama = telefonGecerliMi(yeniKullanici.telefon);
  if (!dogrulama.gecerli) return null;

  const standartTelefon = telefonStandartCekirdek(yeniKullanici.telefon);
  const hedefRol = yeniKullanici.rol || 'musteri';
  const duzgunTelefon = telefonOnluFormat(yeniKullanici.telefon);
  const kimlikId = kullaniciBelgeIdOlustur(duzgunTelefon, hedefRol);

  if (canliFirebaseAktifMi()) {
    try {
      // 1. Hızlı tekil doküman kontrolü: 05551234567_musteri
      const mevcutTekil = await belgeGetir<Kullanici>('kullanicilar', kimlikId);
      if (mevcutTekil) {
        return null;
      }

      // 2. Filtreli sorgu ile eski formatlı aynı (telefon + rol) kaydı kontrolü
      const [onluSonuc, cekirdekSonuc] = await Promise.all([
        koleksiyonSorgulaGetir<Kullanici>('kullanicilar', 'telefon', duzgunTelefon, 10),
        koleksiyonSorgulaGetir<Kullanici>('kullanicilar', 'telefon', standartTelefon, 10),
      ]);
      const mevcutlar = [...onluSonuc, ...cekirdekSonuc];
      if (
        mevcutlar.some(
          (k) => telefonStandartCekirdek(k.telefon || '') === standartTelefon && k.rol === hedefRol
        )
      ) {
        return null;
      }
    } catch {}
  }

  let sifreOzet = '';
  let guvenlikCevapOzet = '';
  if (yeniKullanici.sifre?.trim() || yeniKullanici.guvenlik_cevabi?.trim()) {
    try {
      const ozetler = await sunucudaParolaOzetle(
        yeniKullanici.sifre?.trim(),
        yeniKullanici.guvenlik_cevabi ? String(yeniKullanici.guvenlik_cevabi).trim() : undefined
      );
      sifreOzet = ozetler.sifreOzet;
      guvenlikCevapOzet = ozetler.guvenlikCevapOzet;
    } catch (hata) {
      console.warn('Şifre özetleme hatası:', hata);
      return null;
    }
  }

  const kullaniciKaydi: Kullanici & { id: string; sifre: string; onay_durumu: string; askida_mi: boolean } = {
    id: kimlikId,
    kimlik: kimlikId,
    firebase_uid: yeniKullanici.firebase_uid || '',
    ad_soyad: yeniKullanici.ad_soyad ? yeniKullanici.ad_soyad.trim() : 'İsimsiz',
    telefon: duzgunTelefon,
    eposta: yeniKullanici.eposta || '',
    sifre: sifreOzet,
    rol: hedefRol,
    isletme_adi: yeniKullanici.isletme_adi || '',
    arac_tipi: yeniKullanici.arac_tipi || '',
    ilce: yeniKullanici.ilce || 'Merkez',
    guvenlik_sorusu: yeniKullanici.guvenlik_sorusu || '',
    guvenlik_cevabi: guvenlikCevapOzet,
    onayli_mi: hedefRol === 'musteri',
    onay_durumu: hedefRol === 'musteri' ? 'onaylandi' : 'beklemede',
    askida_mi: false,
    olusturma_tarihi: new Date().toISOString(),
  };

  if (canliFirebaseAktifMi()) {
    try {
      const kullaniciYazildi = await belgeKaydet('kullanicilar', kimlikId, kullaniciKaydi);
      if (!kullaniciYazildi) {
        return null;
      }
      if (hedefRol === 'ev_mutfagi' || hedefRol === 'ticari_restoran') {
        const mutfakIsmi = yeniKullanici.isletme_adi?.trim() || yeniKullanici.ad_soyad.trim();
        const gelenBelgeler = ((yeniKullanici as any).belgeler || {}) as MutfakBelgeleriTipi;
        await belgeKaydet('mutfaklar', kimlikId, {
          id: kimlikId,
          kimlik: kimlikId,
          ad: mutfakIsmi,
          mutfak_adi: mutfakIsmi,
          aciklama: 'Afyonkarahisar anne eliyle taze pişirilen sıcak ev lezzetleri.',
          adres: `${yeniKullanici.ilce || 'Merkez'}, Afyonkarahisar`,
          telefon: standartTelefon,
          min_siparis_tutari: 100,
          teslimat_ucreti: 25,
          puan: 5.0,
          gorsel_url: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=600&q=80',
          sahip_id: kimlikId,
          onayli_mi: false,
          onay_durumu: 'beklemede',
          askida_mi: false,
          hijyen_onayli_mi: false,
          esnaf_muafiyet_onayli_mi: false,
          gida_kayit_onayli_mi: false,
          belgeler: gelenBelgeler,
          olusturma_tarihi: new Date().toISOString(),
        });
      }
    } catch (hata) {
      console.warn('Firebase kullanıcı/mutfak kayıt hatası:', hata);
      return null;
    }
  }

  if (hedefRol === 'musteri') {
    patronBildirimiEkle('yeni_musteri', 'Yeni Müşteri Kaydı', `${kullaniciKaydi.ad_soyad} (${kullaniciKaydi.telefon}) sisteme üye oldu.`);
  } else if (hedefRol === 'ev_mutfagi' || hedefRol === 'ticari_restoran') {
    patronBildirimiEkle('yeni_mutfak', 'Yeni Mutfak Başvurusu ⚠️', `${kullaniciKaydi.isletme_adi || kullaniciKaydi.ad_soyad} mutfak kaydı oluşturdu. Onay bekliyor.`, kimlikId);
    const gelenBelgeler = ((yeniKullanici as any).belgeler || {}) as MutfakBelgeleriTipi;
    const gercekBelgeVarMi = Boolean(
      gelenBelgeler.hijyenBarkodNo?.trim() ||
      gelenBelgeler.hijyenBelgeGorseliUrl?.trim() ||
      gelenBelgeler.vergiMuafiyetNo?.trim() ||
      gelenBelgeler.muafiyetBelgeGorseliUrl?.trim() ||
      gelenBelgeler.gidaKayitNo?.trim() ||
      gelenBelgeler.gidaKayitBelgeGorseliUrl?.trim()
    );
    if (gercekBelgeVarMi) {
      patronBildirimiEkle('belge_ekle', 'Mutfak Belge İnceleme Talebi 📄', `${kullaniciKaydi.isletme_adi || kullaniciKaydi.ad_soyad} yeni resmi belgeler yükledi, onay bekliyor.`, kimlikId);
    }
  } else if (hedefRol === 'kurye') {
    patronBildirimiEkle('yeni_kurye', 'Yeni Kurye Başvurusu 🛵', `${kullaniciKaydi.ad_soyad} kurye olmak için başvurdu. Onay bekliyor.`, kimlikId);
  }

  return kullaniciHassasAlanlariTemizle(kullaniciKaydi);
}
