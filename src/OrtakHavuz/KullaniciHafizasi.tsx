import React, { createContext, useContext, useState, useEffect } from 'react';
import { Kullanici, KullaniciRolu } from '@/src/veritabani/VeriTipleri';
import {
  veritabaninaKullaniciKaydet,
  musteriGirisKontrolEt,
  googleIleOturumAc,
  googleKaydiniTamamla,
  type GoogleKullaniciTaslagi,
  type GoogleGirisSonucu,
  type MusteriGirisYaniti,
} from '@/src/MalzemeCekmeceleri/kullaniciIslemleri';
import { mevcutUrlPaneliniBul, urlVeBasligiGuncelle } from '@/src/GirisKapisi/RotaYardimcisi';
import { kullaniciHassasAlanlariTemizle } from '@/src/MalzemeCekmeceleri/Kullanici/sifreGuvenlikIstemcisi';
import { fcmTokenAlVeKaydet } from '@/src/MalzemeCekmeceleri/Bildirim/FcmBildirimServisi';

export type PanelTipi = 'vitrin' | 'musteri';

interface KullaniciHafizaTipi {
  aktifKullanici: Kullanici | null;
  pencereAcik: boolean;
  baslangicSekmesi: 'giris' | 'kayit';
  baslangicRolu: KullaniciRolu;
  yukleniyor: boolean;
  goruntulenenPanel: PanelTipi;
  panelDegistir: (panel: PanelTipi) => void;
  pencereAc: (baslangicSekmesi?: 'giris' | 'kayit' | any, baslangicRolu?: KullaniciRolu) => void;
  pencereKapat: () => void;
  girisYap: (telefon: string, sifre: string) => Promise<boolean>;
  musteriGirisYap: (telefon: string, sifre: string) => Promise<MusteriGirisYaniti>;
  googleIleGirisYap: () => Promise<GoogleGirisSonucu>;
  googleKayitTamamla: (bilgiler: {
    uid: string;
    idToken?: string;
    adSoyad: string;
    eposta: string;
    telefon: string;
    guvenlikSorusu?: string;
    guvenlikCevabi?: string;
  }) => Promise<{ basarili: boolean; hataMesaji?: string }>;
  kayitOl: (bilgiler: {
    ad_soyad: string;
    telefon: string;
    eposta?: string;
    rol: KullaniciRolu;
    isletme_adi?: string;
    arac_tipi?: string;
    ilce?: string;
    sifre?: string;
    guvenlik_sorusu?: string;
    guvenlik_cevabi?: string;
    hijyen_onayli_mi?: boolean;
    esnaf_muafiyet_onayli_mi?: boolean;
    vergi_levhasi_onayli_mi?: boolean;
    vergi_belge_tipi?: 'vergi_levhali' | 'gvk_onayli';
    satici_turu?: 'ticari_isletme' | 'sube_alti_uretici';
    gida_kayit_onayli_mi?: boolean;
    belgeler?: any;
  }) => Promise<boolean>;
  kullaniciProfiliniGuncelle: (guncel: Kullanici) => void;
  cikisYap: () => void;
}

const KullaniciContext = createContext<KullaniciHafizaTipi | undefined>(undefined);

