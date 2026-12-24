import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, User, AlertCircle, CheckCircle2 } from 'lucide-react';
import { kullaniciHafizasiKullan, type GoogleKullaniciTaslagi } from '@/src/OrtakHavuz/KullaniciHafizasi';
import { telefonGecerliMi } from '@/src/MalzemeCekmeceleri/Dogrulama/telefonDogrulayici';
import { epostaGecerliMi, epostaNormalizeEt } from '@/src/MalzemeCekmeceleri/Dogrulama/epostaDogrulayici';
import { SozlesmePenceresi } from '@/src/VitrinOdasi/Bilesenler';
import {
  onaylananSozlesmeleriGetir,
  tumZorunluSozlesmelerOnayliMi,
} from '@/src/VitrinOdasi/Bilesenler/HukukVeSozlesmeler/DinamikSozlesmeListesi';
import {
  botDenemeTemizle,
  botKorumaKontrolEt,
  hukukiLogKaydet,
  sozlesmeAnahtariOlustur,
  useCanliSozlesmeler,
  type HukukiSozlesme,
} from '@/src/MalzemeCekmeceleri';
import { GirisFormu } from './GirisFormu';
import { KayitFormu, GUVENLIK_SORULARI } from './KayitFormu';
import { SifremiUnuttumFormu } from './SifremiUnuttumFormu';
import { GoogleKayitTamamlaFormu } from './GoogleKayitTamamlaFormu';

