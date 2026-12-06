import { useState, useEffect, useCallback } from 'react';
import { TEST_SIPARISLERI, TestSiparis } from '@/src/veritabani/CanliVeriYardimcisi';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import {
  belgeCanliDinle,
  belgeGetir,
  koleksiyonSorgulaGetir,
  koleksiyonuFiltreliDinle,
} from '@/src/veritabani/FirebaseKoleksiyonServisi';
import {
  yerelSiparisleriGetir,
  yerelSiparisKaydet,
  yerelSiparisDurumGuncelle,
  yerelSiparisSenkronizeEt,
  aktifMisafirSiparisSayisiGetir,
} from './SiparisVeOdeme/yerelSiparisDeposu';
import {
  firestoreSiparisiniDonustur,
  musteriSiparisleriniSuz,
} from './SiparisVeOdeme/siparisFiltreVeDonusturucu';
import { SubeSiparisi } from '@/src/veritabani/SubeTipleri';
import { subeSiparisleriniHaritayaBirlestir } from './Sube/subeSiparisSenkronYardimcisi';
import { siparisAktifMi } from './SiparisVeOdeme/siparisDurumYardimcisi';

export {
  yerelSiparisleriGetir,
  yerelSiparisKaydet,
  yerelSiparisDurumGuncelle,
  aktifMisafirSiparisSayisiGetir,
};

function tekilHaritadaBirlestir(harita: Map<string, TestSiparis>, yeni: TestSiparis) {
  const kod = yeni.siparis_kodu || yeni.siparisKodu || yeni.id;
  if (!kod) return;
  const onceki = harita.get(kod);
  if (onceki) {
    harita.set(kod, {
      ...onceki,
      ...yeni,
      pinKodu: yeni.pinKodu || onceki.pinKodu,
      pin_kodu: yeni.pin_kodu || onceki.pin_kodu,
      teslimat_kodu: yeni.teslimat_kodu || onceki.teslimat_kodu,
      elemanlar: yeni.elemanlar?.length > 0 ? yeni.elemanlar : onceki.elemanlar,
    });
  } else {
    harita.set(kod, yeni);
  }
}

function telefonVaryantlariUret(musteriTelefon?: string): string[] {
  const temizTel = musteriTelefon ? musteriTelefon.replace(/\D/g, '').slice(-10) : '';
  if (temizTel.length !== 10) return [];
  return Array.from(
    new Set([temizTel, `0${temizTel}`, musteriTelefon?.trim() || ''].filter(Boolean))
  );
}

