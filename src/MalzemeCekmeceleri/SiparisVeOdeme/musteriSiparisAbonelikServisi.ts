import { TEST_SIPARISLERI, TestSiparis } from '@/src/veritabani/CanliVeriYardimcisi';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import {
  koleksiyonBelgeIdleriyleDinle,
  koleksiyonBelgeIdleriyleGetir,
  koleksiyonCokluFiltreliDinle,
  koleksiyonCokluSorgulaGetir,
  koleksiyonSorgulaGetir,
  koleksiyonuFiltreliDinle,
} from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { SubeSiparisi } from '@/src/veritabani/SubeTipleri';
import { subeSiparisleriniHaritayaBirlestir } from '@/src/MalzemeCekmeceleri/Sube/subeSiparisSenkronYardimcisi';
import { firestoreSiparisiniDonustur, musteriSiparisleriniSuz } from './siparisFiltreVeDonusturucu';
import { yerelSiparisleriGetir, yerelSiparisSenkronizeEt } from './yerelSiparisDeposu';

export type SiparisDinleyici = (siparisler: TestSiparis[], yukleniyor: boolean) => void;

interface SiparisKanalDurumu {
  musteriId?: string;
  musteriTelefon?: string;
  siparisler: TestSiparis[];
  yukleniyor: boolean;
  aboneler: Set<SiparisDinleyici>;
  abonelikler: Array<() => void>;
  genelKaynakHaritasi: Map<string, any[]>;
  subeKaynakHaritasi: Map<string, SubeSiparisi[]>;
  sonYerelAnahtar: string;
  kapatmaZamanlayicisi: ReturnType<typeof setTimeout> | null;
  olayDinleyicisi?: () => void;
}

const kanallar = new Map<string, SiparisKanalDurumu>();

function telefonVaryantlariUret(musteriTelefon?: string): string[] {
  const temizTel = musteriTelefon ? musteriTelefon.replace(/\D/g, '').slice(-10) : '';
  if (temizTel.length !== 10) return [];
  return Array.from(new Set([temizTel, `0${temizTel}`, musteriTelefon?.trim() || ''].filter(Boolean)));
}

function kanalAnahtariOlustur(musteriId?: string, musteriTelefon?: string): string {
  const temizTel = musteriTelefon ? musteriTelefon.replace(/\D/g, '').slice(-10) : '';
  return `${musteriId || ''}|${temizTel}`;
}

function yerelSiparisIdleriniAl(): string[] {
  return Array.from(new Set(yerelSiparisleriGetir().slice(0, 10).map((s) => s.id).filter(Boolean)));
}

function yedekListeyiUret(musteriId?: string, musteriTelefon?: string): TestSiparis[] {
  const tekil = new Map<string, TestSiparis>();
  const ekle = (s: TestSiparis) => {
    const kod = s.siparis_kodu || s.siparisKodu || s.id;
    if (kod && !tekil.has(kod)) tekil.set(kod, s);
  };
  TEST_SIPARISLERI.forEach(ekle);
  yerelSiparisleriGetir().forEach(ekle);
  const siralanmis = Array.from(tekil.values()).sort((a, b) => (b.id > a.id ? 1 : -1));
  return musteriSiparisleriniSuz(siralanmis, musteriId, musteriTelefon);
}

function kanaliBirlestirVeYayinla(kanal: SiparisKanalDurumu, canliGenel: any[], canliSube: SubeSiparisi[]) {
  const birlesikHam = subeSiparisleriniHaritayaBirlestir(canliGenel, canliSube);
  const donusturulmus = birlesikHam.map(firestoreSiparisiniDonustur);
  yerelSiparisSenkronizeEt(donusturulmus);

  const tekilHarita = new Map<string, TestSiparis>();
  donusturulmus.forEach((s) => tekilHarita.set(s.siparis_kodu || s.siparisKodu || s.id, s));

  yerelSiparisleriGetir().forEach((s) => {
    const kod = s.siparis_kodu || s.siparisKodu || s.id;
    if (kod && tekilHarita.has(kod)) {
      const canli = tekilHarita.get(kod)!;
      tekilHarita.set(kod, {
        ...s,
        ...canli,
        pinKodu: canli.pinKodu || s.pinKodu,
        pin_kodu: canli.pin_kodu || s.pin_kodu,
        teslimat_kodu: canli.teslimat_kodu || s.teslimat_kodu,
        elemanlar: canli.elemanlar?.length > 0 ? canli.elemanlar : s.elemanlar,
      });
    }
  });

  const birlesik = Array.from(tekilHarita.values()).sort((a, b) => (b.id > a.id ? 1 : -1));
  kanal.siparisler = musteriSiparisleriniSuz(birlesik, kanal.musteriId, kanal.musteriTelefon);
  kanal.yukleniyor = false;
  kanal.aboneler.forEach((cb) => cb(kanal.siparisler, false));
}