export const KullaniciSaglayici: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [aktifKullanici, setAktifKullanici] = useState<Kullanici | null>(() => {
    try {
      const kayitliOturum = localStorage.getItem('afyon_oturum_kullanici');
      if (!kayitliOturum) return null;
      const parsed = JSON.parse(kayitliOturum) as Kullanici;
      return parsed?.rol === 'musteri' ? kullaniciHassasAlanlariTemizle(parsed) : null;
    } catch {
      return null;
    }
  });

  const [pencereAcik, setPencereAcik] = useState<boolean>(false);
  const [baslangicSekmesi, setBaslangicSekmesi] = useState<'giris' | 'kayit'>('giris');
  const [baslangicRolu, setBaslangicRolu] = useState<KullaniciRolu>('musteri');
  const [yukleniyor, setYukleniyor] = useState<boolean>(false);
  const [goruntulenenPanel, setGoruntulenenPanel] = useState<PanelTipi>(() => {
    return mevcutUrlPaneliniBul();
  });

  useEffect(() => {
    if (aktifKullanici) {
      localStorage.setItem(
        'afyon_oturum_kullanici',
        JSON.stringify(kullaniciHassasAlanlariTemizle(aktifKullanici))
      );
    } else {
      localStorage.removeItem('afyon_oturum_kullanici');
    }
  }, [aktifKullanici]);

  const panelDegistir = (yeniPanel: PanelTipi) => {
    setGoruntulenenPanel(yeniPanel);
    urlVeBasligiGuncelle(yeniPanel);
  };

  const roleGorePaneleYonlendir = (_kullanici: Kullanici) => {
    setGoruntulenenPanel('musteri');
    urlVeBasligiGuncelle('musteri');
  };

  const oturumAcVeYonlendir = (kullanici: Kullanici) => {
    const temizKullanici = kullaniciHassasAlanlariTemizle(kullanici);
    setAktifKullanici(temizKullanici);
    setPencereAcik(false);
    roleGorePaneleYonlendir(temizKullanici);
    if (temizKullanici.rol && temizKullanici.rol !== 'musteri') {
      const hedefId = temizKullanici.id || temizKullanici.kimlik || '';
      if (hedefId) {
        void fcmTokenAlVeKaydet(hedefId, temizKullanici.rol);
      }
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('afyon_oturum_degisti', { detail: { aktifKullanici: temizKullanici } }));
    }
  };

  const musteriGirisYap = async (telefon: string, sifre: string): Promise<MusteriGirisYaniti> => {
    setYukleniyor(true);
    const sonuc = await musteriGirisKontrolEt(telefon, sifre);
    setYukleniyor(false);

    if (sonuc.basarili) {
      oturumAcVeYonlendir(sonuc.kullanici);
    }
    return sonuc;
  };

  const girisYap = async (telefon: string, sifre: string): Promise<boolean> => {
    const sonuc = await musteriGirisYap(telefon, sifre);
    return sonuc.basarili;
  };

  const googleIleGirisYap = async (): Promise<GoogleGirisSonucu> => {
    setYukleniyor(true);
    const sonuc = await googleIleOturumAc();
    setYukleniyor(false);

    if (sonuc.durum === 'giris_basarili') {
      oturumAcVeYonlendir(sonuc.kullanici);
    }
    return sonuc;
  };

  const googleKayitTamamla = async (bilgiler: {
    uid: string;
    idToken?: string;
    adSoyad: string;
    eposta: string;
    telefon: string;
    guvenlikSorusu?: string;
    guvenlikCevabi?: string;
  }): Promise<{ basarili: boolean; hataMesaji?: string }> => {
    setYukleniyor(true);
    const sonuc = await googleKaydiniTamamla(bilgiler);
    setYukleniyor(false);

    if (sonuc.basarili) {
      oturumAcVeYonlendir(sonuc.kullanici);
      return { basarili: true };
    }
    return { basarili: false, hataMesaji: sonuc.hataMesaji };
  };

  const kayitOl = async (bilgiler: {
    ad_soyad: string;
    telefon: string;
    eposta?: string;
    rol: KullaniciRolu;
    isletme_adi?: string;
    arac_tipi?: string;
    ilce?: string;
    sifre?: string;
    guvenlik_sorusu?: string;
    guvenlik_cevabi?: string;
  }): Promise<boolean> => {
    setYukleniyor(true);
    const kaydolunankullanici = await veritabaninaKullaniciKaydet(bilgiler);
    setYukleniyor(false);

    if (kaydolunankullanici) {
      oturumAcVeYonlendir(kaydolunankullanici);
      return true;
    }
    return false;
  };

  const kullaniciProfiliniGuncelle = (guncel: Kullanici) => {
    const temiz = kullaniciHassasAlanlariTemizle(guncel);
    setAktifKullanici(temiz);
  };

  const cikisYap = () => {
    setAktifKullanici(null);
    setGoruntulenenPanel('vitrin');
    urlVeBasligiGuncelle('vitrin');
    localStorage.removeItem('afyon_oturum_kullanici');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('afyon_oturum_degisti', { detail: { aktifKullanici: null } }));
    }
  };

  return (
    <KullaniciContext.Provider
      value={{
        aktifKullanici,
        pencereAcik,
        baslangicSekmesi,
        baslangicRolu,
        yukleniyor,
        goruntulenenPanel,
        panelDegistir,
        pencereAc: (sekme?: 'giris' | 'kayit', rol?: KullaniciRolu) => {
          if (sekme) setBaslangicSekmesi(sekme);
          if (rol) setBaslangicRolu(rol);
          setPencereAcik(true);
        },
        pencereKapat: () => setPencereAcik(false),
        girisYap,
        musteriGirisYap,
        googleIleGirisYap,
        googleKayitTamamla,
        kayitOl,
        kullaniciProfiliniGuncelle,
        cikisYap,
      }}
    >
      {children}
    </KullaniciContext.Provider>
  );
};

export const kullaniciHafizasiKullan = (): KullaniciHafizaTipi => {
  const context = useContext(KullaniciContext);
  if (!context) {
    throw new Error('kullaniciHafizasiKullan, KullaniciSaglayici içinde kullanılmalıdır');
  }
  return context;
};

export type { GoogleKullaniciTaslagi };
