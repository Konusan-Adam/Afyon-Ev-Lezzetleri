import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeKaydet } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { patronBildirimiEkle } from '@/src/MalzemeCekmeceleri/PatronBildirimServisi';
import { KATEGORI_OLCU_KURALLARI, KilitliOlcuKurali, TopluOlcuBirimi } from './OlcuSozlugu';
import { TopluSiparisTalebi, YeniTopluTalepGirdisi } from './TopluSiparisTipleri';

const YEREL_TOPLU_TALEPLER_ANAHTARI = 'afyon_toplu_taleplerim_v1';

export function telefonSonOnHane(telefon?: string): string {
  const rakamlar = (telefon || '').replace(/\D/g, '');
  if (rakamlar.length >= 10) return rakamlar.slice(-10);
  return rakamlar;
}

export function yerelTopluTalepleriGetir(): TopluSiparisTalebi[] {
  if (typeof window === 'undefined') return [];
  try {
    const ham = localStorage.getItem(YEREL_TOPLU_TALEPLER_ANAHTARI);
    if (!ham) return [];
    const liste = JSON.parse(ham);
    return Array.isArray(liste) ? liste : [];
  } catch {
    return [];
  }
}

export function yerelTopluTalebiKaydet(talep: TopluSiparisTalebi): void {
  if (typeof window === 'undefined') return;
  try {
    const mevcut = yerelTopluTalepleriGetir().filter((t) => t.id !== talep.id);
    localStorage.setItem(YEREL_TOPLU_TALEPLER_ANAHTARI, JSON.stringify([talep, ...mevcut].slice(0, 25)));
  } catch {
    // Yerel depolama doluysa sessizce geç
  }
}

export function talepKoduUret(): string {
  const rastgele = Math.floor(1000 + Math.random() * 9000);
  return `TPL-${rastgele}`;
}

