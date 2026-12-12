import { doc, runTransaction } from 'firebase/firestore';
import { firebaseVeritabani } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeGetir, koleksiyonGetir } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { koleksiyonIcinPhpApiKullan } from '@/src/veritabani/VeritabaniModu';
import { phpSubeStokDus, phpSubeStokIade } from '@/src/veritabani/PhpApiYazmaServisi';
import { anlikOrtakKoleksiyonVerisiAl } from '@/src/veritabani/OrtakKoleksiyonAboneligi';
import { firestoreHatasiniYonet, IslemTipi } from '@/src/veritabani/FirebaseHataYoneticisi';
import { GelAlSubesi } from '@/src/veritabani/VeriTipleri';
import { SubeSiparisi, SubeUrunu } from '@/src/veritabani/SubeTipleri';
import { TestSiparisElemani } from '@/src/veritabani/CanliVeriYardimcisi';
import { subeSiparisiOlustur } from './subeSiparisServisi';
import { isimMaskele, telefonMaskele, mahalleAyikla } from '@/src/MalzemeCekmeceleri/GuvenlikZirhi/MetinMaskeleyici';

export interface SubeSiparisKayitVerisi {
  siparisId: string;
  siparisKodu: string;
  subeId: string;
  subeAdi?: string;
  musteriId: string;
  musteriAdi: string;
  musteriTelefon: string;
  teslimatTipi: 'gel_al' | 'teslimat';
  teslimatAdresiMetni?: string;
  teslimatMahalle?: string;
  adresNotu?: string;
  toplamTutar: number;
  teslimatUcreti?: number;
  urunTutari?: number;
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
  const talepHaritasi = new Map<string, number>();
  for (const eleman of elemanlar) {
    const urunId = eleman.yemek_id || eleman.id;
    if (!urunId) continue;
    talepHaritasi.set(urunId, (talepHaritasi.get(urunId) || 0) + Math.max(1, Number(eleman.adet) || 1));
  }
  if (talepHaritasi.size === 0) return;

  if (koleksiyonIcinPhpApiKullan('sube_stoklari')) {
    const kalemler = Array.from(talepHaritasi.entries()).map(([urunId, adet]) => ({
      urunId,
      adet,
    }));
    await phpSubeStokDus(kalemler);
    return;
  }

  try {
    await runTransaction(firebaseVeritabani, async (islem) => {
      const guncellenecekler: { ref: ReturnType<typeof doc>; yeniStok: number; yeniSatilan: number }[] = [];

      for (const [urunId, istenenAdet] of talepHaritasi.entries()) {
        const urunRef = doc(firebaseVeritabani, 'sube_stoklari', urunId);
        const snap = await islem.get(urunRef);
        if (!snap.exists()) continue;

        const veri = snap.data() as SubeUrunu;
        const mevcutStok = Math.max(0, Number(veri.stok_adedi || 0));
        if (mevcutStok < istenenAdet) {
          throw new Error(
            mevcutStok <= 0
              ? `"${veri.ad || 'Şube ürünü'}" tezgahta tükendi.`
              : `"${veri.ad || 'Şube ürünü'}" için tezgahta sadece ${mevcutStok} adet kaldı (İstenen: ${istenenAdet} adet).`
          );
        }

        const yeniStok = mevcutStok - istenenAdet;
        const yeniSatilan = Math.max(0, Number(veri.satilan_adet || 0)) + istenenAdet;
        guncellenecekler.push({ ref: urunRef, yeniStok, yeniSatilan });
      }

      for (const g of guncellenecekler) {
        islem.update(g.ref, {
          stok_adedi: g.yeniStok,
          satilan_adet: g.yeniSatilan,
        });
      }
    });
  } catch (hata) {
    const mesaj = hata instanceof Error ? hata.message : String(hata);
    if (mesaj.includes('permission') || mesaj.includes('insufficient')) {
      firestoreHatasiniYonet(hata, IslemTipi.WRITE, 'sube_stoklari');
    }
    throw hata;
  }
}

export async function subeStoklariniGeriYukle(elemanlar: TestSiparisElemani[]): Promise<void> {
  const iadeHaritasi = new Map<string, number>();
  for (const eleman of elemanlar) {
    const urunId = eleman.yemek_id || eleman.id;
    if (!urunId) continue;
    iadeHaritasi.set(urunId, (iadeHaritasi.get(urunId) || 0) + Math.max(1, Number(eleman.adet) || 1));
  }
  if (iadeHaritasi.size === 0) return;

  if (koleksiyonIcinPhpApiKullan('sube_stoklari')) {
    const kalemler = Array.from(iadeHaritasi.entries()).map(([urunId, adet]) => ({
      urunId,
      adet,
    }));
    await phpSubeStokIade(kalemler);
    return;
  }

  try {
    await runTransaction(firebaseVeritabani, async (islem) => {
      const guncellenecekler: { ref: ReturnType<typeof doc>; yeniStok: number; yeniSatilan: number }[] = [];
      for (const [urunId, iadeAdet] of iadeHaritasi.entries()) {
        const urunRef = doc(firebaseVeritabani, 'sube_stoklari', urunId);
        const snap = await islem.get(urunRef);
        if (!snap.exists()) continue;

        const veri = snap.data() as SubeUrunu;
        const yeniStok = Math.max(0, Number(veri.stok_adedi || 0)) + iadeAdet;
        const yeniSatilan = Math.max(0, Number(veri.satilan_adet || 0) - iadeAdet);
        guncellenecekler.push({ ref: urunRef, yeniStok, yeniSatilan });
      }

      for (const g of guncellenecekler) {
        islem.update(g.ref, {
          stok_adedi: g.yeniStok,
          satilan_adet: g.yeniSatilan,
        });
      }
    });
  } catch (hata) {
    console.warn('Şube stok geri yükleme uyarısı:', hata);
  }
}

export async function subeSiparisiVeStokIsle(
  veri: SubeSiparisKayitVerisi,
  stokDusumuAtla: boolean = false
): Promise<string> {
  const gercekSubeAdi = await subeAdiniCoz(veri.subeId, veri.subeAdi);

  const teslimatUcreti = Math.max(0, Number(veri.teslimatUcreti) || 0);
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
    musteri_adi_maskeli: isimMaskele(veri.musteriAdi || 'Müşteri'),
    musteri_telefon_maskeli: telefonMaskele(veri.musteriTelefon || ''),
    teslimat_tipi: veri.teslimatTipi,
    teslimat_adresi_metni: veri.teslimatAdresiMetni || '',
    teslimat_mahalle: mahalleAyikla(veri.teslimatAdresiMetni, veri.teslimatMahalle, veri.teslimatTipi),
    adres_notu: veri.adresNotu || '',
    durum: 'hazirlaniyor',
    toplam_tutar: veri.toplamTutar,
    teslimat_ucreti: teslimatUcreti,
    urun_tutari: urunTutari,
    komisyon_tutari: veri.komisyonTutari ?? 0,
    platform_bedeli: veri.platformBedeli ?? 0,
    net_hakedis: veri.netHakedis ?? urunTutari,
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

  if (!stokDusumuAtla) {
    await subeStoklariniAtomikDus(veri.elemanlar);
  }

  const subeKayitBasarili = await subeSiparisiOlustur(subeSiparisKaydi);
  if (!subeKayitBasarili) {
    if (!stokDusumuAtla) {
      await subeStoklariniGeriYukle(veri.elemanlar);
    }
    throw new Error('Şube siparişi veritabanına kaydedilemedi.');
  }

  return gercekSubeAdi;
}
