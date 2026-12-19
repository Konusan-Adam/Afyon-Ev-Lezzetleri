import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { belgeKaydet } from '@/src/veritabani/FirebaseKoleksiyonServisi';

export type PatronBildirimTuru =
  | 'yeni_musteri'
  | 'yeni_mutfak'
  | 'yeni_kurye'
  | 'yeni_yemek'
  | 'iade_talebi'
  | 'hakedis_talebi'
  | 'yeni_siparis'
  | 'eksik_belge'
  | 'belge_ekle'
  | 'siparis_durumu'
  | 'kacirilan_siparis'
  | 'genel';

export interface PatronBildirimi {
  id: string;
  tur: PatronBildirimTuru;
  baslik: string;
  detay: string;
  mesaj?: string;
  tarihSaat: string;
  okundu_mu: boolean;
  ilgiliKimlik?: string;
  hedefSekme?: 'sube_siparisleri' | 'siparisler';
  subeId?: string;
}

export interface BildirimEklemeSecenekleri {
  sessizMi?: boolean;
  hedefSekme?: 'sube_siparisleri' | 'siparisler';
  subeId?: string;
}

/**
 * Müşteri aksiyonlarında (kayıt, yeni sipariş, iptal) yönetim paneline Firestore üzerinden bildirim iletir.
 */
export const patronBildirimiEkle = (
  tur: PatronBildirimTuru,
  baslik: string,
  detay: string,
  ilgiliKimlik?: string,
  secenekler?: BildirimEklemeSecenekleri
): PatronBildirimi => {
  const yeniBildirim: PatronBildirimi = {
    id: 'bildirim_' + Date.now().toString() + '_' + Math.random().toString(36).substring(2, 6),
    tur,
    baslik,
    detay,
    mesaj: detay,
    tarihSaat: new Date().toLocaleString('tr-TR'),
    okundu_mu: false,
    ilgiliKimlik,
    ...(secenekler?.hedefSekme ? { hedefSekme: secenekler.hedefSekme } : {}),
    ...(secenekler?.subeId ? { subeId: secenekler.subeId } : {}),
  };

  if (canliFirebaseAktifMi()) {
    belgeKaydet('patron_bildirimleri', yeniBildirim.id, yeniBildirim).catch((err) => {
      console.warn('Firebase patron bildirim kayıt uyarısı:', err);
    });
  }

  return yeniBildirim;
};
