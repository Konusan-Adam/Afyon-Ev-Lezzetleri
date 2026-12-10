import crypto from 'crypto';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore';
import { sunucuFirestoreAl } from './SunucuFirestore';
import { paytrOturumDurumAl } from './PaytrDurumDeposu';
import { phpApiModuAktifMi } from '../veritabani/VeritabaniModu';
import { phpBelgeGetir, phpKoleksiyonSorgulaGetir } from '../veritabani/PhpApiOkumaServisi';

export interface SunucuSepetKalemi {
  id?: string;
  mutfakId?: string;
  ad?: string;
  fiyat?: number;
  adet?: number;
  cokluMenuMu?: boolean;
}

export interface SunucuFiyatDogrulamaSonucu {
  gecerli: boolean;
  dogrulanmisTutarKurus: number;
  hata?: string;
}

const GECERLI_BELGE_ID = /^[a-zA-Z0-9_-]{1,128}$/;

async function sunucuBelgeOku(
  db: ReturnType<typeof sunucuFirestoreAl>,
  koleksiyon: string,
  belgeId: string
): Promise<Record<string, unknown> | null> {
  if (phpApiModuAktifMi()) {
    return phpBelgeGetir<Record<string, unknown>>(koleksiyon, belgeId);
  }
  if (!db) return null;
  try {
    const snap = await getDoc(doc(db, koleksiyon, belgeId));
    return snap.exists() ? (snap.data() as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

async function veritabanindanBirimFiyatBul(
  db: ReturnType<typeof sunucuFirestoreAl>,
  kalem: SunucuSepetKalemi
): Promise<number | null> {
  if (!kalem.id || !GECERLI_BELGE_ID.test(kalem.id)) return null;
  if (!phpApiModuAktifMi() && !db) return null;

  const koleksiyonSirasi = kalem.cokluMenuMu
    ? ['coklu_menuler', 'yemekler', 'sube_stoklari']
    : ['yemekler', 'sube_stoklari', 'coklu_menuler'];

  for (const kolAdi of koleksiyonSirasi) {
    const veri = await sunucuBelgeOku(db, kolAdi, kalem.id);
    if (veri) {
      const fiyat = Number(veri?.fiyat);
      if (Number.isFinite(fiyat) && fiyat > 0) {
        return fiyat;
      }
    }
  }
  return null;
}

export async function sunucuSepetVeFiyatDogrula(girdi: {
  tutar: number;
  sepet?: SunucuSepetKalemi[];
  teslimatTipi?: string;
  teslimatUcreti?: number;
  kuponKodu?: string;
  kuponIndirimTutari?: number;
  musteriTelefon?: string;
}): Promise<SunucuFiyatDogrulamaSonucu> {
  const sepet = Array.isArray(girdi.sepet) ? girdi.sepet : [];
  if (sepet.length === 0 || sepet.length > 50) {
    return { gecerli: false, dogrulanmisTutarKurus: 0, hata: 'Geçerli sepet kalemleri bulunamadı.' };
  }

  const db = phpApiModuAktifMi() ? null : sunucuFirestoreAl();
  let urunToplami = 0;

  for (const kalem of sepet) {
    const adet = Number(kalem.adet);
    const istemciFiyati = Number(kalem.fiyat);
    if (!Number.isInteger(adet) || adet <= 0 || adet > 100) {
      return { gecerli: false, dogrulanmisTutarKurus: 0, hata: 'Geçersiz ürün adedi tespit edildi.' };
    }
    if (!Number.isFinite(istemciFiyati) || istemciFiyati <= 0) {
      return { gecerli: false, dogrulanmisTutarKurus: 0, hata: 'Geçersiz ürün birim fiyatı tespit edildi.' };
    }

    const dbFiyati = await veritabanindanBirimFiyatBul(db, kalem);
    if (dbFiyati !== null && Math.abs(dbFiyati - istemciFiyati) > 0.05) {
      return {
        gecerli: false,
        dogrulanmisTutarKurus: 0,
        hata: `Ürün fiyatı güncel tarife (${dbFiyati} ₺) ile uyuşmuyor.`,
      };
    }

    const kesinBirimFiyat = dbFiyati !== null ? dbFiyati : istemciFiyati;
    urunToplami += kesinBirimFiyat * adet;
  }

  const hamTeslimat = Number(girdi.teslimatUcreti || 0);
  if (!Number.isFinite(hamTeslimat) || hamTeslimat < 0 || hamTeslimat > 1000) {
    return { gecerli: false, dogrulanmisTutarKurus: 0, hata: 'Geçersiz teslimat ücreti.' };
  }
  const teslimatUcreti = girdi.teslimatTipi === 'gel_al' ? 0 : hamTeslimat;

  let kesinIndirim = 0;
  const temizKupon = typeof girdi.kuponKodu === 'string' ? girdi.kuponKodu.trim().toUpperCase() : '';
  const istemciIndirimi = Math.max(0, Number(girdi.kuponIndirimTutari || 0));

  if (istemciIndirimi > 0 && !temizKupon) {
    return { gecerli: false, dogrulanmisTutarKurus: 0, hata: 'Geçersiz kupon indirimi.' };
  }

  if (temizKupon && (phpApiModuAktifMi() || db)) {
    try {
      const k = await sunucuBelgeOku(db, 'genel_ayarlar', 'kupon_ayari');
      if (k) {
        const kAktif = Boolean(k.aktif);
        const kKod = String(k.kod || '').trim().toUpperCase();
        const kMin = Number(k.minSepetTutari || 0);
        const kOran = Number(k.indirimOrani || 0);
        const kMaks = Number(k.maksimumIndirim || 0);
        const kTip = String(k.indirimTipi || 'yuzde');
        const tekKullanimlik = Boolean(k.tekKullanimlikMi);

        if (!kAktif || kKod !== temizKupon || urunToplami < kMin) {
          return { gecerli: false, dogrulanmisTutarKurus: 0, hata: 'Kupon kodu geçerli değil veya alt limit sağlanmadı.' };
        }

        if (tekKullanimlik && girdi.musteriTelefon) {
          const temizTel = String(girdi.musteriTelefon).replace(/\D/g, '').slice(-10);
          if (temizTel.length === 10) {
            const kullanimId = `${temizKupon}_${temizTel}`;
            const kullanimKaydi = await sunucuBelgeOku(db, 'kupon_kullanimlari', kullanimId);
            if (kullanimKaydi) {
              return { gecerli: false, dogrulanmisTutarKurus: 0, hata: 'Bu kupon daha önce kullanılmıştır.' };
            }
          }
        }

        if (kTip === 'yuzde') {
          kesinIndirim = (urunToplami * kOran) / 100;
          if (kMaks > 0) kesinIndirim = Math.min(kesinIndirim, kMaks);
        } else {
          kesinIndirim = Math.min(kOran, urunToplami);
        }
        kesinIndirim = Math.round(kesinIndirim * 100) / 100;
      } else {
        kesinIndirim = Math.min(istemciIndirimi, urunToplami);
      }
    } catch {
      kesinIndirim = Math.min(istemciIndirimi, urunToplami);
    }
  } else {
    kesinIndirim = Math.min(istemciIndirimi, urunToplami);
  }

  const beklenenToplamTl = Math.round(Math.max(1, urunToplami + teslimatUcreti - kesinIndirim) * 100) / 100;
  const gonderilenTutarTl = Math.round(Number(girdi.tutar || 0) * 100) / 100;

  if (Math.abs(beklenenToplamTl - gonderilenTutarTl) > 0.05) {
    return {
      gecerli: false,
      dogrulanmisTutarKurus: 0,
      hata: `Ödeme tutarı (${gonderilenTutarTl} ₺) sepet toplamı (${beklenenToplamTl} ₺) ile eşleşmiyor.`,
    };
  }

  return {
    gecerli: true,
    dogrulanmisTutarKurus: Math.round(beklenenToplamTl * 100),
  };
}

export function adminBearerYetkiliMi(authBasligi?: string): boolean {
  const gizliAnahtar = process.env.ADMIN_ISLEM_ANAHTARI?.trim();
  if (!gizliAnahtar || !authBasligi || !authBasligi.startsWith('Bearer ')) {
    return false;
  }
  const gelen = authBasligi.slice(7).trim();
  const a = Buffer.from(gelen, 'utf8');
  const b = Buffer.from(gizliAnahtar, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function sunucuIadeYetkisiDogrula(girdi: {
  merchantOid: string;
  siparisId?: string;
  musteriId?: string;
  musteriTelefon?: string;
  authBasligi?: string;
}): Promise<{ yetkiliMi: boolean; hata?: string }> {
  if (adminBearerYetkiliMi(girdi.authBasligi)) {
    return { yetkiliMi: true };
  }

  const oturum = await paytrOturumDurumAl(girdi.merchantOid);
  if (!oturum || oturum.durum !== 'odendi') {
    return { yetkiliMi: false, hata: 'Ödemesi onaylanmış oturum bulunamadı.' };
  }

  const phpAktif = phpApiModuAktifMi();
  const db = phpAktif ? null : sunucuFirestoreAl();
  if (!phpAktif && !db) {
    return { yetkiliMi: false, hata: 'İade yetkisi doğrulanamadı.' };
  }

  const adayBelgeler: Array<Record<string, unknown>> = [];

  if (girdi.siparisId && GECERLI_BELGE_ID.test(girdi.siparisId)) {
    const tekVeri = await sunucuBelgeOku(db, 'siparisler', girdi.siparisId);
    if (tekVeri) adayBelgeler.push(tekVeri);
  }

  if (adayBelgeler.length === 0) {
    if (phpAktif) {
      const sonuc = await phpKoleksiyonSorgulaGetir<Record<string, unknown>>(
        'siparisler',
        'paytrOid',
        girdi.merchantOid,
        1
      );
      adayBelgeler.push(...sonuc);
    } else if (db) {
      const q1 = query(collection(db, 'siparisler'), where('paytrOid', '==', girdi.merchantOid), limit(1));
      const snap1 = await getDocs(q1).catch(() => null);
      snap1?.docs.forEach((d) => adayBelgeler.push(d.data() as Record<string, unknown>));
    }
  }

  if (adayBelgeler.length === 0) {
    if (phpAktif) {
      const sonuc = await phpKoleksiyonSorgulaGetir<Record<string, unknown>>(
        'sube_siparisleri',
        'paytr_oid',
        girdi.merchantOid,
        1
      );
      adayBelgeler.push(...sonuc);
    } else if (db) {
      const q2 = query(collection(db, 'sube_siparisleri'), where('paytr_oid', '==', girdi.merchantOid), limit(1));
      const snap2 = await getDocs(q2).catch(() => null);
      snap2?.docs.forEach((d) => adayBelgeler.push(d.data() as Record<string, unknown>));
    }
  }

  const siparis = adayBelgeler[0];
  if (!siparis) {
    return { yetkiliMi: false, hata: 'Bu ödeme koduna bağlı doğrulanmış sipariş kaydı bulunamadı.' };
  }

  const kayitOid = String(siparis.paytrOid || siparis.paytr_oid || '');
  const odemeDurumu = String(siparis.odemeDurumu || siparis.odeme_durumu || '');
  if (kayitOid !== girdi.merchantOid || odemeDurumu !== 'odendi') {
    return { yetkiliMi: false, hata: 'Sipariş ödeme kaydı iade için uygun değil.' };
  }

  const iptalEdilebilirDurumlar = new Set([
    'beklemede',
    'onay_bekliyor',
    'yeni',
    'hazirlaniyor',
    'iptal',
  ]);
  const durum = String(siparis.durum || '').toLowerCase();
  if (!iptalEdilebilirDurumlar.has(durum)) {
    return { yetkiliMi: false, hata: 'Bu aşamadaki sipariş için iade yetkisi bulunmuyor.' };
  }

  const talepEdenId = String(girdi.musteriId || '').trim();
  const talepEdenTel = String(girdi.musteriTelefon || '').replace(/\D/g, '').slice(-10);
  const siparisMusteriId = String(siparis.musteri_id || '').trim();
  const siparisMusteriTel = String(siparis.musteri_telefon || '').replace(/\D/g, '').slice(-10);

  const sahipEslesiyor =
    (talepEdenId && siparisMusteriId && talepEdenId === siparisMusteriId) ||
    (talepEdenTel.length === 10 && siparisMusteriTel.length === 10 && talepEdenTel === siparisMusteriTel);

  if (!sahipEslesiyor) {
    return { yetkiliMi: false, hata: 'Bu sipariş için iade başlatma yetkiniz bulunmuyor.' };
  }

  return { yetkiliMi: true };
}