export async function topluSiparisTalebiOlustur(
  girdi: YeniTopluTalepGirdisi,
  olcuKurallari: Record<TopluOlcuBirimi, KilitliOlcuKurali> = KATEGORI_OLCU_KURALLARI
): Promise<{ basarili: boolean; talep?: TopluSiparisTalebi; hata?: string }> {
  const temizTelefon = telefonSonOnHane(girdi.musteri_telefon);
  if (temizTelefon.length < 10) {
    return { basarili: false, hata: 'Lütfen 10 haneli geçerli bir cep telefonu numarası giriniz.' };
  }
  if (!girdi.musteri_adi.trim()) {
    return { basarili: false, hata: 'Lütfen ad soyad bilginizi giriniz.' };
  }
  if (!girdi.urun_adi.trim()) {
    return { basarili: false, hata: 'Lütfen sipariş verilecek ürün adını giriniz.' };
  }

  const olcuKurali = olcuKurallari[girdi.olcu_birimi] || KATEGORI_OLCU_KURALLARI[girdi.olcu_birimi];
  if (!olcuKurali) {
    return { basarili: false, hata: 'Geçersiz ölçü birimi seçildi.' };
  }

  const gecerliEnAzMiktar = Math.max(1, Number(girdi.en_az_miktar) || olcuKurali.enAzMiktar);
  const miktar = Math.floor(Number(girdi.toplam_miktar) || 0);
  if (miktar < gecerliEnAzMiktar) {
    return {
      basarili: false,
      hata: `${olcuKurali.birimEtiketi} toplu siparişlerinde en az ${gecerliEnAzMiktar} ${olcuKurali.birimEtiketi} talep edilebilir.`,
    };
  }

  if (!girdi.teslim_tarihi || !girdi.teslim_saati) {
    return { basarili: false, hata: 'Lütfen teslim tarihi ve saat aralığını seçiniz.' };
  }
  if (!girdi.teslimat_mahalle.trim() || !girdi.teslimat_adres.trim()) {
    return { basarili: false, hata: 'Lütfen mahalle ve açık teslimat adresini giriniz.' };
  }
  if (!girdi.standart_onayi) {
    return { basarili: false, hata: 'Lütfen standart gramaj ve ambalaj onayını işaretleyiniz.' };
  }

  const id = `toplu_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const talepKodu = talepKoduUret();
  const birimFiyat = Math.max(1, Number(girdi.birim_fiyat) || olcuKurali.tahminiBirimFiyat);
  const araToplam = Math.round(birimFiyat * miktar);
  const teslimatUcreti = Math.max(0, Number(girdi.teslimat_ucreti) || 0);

  const yeniTalep: TopluSiparisTalebi = {
    id,
    talep_kodu: talepKodu,
    musteri_id: girdi.musteri_id || `misafir_${temizTelefon}`,
    musteri_adi: girdi.musteri_adi.trim(),
    musteri_telefon: temizTelefon,
    urun_id: girdi.urun_id,
    urun_adi: girdi.urun_adi.trim(),
    kategori: girdi.kategori.trim(),
    olcu_birimi: girdi.olcu_birimi,
    standart_aciklama: girdi.standart_aciklama || olcuKurali.standartAciklama,
    min_gramaj: Number(girdi.min_gramaj) || olcuKurali.minGramaj,
    en_az_miktar: gecerliEnAzMiktar,
    toplam_miktar: miktar,
    kalan_miktar: miktar,
    ustlenilen_miktar: 0,
    birim_fiyat: birimFiyat,
    ara_toplam: araToplam,
    teslimat_ucreti: teslimatUcreti,
    toplam_tutar: Math.round(araToplam + teslimatUcreti),
    komisyon_orani: girdi.komisyon_orani,
    ihale_zaman_asimi_saat: girdi.ihale_zaman_asimi_saat,
    teslim_tarihi: girdi.teslim_tarihi,
    teslim_saati: girdi.teslim_saati,
    teslimat_mahalle: girdi.teslimat_mahalle.trim(),
    teslimat_adres: girdi.teslimat_adres.trim(),
    notlar: girdi.notlar?.trim() || '',
    durum: 'acik',
    standart_onayi: true,
    olusturma_tarihi: new Date().toISOString(),
  };

  if (canliFirebaseAktifMi()) {
    const kayitOk = await belgeKaydet('toplu_siparis_talepleri', yeniTalep.id, yeniTalep);
    if (!kayitOk) {
      return {
        basarili: false,
        hata: 'Sunucuya bağlanılamadı. Lütfen birkaç saniye sonra tekrar deneyiniz.',
      };
    }

    patronBildirimiEkle(
      'yeni_siparis',
      'Yeni Toplu Sipariş İhalesi!',
      `#${talepKodu}: ${miktar} ${olcuKurali.birimEtiketi} ${yeniTalep.urun_adi} (${yeniTalep.teslim_tarihi} ${yeniTalep.teslim_saati}) - ${yeniTalep.teslimat_mahalle}`,
      yeniTalep.id,
      { hedefSekme: 'siparisler' }
    );
  }

  yerelTopluTalebiKaydet(yeniTalep);
  if (typeof window !== 'undefined') {
    localStorage.setItem('afyon_son_misafir_telefon', temizTelefon);
    localStorage.setItem('afyon_son_misafir_ad', yeniTalep.musteri_adi);
  }

  return { basarili: true, talep: yeniTalep };
}

export async function topluTalepIptalEt(
  talep: TopluSiparisTalebi
): Promise<{ basarili: boolean; hata?: string }> {
  const doluMiktar = Number(talep.alinan_miktar ?? talep.ustlenilen_miktar ?? 0);
  if (doluMiktar > 0 || talep.durum !== 'acik') {
    return {
      basarili: false,
      hata: 'Mutfaklar pay almaya başladığı için iptal işlemi yönetim destek hattı üzerinden yapılır.',
    };
  }

  const guncel = { ...talep, durum: 'iptal' as const };
  if (canliFirebaseAktifMi()) {
    const ok = await belgeKaydet('toplu_siparis_talepleri', talep.id, { durum: 'iptal' });
    if (!ok) {
      return { basarili: false, hata: 'Talep iptal edilirken sunucu hatası oluştu.' };
    }
  }
  yerelTopluTalebiKaydet(guncel);
  return { basarili: true };
}
