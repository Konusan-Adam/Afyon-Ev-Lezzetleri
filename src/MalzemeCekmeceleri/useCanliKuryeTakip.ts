import { useState, useEffect } from 'react';
import { KuryeCanliKonumBilgisi } from '@/src/MalzemeCekmeceleri/CanliTakip/CanliTakipTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonuCanliDinle } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { gercekMesafeMetreHesapla, tahminiSureDakikaHesapla } from '@/src/MalzemeCekmeceleri/CanliTakip/mesafeVeSureHesaplayici';
import { siparisTamamlandiMi, siparisYoldaMi } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/siparisDurumYardimcisi';

const VARSAYILAN_MUSTERI_KOORDINATI = { enlem: 38.7585, boylam: 30.5445 };

export interface CanliKuryeTakipEkBilgi {
  siparisId?: string;
  kuryeId?: string;
  siparisDurumu?: string;
  siparisAsamasi?: string;
}

function kayitliMusteriKoordinatiOku(disKoordinat?: { enlem: number; boylam: number }) {
  if (disKoordinat && Number.isFinite(disKoordinat.enlem) && Number.isFinite(disKoordinat.boylam)) {
    return disKoordinat;
  }
  try {
    const ham = localStorage.getItem('afyon_secili_teslimat_adresi_v1') || localStorage.getItem('afyon_misafir_secili_adres');
    if (ham) {
      const adr = JSON.parse(ham);
      const enlem = Number(adr?.enlem);
      const boylam = Number(adr?.boylam);
      if (Number.isFinite(enlem) && Number.isFinite(boylam) && enlem !== 0 && boylam !== 0) {
        return { enlem, boylam };
      }
    }
  } catch {}
  return VARSAYILAN_MUSTERI_KOORDINATI;
}

function kayitSiparisleEslesiyorMu(kayit: any, deger?: string): boolean {
  if (!kayit || !deger) return false;
  return (
    kayit.id === deger ||
    kayit.siparis_id === deger ||
    kayit.siparis_kodu === deger ||
    (Array.isArray(kayit.aktif_siparis_idleri) && kayit.aktif_siparis_idleri.includes(deger))
  );
}

