import { HukukiOnayLogu, CerezTercihleri } from './tipler';
import { canliSozlesmeBul } from './canliSozlesmeServisi';
import { hukukiDelilMuhurle } from './hukukiDelilServisi';

const YEREL_CEREZ_ANAHTARI = 'afyon_cerez_tercihleri_v1';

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
