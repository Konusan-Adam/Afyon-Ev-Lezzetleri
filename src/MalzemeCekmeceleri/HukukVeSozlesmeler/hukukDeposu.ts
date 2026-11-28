import { HukukiSozlesme, HukukiOnayLogu, CerezTercihleri } from './tipler';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonGetir, belgeKaydet, belgeSil } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { canliSozlesmeBul, canliSozlesmeHaritasiGetir } from './canliSozlesmeServisi';
import { hukukiDelilMuhurle, kritikOlayDamgala } from './hukukiDelilServisi';

const YEREL_LOGLAR_ANAHTARI = 'afyon_hukuki_onay_loglari_v2';
const YEREL_CEREZ_ANAHTARI = 'afyon_cerez_tercihleri_v1';

export const hukukiSozlesmeleriGetir = (): Record<string, HukukiSozlesme> => {
  return canliSozlesmeHaritasiGetir();
};

export const hukukiSozlesmeleriCanliSenkronizeEt = async (): Promise<Record<string, HukukiSozlesme>> => {
  if (!canliFirebaseAktifMi()) return canliSozlesmeHaritasiGetir();
  try {
    const fbSozlesmeler = await koleksiyonGetir<HukukiSozlesme>('sozlesmeler');
    const harita: Record<string, HukukiSozlesme> = {};
    (fbSozlesmeler || []).forEach((s) => {
      const tur = s.tur || (s as unknown as { id?: string }).id;
      if (tur) {
        harita[tur] = {
          ...s,
          tur,
          zorunluMu: s.zorunluMu !== false,
          aktifMi: s.aktifMi !== false,
        };
      }
    });
    return harita;
  } catch (hata) {
    console.warn('Firebase sözleşme okuma hatası:', hata);
    return canliSozlesmeHaritasiGetir();
  }
};

export const sozlesmeGuncelle = (sozlesme: HukukiSozlesme): boolean => {
  if (!canliFirebaseAktifMi()) return false;
  try {
    const guncelSozlesme: HukukiSozlesme = {
      ...sozlesme,
      guncellenmeTarihi: new Date().toISOString().split('T')[0],
    };
    void belgeKaydet('sozlesmeler', sozlesme.tur, guncelSozlesme);
    void kritikOlayDamgala({
      islemTuru: 'sozlesme_guncelleme',
      sozlesmeTuru: sozlesme.tur,
      ilgiliKayitId: sozlesme.tur,
      ekDetay: {
        versiyon: guncelSozlesme.versiyon,
        baslik: guncelSozlesme.baslik,
      },
    });
    return true;
  } catch (e) {
    console.error('Sözleşme güncellenemedi:', e);
    return false;
  }
};

export const yeniSozlesmeEkle = (
  sozlesme: Omit<HukukiSozlesme, 'guncellenmeTarihi' | 'silinebilirMi'>
): boolean => {
  if (!canliFirebaseAktifMi()) return false;
  try {
    const kod = sozlesme.tur.trim().toLowerCase().replace(/\s+/g, '_');
    const yeni: HukukiSozlesme = {
      ...sozlesme,
      tur: kod,
      aktifMi: sozlesme.aktifMi !== false,
      guncellenmeTarihi: new Date().toISOString().split('T')[0],
      silinebilirMi: true,
    };
    void belgeKaydet('sozlesmeler', kod, yeni);
    void kritikOlayDamgala({
      islemTuru: 'sozlesme_guncelleme',
      sozlesmeTuru: kod,
      ilgiliKayitId: kod,
      ekDetay: {
        versiyon: yeni.versiyon,
        baslik: yeni.baslik,
        yeniEklendi: true,
      },
    });
    return true;
  } catch (e) {
    console.error('Yeni sözleşme eklenemedi:', e);
    return false;
  }
};

export const sozlesmeSil = (tur: string): boolean => {
  if (!canliFirebaseAktifMi()) return false;
  try {
    void belgeSil('sozlesmeler', tur);
    return true;
  } catch (e) {
    console.error('Sözleşme silinemedi:', e);
    return false;
  }
};

export const hukukiLoglariGetir = (): HukukiOnayLogu[] => {
  try {
    const kayitli = localStorage.getItem(YEREL_LOGLAR_ANAHTARI);
    if (kayitli) return JSON.parse(kayitli);
  } catch (e) {
    console.warn('Loglar yüklenemedi:', e);
  }
  return [];
};

export const hukukiLoglariCanliGetir = async (): Promise<HukukiOnayLogu[]> => {
  if (canliFirebaseAktifMi()) {
    try {
      const fbLoglar = await koleksiyonGetir<HukukiOnayLogu>('hukuki_onay_loglari');
      if (fbLoglar && fbLoglar.length > 0) {
        fbLoglar.sort((a, b) => (b.kimlik > a.kimlik ? 1 : -1));
        localStorage.setItem(YEREL_LOGLAR_ANAHTARI, JSON.stringify(fbLoglar));
        return fbLoglar;
      }
    } catch {}
  }
  return hukukiLoglariGetir();
};

export const hukukiLogKaydet = (
  logVerisi: Omit<HukukiOnayLogu, 'kimlik' | 'tarihSaat' | 'ipAdresi' | 'cihazBilgisi'> & {
    sozlesmeIcerik?: string;
  }
): HukukiOnayLogu => {
  const kimlik = 'log_' + Date.now().toString() + '_' + Math.random().toString(36).substring(2, 6);
  const canliSozlesme = canliSozlesmeBul(logVerisi.sozlesmeTuru);
  const gecerliVersiyon = canliSozlesme?.versiyon || logVerisi.sozlesmeVersiyonu || '1.0.0';
  const icerik = logVerisi.sozlesmeIcerik || canliSozlesme?.icerik;

  const onizlemeLog: HukukiOnayLogu = {
    kimlik,
    tarihSaat: new Date().toLocaleString('tr-TR'),
    ipAdresi: 'damgalaniyor...',
    cihazBilgisi: typeof navigator !== 'undefined' ? navigator.userAgent.substring(0, 120) : 'Sunucu',
    ...logVerisi,
    sozlesmeVersiyonu: gecerliVersiyon,
  };

  void hukukiDelilMuhurle(
    {
      ...logVerisi,
      sozlesmeVersiyonu: gecerliVersiyon,
      sozlesmeIcerik: icerik,
    },
    kimlik
  );

  return onizlemeLog;
};

export const cerezTercihleriniGetir = (): CerezTercihleri | null => {
  try {
    const kayitli = localStorage.getItem(YEREL_CEREZ_ANAHTARI);
    if (kayitli) return JSON.parse(kayitli);
  } catch (e) {
    console.warn('Çerez tercihleri okunamadı:', e);
  }
  return null;
};

export const cerezTercihleriniKaydet = (tercihler: CerezTercihleri): void => {
  try {
    localStorage.setItem(YEREL_CEREZ_ANAHTARI, JSON.stringify(tercihler));
    const cerezSozlesme = canliSozlesmeBul('cerez_politikasi');
    hukukiLogKaydet({
      sozlesmeTuru: 'cerez_politikasi',
      sozlesmeVersiyonu: cerezSozlesme?.versiyon || '1.0.0',
      sozlesmeIcerik: cerezSozlesme?.icerik,
      islemTuru: 'cerez_onayi',
      onaylandiMi: tercihler.onaylandi,
      ekDetay: {
        zorunlu: tercihler.zorunlu,
        analitik: tercihler.analitik,
        pazarlama: tercihler.pazarlama,
      },
    });
  } catch (e) {
    console.error('Çerez tercihleri kaydedilemedi:', e);
  }
};
