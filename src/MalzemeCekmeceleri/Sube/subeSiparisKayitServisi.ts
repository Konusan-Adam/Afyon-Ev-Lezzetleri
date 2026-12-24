import { belgeGetir, koleksiyonGetir } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { phpSubeStokDus, phpSubeStokIade, type StokDusumKalemi } from '@/src/veritabani/PhpApiYazmaServisi';
import { anlikOrtakKoleksiyonVerisiAl } from '@/src/veritabani/OrtakKoleksiyonAboneligi';
import { GelAlSubesi } from '@/src/veritabani/VeriTipleri';
import { SubeSiparisi, SubeUrunu } from '@/src/veritabani/SubeTipleri';
import { TestSiparisElemani } from '@/src/veritabani/CanliVeriYardimcisi';
import { subeSiparisiOlustur } from './subeSiparisServisi';
import { isimMaskele, telefonMaskele, mahalleAyikla } from '@/src/MalzemeCekmeceleri/GuvenlikZirhi/MetinMaskeleyici';
import { epostaNormalizeEt } from '@/src/MalzemeCekmeceleri/Dogrulama/epostaDogrulayici';

export interface SubeSiparisKayitVerisi {
  siparisId: string;
  siparisKodu: string;
  subeId: string;
  subeAdi?: string;
  musteriId: string;
  musteriAdi: string;
  musteriTelefon: string;
  musteriEposta?: string;
  teslimatTipi: 'gel_al' | 'teslimat';
  teslimatAdresiMetni?: string;
  teslimatMahalle?: string;
  adresNotu?: string;
  toplamTutar: number;
  teslimatUcreti?: number;
  kuryePayi?: number;
  urunTutari?: number;
  komisyonOrani?: number;
  komisyonTutari?: number;
  platformBedeli?: number;
  netHakedis?: number;
  odemeYontemi: string;
  odemeDurumu: 'odendi' | 'bekliyor' | 'kapida';
  paytrOid?: string;
  pinKodu: string;
  olusturmaTarihi: string;
  elemanlar: TestSiparisElemani[];
}

export function stokKalemleriniCoz(elemanlar: TestSiparisElemani[]): StokDusumKalemi[] {
  const talepHaritasi = new Map<string, number>();
  for (const eleman of elemanlar) {
    const urunId = eleman.yemek_id || eleman.id;
    if (!urunId) continue;
    talepHaritasi.set(urunId, (talepHaritasi.get(urunId) || 0) + Math.max(1, Number(eleman.adet) || 1));
  }
  return Array.from(talepHaritasi.entries()).map(([urunId, adet]) => ({
    urunId,
    adet,
  }));
}

export async function subeSiparisiMiBelirle(
  mutfakId: string,
  elemanlar: TestSiparisElemani[]
): Promise<boolean> {
  if (mutfakId.startsWith('sube')) return true;
  const onbellekSubeler = anlikOrtakKoleksiyonVerisiAl<GelAlSubesi>('gel_al_subeleri');
  if (onbellekSubeler?.some((s) => s.id === mutfakId || s.kimlik === mutfakId)) return true;

  const sube = await belgeGetir<GelAlSubesi>('gel_al_subeleri', mutfakId);
  if (sube) return true;

  const onbellekStoklar = anlikOrtakKoleksiyonVerisiAl<SubeUrunu>('sube_stoklari');
  for (const el of elemanlar) {
    const urunId = el.yemek_id || el.id;
    if (urunId) {
      if (onbellekStoklar?.some((u) => u.id === urunId)) return true;
      const stokUrun = await belgeGetir<SubeUrunu>('sube_stoklari', urunId);
      if (stokUrun) return true;
    }
  }
  return false;
}

export async function subeAdiniCoz(subeId: string, verilenAd?: string): Promise<string> {
  if (verilenAd && verilenAd.trim()) return verilenAd.trim();
  const onbellekSubeler = anlikOrtakKoleksiyonVerisiAl<GelAlSubesi>('gel_al_subeleri');
  const onbellekEslesen = onbellekSubeler?.find((s) => s.id === subeId || s.kimlik === subeId);
  const onbellekAd = onbellekEslesen?.ad || (onbellekEslesen as any)?.sube_adi || (onbellekEslesen as any)?.isim;
  if (onbellekAd && String(onbellekAd).trim()) return String(onbellekAd).trim();

  const dogrudan = await belgeGetir<GelAlSubesi>('gel_al_subeleri', subeId);
  if (dogrudan) {
    const ad = dogrudan.ad || (dogrudan as any).sube_adi || (dogrudan as any).isim;
    if (ad && String(ad).trim()) return String(ad).trim();
  }
  const tumSubeler = await koleksiyonGetir<GelAlSubesi>('gel_al_subeleri', 100);
  const eslesen = (tumSubeler || []).find((s) => s.id === subeId || s.kimlik === subeId);
  const cozulmus = eslesen?.ad || (eslesen as any)?.sube_adi || (eslesen as any)?.isim;
  return cozulmus && String(cozulmus).trim() ? String(cozulmus).trim() : 'Afyon Ev Lezzetleri Şubesi';
}

