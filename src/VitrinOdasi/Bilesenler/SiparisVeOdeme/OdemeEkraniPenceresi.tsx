import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ArrowLeft, AlertCircle } from 'lucide-react';
import { sepetHafizasiKullan, teslimatHafizasiKullan, useOnSiparis, type MutfakSepetGrubu } from '@/src/OrtakHavuz';
import { veritabaninaSiparisOlustur } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/siparisIslemleri';
import { TestSiparis } from '@/src/veritabani/CanliVeriYardimcisi';
import { kullaniciHafizasiKullan } from '@/src/OrtakHavuz/KullaniciHafizasi';
import { AdresSecimKarti } from './AdresSecimKarti';
import { ZamanSecimKarti } from './ZamanSecimKarti';
import { OdemeYontemiKarti, OdemeTipi } from './OdemeYontemiKarti';
import { SiparisOzetKarti } from './SiparisOzetKarti';
import { SiparisBasariliKutusu } from './SiparisBasariliKutusu';
import { MisafirIletisimKarti } from './MisafirIletisimKarti';
import { telefonGecerliMi, telefonuStandartlastir } from '@/src/MalzemeCekmeceleri/Dogrulama/telefonDogrulayici';
import {
  botKorumaKontrolEt,
  hukukiLogKaydet,
  sozlesmeAnahtariOlustur,
  useCanliSistemUyarisi,
  useCanliSozlesmeler,
} from '@/src/MalzemeCekmeceleri';
import { siparisSozlesmeEpostasiGonder } from '@/src/MalzemeCekmeceleri/HukukVeSozlesmeler/sozlesmeEpostaIstemcisi';
import {
  onaylananSozlesmeleriGetir,
  tumZorunluSozlesmelerOnayliMi,
} from '@/src/VitrinOdasi/Bilesenler/HukukVeSozlesmeler/DinamikSozlesmeListesi';
import { GorunmezBotTuzagi } from '@/src/VitrinOdasi/Bilesenler/Guvenlik/GorunmezBotTuzagi';
import { misafirProfiliniGetir, misafirProfiliniKaydetVeGuncelle, type MisafirProfili } from '@/src/MalzemeCekmeceleri/misafirIslemleri';
import { useKuponHesaplayici } from '@/src/MalzemeCekmeceleri/useKuponHesaplayici';
import { useOdemeSecenekleri } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/useOdemeSecenekleri';
import { PaytrOdemePenceresi } from './PaytrOdemePenceresi';
import { mutfakMolaDurumuGetir } from '@/src/MalzemeCekmeceleri/OnSiparisVePorsiyon/yemekStokDurumu';
import { calismaSaatiDurumuHesapla } from '@/src/MalzemeCekmeceleri/OnSiparisVePorsiyon/calismaSaatiKontrolu';
import { GelAlSubesi } from '@/src/veritabani/VeriTipleri';
import { TestAsamasiUyariModali } from './TestAsamasiUyariModali';
import { EksikEvrakUyariModali } from './EksikEvrakUyariModali';
import { kacirilanSiparisBildirVeKaydet } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/kacirilanSiparisServisi';
import { mutfakYasalOnayliMi } from '@/src/MalzemeCekmeceleri/Mutfak/mutfakBelgeOnayKontrolu';
import {
  benzerSatisUrunleriBul,
  type EngelliUrunOzeti,
} from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/benzerSatisUrunleriBul';

interface OdemeEkraniPenceresiOzellikleri {
  grup?: MutfakSepetGrubu;
  gruplar?: MutfakSepetGrubu[];
  onKapat: () => void;
}

