import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeKaydet } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { patronBildirimiEkle } from '@/src/MalzemeCekmeceleri/PatronBildirimServisi';
import { MutfakSepetGrubu } from '@/src/OrtakHavuz';
import {
  isimMaskele,
  mahalleAyikla,
  telefonMaskele,
} from '@/src/MalzemeCekmeceleri/GuvenlikZirhi/MetinMaskeleyici';

export interface KacirilanSiparisGirdisi {
  gruplar: MutfakSepetGrubu[];
  musteriId: string;
  musteriAdi: string;
  musteriTelefon: string;
  teslimatTipi: 'gel_al' | 'teslimat';
  mahalle?: string;
  odemeYontemi: string;
  kuponIndirimTutari?: number;
  uyariMetni: string;
}

export async function kacirilanSiparisBildirVeKaydet(
  girdi: KacirilanSiparisGirdisi
): Promise<void> {
  if (!girdi.gruplar || girdi.gruplar.length === 0) return;

  let kalanIndirim = Math.max(0, Number(girdi.kuponIndirimTutari) || 0);
  const musteriAdi = (girdi.musteriAdi || 'Misafir Müşteri').trim().slice(0, 100);
  const musteriTelefon = (girdi.musteriTelefon || '').trim().slice(0, 30);
  const musteriAdiMaskeli = isimMaskele(musteriAdi);
  const musteriTelefonMaskeli = telefonMaskele(musteriTelefon);
  const mahalle = mahalleAyikla(undefined, girdi.mahalle, girdi.teslimatTipi);

  for (const grup of girdi.gruplar) {
    const teslimatUcreti = girdi.teslimatTipi === 'gel_al' ? 0 : grup.teslimatUcreti;
    const tabanTutar = grup.araToplam + teslimatUcreti;
    const grupIndirimi = Math.min(kalanIndirim, tabanTutar);
    kalanIndirim -= grupIndirimi;
    const toplamTutar = Math.max(0, Math.round((tabanTutar - grupIndirimi) * 100) / 100);

    const subeMi = grup.mutfakId.startsWith('sube') || grup.mutfak?.tip === 'sube';
    const mutfakAdi = (grup.mutfak?.ad || (subeMi ? 'Afyon Ev Lezzetleri Şubesi' : 'Ev Mutfağı')).slice(0, 150);
    const kayitId = `kacirilan_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    const urunler = grup.elemanlar.slice(0, 50).map((e: any) => ({
      yemek_id: String(e.yemek_id || e.yemek?.id || e.id || 'yemek').slice(0, 64),
      baslik: String(e.yemek?.baslik || e.coklu_menu_baslik || e.baslik || 'Ürün').slice(0, 150),
      adet: Math.max(1, Number(e.adet) || 1),
      fiyat: Math.max(0, Number(e.birim_fiyat || e.fiyat) || 0),
    }));

    const urunOzeti = urunler.map((u) => `${u.adet}x ${u.baslik}`).join(', ').slice(0, 220);

    if (canliFirebaseAktifMi()) {
      belgeKaydet('kacirilan_siparisler', kayitId, {
        id: kayitId,
        mutfak_id: String(grup.mutfakId).slice(0, 64),
        mutfak_adi: mutfakAdi,
        sube_mi: subeMi,
        musteri_id: String(girdi.musteriId || 'misafir').slice(0, 64),
        musteri_adi: musteriAdi,
        musteri_telefon: musteriTelefon,
        musteri_adi_maskeli: musteriAdiMaskeli,
        musteri_telefon_maskeli: musteriTelefonMaskeli,
        teslimat_tipi: girdi.teslimatTipi,
        teslimat_mahalle: mahalle.slice(0, 100),
        odeme_yontemi: String(girdi.odemeYontemi || 'kapida_nakit').slice(0, 50),
        toplam_tutar: toplamTutar,
        urunler,
        uyari_metni: String(girdi.uyariMetni || '').slice(0, 500),
        durum: 'yeni',
        olusturma_tarihi: new Date().toISOString(),
      }).catch((err) => {
        console.warn('Kaçırılan sipariş kayıt uyarısı:', err);
      });
    }

    patronBildirimiEkle(
      'kacirilan_siparis',
      subeMi ? '🚨 Kaçırılan Şube Siparişi Girişimi!' : '🚨 Kaçırılan Sipariş Girişimi!',
      `${mutfakAdi} (${mahalle}) için ${toplamTutar} ₺ (${urunOzeti}) tutarındaki sipariş girişimi test uyarısına takıldı. Müşteri: ${musteriAdi} (${musteriTelefonMaskeli})`,
      kayitId,
      {
        hedefSekme: subeMi ? 'sube_siparisleri' : 'siparisler',
        ...(subeMi ? { subeId: grup.mutfakId } : {}),
      }
    );
  }
}
