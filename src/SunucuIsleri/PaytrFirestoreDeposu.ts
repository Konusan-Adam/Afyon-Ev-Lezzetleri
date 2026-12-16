import type { PaytrOturumKaydi } from './PaytrDurumDeposu';
import { phpBelgeKaydet } from '../veritabani/PhpApiYazmaServisi';
import { phpBelgeGetir } from '../veritabani/PhpApiOkumaServisi';

const KOLEKSIYON_ADI = 'paytr_oturumlari';

export async function paytrFirestoreKaydet(kayit: PaytrOturumKaydi): Promise<boolean> {
  const temizKayit: Record<string, unknown> = {
    merchantOid: kayit.merchantOid,
    durum: kayit.durum,
    tutarKurus: kayit.tutarKurus,
    demoMod: kayit.demoMod,
    guncellemeZamani: kayit.guncellemeZamani,
  };
  if (kayit.hataMesaji) {
    temizKayit.hataMesaji = kayit.hataMesaji;
  }
  if (kayit.iadeDurumu) {
    temizKayit.iadeDurumu = kayit.iadeDurumu;
    temizKayit.iadeTutariKurus = kayit.iadeTutariKurus || 0;
    temizKayit.iadeReferans = kayit.iadeReferans || '';
    temizKayit.iadeMesaji = kayit.iadeMesaji || '';
  }

  return phpBelgeKaydet(KOLEKSIYON_ADI, kayit.merchantOid, temizKayit);
}

export async function paytrFirestoreGetir(merchantOid: string): Promise<PaytrOturumKaydi | null> {
  return phpBelgeGetir<PaytrOturumKaydi>(KOLEKSIYON_ADI, merchantOid);
}
