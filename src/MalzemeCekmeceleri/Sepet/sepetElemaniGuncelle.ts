import {
  belgeSil,
  belgeKaydet,
  koleksiyonSorgulaGetir,
} from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { SepetElemani } from '@/src/veritabani/VeriTipleri';

export async function veritabanindaSepetAdetiGuncelle(
  sepetId: string,
  yeniAdet: number
): Promise<boolean> {
  await belgeKaydet('sepet_elemanlari', sepetId, { adet: yeniAdet });
  return true;
}

export async function veritabanindanSepetElemaniniSil(sepetId: string): Promise<boolean> {
  await belgeSil('sepet_elemanlari', sepetId);
  return true;
}

export async function veritabanindanMutfakSepetiniTemizle(
  musteriId: string,
  mutfakId: string
): Promise<boolean> {
  const musteriElemanlari = await koleksiyonSorgulaGetir<SepetElemani & { id: string }>(
    'sepet_elemanlari',
    'musteri_id',
    musteriId,
    100
  );
  const silinecekler = musteriElemanlari.filter((e) => e.mutfak_id === mutfakId);

  for (const eleman of silinecekler) {
    if (eleman.id) {
      await belgeSil('sepet_elemanlari', eleman.id);
    }
  }

  return true;
}
