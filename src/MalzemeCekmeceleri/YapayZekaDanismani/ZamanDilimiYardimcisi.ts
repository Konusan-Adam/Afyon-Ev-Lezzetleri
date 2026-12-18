/**
 * Afyon Ev Lezzetleri — Canlı Esnaf Saati ve Zaman Dilimi Yardımcısı
 * Günün saatine göre müşteriye samimi, hürmetli esnaf karşılaması ve öneri havuzu sunar.
 */

export type ZamanDilimi = 'sabah' | 'ogle' | 'ikindi' | 'aksam' | 'gece';

export interface ZamanDilimiBilgisi {
  dilim: ZamanDilimi;
  baslik: string;
  karsilama: string;
  odakKategoriler: string[];
}

export function suAnkiZamanDilimi(): ZamanDilimiBilgisi {
  const simdi = new Date();
  const saat = simdi.getHours();
  const dakika = simdi.getMinutes();
  const ondalikSaat = saat + dakika / 60;

  // Sabah Kuşağı: 07:00 - 11:30
  if (ondalikSaat >= 7 && ondalikSaat < 11.5) {
    return {
      dilim: 'sabah',
      baslik: 'Sabah Fırını & Kahvaltı Menüsü',
      karsilama: 'Günaydın, Afyon Ev Lezzetleri’ne hoş geldiniz. Sabah menümüzde taze kahvaltılık ve fırın ürünlerimiz hazır; nasıl yardımcı olabilirim?',
      odakKategoriler: ['kahvaltilik', 'borek-hamurisi', 'corba', 'hamur-isi'],
    };
  }

  // Öğle Kuşağı: 11:30 - 15:30
  if (ondalikSaat >= 11.5 && ondalikSaat < 15.5) {
    return {
      dilim: 'ogle',
      baslik: 'Öğle Menüsü & Ev Yemekleri',
      karsilama: 'İyi günler, Afyon Ev Lezzetleri’ne hoş geldiniz. Günlük taze ev yemeklerimiz ve çorbalarımız sipariş için uygundur; tercihinizi paylaşabilir misiniz?',
      odakKategoriler: ['sulu-yemek', 'ana-yemek', 'corba', 'etli-yemekler'],
    };
  }

  // İkindi & Çay Saati: 15:30 - 18:00
  if (ondalikSaat >= 15.5 && ondalikSaat < 18) {
    return {
      dilim: 'ikindi',
      baslik: 'İkindi & Fırın Seçenekleri',
      karsilama: 'İyi günler, Afyon Ev Lezzetleri’ne hoş geldiniz. Günlük fırın lezzetlerimiz ve tatlı çeşitlerimiz hakkında size yardımcı olmaktan memnuniyet duyarım.',
      odakKategoriler: ['borek-hamurisi', 'tatli', 'hamur-isi', 'icecek'],
    };
  }

  // Akşam Kuşağı: 18:00 - 21:30
  if (ondalikSaat >= 18 && ondalikSaat < 21.5) {
    return {
      dilim: 'aksam',
      baslik: 'Akşam Menüsü',
      karsilama: 'İyi akşamlar, Afyon Ev Lezzetleri’ne hoş geldiniz. Akşam siparişleriniz için taze ana yemek ve tatlı seçeneklerimiz hazırdır; nasıl yardımcı olabilirim?',
      odakKategoriler: ['ana-yemek', 'sulu-yemek', 'tatli', 'meze-salata'],
    };
  }

  // Gece Kuşağı: 21:30 - 07:00
  return {
    dilim: 'gece',
    baslik: 'Akşam ve Gece Menüsü',
    karsilama: 'İyi akşamlar, Afyon Ev Lezzetleri’ne hoş geldiniz. Şu an sipariş verebileceğiniz güncel ürünlerimiz hakkında size yardımcı olabilirim.',
    odakKategoriler: ['corba', 'tatli', 'icecek'],
  };
}