function haritadanYayinla(kanal: SiparisKanalDurumu) {
  const genelHarita = new Map<string, any>();
  kanal.genelKaynakHaritasi.forEach((liste) =>
    liste.forEach((s) => {
      if (s?.id) genelHarita.set(s.id, s);
    })
  );
  const subeHarita = new Map<string, SubeSiparisi>();
  kanal.subeKaynakHaritasi.forEach((liste) =>
    liste.forEach((s) => {
      if (s?.id) subeHarita.set(s.id, s);
    })
  );
  kanaliBirlestirVeYayinla(kanal, Array.from(genelHarita.values()), Array.from(subeHarita.values()));
}

function abonelikleriKur(kanal: SiparisKanalDurumu) {
  kanal.abonelikler.forEach((kapat) => kapat());
  kanal.abonelikler.length = 0;
  kanal.genelKaynakHaritasi.clear();
  kanal.subeKaynakHaritasi.clear();

  const yerelIds = yerelSiparisIdleriniAl();
  kanal.sonYerelAnahtar = yerelIds.join(',');
  const telVaryantlari = telefonVaryantlariUret(kanal.musteriTelefon);
  const gecerliMusteriId = Boolean(kanal.musteriId && kanal.musteriId !== 'misafir');

  if (!canliFirebaseAktifMi() || (!gecerliMusteriId && telVaryantlari.length === 0 && yerelIds.length === 0)) {
    kanal.siparisler = yedekListeyiUret(kanal.musteriId, kanal.musteriTelefon);
    kanal.yukleniyor = false;
    kanal.aboneler.forEach((cb) => cb(kanal.siparisler, false));
    return;
  }

  if (gecerliMusteriId && kanal.musteriId) {
    kanal.abonelikler.push(
      koleksiyonuFiltreliDinle<any>('siparisler', 'musteri_id', kanal.musteriId, (v) => {
        kanal.genelKaynakHaritasi.set('id', v || []);
        haritadanYayinla(kanal);
      })
    );
    kanal.abonelikler.push(
      koleksiyonuFiltreliDinle<SubeSiparisi>('sube_siparisleri', 'musteri_id', kanal.musteriId, (v) => {
        kanal.subeKaynakHaritasi.set('id', v || []);
        haritadanYayinla(kanal);
      })
    );
  } else if (telVaryantlari.length > 0) {
    kanal.abonelikler.push(
      koleksiyonCokluFiltreliDinle<any>('siparisler', 'musteri_telefon', telVaryantlari, (v) => {
        kanal.genelKaynakHaritasi.set('tel', v || []);
        haritadanYayinla(kanal);
      })
    );
    kanal.abonelikler.push(
      koleksiyonCokluFiltreliDinle<SubeSiparisi>('sube_siparisleri', 'musteri_telefon', telVaryantlari, (v) => {
        kanal.subeKaynakHaritasi.set('tel', v || []);
        haritadanYayinla(kanal);
      })
    );
  } else if (yerelIds.length > 0) {
    kanal.abonelikler.push(
      koleksiyonBelgeIdleriyleDinle<any>('siparisler', yerelIds, (v) => {
        kanal.genelKaynakHaritasi.set('yerel', v || []);
        haritadanYayinla(kanal);
      })
    );
    kanal.abonelikler.push(
      koleksiyonBelgeIdleriyleDinle<SubeSiparisi>('sube_siparisleri', yerelIds, (v) => {
        kanal.subeKaynakHaritasi.set('yerel', v || []);
        haritadanYayinla(kanal);
      })
    );
  }
}

