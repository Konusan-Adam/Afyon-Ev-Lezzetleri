import { doc, setDoc, getDoc } from 'firebase/firestore';
import type { PaytrOturumKaydi } from './PaytrDurumDeposu';
import { sunucuFirestoreAl } from './SunucuFirestore';
import { koleksiyonIcinPhpApiKullan } from '../veritabani/VeritabaniModu';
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

  if (koleksiyonIcinPhpApiKullan(KOLEKSIYON_ADI)) {
    return phpBelgeKaydet(KOLEKSIYON_ADI, kayit.merchantOid, temizKayit);
  }

  const db = sunucuFirestoreAl();
  if (!db) return false;
  try {
    await setDoc(doc(db, KOLEKSIYON_ADI, kayit.merchantOid), temizKayit, { merge: true });
    return true;
  } catch (hata) {
    console.warn('[PayTR Firestore Kayıt Uyarısı]:', hata);
    return false;
  }
}

export async function paytrFirestoreGetir(merchantOid: string): Promise<PaytrOturumKaydi | null> {
  if (koleksiyonIcinPhpApiKullan(KOLEKSIYON_ADI)) {
    return phpBelgeGetir<PaytrOturumKaydi>(KOLEKSIYON_ADI, merchantOid);
  }

  const db = sunucuFirestoreAl();
  if (!db) return null;
  try {
    const snap = await getDoc(doc(db, KOLEKSIYON_ADI, merchantOid));
    if (!snap.exists()) return null;
    return snap.data() as PaytrOturumKaydi;
  } catch (hata) {
    console.warn('[PayTR Firestore Okuma Uyarısı]:', hata);
    return null;
  }
}
