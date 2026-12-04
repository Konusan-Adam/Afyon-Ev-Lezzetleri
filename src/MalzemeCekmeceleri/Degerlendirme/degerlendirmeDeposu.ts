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

export function firestoreDegerlendirmeDonustur(d: any): SiparisDegerlendirmesi {
  const puanDegeri = Number(d.puan ?? d.lezzet_puani) || 5;
  const yorumMetni = String(d.yorum ?? d.yorum_metni ?? '');
  const hamTarih = d.tarih || d.olusturma_tarihi;

  return {
    kimlik: d.id || d.kimlik || `deg-${Math.random()}`,
    siparis_kimligi: d.siparis_id || d.siparis_kimligi || d.siparis_kodu || '',
    siparis_kodu: d.siparis_kodu || d.siparis_id || d.siparis_kimligi || '',
    mutfak_id: d.mutfak_id || '',
    musteri_adi: d.musteri_adi || 'Afyonlu Misafir',
    puan: puanDegeri,
    yorum: yorumMetni,
    lezzet_puani: Number(d.lezzet_puani ?? d.puan) || puanDegeri,
    kurye_puani: Number(d.kurye_puani ?? d.puan) || puanDegeri,
    yorum_metni: yorumMetni,
    tarih: typeof hamTarih === 'string' && hamTarih ? hamTarih : new Date().toISOString(),
    yemek_basliklari: Array.isArray(d.yemek_basliklari) ? d.yemek_basliklari : undefined,
    onayli_mi: d.onayli_mi !== false,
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

if (typeof window !== 'undefined') {
  setTimeout(() => {
    void canliDegerlendirmeleriCek();
  }, 1000);
}

export function degerlendirmeleriGetir(): SiparisDegerlendirmesi[] {
  if (yerelDegerlendirmeler.length === 0) {
    yerelDegerlendirmeler = yerelHafizadanYukle();
  }
  return yerelDegerlendirmeler;
}

export function mutfakDegerlendirmeleriniGetir(mutfakId: string): SiparisDegerlendirmesi[] {
  const tumu = degerlendirmeleriGetir();
  return tumu.filter((d) => !d.mutfak_id || d.mutfak_id === mutfakId || mutfakId === 'tumu');
}

export function siparisDegerlendirildiMi(siparisKimligi: string): boolean {
  const tumu = degerlendirmeleriGetir();
  return tumu.some((d) => d.siparis_kimligi === siparisKimligi);
}

export function degerlendirmeKaydet(
  yeniDegerlendirme: Omit<SiparisDegerlendirmesi, 'kimlik' | 'tarih'>
): SiparisDegerlendirmesi {
  const tumu = degerlendirmeleriGetir();
  const puanVal = Number(yeniDegerlendirme.puan ?? yeniDegerlendirme.lezzet_puani ?? 5);
  const yorumVal = String(yeniDegerlendirme.yorum ?? yeniDegerlendirme.yorum_metni ?? 'Ellerinize sağlık!');
  const sipKoduVal = String(yeniDegerlendirme.siparis_kodu ?? yeniDegerlendirme.siparis_kimligi ?? '');

  const isoSimdi = new Date().toISOString();

  const olusturulan: SiparisDegerlendirmesi = {
    ...yeniDegerlendirme,
    kimlik: `deg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    puan: puanVal,
    yorum: yorumVal,
    siparis_kodu: sipKoduVal,
    lezzet_puani: puanVal,
    yorum_metni: yorumVal,
    tarih: isoSimdi,
    onayli_mi: yeniDegerlendirme.onayli_mi ?? true,
  };

  const guncel = [olusturulan, ...tumu];
  yerelDegerlendirmeler = guncel;
  try {
    localStorage.setItem(DEPOLAMA_ANAHTARI, JSON.stringify(guncel));
  } catch {}

  if (canliFirebaseAktifMi()) {
    belgeKaydet('degerlendirmeler', olusturulan.kimlik, {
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
      onayli_mi: olusturulan.onayli_mi !== false,
      olusturma_tarihi: isoSimdi
    }).catch((err) => console.warn('Firebase değerlendirme kaydetme hatası:', err));
  }

  return olusturulan;
}
