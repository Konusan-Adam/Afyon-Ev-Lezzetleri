import { useState, useEffect, useMemo } from 'react';
import { Yemek, MutfakTipi, KategoriTipi, GelAlSubesi, CokluMenuTipi } from '@/src/veritabani/VeriTipleri';
import { SubeUrunu } from '@/src/veritabani/SubeTipleri';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import { ortakKoleksiyonDinle } from '@/src/veritabani/OrtakKoleksiyonAboneligi';
import { calismaSaatiDurumuHesapla } from './OnSiparisVePorsiyon/calismaSaatiKontrolu';
import { mutfakMolaDurumuGetir } from './OnSiparisVePorsiyon/yemekStokDurumu';

export interface KapsamliAramaSonuclari {
  yemekler: Yemek[];
  mutfaklar: MutfakTipi[];
  kategoriler: KategoriTipi[];
  subeler: GelAlSubesi[];
  subeUrunleri: SubeUrunu[];
  cokluMenuler: CokluMenuTipi[];
}

export function yemekArama(aramaMetni: string, etkinMi: boolean = true): {
  sonuclar: Yemek[];
  mutfakSonuclar: MutfakTipi[];
  kategoriSonuclar: KategoriTipi[];
  subeSonuclar: GelAlSubesi[];
  subeUrunSonuclar: SubeUrunu[];
  cokluMenuSonuclar: CokluMenuTipi[];
  yukleniyor: boolean;
  hata: string | null;
  sonuclarHepsi: KapsamliAramaSonuclari;
} {
  const [temelYemekler, setTemelYemekler] = useState<Yemek[]>([]);
  const [temelMutfaklar, setTemelMutfaklar] = useState<MutfakTipi[]>([]);
  const [temelKategoriler, setTemelKategoriler] = useState<KategoriTipi[]>([]);
  const [temelSubeler, setTemelSubeler] = useState<GelAlSubesi[]>([]);
  const [temelSubeUrunleri, setTemelSubeUrunleri] = useState<SubeUrunu[]>([]);
  const [temelCokluMenuler, setTemelCokluMenuler] = useState<CokluMenuTipi[]>([]);
  const [gecikmeliArama, setGecikmeliArama] = useState<string>(etkinMi ? aramaMetni : '');
  const [yukleniyor, setYukleniyor] = useState<boolean>(false);

  const aramaAktifMi = Boolean(etkinMi && aramaMetni.trim());

  useEffect(() => {
    if (!aramaAktifMi) {
      setGecikmeliArama('');
      setYukleniyor(false);
      return;
    }
    setYukleniyor(true);
    const zamanlayici = setTimeout(() => {
      setGecikmeliArama(aramaMetni);
      setYukleniyor(false);
    }, 380);
    return () => clearTimeout(zamanlayici);
  }, [aramaMetni, aramaAktifMi]);

  useEffect(() => {
    if (!aramaAktifMi || !canliFirebaseAktifMi()) return;

    const c1 = ortakKoleksiyonDinle<Yemek>('yemekler', (l) => setTemelYemekler(l || []), 300);
    const c2 = ortakKoleksiyonDinle<MutfakTipi>('mutfaklar', (l) => setTemelMutfaklar(l || []), 300);
    const c3 = ortakKoleksiyonDinle<KategoriTipi>('kategoriler', (l) => setTemelKategoriler(l || []), 100);
    const c4 = ortakKoleksiyonDinle<GelAlSubesi>('gel_al_subeleri', (l) => setTemelSubeler(l || []), 100);
    const c5 = ortakKoleksiyonDinle<SubeUrunu>('sube_stoklari', (l) => setTemelSubeUrunleri(l || []), 300);
    const c6 = ortakKoleksiyonDinle<CokluMenuTipi>('coklu_menuler', (l) => setTemelCokluMenuler(l || []), 200);

    return () => {
      c1();
      c2();
      c3();
      c4();
      c5();
      c6();
    };
  }, [aramaAktifMi]);

  const sonuclarHepsi = useMemo<KapsamliAramaSonuclari>(() => {
    const aranan = gecikmeliArama.toLocaleLowerCase('tr').trim();
    if (!aranan) {
      return {
        yemekler: [],
        mutfaklar: [],
        kategoriler: [],
        subeler: [],
        subeUrunleri: [],
        cokluMenuler: [],
      };
    }

    const subeHaritasi = new Map<string, GelAlSubesi>();
    temelSubeler.forEach((s) => {
      if (s.id) subeHaritasi.set(s.id, s);
      if (s.kimlik) subeHaritasi.set(s.kimlik, s);
    });

    const filtrelenmisSubeler = temelSubeler
      .filter(
        (s) =>
          s.ad.toLocaleLowerCase('tr').includes(aranan) ||
          (s.adres && s.adres.toLocaleLowerCase('tr').includes(aranan)) ||
          (s.mahalle && s.mahalle.toLocaleLowerCase('tr').includes(aranan)) ||
          (s.ilce && s.ilce.toLocaleLowerCase('tr').includes(aranan)) ||
          (s.aciklama && s.aciklama.toLocaleLowerCase('tr').includes(aranan))
      )
      .sort((a, b) => {
        const aAcik = calismaSaatiDurumuHesapla(a).acikMi ? 1 : 0;
        const bAcik = calismaSaatiDurumuHesapla(b).acikMi ? 1 : 0;
        return bAcik - aAcik;
      })
      .slice(0, 4);

    const filtrelenmisSubeUrunleri = temelSubeUrunleri
      .filter((u) => {
        const bagliSube = subeHaritasi.get(u.sube_id);
        if (!bagliSube) return false;
        return (
          u.ad.toLocaleLowerCase('tr').includes(aranan) ||
          (u.aciklama && u.aciklama.toLocaleLowerCase('tr').includes(aranan)) ||
          (u.kategori && u.kategori.toLocaleLowerCase('tr').includes(aranan)) ||
          (bagliSube?.ad && bagliSube.ad.toLocaleLowerCase('tr').includes(aranan)) ||
          (bagliSube?.mahalle && bagliSube.mahalle.toLocaleLowerCase('tr').includes(aranan))
        );
      })
      .sort((a, b) => {
        const aAcik = calismaSaatiDurumuHesapla(subeHaritasi.get(a.sube_id)).acikMi ? 1 : 0;
        const bAcik = calismaSaatiDurumuHesapla(subeHaritasi.get(b.sube_id)).acikMi ? 1 : 0;
        if (bAcik !== aAcik) return bAcik - aAcik;
        return (b.stok_adedi > 0 ? 1 : 0) - (a.stok_adedi > 0 ? 1 : 0);
      })
      .slice(0, 6);

    const filtrelenmisYemekler = temelYemekler
      .filter((y) => {
        if (y.stokta_var_mi === false || y.tukendi_mi === true || y.onayli_mi === false) {
          return false;
        }
        return (
          y.baslik.toLocaleLowerCase('tr').includes(aranan) ||
          (y.aciklama && y.aciklama.toLocaleLowerCase('tr').includes(aranan)) ||
          (y.kategori && y.kategori.toLocaleLowerCase('tr').includes(aranan))
        );
      })
      .sort((a, b) => {
        const mA = temelMutfaklar.find((m) => m.id === a.mutfak_id || m.kimlik === a.mutfak_id);
        const mB = temelMutfaklar.find((m) => m.id === b.mutfak_id || m.kimlik === b.mutfak_id);
        const aAcik = !mutfakMolaDurumuGetir(mA).siparisEngelliMi ? 1 : 0;
        const bAcik = !mutfakMolaDurumuGetir(mB).siparisEngelliMi ? 1 : 0;
        return bAcik - aAcik;
      })
      .slice(0, 6);

    const filtrelenmisCokluMenuler = temelCokluMenuler
      .filter((cm) => {
        if (cm.stokta_var_mi === false || cm.tukendi_mi === true || cm.onayli_mi === false) {
          return false;
        }
        const kalemEslesir =
          Array.isArray(cm.kalemler) &&
          cm.kalemler.some((k) => k.ad && k.ad.toLocaleLowerCase('tr').includes(aranan));
        return (
          cm.baslik.toLocaleLowerCase('tr').includes(aranan) ||
          (cm.aciklama && cm.aciklama.toLocaleLowerCase('tr').includes(aranan)) ||
          (cm.mutfak_adi && cm.mutfak_adi.toLocaleLowerCase('tr').includes(aranan)) ||
          kalemEslesir
        );
      })
      .sort((a, b) => {
        const mA = temelMutfaklar.find((m) => m.id === a.mutfak_id || m.kimlik === a.mutfak_id);
        const mB = temelMutfaklar.find((m) => m.id === b.mutfak_id || m.kimlik === b.mutfak_id);
        const aAcik = !mutfakMolaDurumuGetir(mA).siparisEngelliMi ? 1 : 0;
        const bAcik = !mutfakMolaDurumuGetir(mB).siparisEngelliMi ? 1 : 0;
        return bAcik - aAcik;
      })
      .slice(0, 6);

    const filtrelenmisMutfaklar = temelMutfaklar
      .filter(
        (m) =>
          (m.ad && m.ad.toLocaleLowerCase('tr').includes(aranan)) ||
          (m.mutfak_adi && m.mutfak_adi.toLocaleLowerCase('tr').includes(aranan)) ||
          (m.aciklama && m.aciklama.toLocaleLowerCase('tr').includes(aranan)) ||
          (m.adres && m.adres.toLocaleLowerCase('tr').includes(aranan))
      )
      .sort((a, b) => {
        const aAcik = !mutfakMolaDurumuGetir(a).siparisEngelliMi ? 1 : 0;
        const bAcik = !mutfakMolaDurumuGetir(b).siparisEngelliMi ? 1 : 0;
        return bAcik - aAcik;
      })
      .slice(0, 4);

    const filtrelenmisKategoriler = temelKategoriler
      .filter(
        (k) =>
          k.ad.toLocaleLowerCase('tr').includes(aranan) ||
          (k.aciklama && k.aciklama.toLocaleLowerCase('tr').includes(aranan))
      )
      .slice(0, 4);

    return {
      yemekler: filtrelenmisYemekler,
      mutfaklar: filtrelenmisMutfaklar,
      kategoriler: filtrelenmisKategoriler,
      subeler: filtrelenmisSubeler,
      subeUrunleri: filtrelenmisSubeUrunleri,
      cokluMenuler: filtrelenmisCokluMenuler,
    };
  }, [
    gecikmeliArama,
    temelYemekler,
    temelMutfaklar,
    temelKategoriler,
    temelSubeler,
    temelSubeUrunleri,
    temelCokluMenuler,
  ]);

  return {
    sonuclar: sonuclarHepsi.yemekler,
    mutfakSonuclar: sonuclarHepsi.mutfaklar,
    kategoriSonuclar: sonuclarHepsi.kategoriler,
    subeSonuclar: sonuclarHepsi.subeler,
    subeUrunSonuclar: sonuclarHepsi.subeUrunleri,
    cokluMenuSonuclar: sonuclarHepsi.cokluMenuler,
    yukleniyor,
    hata: null,
    sonuclarHepsi,
  };
}