export function useCanliKuryeTakip(
  siparisKodu: string,
  musteriKoordinat?: { enlem: number; boylam: number },
  ekBilgi?: CanliKuryeTakipEkBilgi
) {
  const siparisId = ekBilgi?.siparisId;
  const kuryeId = ekBilgi?.kuryeId;
  const siparisDurumu = ekBilgi?.siparisDurumu;
  const siparisAsamasi = ekBilgi?.siparisAsamasi;
  const teslimEdildiMi = siparisTamamlandiMi(siparisDurumu) || siparisTamamlandiMi(siparisAsamasi);
  const yoldaMi = siparisYoldaMi(siparisDurumu, siparisAsamasi);
  const durumKapidaMi = !teslimEdildiMi && (siparisDurumu === 'kapida' || siparisAsamasi === 'kapida');

  const hedefKoordinat = kayitliMusteriKoordinatiOku(musteriKoordinat);
  const [bilgi, setBilgi] = useState<KuryeCanliKonumBilgisi>({
    kurye_id: kuryeId || 'kurye-bekleniyor',
    ad_soyad: 'Afyon Kurye Ekibi',
    telefon: '0850 303 03 03',
    arac_tipi: 'Motosiklet',
    plaka: '',
    anlik_konum: {
      enlem: hedefKoordinat.enlem,
      boylam: hedefKoordinat.boylam,
      etiket: teslimEdildiMi
        ? 'Teslim Edildi'
        : durumKapidaMi
        ? 'Müşteri Kapısında'
        : yoldaMi
        ? 'Kurye Yolda (GPS Bekleniyor...)'
        : 'Kurye GPS Sinyali Bekleniyor...',
    },
    musteri_konum: hedefKoordinat,
    kalan_dakika: teslimEdildiMi || durumKapidaMi ? 0 : 12,
    kalan_metre: teslimEdildiMi || durumKapidaMi ? 0 : 2400,
    anlik_hiz_kmh: 0,
    adim_indeksi: teslimEdildiMi ? 9 : durumKapidaMi ? 8 : yoldaMi ? 5 : 2,
    tamamlandi_mi: teslimEdildiMi,
    kapida_mi: durumKapidaMi,
    gps_aktif_mi: false,
  });

  useEffect(() => {
    setBilgi((onceki) => {
      const kapida = !teslimEdildiMi && (durumKapidaMi || Boolean(onceki.kapida_mi));
      return {
        ...onceki,
        tamamlandi_mi: teslimEdildiMi,
        kapida_mi: kapida,
        adim_indeksi: teslimEdildiMi
          ? 9
          : kapida
          ? 8
          : onceki.gps_aktif_mi || yoldaMi
          ? 5
          : onceki.adim_indeksi,
      };
    });
  }, [teslimEdildiMi, durumKapidaMi, yoldaMi]);

  useEffect(() => {
    if ((!siparisKodu && !siparisId && !kuryeId) || !canliFirebaseAktifMi()) return;

    const konumuGuncelle = (veriler: any[]) => {
      const hedef = kayitliMusteriKoordinatiOku(musteriKoordinat);
      const liste = veriler || [];
      const eslesen =
        liste.find((v) => kayitSiparisleEslesiyorMu(v, siparisId) || kayitSiparisleEslesiyorMu(v, siparisKodu)) ||
        (kuryeId ? liste.find((v) => v && (v.id === kuryeId || v.kurye_id === kuryeId)) : undefined);

      if (!eslesen || !eslesen.enlem || !eslesen.boylam) {
        return;
      }

      const kuryeEnlem = Number(eslesen.enlem);
      const kuryeBoylam = Number(eslesen.boylam);
      const anlikHiz = Number(eslesen.hiz_kmh) || 28;

      const mesafe = gercekMesafeMetreHesapla(
        kuryeEnlem,
        kuryeBoylam,
        hedef.enlem,
        hedef.boylam
      );

      const kalanDakika = tahminiSureDakikaHesapla(mesafe, anlikHiz);
      const kapidaMi = !teslimEdildiMi && (mesafe <= 60 || durumKapidaMi);

      setBilgi({
        kurye_id: eslesen.kurye_id || kuryeId || 'kurye-1',
        ad_soyad: eslesen.kurye_adi || 'Saha Kuryesi',
        telefon: eslesen.telefon || '',
        arac_tipi: eslesen.arac_tipi || 'Motosiklet',
        plaka: eslesen.plaka || '',
        anlik_konum: {
          enlem: kuryeEnlem,
          boylam: kuryeBoylam,
          etiket: teslimEdildiMi
            ? 'Teslim Edildi'
            : kapidaMi
            ? 'Müşteri Kapısında'
            : 'Kurye Yolda (Canlı GPS Aktif)',
        },
        musteri_konum: hedef,
        kalan_dakika: teslimEdildiMi || kapidaMi ? 0 : kalanDakika,
        kalan_metre: teslimEdildiMi || kapidaMi ? 0 : mesafe,
        anlik_hiz_kmh: teslimEdildiMi || kapidaMi ? 0 : anlikHiz,
        adim_indeksi: teslimEdildiMi ? 9 : kapidaMi ? 8 : 5,
        tamamlandi_mi: teslimEdildiMi,
        kapida_mi: kapidaMi,
        gps_aktif_mi: true,
        son_guncelleme: eslesen.guncellenme_zamani,
      });
    };

    return koleksiyonuCanliDinle<any>(
      'kurye_konumlari',
      (guncelVeriler) => {
        konumuGuncelle(guncelVeriler);
      },
      50
    );
  }, [
    siparisKodu,
    siparisId,
    kuryeId,
    teslimEdildiMi,
    durumKapidaMi,
    musteriKoordinat?.enlem,
    musteriKoordinat?.boylam,
  ]);

  return { bilgi, adim: bilgi.adim_indeksi };
}