export async function musteriSiparisleriniYenile(musteriId?: string, musteriTelefon?: string): Promise<void> {
  const anahtar = kanalAnahtariOlustur(musteriId, musteriTelefon);
  const kanal = kanallar.get(anahtar);
  if (!kanal) return;

  const yerelIds = yerelSiparisIdleriniAl();
  const telVaryantlari = telefonVaryantlariUret(musteriTelefon);
  const gecerliMusteriId = Boolean(musteriId && musteriId !== 'misafir');

  if (!canliFirebaseAktifMi() || (!gecerliMusteriId && telVaryantlari.length === 0 && yerelIds.length === 0)) {
    kanal.siparisler = yedekListeyiUret(musteriId, musteriTelefon);
    kanal.yukleniyor = false;
    kanal.aboneler.forEach((cb) => cb(kanal.siparisler, false));
    return;
  }

  try {
    const genelSorgular: Promise<any[]>[] = [];
    const subeSorgular: Promise<SubeSiparisi[]>[] = [];

    if (gecerliMusteriId && musteriId) {
      genelSorgular.push(koleksiyonSorgulaGetir<any>('siparisler', 'musteri_id', musteriId, 50));
      subeSorgular.push(koleksiyonSorgulaGetir<SubeSiparisi>('sube_siparisleri', 'musteri_id', musteriId, 50));
    } else if (telVaryantlari.length > 0) {
      genelSorgular.push(koleksiyonCokluSorgulaGetir<any>('siparisler', 'musteri_telefon', telVaryantlari, 50));
      subeSorgular.push(koleksiyonCokluSorgulaGetir<SubeSiparisi>('sube_siparisleri', 'musteri_telefon', telVaryantlari, 50));
    } else if (yerelIds.length > 0) {
      genelSorgular.push(koleksiyonBelgeIdleriyleGetir<any>('siparisler', yerelIds, 10));
      subeSorgular.push(koleksiyonBelgeIdleriyleGetir<SubeSiparisi>('sube_siparisleri', yerelIds, 10));
    }

    const [genelSonuclar, subeSonuclar] = await Promise.all([
      Promise.all(genelSorgular),
      Promise.all(subeSorgular),
    ]);

    const genelHarita = new Map<string, any>();
    genelSonuclar.flat().forEach((s) => s?.id && genelHarita.set(s.id, s));
    const subeHarita = new Map<string, SubeSiparisi>();
    subeSonuclar.flat().forEach((s) => s?.id && subeHarita.set(s.id, s));

    kanaliBirlestirVeYayinla(kanal, Array.from(genelHarita.values()), Array.from(subeHarita.values()));
  } catch (err) {
    console.warn('Firebase siparişler okunurken hata:', err);
  }
}

export function musteriSiparisAboneligiEkle(
  musteriId: string | undefined,
  musteriTelefon: string | undefined,
  cb: SiparisDinleyici
): () => void {
  const anahtar = kanalAnahtariOlustur(musteriId, musteriTelefon);
  let kanal = kanallar.get(anahtar);

  if (!kanal) {
    kanal = {
      musteriId,
      musteriTelefon,
      siparisler: [],
      yukleniyor: true,
      aboneler: new Set(),
      abonelikler: [],
      genelKaynakHaritasi: new Map(),
      subeKaynakHaritasi: new Map(),
      sonYerelAnahtar: '',
      kapatmaZamanlayicisi: null,
    };
    kanallar.set(anahtar, kanal);
  }

  if (kanal.kapatmaZamanlayicisi) {
    clearTimeout(kanal.kapatmaZamanlayicisi);
    kanal.kapatmaZamanlayicisi = null;
  }

  kanal.aboneler.add(cb);

  if (kanal.abonelikler.length === 0 && !kanal.olayDinleyicisi) {
    abonelikleriKur(kanal);
    if (typeof window !== 'undefined') {
      const olayDinle = () => {
        const guncelYerelAnahtar = yerelSiparisIdleriniAl().join(',');
        if (guncelYerelAnahtar !== kanal!.sonYerelAnahtar || kanal!.abonelikler.length === 0) {
          abonelikleriKur(kanal!);
        }
      };
      kanal.olayDinleyicisi = olayDinle;
      window.addEventListener('afyon_siparis_durum_degisti', olayDinle);
      window.addEventListener('afyon_siparis_eklendi', olayDinle);
    }
  } else {
    cb(kanal.siparisler, kanal.yukleniyor);
  }

  return () => {
    kanal!.aboneler.delete(cb);
    if (kanal!.aboneler.size === 0) {
      kanal!.kapatmaZamanlayicisi = setTimeout(() => {
        if (kanal!.aboneler.size === 0) {
          kanal!.abonelikler.forEach((kapat) => kapat());
          kanal!.abonelikler.length = 0;
          if (typeof window !== 'undefined' && kanal!.olayDinleyicisi) {
            window.removeEventListener('afyon_siparis_durum_degisti', kanal!.olayDinleyicisi);
            window.removeEventListener('afyon_siparis_eklendi', kanal!.olayDinleyicisi);
            kanal!.olayDinleyicisi = undefined;
          }
          kanallar.delete(anahtar);
        }
      }, 5000);
    }
  };
}