export async function subeStoklariniAtomikDus(elemanlar: TestSiparisElemani[]): Promise<void> {
  const kalemler = stokKalemleriniCoz(elemanlar);
  if (kalemler.length === 0) return;
  await phpSubeStokDus(kalemler);
}

export async function subeStoklariniGeriYukle(elemanlar: TestSiparisElemani[]): Promise<void> {
  const kalemler = stokKalemleriniCoz(elemanlar);
  if (kalemler.length === 0) return;
  await phpSubeStokIade(kalemler);
}

export async function subeSiparisiVeStokIsle(
  veri: SubeSiparisKayitVerisi,
  stokDusumuAtla: boolean = false
): Promise<string> {
  const gercekSubeAdi = await subeAdiniCoz(veri.subeId, veri.subeAdi);

  const teslimatUcreti = veri.teslimatTipi === 'gel_al' ? 0 : Math.max(0, Number(veri.teslimatUcreti) || 0);
  const kuryePayi = veri.teslimatTipi === 'gel_al' ? 0 : Math.max(0, Number(veri.kuryePayi ?? teslimatUcreti) || 0);
  const urunTutari =
    veri.urunTutari !== undefined
      ? veri.urunTutari
      : Math.max(0, Math.round((veri.toplamTutar - teslimatUcreti) * 100) / 100);

  const subeSiparisKaydi: SubeSiparisi = {
    id: veri.siparisId,
    siparis_kodu: veri.siparisKodu,
    sube_id: veri.subeId,
    sube_adi: gercekSubeAdi,
    musteri_id: veri.musteriId,
    musteri_adi: veri.musteriAdi || 'Müşteri',
    musteri_telefon: veri.musteriTelefon || '',
    musteri_eposta: epostaNormalizeEt(veri.musteriEposta || ''),
    musteri_adi_maskeli: isimMaskele(veri.musteriAdi || 'Müşteri'),
    musteri_telefon_maskeli: telefonMaskele(veri.musteriTelefon || ''),
    teslimat_tipi: veri.teslimatTipi,
    teslimat_adresi_metni: veri.teslimatAdresiMetni || '',
    teslimat_mahalle: mahalleAyikla(veri.teslimatAdresiMetni, veri.teslimatMahalle, veri.teslimatTipi),
    adres_notu: veri.adresNotu || '',
    durum: 'hazirlaniyor',
    toplam_tutar: veri.toplamTutar,
    teslimat_ucreti: teslimatUcreti,
    kurye_payi: kuryePayi,
    urun_tutari: urunTutari,
    komisyon_orani: veri.komisyonOrani ?? 0,
    komisyon_tutari: veri.komisyonTutari ?? 0,
    platform_bedeli: veri.platformBedeli ?? 0,
    net_hakedis: veri.netHakedis ?? 0,
    odeme_yontemi: veri.odemeYontemi,
    odeme_durumu: veri.odemeDurumu,
    paytr_oid: veri.paytrOid || '',
    pin_kodu: veri.pinKodu,
    olusturma_tarihi: veri.olusturmaTarihi,
    urunler: veri.elemanlar.map((e) => ({
      urun_id: e.yemek_id || e.id || 'urun',
      ad: e.yemek_baslik || e.baslik || 'Ürün',
      adet: e.adet,
      fiyat: e.birim_fiyat || e.fiyat || 0,
    })),
  };

  const kalemler = !stokDusumuAtla ? stokKalemleriniCoz(veri.elemanlar) : undefined;
  const subeKayitBasarili = await subeSiparisiOlustur(subeSiparisKaydi, kalemler);
  if (!subeKayitBasarili) {
    throw new Error('Şube siparişi veritabanına kaydedilemedi.');
  }

  return gercekSubeAdi;
}
