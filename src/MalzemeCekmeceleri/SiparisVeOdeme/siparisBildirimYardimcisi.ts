import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeGetir, koleksiyonGetir } from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { anlikOrtakKoleksiyonVerisiAl } from '@/src/veritabani/OrtakKoleksiyonAboneligi';
import { patronBildirimiEkle } from '@/src/MalzemeCekmeceleri/PatronBildirimServisi';

export interface SiparisBildirimVerisi {
  siparisId: string;
  siparisKodu: string;
  toplamTutar: number;
  musteriAdi: string;
  mutfakId: string;
  subeSiparisiMi: boolean;
  subeAdi?: string;
  mutfakAdi?: string;
  teslimatTipi?: 'gel_al' | 'teslimat';
}

interface MutfakOzetBelgesi {
  id?: string;
  kimlik?: string;
  isletme_adi?: string;
  ad?: string;
}

export async function mutfakAdiniCoz(mutfakId: string): Promise<string> {
  if (!canliFirebaseAktifMi() || !mutfakId) return 'Afyon Yöresel Mutfak';
  const onbellek = anlikOrtakKoleksiyonVerisiAl<MutfakOzetBelgesi>('mutfaklar');
  const onbellekEslesen = onbellek?.find((m) => m.id === mutfakId || m.kimlik === mutfakId);
  if (onbellekEslesen) {
    return onbellekEslesen.isletme_adi || onbellekEslesen.ad || 'Afyon Yöresel Mutfak';
  }
  try {
    const mutfak = await belgeGetir<MutfakOzetBelgesi>('mutfaklar', mutfakId);
    if (mutfak) {
      return mutfak.isletme_adi || mutfak.ad || 'Afyon Yöresel Mutfak';
    }
    const tumMutfaklar = await koleksiyonGetir<MutfakOzetBelgesi>('mutfaklar', 300);
    const eslesen = (tumMutfaklar || []).find((m) => m.id === mutfakId || m.kimlik === mutfakId);
    return eslesen?.isletme_adi || eslesen?.ad || 'Afyon Yöresel Mutfak';
  } catch {
    return 'Afyon Yöresel Mutfak';
  }
}

export async function siparisPatronBildirimiGonder(
  veri: SiparisBildirimVerisi
): Promise<void> {
  if (veri.subeSiparisiMi || veri.mutfakId.startsWith('sube-')) {
    const birimAdi = veri.subeAdi || 'Afyon Ev Lezzetleri Şubesi';
    patronBildirimiEkle(
      'yeni_siparis',
      '🛍️ Yeni Şube Siparişi: #' + veri.siparisKodu,
      `${birimAdi} için #${veri.siparisKodu} nolu ${veri.toplamTutar} ₺ şube siparişi alındı. Müşteri: ${veri.musteriAdi}`,
      veri.siparisId,
      { sessizMi: true, hedefSekme: 'sube_siparisleri', subeId: veri.mutfakId }
    );
    return;
  }

  const mutfakAdi = veri.mutfakAdi || (await mutfakAdiniCoz(veri.mutfakId));
  patronBildirimiEkle(
    'yeni_siparis',
    'Yeni Mutfak Siparişi! 🍲',
    `#${veri.siparisKodu} nolu ${veri.toplamTutar} ₺ tutarındaki sipariş ${mutfakAdi} mutfağına iletildi. Müşteri: ${veri.musteriAdi}`,
    veri.siparisId,
    { sessizMi: true, hedefSekme: 'siparisler' }
  );
}
