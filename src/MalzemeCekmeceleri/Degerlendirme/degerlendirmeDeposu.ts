import { SiparisDegerlendirmesi } from './DegerlendirmeTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { koleksiyonGetir, belgeKaydet } from '@/src/veritabani/FirebaseKoleksiyonServisi';

const DEPOLAMA_ANAHTARI = 'afyon_ev_lezzetleri_degerlendirmeler_v1';

let yerelDegerlendirmeler: SiparisDegerlendirmesi[] = [];

function yerelHafizadanYukle(): SiparisDegerlendirmesi[] {
  try {
    const kayit = localStorage.getItem(DEPOLAMA_ANAHTARI);
    if (kayit) {
      const parsed = JSON.parse(kayit);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {}
  return [];
}

yerelDegerlendirmeler = yerelHafizadanYukle();

function puanSinirla(deger: unknown, varsayilan = 5): number {
  const sayi = Number(deger);
  if (!Number.isFinite(sayi) || sayi <= 0) return varsayilan;
  return Math.min(5, Math.max(1, Math.round(sayi)));
}

function onayDurumunuCoz(deger: unknown): boolean {
  return deger === true || deger === 1 || deger === '1';
}

export function firestoreDegerlendirmeDonustur(d: any): SiparisDegerlendirmesi {
  const puanDegeri = puanSinirla(d.puan ?? d.lezzet_puani, 5);
  const yorumMetni = String(d.yorum ?? d.yorum_metni ?? '');
  const hamTarih = d.tarih || d.olusturma_tarihi;
  const subeMi = d.tur === 'sube' || Boolean(d.sube_id);
  const onayliMi = onayDurumunuCoz(d.onayli_mi);
  const onayDurumu: 'beklemede' | 'onaylandi' | 'reddedildi' =
    d.onay_durumu === 'onaylandi' || d.onay_durumu === 'beklemede' || d.onay_durumu === 'reddedildi'
      ? d.onay_durumu
      : onayliMi
        ? 'onaylandi'
        : 'beklemede';

  return {
    kimlik: d.id || d.kimlik || `deg-${Math.random()}`,
    tur: subeMi ? 'sube' : 'mutfak',
    siparis_kimligi: d.siparis_id || d.siparis_kimligi || d.siparis_kodu || '',
    siparis_kodu: d.siparis_kodu || d.siparis_id || d.siparis_kimligi || '',
    mutfak_id: subeMi ? '' : (d.mutfak_id || ''),
    sube_id: subeMi ? (d.sube_id || d.mutfak_id || '') : undefined,
    sube_adi: subeMi ? (d.sube_adi || '') : undefined,
    musteri_adi: d.musteri_adi || 'Afyonlu Misafir',
    puan: puanDegeri,
    yorum: yorumMetni,
    lezzet_puani: puanSinirla(d.lezzet_puani ?? d.puan, puanDegeri),
    kurye_puani:
      d.kurye_puani !== undefined && d.kurye_puani !== null
        ? puanSinirla(d.kurye_puani, puanDegeri)
        : !subeMi
          ? puanDegeri
          : undefined,
    hijyen_puani:
      d.hijyen_puani !== undefined && d.hijyen_puani !== null
        ? puanSinirla(d.hijyen_puani, puanDegeri)
        : undefined,
    yorum_metni: yorumMetni,
    tarih: typeof hamTarih === 'string' && hamTarih ? hamTarih : new Date().toISOString(),
    yemek_basliklari: Array.isArray(d.yemek_basliklari) ? d.yemek_basliklari : undefined,
    onayli_mi: onayliMi,
    onay_durumu: onayDurumu,
    mutfak_cevabi: typeof d.mutfak_cevabi === 'string' && d.mutfak_cevabi.trim() ? d.mutfak_cevabi.trim() : undefined,
    cevap_tarihi: typeof d.cevap_tarihi === 'string' && d.cevap_tarihi.trim() ? d.cevap_tarihi.trim() : undefined,
  };
}

export async function canliDegerlendirmeleriCek(): Promise<SiparisDegerlendirmesi[]> {
  if (!canliFirebaseAktifMi()) {
    return yerelDegerlendirmeler;
  }

  try {
    const fbDegerlendirmeler = await koleksiyonGetir<any>('degerlendirmeler');
    if (fbDegerlendirmeler && Array.isArray(fbDegerlendirmeler) && fbDegerlendirmeler.length > 0) {
      const donusturulen: SiparisDegerlendirmesi[] = fbDegerlendirmeler.map(firestoreDegerlendirmeDonustur);

      const harita = new Map<string, SiparisDegerlendirmesi>();
      donusturulen.forEach((item) => {
        harita.set(item.siparis_kimligi || item.kimlik, item);
      });
      yerelDegerlendirmeler.forEach((item) => {
        const anahtar = item.siparis_kimligi || item.kimlik;
        if (!harita.has(anahtar)) {
          harita.set(anahtar, item);
        }
      });

      const birlesik = Array.from(harita.values());
      yerelDegerlendirmeler = birlesik;
      try {
        localStorage.setItem(DEPOLAMA_ANAHTARI, JSON.stringify(birlesik));
      } catch {}
      return birlesik;
    }
  } catch (err) {
    console.warn('Canlı değerlendirme senkronizasyon hatası:', err);
  }

  return yerelDegerlendirmeler;
}

export function degerlendirmeleriGetir(): SiparisDegerlendirmesi[] {
  if (yerelDegerlendirmeler.length === 0) {
    yerelDegerlendirmeler = yerelHafizadanYukle();
  }
  return yerelDegerlendirmeler;
}

export function mutfakDegerlendirmeleriniGetir(
  mutfakId: string,
  subeId?: string
): SiparisDegerlendirmesi[] {
  const tumu = degerlendirmeleriGetir().filter((d) => d.onayli_mi === true);
  if (subeId) {
    return tumu.filter(
      (d) => d.sube_id === subeId || (d.tur === 'sube' && d.mutfak_id === subeId)
    );
  }
  if (mutfakId === 'tumu') return tumu;
  return tumu.filter(
    (d) => d.tur !== 'sube' && (d.mutfak_id === mutfakId || (!d.mutfak_id && !d.sube_id))
  );
}

export function siparisDegerlendirildiMi(siparisKimligi: string, siparisKodu?: string): boolean {
  const tumu = degerlendirmeleriGetir();
  return tumu.some(
    (d) =>
      d.siparis_kimligi === siparisKimligi ||
      (Boolean(siparisKodu) &&
        (d.siparis_kodu === siparisKodu || d.siparis_kimligi === siparisKodu))
  );
}

export function degerlendirmeKaydet(
  yeniDegerlendirme: Omit<SiparisDegerlendirmesi, 'kimlik' | 'tarih'>
): SiparisDegerlendirmesi {
  const tumu = degerlendirmeleriGetir();
  const subeMi = yeniDegerlendirme.tur === 'sube' || Boolean(yeniDegerlendirme.sube_id);
  const puanVal = puanSinirla(yeniDegerlendirme.puan ?? yeniDegerlendirme.lezzet_puani, 5);
  const lezzetVal = puanSinirla(yeniDegerlendirme.lezzet_puani ?? puanVal, 5);
  const hijyenVal =
    yeniDegerlendirme.hijyen_puani !== undefined
      ? puanSinirla(yeniDegerlendirme.hijyen_puani, 5)
      : undefined;
  const yorumVal = String(yeniDegerlendirme.yorum ?? yeniDegerlendirme.yorum_metni ?? 'Ellerinize sağlık!');
  const sipKoduVal = String(yeniDegerlendirme.siparis_kodu ?? yeniDegerlendirme.siparis_kimligi ?? '');
  const isoSimdi = new Date().toISOString();
  // Yeni müşteri değerlendirmeleri varsayılan olarak onaysız ve beklemede kaydedilir
  const onayliMi = false;
  const onayDurumu = 'beklemede';

  const olusturulan: SiparisDegerlendirmesi = {
    ...yeniDegerlendirme,
    kimlik: `deg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    tur: subeMi ? 'sube' : 'mutfak',
    mutfak_id: subeMi ? '' : (yeniDegerlendirme.mutfak_id || ''),
    sube_id: subeMi ? (yeniDegerlendirme.sube_id || yeniDegerlendirme.mutfak_id || '') : undefined,
    sube_adi: subeMi ? (yeniDegerlendirme.sube_adi || '') : undefined,
    puan: puanVal,
    yorum: yorumVal,
    siparis_kodu: sipKoduVal,
    lezzet_puani: lezzetVal,
    hijyen_puani: hijyenVal,
    yorum_metni: yorumVal,
    tarih: isoSimdi,
    onayli_mi: onayliMi,
    onay_durumu: onayDurumu,
  };

  const guncel = [olusturulan, ...tumu];
  yerelDegerlendirmeler = guncel;
  try {
    localStorage.setItem(DEPOLAMA_ANAHTARI, JSON.stringify(guncel));
  } catch {}

  if (canliFirebaseAktifMi()) {
    const kayitVerisi = subeMi
      ? {
          tur: 'sube',
          sube_id: olusturulan.sube_id || '',
          sube_adi: olusturulan.sube_adi || '',
          mutfak_id: '',
          hijyen_puani: hijyenVal ?? lezzetVal,
          lezzet_puani: olusturulan.lezzet_puani,
          puan: olusturulan.puan,
          yorum_metni: olusturulan.yorum_metni,
          yorum: olusturulan.yorum,
          siparis_id: olusturulan.siparis_kimligi,
          siparis_kodu: olusturulan.siparis_kodu,
          musteri_adi: olusturulan.musteri_adi,
          yemek_basliklari: olusturulan.yemek_basliklari || [],
          onayli_mi: false,
          onay_durumu: 'beklemede',
          tarih: isoSimdi,
          olusturma_tarihi: isoSimdi,
        }
      : {
          mutfak_id: olusturulan.mutfak_id,
          musteri_adi: olusturulan.musteri_adi,
          puan: olusturulan.puan,
          yorum: olusturulan.yorum,
          tarih: isoSimdi,
          siparis_kodu: olusturulan.siparis_kodu,
          siparis_id: olusturulan.siparis_kimligi,
          lezzet_puani: olusturulan.lezzet_puani,
          kurye_puani: olusturulan.kurye_puani,
          yorum_metni: olusturulan.yorum_metni,
          yemek_basliklari: olusturulan.yemek_basliklari || [],
          onayli_mi: false,
          onay_durumu: 'beklemede',
          olusturma_tarihi: isoSimdi,
        };

    belgeKaydet('degerlendirmeler', olusturulan.kimlik, kayitVerisi).catch((err) =>
      console.warn('MariaDB değerlendirme kaydetme hatası:', err)
    );
  }

  return olusturulan;
}