export function useMusteriSiparisleri(musteriId?: string, musteriTelefon?: string) {
  const [siparisler, setSiparisler] = useState<TestSiparis[]>([]);
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);
  const [hata, setHata] = useState<string | null>(null);

  const listeyiIsleVeAyarla = useCallback(
    (canliKayitlar: any[], subeKayitlari: SubeSiparisi[] = []) => {
      const birlesikHam = subeSiparisleriniHaritayaBirlestir(canliKayitlar, subeKayitlari);
      const donusturulmus = birlesikHam.map(firestoreSiparisiniDonustur);
      yerelSiparisSenkronizeEt(donusturulmus);

      const tekilHarita = new Map<string, TestSiparis>();
      donusturulmus.forEach((s) => tekilHarita.set(s.siparis_kodu || s.siparisKodu || s.id, s));

      const yerel = yerelSiparisleriGetir();
      yerel.forEach((s) => {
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
      setSiparisler(musteriSiparisleriniSuz(birlesik, musteriId, musteriTelefon));
      setYukleniyor(false);
    },
    [musteriId, musteriTelefon]
  );

  const siparisleriYukle = useCallback(async () => {
    setYukleniyor(true);
    setHata(null);

    if (canliFirebaseAktifMi()) {
      try {
        const telVaryantlari = telefonVaryantlariUret(musteriTelefon);
        const yerelIds = Array.from(
          new Set(yerelSiparisleriGetir().slice(0, 15).map((s) => s.id).filter(Boolean))
        );

        const genelSorgular: Promise<any[]>[] = [];
        const subeSorgular: Promise<SubeSiparisi[]>[] = [];

        if (musteriId && musteriId !== 'misafir') {
          genelSorgular.push(koleksiyonSorgulaGetir<any>('siparisler', 'musteri_id', musteriId, 50));
          subeSorgular.push(
            koleksiyonSorgulaGetir<SubeSiparisi>('sube_siparisleri', 'musteri_id', musteriId, 50)
          );
        }

        telVaryantlari.forEach((tel) => {
          genelSorgular.push(koleksiyonSorgulaGetir<any>('siparisler', 'musteri_telefon', tel, 50));
          subeSorgular.push(
            koleksiyonSorgulaGetir<SubeSiparisi>('sube_siparisleri', 'musteri_telefon', tel, 50)
          );
        });

        const [genelSonuclar, subeSonuclar, yerelGenel, yerelSube] = await Promise.all([
          Promise.all(genelSorgular),
          Promise.all(subeSorgular),
          Promise.all(yerelIds.map((id) => belgeGetir<any>('siparisler', id))),
          Promise.all(yerelIds.map((id) => belgeGetir<SubeSiparisi>('sube_siparisleri', id))),
        ]);

        const genelHarita = new Map<string, any>();
        [...genelSonuclar.flat(), ...yerelGenel.filter(Boolean)].forEach((s) => {
          if (s?.id) genelHarita.set(s.id, s);
        });

        const subeHarita = new Map<string, SubeSiparisi>();
        [...subeSonuclar.flat(), ...yerelSube.filter(Boolean)].forEach((s) => {
          if (s?.id) subeHarita.set(s.id, s);
        });

        listeyiIsleVeAyarla(Array.from(genelHarita.values()), Array.from(subeHarita.values()));
        return;
      } catch (err: any) {
        console.warn('Firebase siparişler okunurken hata:', err);
      }
    }

    const tekilHarita = new Map<string, TestSiparis>();
    TEST_SIPARISLERI.forEach((s) => tekilHaritadaBirlestir(tekilHarita, s));
    yerelSiparisleriGetir().forEach((s) => tekilHaritadaBirlestir(tekilHarita, s));
    const yedekListe = Array.from(tekilHarita.values()).sort((a, b) => (b.id > a.id ? 1 : -1));
    setSiparisler(musteriSiparisleriniSuz(yedekListe, musteriId, musteriTelefon));
    setYukleniyor(false);
  }, [musteriId, musteriTelefon, listeyiIsleVeAyarla]);

  useEffect(() => {
    siparisleriYukle();
    const abonelikler: Array<() => void> = [];
    const genelKaynakHaritasi = new Map<string, any[]>();
    const subeKaynakHaritasi = new Map<string, SubeSiparisi[]>();

    const guncelle = () => {
      const genelHarita = new Map<string, any>();
      genelKaynakHaritasi.forEach((liste) =>
        liste.forEach((s) => {
          if (s?.id) genelHarita.set(s.id, s);
        })
      );
      const subeHarita = new Map<string, SubeSiparisi>();
      subeKaynakHaritasi.forEach((liste) =>
        liste.forEach((s) => {
          if (s?.id) subeHarita.set(s.id, s);
        })
      );
      listeyiIsleVeAyarla(Array.from(genelHarita.values()), Array.from(subeHarita.values()));
    };

    const abonelikleriKur = () => {
      abonelikler.forEach((kapat) => kapat());
      abonelikler.length = 0;
      genelKaynakHaritasi.clear();
      subeKaynakHaritasi.clear();

      if (!canliFirebaseAktifMi()) return;

      if (musteriId && musteriId !== 'misafir') {
        abonelikler.push(
          koleksiyonuFiltreliDinle<any>('siparisler', 'musteri_id', musteriId, (v) => {
            genelKaynakHaritasi.set('id', v || []);
            guncelle();
          })
        );
        abonelikler.push(
          koleksiyonuFiltreliDinle<SubeSiparisi>('sube_siparisleri', 'musteri_id', musteriId, (v) => {
            subeKaynakHaritasi.set('id', v || []);
            guncelle();
          })
        );
      }

      telefonVaryantlariUret(musteriTelefon).forEach((tel) => {
        abonelikler.push(
          koleksiyonuFiltreliDinle<any>('siparisler', 'musteri_telefon', tel, (v) => {
            genelKaynakHaritasi.set(`tel_${tel}`, v || []);
            guncelle();
          })
        );
        abonelikler.push(
          koleksiyonuFiltreliDinle<SubeSiparisi>('sube_siparisleri', 'musteri_telefon', tel, (v) => {
            subeKaynakHaritasi.set(`tel_${tel}`, v || []);
            guncelle();
          })
        );
      });

      const yerelIds = Array.from(
        new Set(yerelSiparisleriGetir().slice(0, 15).map((s) => s.id).filter(Boolean))
      );
      yerelIds.forEach((id) => {
        abonelikler.push(
          belgeCanliDinle<any>('siparisler', id, (veri) => {
            genelKaynakHaritasi.set(`doc_${id}`, veri ? [veri] : []);
            guncelle();
          })
        );
        abonelikler.push(
          belgeCanliDinle<SubeSiparisi>('sube_siparisleri', id, (veri) => {
            subeKaynakHaritasi.set(`doc_${id}`, veri ? [veri] : []);
            guncelle();
          })
        );
      });
    };

    abonelikleriKur();

    const olayDinle = () => {
      abonelikleriKur();
      siparisleriYukle();
    };
    window.addEventListener('afyon_siparis_durum_degisti', olayDinle);
    window.addEventListener('afyon_siparis_eklendi', olayDinle);
    return () => {
      abonelikler.forEach((kapat) => kapat());
      window.removeEventListener('afyon_siparis_durum_degisti', olayDinle);
      window.removeEventListener('afyon_siparis_eklendi', olayDinle);
    };
  }, [musteriId, musteriTelefon, siparisleriYukle, listeyiIsleVeAyarla]);

  return { siparisler, yukleniyor, hata, yenile: siparisleriYukle };
}

export function useAktifSiparisSayisi(musteriId?: string, musteriTelefon?: string): number {
  const { siparisler } = useMusteriSiparisleri(musteriId, musteriTelefon);
  return siparisler.filter((s) => siparisAktifMi(s.durum)).length;
}
