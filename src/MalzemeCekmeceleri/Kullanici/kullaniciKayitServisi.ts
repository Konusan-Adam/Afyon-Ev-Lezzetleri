import { Kullanici, MutfakBelgeleriTipi } from '@/src/veritabani/VeriTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeGetir, belgeKaydet, koleksiyonSorgulaGetir } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { phpPostIstegi } from '@/src/veritabani/PhpApiIstekYardimcisi';
import { telefonGecerliMi } from '@/src/MalzemeCekmeceleri/Dogrulama/telefonDogrulayici';
import { epostaGecerliMi, epostaNormalizeEt } from '@/src/MalzemeCekmeceleri/Dogrulama/epostaDogrulayici';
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

export type MusteriKayitYaniti =
  | { basarili: true; kullanici: Kullanici }
  | { basarili: false; hataMesaji: string };

export async function veritabaninaMusteriKaydetDetayli(bilgiler: {
  ad_soyad: string;
  telefon: string;
  eposta: string;
  sifre?: string;
  guvenlik_sorusu?: string;
  guvenlik_cevabi?: string;
  firebase_uid?: string;
  google_id_token?: string;
}): Promise<MusteriKayitYaniti> {
  const dogrulama = telefonGecerliMi(bilgiler.telefon);
  if (!dogrulama.gecerli) {
    return {
      basarili: false,
      hataMesaji: dogrulama.hata || 'Lütfen geçerli bir cep telefonu numarası giriniz.',
    };
  }

  const temizEposta = epostaNormalizeEt(bilgiler.eposta);
  if (!bilgiler.google_id_token?.trim()) {
    const epostaDogrulama = epostaGecerliMi(temizEposta);
    if (!epostaDogrulama.gecerli) {
      return {
        basarili: false,
        hataMesaji: epostaDogrulama.hata || 'Lütfen geçerli bir e-posta adresi giriniz.',
      };
    }
  }

  const istekGovdesi = {
    ad_soyad: bilgiler.ad_soyad.trim(),
    telefon: telefonOnluFormat(bilgiler.telefon),
    eposta: temizEposta,
    sifre: bilgiler.sifre?.trim() || undefined,
    guvenlik_sorusu: bilgiler.guvenlik_sorusu || '',
    guvenlik_cevabi: bilgiler.guvenlik_cevabi || '',
    firebase_uid: bilgiler.firebase_uid || '',
    google_id_token: bilgiler.google_id_token || '',
  };

  let nodeMevcut = true;
  try {
    const yanit = await fetch('/api/kullanici/kayit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(istekGovdesi),
    });
    const icerikTipi = yanit.headers.get('content-type') || '';
    if (yanit.status === 404 || !icerikTipi.includes('application/json')) {
      nodeMevcut = false;
    } else {
      const veri = await yanit.json();
      if (yanit.ok && veri?.basarili && veri?.kullanici) {
        const temiz = kullaniciHassasAlanlariTemizle(veri.kullanici);
        patronBildirimiEkle(
          'yeni_musteri',
          'Yeni Müşteri Kaydı',
          `${temiz.ad_soyad} (${temiz.telefon}) sisteme üye oldu.`
        );
        return { basarili: true, kullanici: temiz };
      }
      return {
        basarili: false,
        hataMesaji:
          veri?.mesaj ||
          veri?.hata ||
          'Kayıt tamamlanamadı. Lütfen bilgilerinizi kontrol edip tekrar deneyiniz.',
      };
    }
  } catch {
    nodeMevcut = false;
  }

  if (!nodeMevcut) {
    try {
      const phpYanit = await phpPostIstegi<Kullanici>('musteri_kayit_ol', {
        koleksiyon: 'kullanicilar',
        ...istekGovdesi,
      });
      const hamKullanici = (phpYanit as unknown as { kullanici?: Kullanici })?.kullanici;
      if (phpYanit.durum === 'basarili' && hamKullanici) {
        const temiz = kullaniciHassasAlanlariTemizle(hamKullanici);
        patronBildirimiEkle(
          'yeni_musteri',
          'Yeni Müşteri Kaydı',
          `${temiz.ad_soyad} (${temiz.telefon}) sisteme üye oldu.`
        );
        return { basarili: true, kullanici: temiz };
      }
      return {
        basarili: false,
        hataMesaji:
          phpYanit.mesaj ||
          'Kayıt tamamlanamadı. Lütfen bilgilerinizi kontrol edip tekrar deneyiniz.',
      };
    } catch (hata) {
      console.warn('PHP API müşteri kayıt hatası:', hata);
    }
  }

  return {
    basarili: false,
    hataMesaji: 'Sunucuya bağlanılamadı. Lütfen birkaç saniye sonra tekrar deneyiniz.',
  };
}