export const OdemeEkraniPenceresi: React.FC<OdemeEkraniPenceresiOzellikleri> = ({
  grup,
  gruplar = [],
  onKapat,
}) => {
  const { aktifKullanici } = kullaniciHafizasiKullan();
  const {
    mutfakSepetiniTemizle,
    sepetiTamamenTemizle,
    sepetPaneliKapat,
    mutfaklarListesi,
    subelerListesi,
    yemeklerListesi,
    sepeteEkle,
  } = sepetHafizasiKullan();
  const {
    teslimatTipi,
    seciliAdres,
    seciliGelAlSubesi,
    adresSecimPenceresiAc,
    gelAlPenceresiAc,
  } = teslimatHafizasiKullan();
  const { tercih, tercihGuncelle } = useOnSiparis();
  const { uyariAyari, yukleniyor: sistemUyarisiYukleniyor } = useCanliSistemUyarisi();

  const containerRef = useRef<HTMLDivElement>(null);

  // İşlenecek mutfak/şube grupları
  const aktifGruplar: MutfakSepetGrubu[] =
    gruplar.length > 0 ? gruplar : grup ? [grup] : [];

  const gelAlMi = teslimatTipi === 'gel_al';

  const gruptanSubeCoz = (g: MutfakSepetGrubu): GelAlSubesi | null => {
    const subeGrubuMu = g.mutfakId.startsWith('sube') || g.mutfak?.tip === 'sube';
    if (!subeGrubuMu) return null;
    const canliSube = subelerListesi.find((s) => (s.id || s.kimlik) === g.mutfakId);
    if (canliSube) return canliSube;
    return {
      id: g.mutfakId,
      kimlik: g.mutfakId,
      ad: g.mutfak?.ad || 'Afyon Ev Lezzetleri Şubesi',
      adres: g.mutfak?.adres || 'Afyonkarahisar Şube',
      hazirlanma_suresi: g.mutfak?.hazirlanma_suresi || '15-20 dk',
      acik_mi: g.mutfak?.acik_mi,
      calisma_saatleri: g.mutfak?.calisma_saatleri,
    };
  };

  const tekSubeGrubuSubesi =
    aktifGruplar.length === 1 ? gruptanSubeCoz(aktifGruplar[0]) : null;
  const gosterilecekGelAlSubesi = tekSubeGrubuSubesi || seciliGelAlSubesi;

  const { sozlesmeler: siparisSozlesmeleri, yukleniyor: sozlesmelerYukleniyor } =
    useCanliSozlesmeler('musteri_siparis');

  // İsim & Telefon
  const [adSoyad, setAdSoyad] = useState(aktifKullanici?.ad_soyad || '');
  const [telefon, setTelefon] = useState(aktifKullanici?.telefon || '');
  const [hataMesaji, setHataMesaji] = useState('');
  const [okunanSozlesmeler, setOkunanSozlesmeler] = useState<Record<string, boolean>>({});
  const [onaylananSozlesmeler, setOnaylananSozlesmeler] = useState<Record<string, boolean>>({});

  const tumZorunluOnayli = tumZorunluSozlesmelerOnayliMi(
    siparisSozlesmeleri,
    okunanSozlesmeler,
    onaylananSozlesmeler,
    sozlesmelerYukleniyor
  );

  // Misafir Teslimat Adresi Form Değerleri
  const [seciliMahalle, setSeciliMahalle] = useState(() => seciliAdres?.mahalle || 'Selçuklu Mahallesi');
  const [acikAdres, setAcikAdres] = useState(() => {
    if (seciliAdres) {
      return [seciliAdres.cadde_sokak, seciliAdres.acik_adres_tarifi].filter(Boolean).join(' ').trim();
    }
    return '';
  });
  const [binaDaireNo, setBinaDaireNo] = useState(() => {
    if (seciliAdres) {
      const b = seciliAdres.bina_no ? `No: ${seciliAdres.bina_no}` : '';
      const d = seciliAdres.daire_no ? `D: ${seciliAdres.daire_no}` : '';
      return `${b} ${d}`.trim();
    }
    return '';
  });

  // TeslimatHafizasi'nde seçili adres varsa misafir formuna anında otomatik yansıt
  useEffect(() => {
    if (seciliAdres) {
      if (seciliAdres.mahalle) {
        setSeciliMahalle(seciliAdres.mahalle);
      }
      const caddeMetni = [seciliAdres.cadde_sokak, seciliAdres.acik_adres_tarifi].filter(Boolean).join(' ').trim();
      if (caddeMetni) {
        setAcikAdres(caddeMetni);
      }
      const binaDaire = [
        seciliAdres.bina_no ? `No: ${seciliAdres.bina_no}` : '',
        seciliAdres.daire_no ? `D: ${seciliAdres.daire_no}` : ''
      ].filter(Boolean).join(' ').trim();
      if (binaDaire) {
        setBinaDaireNo(binaDaire);
      }
    }
  }, [seciliAdres]);

  const { gecerliVarsayilanYontem, secenekAktifMi } = useOdemeSecenekleri();
  const kullaniciElleSectiRef = useRef(false);
  const [adresNotu, setAdresNotu] = useState('');
  const [odemeYontemi, setOdemeYontemi] = useState<OdemeTipi>(() => gecerliVarsayilanYontem || 'kapida_nakit');
  const [yukleniyor, setYukleniyor] = useState(false);
  const [olusanSiparisler, setOlusanSiparisler] = useState<TestSiparis[]>([]);
  const [taninanMisafir, setTaninanMisafir] = useState<MisafirProfili | null>(null);
  const [paytrPenceresiAcik, setPaytrPenceresiAcik] = useState(false);
  const [testUyarisiAcik, setTestUyarisiAcik] = useState(false);
  const [eksikEvrakModali, setEksikEvrakModali] = useState<{
    mutfakAdlari: string[];
    engelliMutfakIdleri: string[];
    engelliUrunler: EngelliUrunOzeti[];
  } | null>(null);
  const eksikSepetTemizlendiRef = useRef(false);
  const [hazirAdresMetni, setHazirAdresMetni] = useState('');
  const [botTuzak, setBotTuzak] = useState('');
  const odemeAcilisZamaniRef = useRef<number>(Date.now());
  const sonKacirilanImzaRef = useRef<{ imza: string; zaman: number } | null>(null);

  useEffect(() => {
    if (!gecerliVarsayilanYontem) return;
    if (!kullaniciElleSectiRef.current || !secenekAktifMi(odemeYontemi)) {
      setOdemeYontemi(gecerliVarsayilanYontem);
    }
  }, [gecerliVarsayilanYontem, odemeYontemi, secenekAktifMi]);

  // 🎫 Akıllı Kupon Hesaplayıcı ve İndirim Denetçisi
  const toplamSepetTutari = aktifGruplar.reduce((acc, g) => acc + g.araToplam, 0);
  const {
    girilenKod,
    setGirilenKod,
    kuponBilgisi,
    hataMesaji: kuponHata,
    kuponUygula,
    kuponKaldir,
  } = useKuponHesaplayici(toplamSepetTutari, aktifKullanici?.telefon || telefon);

  useEffect(() => {
    try {
      const hazirKod = localStorage.getItem('afyon_hazir_kupon_kodu');
      if (hazirKod) {
        localStorage.removeItem('afyon_hazir_kupon_kodu');
        setGirilenKod(hazirKod);
        void kuponUygula(hazirKod);
      }
    } catch {}
  }, []);

  // Telefon değiştiğinde misafir profilini sorgula ve otomatik doldur
  useEffect(() => {
    if (aktifKullanici) return;

    const temizTel = telefon.replace(/\D/g, '').slice(-10);
    if (temizTel.length === 10) {
      misafirProfiliniGetir(temizTel).then((profil) => {
        if (profil) {
          setTaninanMisafir(profil);
          if (!adSoyad.trim() && profil.ad_soyad) {
            setAdSoyad(profil.ad_soyad);
          }
          if (!acikAdres.trim() && profil.son_acik_adres) {
            setAcikAdres(profil.son_acik_adres);
          }
          if (profil.son_mahalle) {
            setSeciliMahalle(profil.son_mahalle);
          }
          if (!binaDaireNo.trim() && profil.son_bina_daire) {
            setBinaDaireNo(profil.son_bina_daire);
          }
        }
      });
    }
  }, [telefon, aktifKullanici]);

  // Açılışta varsa önceki misafir telefon, isim ve adres detaylarını profillerden getir
  useEffect(() => {
    if (!aktifKullanici && !telefon) {
      const kayitliSonTel = localStorage.getItem('afyon_son_misafir_telefon') || '';
      const temizSonTel = kayitliSonTel.replace(/\D/g, '').slice(-10);
      if (temizSonTel.length === 10) {
        setTelefon(telefonuStandartlastir(temizSonTel));
        const profillerHam = localStorage.getItem('afyon_misafir_profilleri_v1');
        if (profillerHam) {
          try {
            const profiller = JSON.parse(profillerHam);
            const profil = profiller[temizSonTel] || profiller[kayitliSonTel];
            if (profil) {
              setTaninanMisafir(profil);
              if (profil.ad_soyad && !adSoyad) setAdSoyad(profil.ad_soyad);
              if (profil.son_acik_adres && !acikAdres) setAcikAdres(profil.son_acik_adres);
              if (profil.son_bina_daire && !binaDaireNo) setBinaDaireNo(profil.son_bina_daire);
              if (profil.son_mahalle && !seciliMahalle) setSeciliMahalle(profil.son_mahalle);
            }
          } catch {}
        }
      }
    }
  }, [aktifKullanici]);

  useEffect(() => {
    if (olusanSiparisler.length > 0 && containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, [olusanSiparisler]);

  const pencereyiKapat = async () => {
    if (olusanSiparisler.length > 0) {
      if (gruplar.length > 0) {
        await sepetiTamamenTemizle();
      } else if (grup) {
        await mutfakSepetiniTemizle(grup.mutfakId);
      }
      sepetPaneliKapat();
    }
    onKapat();
  };

  const gecerliMusteriTel = (aktifKullanici?.telefon || telefon).trim();
  const musteriTelGecerli = telefonGecerliMi(gecerliMusteriTel).gecerli;

  const formGecerli = aktifKullanici
    ? Boolean(musteriTelGecerli && (gelAlMi || seciliAdres))
    : gelAlMi
    ? Boolean(adSoyad.trim().length > 0 && musteriTelGecerli)
    : Boolean(
        adSoyad.trim().length > 0 &&
        musteriTelGecerli &&
        acikAdres.trim().length > 0
      );

  const siparisiTamamla = async () => {
    setHataMesaji('');

    if (!sistemUyarisiYukleniyor && uyariAyari.aktif_mi) {
      setTestUyarisiAcik(true);
      return;
    }

    const botKontrol = botKorumaKontrolEt({
      islemAnahtari: 'musteri_siparis',
      tuzakDegeri: botTuzak,
      acilisZamaniMs: odemeAcilisZamaniRef.current,
      minSureMs: 1200,
      maksDeneme: 5,
      pencereMs: 60000,
      kilitMs: 45000,
    });
    if (!botKontrol.izinVerildi) {
      setHataMesaji(botKontrol.hataMesaji || 'Güvenlik doğrulaması başarısız oldu.');
      containerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (aktifGruplar.length === 0) {
      setHataMesaji('Sepetinizde sipariş verilecek ürün bulunmuyor.');
      return;
    }

    const evrakiEksikGruplar: MutfakSepetGrubu[] = [];
    for (const g of aktifGruplar) {
      const grupSubesi = gruptanSubeCoz(g);
      if (grupSubesi) {
        const subeDurumu = calismaSaatiDurumuHesapla(grupSubesi);
        if (!subeDurumu.acikMi) {
          setHataMesaji(`${grupSubesi.ad}: ${subeDurumu.uyariMetni || 'Şube şu an kapalıdır.'}`);
          return;
        }
      } else {
        const canliMutfak = mutfaklarListesi.find((m) => m.id === g.mutfakId || m.kimlik === g.mutfakId) || g.mutfak;
        if (!mutfakYasalOnayliMi(canliMutfak)) {
          evrakiEksikGruplar.push(g);
          continue;
        }
        const molaBilgisi = mutfakMolaDurumuGetir(canliMutfak);
        if (molaBilgisi.siparisEngelliMi) {
          setHataMesaji(`${canliMutfak.ad}: ${molaBilgisi.uyariMetni}`);
          return;
        }
      }
    }

    if (evrakiEksikGruplar.length > 0) {
      const simdi = Date.now();
      const kacirilanImza = `eksik_belge_${evrakiEksikGruplar.map((g) => `${g.mutfakId}:${g.araToplam}`).join('|')}_${gelAlMi}_${odemeYontemi}`;
      const eksikMutfakAdlari = evrakiEksikGruplar.map((g) => {
        const canli = mutfaklarListesi.find((m) => m.id === g.mutfakId || m.kimlik === g.mutfakId) || g.mutfak;
        return canli?.ad || 'Afyon Yöresel Mutfak';
      });
      const engelliMutfakIdleri = evrakiEksikGruplar.map((g) => g.mutfakId);
      const engelliUrunler: EngelliUrunOzeti[] = evrakiEksikGruplar.flatMap((g) =>
        g.elemanlar.map((e: any) => ({
          baslik: e.yemek?.baslik || e.coklu_menu_baslik || e.baslik || e.yemek_baslik || '',
          kategori: e.yemek?.kategori || e.kategori || '',
          alt_kategori: e.yemek?.alt_kategori || e.alt_kategori || '',
        }))
      );
      const engelMesaji = `${eksikMutfakAdlari.join(', ')}: Yasal belgeler henüz tamamlanmadığı için şu anda sipariş alınamamaktadır.`;

      if (
        !sonKacirilanImzaRef.current ||
        sonKacirilanImzaRef.current.imza !== kacirilanImza ||
        simdi - sonKacirilanImzaRef.current.zaman > 60000
      ) {
        sonKacirilanImzaRef.current = { imza: kacirilanImza, zaman: simdi };
        const musteriIsmi = aktifKullanici ? aktifKullanici.ad_soyad : (adSoyad.trim() || 'Misafir Müşteri');
        const musteriTel = aktifKullanici ? (aktifKullanici.telefon || '') : telefon.trim();
        kacirilanSiparisBildirVeKaydet({
          gruplar: evrakiEksikGruplar,
          musteriId: aktifKullanici?.kimlik || `misafir-${simdi}`,
          musteriAdi: musteriIsmi,
          musteriTelefon: musteriTel ? telefonuStandartlastir(musteriTel) : '',
          teslimatTipi: gelAlMi ? 'gel_al' : 'teslimat',
          mahalle: gelAlMi ? 'Gel-Al Şube' : (aktifKullanici ? seciliAdres?.mahalle : seciliMahalle),
          odemeYontemi,
          kuponIndirimTutari: kuponBilgisi?.gecerli ? kuponBilgisi.indirimTutari : 0,
          sebep: 'eksik_belge',
          uyariMetni: engelMesaji,
        }).catch(() => {});
      }

      eksikSepetTemizlendiRef.current = false;
      setEksikEvrakModali({
        mutfakAdlari: eksikMutfakAdlari,
        engelliMutfakIdleri,
        engelliUrunler,
      });
      return;
    }

    if (gelAlMi && !tekSubeGrubuSubesi && seciliGelAlSubesi) {
      const gelAlDurum = calismaSaatiDurumuHesapla(seciliGelAlSubesi);
      if (!gelAlDurum.acikMi) {
        setHataMesaji(`${seciliGelAlSubesi.ad}: ${gelAlDurum.uyariMetni || 'Seçili Gel-Al şubesi şu an kapalıdır.'}`);
        return;
      }
    }

    const musteriIsmi = aktifKullanici ? aktifKullanici.ad_soyad : adSoyad.trim();
    const musteriTel = (aktifKullanici?.telefon || telefon).trim();

    if (!musteriIsmi) {
      setHataMesaji('Lütfen Ad ve Soyadınızı giriniz.');
      return;
    }

    const telSonuc = telefonGecerliMi(musteriTel);
    if (!telSonuc.gecerli) {
      setHataMesaji(telSonuc.hata || 'Lütfen geçerli bir telefon numarası giriniz.');
      return;
    }

    if (aktifKullanici) {
      if (!gelAlMi && !seciliAdres) {
        setHataMesaji('Lütfen teslimat için kayıtlı adresinizi seçiniz.');
        return;
      }
    } else {
      if (!gelAlMi && !acikAdres.trim()) {
        setHataMesaji('Lütfen teslimat yapılacak açık adresi yazınız.');
        return;
      }
    }

    if (!tumZorunluOnayli) {
      setHataMesaji('Lütfen ekrandaki tüm zorunlu sipariş sözleşmelerini açıp okuyarak onaylayınız.');
      return;
    }

    if (!gecerliVarsayilanYontem || !secenekAktifMi(odemeYontemi)) {
      setHataMesaji('Şu anda seçtiğiniz ödeme yöntemi aktif değildir. Lütfen aktif bir ödeme yöntemi seçiniz.');
      return;
    }

    let adresMetni = '';
    if (gelAlMi) {
      adresMetni = `[GEL AL ŞUBESİ: ${gosterilecekGelAlSubesi?.ad || 'Merkez Şube'}]`;
    } else if (aktifKullanici) {
      if (!seciliAdres) {
        setHataMesaji('Lütfen teslimat için adres seçiniz.');
        return;
      }
      adresMetni = `${seciliAdres.mahalle} Mah. ${seciliAdres.cadde_sokak} No:${seciliAdres.bina_no} ${seciliAdres.ilce}/${seciliAdres.il}`;
    } else {
      adresMetni = `${seciliMahalle}, ${acikAdres.trim()} ${binaDaireNo.trim() ? `(${binaDaireNo.trim()})` : ''} - Afyonkarahisar`;
    }

    if (odemeYontemi === 'online_cuzdan') {
      setHazirAdresMetni(adresMetni);
      setPaytrPenceresiAcik(true);
      return;
    }

    await siparisleriVeritabaninaKaydet(adresMetni, 'kapida');
  };

  const siparisleriVeritabaninaKaydet = async (
    adresMetni: string,
    odemeDurumu: 'odendi' | 'bekliyor' | 'kapida',
    paytrOid?: string
  ) => {
    const musteriIsmi = aktifKullanici ? aktifKullanici.ad_soyad : adSoyad.trim();
    const musteriTel = (aktifKullanici?.telefon || telefon).trim();
    setYukleniyor(true);

    await new Promise((resolve) => setTimeout(resolve, 250));

    const yeniOlusanlar: TestSiparis[] = [];
    const toplamKuponIndirimi = kuponBilgisi?.gecerli ? kuponBilgisi.indirimTutari : 0;
    let kalanIndirim = toplamKuponIndirimi;

    try {
      for (const tekGrup of aktifGruplar) {
        const siparisElemanlari = tekGrup.elemanlar.map((e: any) => ({
          id: e.id || e.yemek_id || 'el-' + Math.random(),
          yemek_id: e.yemek_id || e.yemek?.id || e.id || 'yemek',
          baslik: e.yemek?.baslik || e.coklu_menu_baslik || e.baslik || e.yemek_baslik || 'Ürün',
          yemek_baslik: e.yemek?.baslik || e.coklu_menu_baslik || e.baslik || e.yemek_baslik || 'Ürün',
          fiyat: e.birim_fiyat || e.fiyat || 0,
          birim_fiyat: e.birim_fiyat,
          adet: e.adet,
          ...(e.coklu_menu_mu ? { coklu_menu_mu: true } : {}),
          ...(Array.isArray(e.secilen_ogeler) ? { secilen_ogeler: e.secilen_ogeler } : {}),
          ...(e.varyasyon ? { varyasyon: e.varyasyon } : {}),
        }));

        const teslimatUcreti = gelAlMi ? 0 : tekGrup.teslimatUcreti;
        const tabanTutar = tekGrup.araToplam + teslimatUcreti;
        const buGrupIndirimi = Math.min(kalanIndirim, tabanTutar);
        kalanIndirim -= buGrupIndirimi;
        const gercekToplamTutar = Math.round((tabanTutar - buGrupIndirimi) * 100) / 100;

        const grupSubesi = gruptanSubeCoz(tekGrup);
        const hedefGelAlSubesi = grupSubesi || seciliGelAlSubesi;
        const grupAdresMetni = gelAlMi
          ? `[GEL AL ŞUBESİ: ${hedefGelAlSubesi?.ad || 'Merkez Şube'}]`
          : adresMetni;
        const grupAdresNotu = gelAlMi
          ? `[GEL AL: ${hedefGelAlSubesi?.ad || 'Merkez Şube'}] ${adresNotu}`.trim()
          : adresNotu;

        const sonuc = await veritabaninaSiparisOlustur({
          musteriId: aktifKullanici?.kimlik || `misafir-${Date.now()}`,
          musteriAdi: musteriIsmi,
          musteriTelefon: telefonuStandartlastir(musteriTel),
          musteriEposta: aktifKullanici?.eposta?.trim().toLowerCase() || '',
          misafirMi: !aktifKullanici,
          teslimatTipi: gelAlMi ? 'gel_al' : 'teslimat',
          teslimatAdresiMetni: grupAdresMetni,
          teslimatMahalle: gelAlMi ? 'Gel-Al Şube' : (aktifKullanici ? seciliAdres?.mahalle : seciliMahalle),
          mutfakId: tekGrup.mutfakId,
          subeAdi: grupSubesi?.ad || tekGrup.mutfak?.ad || (gelAlMi ? hedefGelAlSubesi?.ad : undefined),
          elemanlar: siparisElemanlari,
          toplamTutar: gercekToplamTutar,
          teslimatUcreti,
          kuponKodu: buGrupIndirimi > 0 ? (kuponBilgisi?.kod || '') : undefined,
          kuponIndirimTutari: buGrupIndirimi,
          odemeYontemi,
          odemeDurumu,
          paytrOid,
          tahminiTeslimat:
            tercih.tip === 'hemen'
              ? gelAlMi
                ? hedefGelAlSubesi?.hazirlanma_suresi || '15-20 dk'
                : '35-45 dk'
              : `${tercih.tarihEtiketi} ${tercih.saatAraligi}`,
          adresNotu: grupAdresNotu,
        });

        if (sonuc) {
          yeniOlusanlar.push(sonuc);
          // Misafir kullanıcı ise hem misafir_kullanicilar hem de musteri_adresleri tablosuna mühürle
          if (!aktifKullanici) {
            try {
              await misafirProfiliniKaydetVeGuncelle({
                telefon: musteriTel,
                adSoyad: musteriIsmi,
                mahalle: seciliMahalle,
                acikAdres: acikAdres.trim(),
                binaDaire: binaDaireNo.trim(),
                siparisKodu: sonuc.siparis_kodu,
              });
              const temizMisafirTel = musteriTel.replace(/\D/g, '').slice(-10);
              if (temizMisafirTel.length === 10) {
                localStorage.setItem('afyon_son_misafir_telefon', temizMisafirTel);
              }
              localStorage.setItem('afyon_son_misafir_ad', musteriIsmi);
            } catch {}
          }
          // Hukuki Mesafeli Satış ve 6502 Ön Bilgilendirme Onay Loglarını Gerçek Zaman Damgasıyla Mühürle
          const siparisDelilDetayi = {
            siparisId: sonuc.id,
            siparisKodu: sonuc.siparis_kodu,
            toplamTutar: sonuc.toplam_tutar,
            teslimatUcreti: sonuc.teslimat_ucreti,
            odemeYontemi: sonuc.odeme_yontemi,
            teslimatTipi: sonuc.teslimat_tipi,
            misafirMi: !aktifKullanici,
          };
          const onaylananSiparisSozlesmeleri = onaylananSozlesmeleriGetir(
            siparisSozlesmeleri,
            okunanSozlesmeler,
            onaylananSozlesmeler
          );
          onaylananSiparisSozlesmeleri.forEach((soz) => {
            hukukiLogKaydet({
              sozlesmeTuru: soz.tur,
              sozlesmeVersiyonu: soz.versiyon,
              sozlesmeIcerik: soz.icerik,
              kullaniciKimlik: aktifKullanici?.kimlik,
              kullaniciAdSoyad: musteriIsmi,
              kullaniciTelefon: musteriTel,
              islemTuru: 'siparis',
              ilgiliKayitId: sonuc.siparis_kodu || sonuc.id,
              ekDetay: siparisDelilDetayi,
              onaylandiMi: true,
            });
          });
          // Sipariş fişi ve onaylanan sözleşmeleri sunucu üzerinden müşteriye e-postayla ilet
          siparisSozlesmeEpostasiGonder({
            siparisId: sonuc.id,
            tablo:
              (sonuc as { siparis_kaynagi?: string }).siparis_kaynagi === 'sube'
                ? 'sube_siparisleri'
                : 'siparisler',
            musteriId: aktifKullanici?.kimlik || (sonuc as { musteri_id?: string }).musteri_id,
            musteriTelefon: telefonuStandartlastir(musteriTel),
            sozlesmeTurleri: onaylananSiparisSozlesmeleri.map((soz) => soz.tur),
          });
        }
      }
    } catch (hata: any) {
      setYukleniyor(false);
      setHataMesaji(hata?.message || 'Siparişiniz veritabanına kaydedilemedi. Lütfen tekrar deneyiniz.');
      return;
    }

    setYukleniyor(false);

    if (yeniOlusanlar.length > 0) {
      setOlusanSiparisler(yeniOlusanlar);
      // Sepeti temizle
      if (gruplar.length > 0) {
        await sepetiTamamenTemizle();
      } else if (grup) {
        await mutfakSepetiniTemizle(grup.mutfakId);
      }
    } else {
      setHataMesaji('Siparişiniz kaydedilirken bir hata oluştu. Lütfen tekrar deneyiniz.');
    }
  };

  const modalIcerigi = (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 select-none">
      <div className="w-full max-w-lg bg-[#180A1F] border border-[#521E5C] rounded-3xl text-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200">
        {/* Başlık Barı */}
        <div className="p-4 border-b border-[#3E1646] bg-[#220B2B] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={pencereyiKapat}
              className="p-1.5 rounded-xl bg-[#2D1233] hover:bg-[#4D1857] text-purple-300 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h2 className="font-black text-base text-[#F5D28A]">
              {olusanSiparisler.length > 0
                ? 'Sipariş Tamamlandı'
                : aktifGruplar.length > 1
                ? `Tüm Sepeti Satın Al (${aktifGruplar.length} Mutfak)`
                : 'Sipariş ve Ödeme Adımı'}
            </h2>
          </div>
          <button
            type="button"
            onClick={pencereyiKapat}
            className="w-8 h-8 rounded-full bg-[#2D1233] hover:bg-[#4D1857] text-[#CFA353] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Gövde */}
        <div ref={containerRef} className="p-4 overflow-y-auto space-y-4">
          <GorunmezBotTuzagi deger={botTuzak} onDegis={setBotTuzak} alanAdi="siparis_yedek_url" />
          {olusanSiparisler.length > 0 ? (
            <SiparisBasariliKutusu
              siparisler={olusanSiparisler}
              onKapat={pencereyiKapat}
            />
          ) : (
            <>
              {/* Hata Uyarısı */}
              {hataMesaji && (
                <div className="p-3 bg-red-950/80 border border-red-700/80 text-red-200 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{hataMesaji}</span>
                </div>
              )}

              {/* Misafir Kullanıcı İletişim Bilgileri */}
              {!aktifKullanici ? (
                <MisafirIletisimKarti
                  aktifKullanici={aktifKullanici}
                  adSoyad={adSoyad}
                  onAdSoyadDegis={setAdSoyad}
                  telefon={telefon}
                  onTelefonDegis={setTelefon}
                  seciliMahalle={seciliMahalle}
                  onMahalleDegis={setSeciliMahalle}
                  acikAdres={acikAdres}
                  onAcikAdresDegis={setAcikAdres}
                  binaDaireNo={binaDaireNo}
                  onBinaDaireNoDegis={setBinaDaireNo}
                  gelAlMi={gelAlMi}
                  seciliGelAlSubesi={gosterilecekGelAlSubesi}
                  onGelAlSubesiDegistir={tekSubeGrubuSubesi ? undefined : gelAlPenceresiAc}
                  taninanMisafir={taninanMisafir}
                  seciliAdres={seciliAdres}
                  onHaritaAdresSecimAc={adresSecimPenceresiAc}
                />
              ) : (
                <>
                  <AdresSecimKarti
                    seciliAdres={seciliAdres}
                    gelAlMi={gelAlMi}
                    seciliGelAlSubesi={gosterilecekGelAlSubesi}
                    onAdresDegistir={gelAlMi ? (tekSubeGrubuSubesi ? undefined : gelAlPenceresiAc) : adresSecimPenceresiAc}
                  />
                  {!telefonGecerliMi(aktifKullanici.telefon || '').gecerli && (
                    <div className="bg-[#240C28] border border-amber-500/40 rounded-2xl p-3.5 space-y-1.5">
                      <label className="block text-xs font-bold text-[#F5D28A]">
                        Teslimat İletişim Telefonunuz
                      </label>
                      <input
                        type="tel"
                        value={telefon}
                        onChange={(e) => setTelefon(e.target.value)}
                        placeholder="05XX XXX XX XX"
                        className="w-full bg-[#1A081D] border border-purple-900/60 rounded-xl px-3 py-2 text-xs text-white placeholder:text-purple-400/50 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  )}
                </>
              )}

              {/* Teslimat Zamanı Seçimi */}
              <ZamanSecimKarti
                seciliZamanTipi={tercih.tip === 'hemen' ? 'hemen' : 'ileri_saat'}
                onZamanTipiSec={(tip) => {
                  if (tip === 'hemen') {
                    tercihGuncelle({
                      tip: 'hemen',
                      tarihEtiketi: 'Hemen Şimdi',
                      saatAraligi: '25-35 dk Sıcak Teslimat',
                    });
                  } else {
                    tercihGuncelle({
                      tip: 'ileri_tarih',
                      tarihEtiketi: 'Bugün',
                      saatAraligi: '18:30 - 19:30',
                    });
                  }
                }}
                seciliSaat={`${tercih.tarihEtiketi} ${tercih.saatAraligi}`}
                onSaatSec={(tamMetin) => {
                  // "Bugün 18:30 - 19:30" -> ["Bugün", "18:30", "-", "19:30"]
                  const parcalar = tamMetin.split(' ');
                  const etiket = parcalar[0]; // Bugün / Yarın
                  const aralik = parcalar.slice(1).join(' '); // "18:30 - 19:30"
                  tercihGuncelle({
                    tip: 'ileri_tarih',
                    tarihEtiketi: etiket,
                    saatAraligi: aralik,
                  });
                }}
              />

              {/* Ödeme Yöntemi Seçimi */}
              <OdemeYontemiKarti
                seciliYontem={odemeYontemi}
                onYontemSec={(yontem) => {
                  kullaniciElleSectiRef.current = true;
                  setOdemeYontemi(yontem);
                }}
              />

              {/* Sipariş Özeti ve Onay Kilidi */}
              <SiparisOzetKarti
                gruplar={aktifGruplar}
                yukleniyor={yukleniyor}
                gelAlMi={gelAlMi}
                formGecerli={formGecerli}
                sozlesmeler={siparisSozlesmeleri}
                sozlesmelerYukleniyor={sozlesmelerYukleniyor}
                okunanSozlesmeler={okunanSozlesmeler}
                onaylananSozlesmeler={onaylananSozlesmeler}
                tumZorunluOnayli={tumZorunluOnayli}
                onSozlesmeOkunduVeOnaylandi={(soz) => {
                  const anahtar = sozlesmeAnahtariOlustur(soz);
                  setHataMesaji('');
                  setOkunanSozlesmeler((prev) => ({ ...prev, [anahtar]: true }));
                  setOnaylananSozlesmeler((prev) => ({ ...prev, [anahtar]: true }));
                }}
                onSozlesmeOnayDegis={(soz, onay) => {
                  const anahtar = sozlesmeAnahtariOlustur(soz);
                  setHataMesaji('');
                  setOnaylananSozlesmeler((prev) => ({ ...prev, [anahtar]: onay }));
                }}
                onSiparisiTamamla={siparisiTamamla}
                kuponBilgisi={kuponBilgisi}
                girilenKod={girilenKod}
                onKodDegis={setGirilenKod}
                onKuponUygula={(ozelKod) => kuponUygula(ozelKod ?? girilenKod)}
                onKuponKaldir={kuponKaldir}
                kuponHataMesaji={kuponHata}
              />
            </>
          )}
        </div>
      </div>

      {paytrPenceresiAcik && (
        <PaytrOdemePenceresi
          tutar={Math.max(
            1,
            Math.round(
              (aktifGruplar.reduce(
                (t, g) => t + g.araToplam + (gelAlMi ? 0 : g.teslimatUcreti),
                0
              ) -
                (kuponBilgisi?.gecerli ? kuponBilgisi.indirimTutari : 0)) *
                100
            ) / 100
          )}
          sepet={aktifGruplar.flatMap((g) =>
            g.elemanlar.map((e: any) => ({
              id: String(e.yemek_id || e.yemek?.id || e.id || ''),
              mutfakId: g.mutfakId,
              cokluMenuMu: Boolean(e.coklu_menu_mu),
              ad: e.yemek?.baslik || e.coklu_menu_baslik || e.baslik || 'Ev Yemeği',
              fiyat: Number(e.birim_fiyat || e.fiyat || 0),
              adet: Number(e.adet || 1),
            }))
          )}
          teslimatTipi={gelAlMi ? 'gel_al' : 'teslimat'}
          teslimatUcreti={
            gelAlMi ? 0 : aktifGruplar.reduce((t, g) => t + (Number(g.teslimatUcreti) || 0), 0)
          }
          kuponKodu={kuponBilgisi?.gecerli ? kuponBilgisi.kod : undefined}
          kuponIndirimTutari={kuponBilgisi?.gecerli ? kuponBilgisi.indirimTutari : 0}
          musteri={{
            adSoyad: aktifKullanici ? aktifKullanici.ad_soyad : adSoyad.trim(),
            telefon: (aktifKullanici?.telefon || telefon).trim(),
            adres: hazirAdresMetni || 'Afyonkarahisar',
          }}
          onOdemeBasarili={async (paytrOid) => {
            setPaytrPenceresiAcik(false);
            await siparisleriVeritabaninaKaydet(hazirAdresMetni, 'odendi', paytrOid);
          }}
          onKapat={() => setPaytrPenceresiAcik(false)}
        />
      )}
      {testUyarisiAcik && (
        <TestAsamasiUyariModali
          acikMi={testUyarisiAcik}
          uyariAyari={uyariAyari}
          onKapat={() => setTestUyarisiAcik(false)}
          onAnaSayfayaDon={() => {
            setTestUyarisiAcik(false);
            onKapat();
            sepetPaneliKapat();
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('afyon_ana_sayfaya_don'));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
        />
      )}
      {eksikEvrakModali && (
        <EksikEvrakUyariModali
          acikMi={true}
          mutfakAdlari={eksikEvrakModali.mutfakAdlari}
          benzerUrunler={benzerSatisUrunleriBul(
            yemeklerListesi,
            mutfaklarListesi,
            eksikEvrakModali.engelliMutfakIdleri,
            eksikEvrakModali.engelliUrunler,
            4
          )}
          onSepeteEkle={async (urun) =>
            sepeteEkle(urun.mutfakId, urun.yemek.id, 1, Number(urun.yemek.fiyat || 0))
          }
          onKapat={async () => {
            const temizlenecekler = eksikEvrakModali.engelliMutfakIdleri;
            setEksikEvrakModali(null);
            if (!eksikSepetTemizlendiRef.current) {
              eksikSepetTemizlendiRef.current = true;
              for (const mutfakId of temizlenecekler) {
                await mutfakSepetiniTemizle(mutfakId);
              }
            }
            onKapat();
          }}
          onSatisaAcikUrunlereDon={async () => {
            const temizlenecekler = eksikEvrakModali.engelliMutfakIdleri;
            setEksikEvrakModali(null);
            if (!eksikSepetTemizlendiRef.current) {
              eksikSepetTemizlendiRef.current = true;
              for (const mutfakId of temizlenecekler) {
                await mutfakSepetiniTemizle(mutfakId);
              }
            }
            onKapat();
            sepetPaneliKapat();
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('afyon_ana_sayfaya_don'));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
        />
      )}
    </div>
  );

  if (typeof document === 'undefined') return modalIcerigi;
  return createPortal(modalIcerigi, document.body);
};