export const KullaniciGirisPenceresi: React.FC = () => {
  const {
    pencereAcik,
    pencereKapat,
    girisYap,
    musteriGirisYap,
    googleIleGirisYap,
    googleKayitTamamla,
    kayitOl,
    yukleniyor,
    baslangicSekmesi,
  } = kullaniciHafizasiKullan();

  const { sozlesmeler: kayitSozlesmeleri, yukleniyor: sozlesmelerYukleniyor } =
    useCanliSozlesmeler('musteri_kayit');

  const [sekme, setSekme] = useState<'giris' | 'kayit'>('giris');
  const [hataMesaji, setHataMesaji] = useState('');
  const [basariMesaji, setBasariMesaji] = useState('');
  const [sifreUnuttumModu, setSifreUnuttumModu] = useState(false);
  const [googleTaslak, setGoogleTaslak] = useState<GoogleKullaniciTaslagi | null>(null);

  const [telefon, setTelefon] = useState('');
  const [eposta, setEposta] = useState('');
  const [sifre, setSifre] = useState('');
  const [adSoyad, setAdSoyad] = useState('');
  const [secilenSoru, setSecilenSoru] = useState(GUVENLIK_SORULARI[0]);
  const [kayitCevap, setKayitCevap] = useState('');
  const [okunanSozlesmeler, setOkunanSozlesmeler] = useState<Record<string, boolean>>({});
  const [onaylananSozlesmeler, setOnaylananSozlesmeler] = useState<Record<string, boolean>>({});
  const [aktifSozlesme, setAktifSozlesme] = useState<HukukiSozlesme | null>(null);
  const [botTuzak, setBotTuzak] = useState('');
  const formAcilisZamaniRef = useRef<number>(Date.now());

  useEffect(() => {
    if (pencereAcik) {
      if (baslangicSekmesi) setSekme(baslangicSekmesi);
      setHataMesaji('');
      setBasariMesaji('');
      setSifreUnuttumModu(false);
      setGoogleTaslak(null);
      setOkunanSozlesmeler({});
      setOnaylananSozlesmeler({});
      setAktifSozlesme(null);
      setBotTuzak('');
      formAcilisZamaniRef.current = Date.now();
    }
  }, [pencereAcik, baslangicSekmesi]);

  if (!pencereAcik) return null;

  const tumZorunluOnayli = tumZorunluSozlesmelerOnayliMi(
    kayitSozlesmeleri,
    okunanSozlesmeler,
    onaylananSozlesmeler,
    sozlesmelerYukleniyor
  );

  const sozlesmeOnayDegis = (sozlesme: HukukiSozlesme, onay: boolean) => {
    const anahtar = sozlesmeAnahtariOlustur(sozlesme);
    setHataMesaji('');
    setOnaylananSozlesmeler((onceki) => ({ ...onceki, [anahtar]: onay }));
  };

  const hukukiOnaylariKaydet = (tel: string, ad: string) => {
    const onaylananlar = onaylananSozlesmeleriGetir(
      kayitSozlesmeleri,
      okunanSozlesmeler,
      onaylananSozlesmeler
    );
    onaylananlar.forEach((soz) => {
      hukukiLogKaydet({
        sozlesmeTuru: soz.tur,
        sozlesmeVersiyonu: soz.versiyon,
        sozlesmeIcerik: soz.icerik,
        kullaniciTelefon: tel,
        kullaniciAdSoyad: ad,
        islemTuru: 'kayit',
        onaylandiMi: true,
      });
    });
  };

  const girisGonder = async (e: React.FormEvent) => {
    e.preventDefault();
    setHataMesaji('');
    setBasariMesaji('');
    const botKontrol = botKorumaKontrolEt({
      islemAnahtari: 'musteri_giris',
      tuzakDegeri: botTuzak,
      acilisZamaniMs: formAcilisZamaniRef.current,
      minSureMs: 800,
      maksDeneme: 5,
      pencereMs: 60000,
      kilitMs: 45000,
    });
    if (!botKontrol.izinVerildi) {
      setHataMesaji(botKontrol.hataMesaji || 'Güvenlik kontrolünden geçilemedi.');
      return;
    }
    if (!telefon.trim() || !sifre.trim()) {
      setHataMesaji('Lütfen telefon numaranızı ve şifrenizi giriniz.');
      return;
    }
    const telSonuc = telefonGecerliMi(telefon);
    if (!telSonuc.gecerli) {
      setHataMesaji(telSonuc.hata || 'Lütfen geçerli bir cep telefonu numarası giriniz.');
      return;
    }
    const sonuc = await musteriGirisYap(telefon, sifre);
    if (sonuc.basarili) {
      botDenemeTemizle('musteri_giris');
    } else {
      setHataMesaji(sonuc.mesaj);
    }
  };

  const googleGirisTiklandi = async () => {
    setHataMesaji('');
    setBasariMesaji('');
    const sonuc = await googleIleGirisYap();
    if (sonuc.durum === 'telefon_gerekli') {
      setGoogleTaslak(sonuc.taslak);
    } else if (sonuc.durum === 'hata') {
      setHataMesaji(sonuc.hataMesaji);
    }
  };

  const kayitGonder = async (e: React.FormEvent) => {
    e.preventDefault();
    setHataMesaji('');
    setBasariMesaji('');
    const botKontrol = botKorumaKontrolEt({
      islemAnahtari: 'musteri_kayit',
      tuzakDegeri: botTuzak,
      acilisZamaniMs: formAcilisZamaniRef.current,
      minSureMs: 1800,
      maksDeneme: 3,
      pencereMs: 120000,
      kilitMs: 60000,
    });
    if (!botKontrol.izinVerildi) {
      setHataMesaji(botKontrol.hataMesaji || 'Güvenlik kontrolünden geçilemedi.');
      return;
    }
    if (!adSoyad.trim() || !eposta.trim() || !telefon.trim() || !sifre.trim() || !kayitCevap.trim()) {
      setHataMesaji('Lütfen tüm zorunlu alanları ve güvenlik sorusu cevabını eksiksiz doldurunuz.');
      return;
    }
    const epostaSonuc = epostaGecerliMi(eposta);
    if (!epostaSonuc.gecerli) {
      setHataMesaji(epostaSonuc.hata || 'Lütfen geçerli bir e-posta adresi giriniz.');
      return;
    }
    const telSonuc = telefonGecerliMi(telefon);
    if (!telSonuc.gecerli) {
      setHataMesaji(telSonuc.hata || 'Lütfen geçerli bir cep telefonu numarası giriniz.');
      return;
    }
    if (sifre.trim().length < 4) {
      setHataMesaji('Şifreniz en az 4 karakter olmalıdır.');
      return;
    }
    if (!tumZorunluOnayli) {
      setHataMesaji('Kayıt işlemine devam edebilmek için ekrandaki tüm zorunlu sözleşmeleri açıp okuyarak onaylamanız gerekir.');
      return;
    }
    const basarili = await kayitOl({
      ad_soyad: adSoyad.trim(),
      eposta: epostaNormalizeEt(eposta),
      telefon: telefon.trim(),
      rol: 'musteri',
      sifre: sifre.trim(),
      guvenlik_sorusu: secilenSoru,
      guvenlik_cevabi: kayitCevap.trim(),
    });
    if (basarili) {
      botDenemeTemizle('musteri_kayit');
      hukukiOnaylariKaydet(telefon, adSoyad);
    } else {
      setHataMesaji('Kayıt oluşturulamadı. Bu telefon numarasına ait bir müşteri hesabı zaten kayıtlı olabilir.');
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[10050] overflow-y-auto select-none bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#180A1F] border border-[#521E5C] text-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-[#3E1646] bg-[#1A0A1D] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-[#DDAF53]" />
            <h3 className="font-bold text-base text-white">
              {googleTaslak
                ? 'Google Hesabını Tamamla'
                : sifreUnuttumModu
                ? 'Şifre Yeniden Oluşturma'
                : 'Afyon Ev Lezzetleri — Müşteri Girişi'}
            </h3>
          </div>
          <button
            type="button"
            onClick={pencereKapat}
            className="w-8 h-8 rounded-full bg-[#2A102E] hover:bg-[#4D1857] text-[#CFA353] hover:text-white flex items-center justify-center transition-colors cursor-pointer border border-[#521E5C]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {hataMesaji && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{hataMesaji}</span>
            </div>
          )}
          {basariMesaji && (
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{basariMesaji}</span>
            </div>
          )}

          {googleTaslak ? (
            <GoogleKayitTamamlaFormu
              taslak={googleTaslak}
              sozlesmeler={kayitSozlesmeleri}
              sozlesmelerYukleniyor={sozlesmelerYukleniyor}
              okunanSozlesmeler={okunanSozlesmeler}
              onaylananSozlesmeler={onaylananSozlesmeler}
              tumZorunluOnayli={tumZorunluOnayli}
              yukleniyor={yukleniyor}
              onSozlesmeOnayDegis={sozlesmeOnayDegis}
              onSozlesmeAc={setAktifSozlesme}
              onGeriDon={() => {
                setGoogleTaslak(null);
                setHataMesaji('');
              }}
              onHata={setHataMesaji}
              onTamamla={async (bilgiler) => {
                const sonuc = await googleKayitTamamla(bilgiler);
                if (sonuc.basarili) {
                  hukukiOnaylariKaydet(bilgiler.telefon, bilgiler.adSoyad);
                } else {
                  setHataMesaji(
                    sonuc.hataMesaji ||
                      'Kayıt tamamlanamadı. Lütfen bilgilerinizi kontrol edip tekrar deneyiniz.'
                  );
                }
              }}
            />
          ) : sifreUnuttumModu ? (
            <SifremiUnuttumFormu
              onGeriDon={() => {
                setSifreUnuttumModu(false);
                setHataMesaji('');
                setBasariMesaji('');
              }}
              onHata={setHataMesaji}
              onBasari={setBasariMesaji}
              onOtomatikGiris={girisYap}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#2A102E] border border-[#521E5C] rounded-xl text-xs font-bold">
                {(['giris', 'kayit'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setSekme(s);
                      setHataMesaji('');
                      setBotTuzak('');
                      formAcilisZamaniRef.current = Date.now();
                    }}
                    className={`py-2 rounded-lg transition-all cursor-pointer ${
                      sekme === s ? 'bg-[#6D237A] text-white shadow-md' : 'text-[#A872B5] hover:text-white'
                    }`}
                  >
                    {s === 'giris' ? 'Giriş Yap' : 'Yeni Kayıt Ol'}
                  </button>
                ))}
              </div>

              {sekme === 'giris' ? (
                <GirisFormu
                  telefon={telefon}
                  sifre={sifre}
                  botTuzak={botTuzak}
                  yukleniyor={yukleniyor}
                  onTelefonDegis={(val) => {
                    setHataMesaji('');
                    setTelefon(val);
                  }}
                  onSifreDegis={setSifre}
                  onBotTuzakDegis={setBotTuzak}
                  onGonder={girisGonder}
                  onSifremiUnuttum={() => {
                    setSifreUnuttumModu(true);
                    setHataMesaji('');
                  }}
                  onGoogleTikla={googleGirisTiklandi}
                />
              ) : (
                <KayitFormu
                  adSoyad={adSoyad}
                  eposta={eposta}
                  telefon={telefon}
                  sifre={sifre}
                  secilenSoru={secilenSoru}
                  kayitCevap={kayitCevap}
                  botTuzak={botTuzak}
                  sozlesmeler={kayitSozlesmeleri}
                  sozlesmelerYukleniyor={sozlesmelerYukleniyor}
                  okunanSozlesmeler={okunanSozlesmeler}
                  onaylananSozlesmeler={onaylananSozlesmeler}
                  tumZorunluOnayli={tumZorunluOnayli}
                  yukleniyor={yukleniyor}
                  onAdSoyadDegis={setAdSoyad}
                  onEpostaDegis={(val) => {
                    setHataMesaji('');
                    setEposta(val);
                  }}
                  onTelefonDegis={(val) => {
                    setHataMesaji('');
                    setTelefon(val);
                  }}
                  onSifreDegis={setSifre}
                  onSecilenSoruDegis={setSecilenSoru}
                  onKayitCevapDegis={setKayitCevap}
                  onBotTuzakDegis={setBotTuzak}
                  onSozlesmeOnayDegis={sozlesmeOnayDegis}
                  onSozlesmeAc={setAktifSozlesme}
                  onGonder={kayitGonder}
                  onGoogleTikla={googleGirisTiklandi}
                />
              )}
            </>
          )}
        </div>
      </div>

      <SozlesmePenceresi
        tur={aktifSozlesme?.tur || null}
        sozlesmeObj={aktifSozlesme}
        acikMi={Boolean(aktifSozlesme)}
        onKapat={() => setAktifSozlesme(null)}
        onOnayla={(soz) => {
          const anahtar = sozlesmeAnahtariOlustur(soz);
          setHataMesaji('');
          setOkunanSozlesmeler((onceki) => ({ ...onceki, [anahtar]: true }));
          setOnaylananSozlesmeler((onceki) => ({ ...onceki, [anahtar]: true }));
          setAktifSozlesme(null);
        }}
      />
    </div>,
    document.body
  );
};