export async function veritabaninaKullaniciKaydet(
  yeniKullanici: Omit<Kullanici, 'kimlik' | 'onayli_mi' | 'olusturma_tarihi'> & {
    sifre?: string;
    google_id_token?: string;
  }
): Promise<Kullanici | null> {
  if ((yeniKullanici.rol as string) === 'admin') return null;

  const hedefRol = yeniKullanici.rol || 'musteri';
  if (hedefRol === 'musteri') {
    const sonuc = await veritabaninaMusteriKaydetDetayli({
      ad_soyad: yeniKullanici.ad_soyad || '',
      telefon: yeniKullanici.telefon || '',
      eposta: yeniKullanici.eposta || '',
      sifre: yeniKullanici.sifre,
      guvenlik_sorusu: yeniKullanici.guvenlik_sorusu || '',
      guvenlik_cevabi: yeniKullanici.guvenlik_cevabi ? String(yeniKullanici.guvenlik_cevabi) : '',
      firebase_uid: yeniKullanici.firebase_uid || '',
      google_id_token: yeniKullanici.google_id_token || '',
    });
    return sonuc.basarili ? sonuc.kullanici : null;
  }

  const dogrulama = telefonGecerliMi(yeniKullanici.telefon);
  if (!dogrulama.gecerli) return null;

  const standartTelefon = telefonStandartCekirdek(yeniKullanici.telefon);
  const duzgunTelefon = telefonOnluFormat(yeniKullanici.telefon);
  const kimlikId = kullaniciBelgeIdOlustur(duzgunTelefon, hedefRol);

  if (canliFirebaseAktifMi()) {
    try {
      const mevcutTekil = await belgeGetir<Kullanici>('kullanicilar', kimlikId);
      if (mevcutTekil) {
        return null;
      }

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
    onayli_mi: false,
    onay_durumu: 'beklemede',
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
          vergi_levhasi_onayli_mi: false,
          vergi_belge_tipi: gelenBelgeler.vergiBelgeTipi || (hedefRol === 'ticari_restoran' ? 'vergi_levhali' : 'gvk_onayli'),
          satici_turu: hedefRol === 'ticari_restoran' ? 'ticari_isletme' : 'sube_alti_uretici',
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

  if (hedefRol === 'ev_mutfagi' || hedefRol === 'ticari_restoran') {
    patronBildirimiEkle('yeni_mutfak', 'Yeni Mutfak Başvurusu ⚠️', `${kullaniciKaydi.isletme_adi || kullaniciKaydi.ad_soyad} mutfak kaydı oluşturdu. Onay bekliyor.`, kimlikId);
    const gelenBelgeler = ((yeniKullanici as any).belgeler || {}) as MutfakBelgeleriTipi;
    const gercekBelgeVarMi = Boolean(
      gelenBelgeler.hijyenBarkodNo?.trim() ||
      gelenBelgeler.hijyenBelgeGorseliUrl?.trim() ||
      gelenBelgeler.vergiNo?.trim() ||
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
