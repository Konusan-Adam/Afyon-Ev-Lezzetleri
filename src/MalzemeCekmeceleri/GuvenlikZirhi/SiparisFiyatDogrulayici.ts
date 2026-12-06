import { TestSiparisElemani } from '@/src/veritabani/CanliVeriYardimcisi';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeGetir } from '@/src/veritabani/FirebaseKoleksiyonServisi';

export interface FiyatDogrulamaSonucu {
  guvenliMi: boolean;
  hesaplananToplam: number;
  hataMesaji?: string;
}

/**
 * 🦁 Afyon Ev Lezzetleri — Güvenlik Zırhı: Sipariş Fiyat ve Tutar Denetçisi
 * Kötü niyetli istemci manipülasyonlarını (ör. 1 TL sipariş hilesi) engeller.
 */
export function siparisFiyatiniZirhlaDogrula(
  elemanlar: TestSiparisElemani[],
  istemciToplamTutari: number,
  teslimatUcreti: number,
  kuponIndirimi: number = 0
): FiyatDogrulamaSonucu {
  if (!elemanlar || elemanlar.length === 0) {
    return {
      guvenliMi: false,
      hesaplananToplam: 0,
      hataMesaji: 'Güvenlik Uyarısı: Siparişte en az 1 yemek bulunmalıdır.',
    };
  }

  let gercekUrunlerToplami = 0;
  for (const eleman of elemanlar) {
    const adet = Number(eleman.adet) || 1;
    const birimFiyat = Number(eleman.birimFiyat ?? eleman.birim_fiyat ?? eleman.fiyat) || 0;

    if (adet <= 0 || birimFiyat <= 0) {
      return {
        guvenliMi: false,
        hesaplananToplam: 0,
        hataMesaji: 'Güvenlik Uyarısı: Geçersiz ürün adedi veya sıfır/negatif fiyat tespit edildi.',
      };
    }
    gercekUrunlerToplami += adet * birimFiyat;
  }

  const tabanTutar = gercekUrunlerToplami + (Number(teslimatUcreti) || 0);
  const gercekToplamTutar = Math.round(Math.max(0, tabanTutar - (Number(kuponIndirimi) || 0)) * 100) / 100;
  const yuvarlanmisIstemciTutari = Math.round((Number(istemciToplamTutari) || 0) * 100) / 100;

  if (Math.abs(gercekToplamTutar - yuvarlanmisIstemciTutari) > 0.05) {
    return {
      guvenliMi: false,
      hesaplananToplam: gercekToplamTutar,
      hataMesaji: `Güvenlik Engeli: Gönderilen tutar (${yuvarlanmisIstemciTutari} ₺) gerçek sepet toplamıyla (${gercekToplamTutar} ₺) eşleşmiyor!`,
    };
  }

  return {
    guvenliMi: true,
    hesaplananToplam: gercekToplamTutar,
  };
}

async function veritabanindanBirimFiyatAl(eleman: any): Promise<number | null> {
  const urunId = String(eleman.yemek_id || eleman.id || '').trim();
  if (!urunId || urunId === 'yemek') return null;

  const siraliKoleksiyonlar = eleman.coklu_menu_mu
    ? ['coklu_menuler', 'yemekler', 'sube_stoklari']
    : ['yemekler', 'sube_stoklari', 'coklu_menuler'];

  for (const kol of siraliKoleksiyonlar) {
    const kayit = await belgeGetir<{ fiyat?: unknown }>(kol, urunId).catch(() => null);
    if (kayit && Number.isFinite(Number(kayit.fiyat)) && Number(kayit.fiyat) > 0) {
      return Number(kayit.fiyat);
    }
  }
  return null;
}

export async function siparisFiyatiniCanliDogrula(girdi: {
  elemanlar: TestSiparisElemani[];
  istemciToplamTutari: number;
  teslimatUcreti: number;
  teslimatTipi?: string;
  kuponKodu?: string;
  kuponIndirimi?: number;
  musteriTelefon?: string;
}): Promise<FiyatDogrulamaSonucu> {
  const gecerliTeslimat = girdi.teslimatTipi === 'gel_al' ? 0 : Math.max(0, Number(girdi.teslimatUcreti) || 0);
  const gonderilenIndirim = Math.max(0, Number(girdi.kuponIndirimi) || 0);

  const temelSonuc = siparisFiyatiniZirhlaDogrula(
    girdi.elemanlar,
    girdi.istemciToplamTutari,
    gecerliTeslimat,
    gonderilenIndirim
  );
  if (!temelSonuc.guvenliMi) return temelSonuc;

  if (!canliFirebaseAktifMi()) return temelSonuc;

  let urunlerToplami = 0;
  for (const eleman of girdi.elemanlar as any[]) {
    const adet = Number(eleman.adet) || 1;
    const birimFiyat = Number(eleman.birimFiyat ?? eleman.birim_fiyat ?? eleman.fiyat) || 0;
    const dbFiyati = await veritabanindanBirimFiyatAl(eleman);
    if (dbFiyati !== null && Math.abs(dbFiyati - birimFiyat) > 0.05) {
      return {
        guvenliMi: false,
        hesaplananToplam: 0,
        hataMesaji: `Güvenlik Engeli: Ürün fiyatı güncel tarife (${dbFiyati} ₺) ile uyuşmuyor.`,
      };
    }
    urunlerToplami += (dbFiyati ?? birimFiyat) * adet;
  }

  const temizKupon = typeof girdi.kuponKodu === 'string' ? girdi.kuponKodu.trim().toUpperCase() : '';
  if (gonderilenIndirim > 0 && !temizKupon) {
    return {
      guvenliMi: false,
      hesaplananToplam: 0,
      hataMesaji: 'Güvenlik Engeli: Geçersiz kupon indirimi tespit edildi.',
    };
  }

  if (temizKupon) {
    const kuponAyar = await belgeGetir<Record<string, unknown>>('genel_ayarlar', 'kupon_ayari').catch(() => null);
    if (kuponAyar) {
      const kAktif = Boolean(kuponAyar.aktif);
      const kKod = String(kuponAyar.kod || '').trim().toUpperCase();
      const kMin = Number(kuponAyar.minSepetTutari || 0);
      if (!kAktif || kKod !== temizKupon || urunlerToplami < kMin) {
        return {
          guvenliMi: false,
          hesaplananToplam: 0,
          hataMesaji: 'Kupon kodu geçerli değil veya alt limit sağlanmadı.',
        };
      }
      if (Boolean(kuponAyar.tekKullanimlikMi) && girdi.musteriTelefon) {
        const temizTel = girdi.musteriTelefon.replace(/\D/g, '').slice(-10);
        if (temizTel.length === 10) {
          const kullanim = await belgeGetir('kupon_kullanimlari', `${temizKupon}_${temizTel}`).catch(() => null);
          if (kullanim) {
            return {
              guvenliMi: false,
              hesaplananToplam: 0,
              hataMesaji: 'Bu kupon kodu bu telefon numarası ile daha önce kullanılmıştır.',
            };
          }
        }
      }
    }
  }

  return temelSonuc;
}
