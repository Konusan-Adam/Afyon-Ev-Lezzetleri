import React, { useState, useEffect, useRef } from 'react';
import { Compass, ShoppingBag, User, UserCheck, LogOut, ArrowRight, X, Building2, ChefHat, Heart, UtensilsCrossed } from 'lucide-react';
import { sepetHafizasiKullan } from '@/src/OrtakHavuz';
import { kullaniciHafizasiKullan } from '@/src/OrtakHavuz/KullaniciHafizasi';
import { aramaVeFiltreKullan } from '@/src/OrtakHavuz/AramaVeFiltreHafizasi';
import { useAktifSiparisSayisi } from '@/src/MalzemeCekmeceleri/useMusteriSiparisleri';
import { useCanliTopluSiparisAyarlari } from '@/src/MalzemeCekmeceleri/TopluSiparis';
import { MobilKesfetPenceresi } from './MobilKesfetPenceresi';
import { MobilAktifSiparisSeridi } from './MobilAktifSiparisSeridi';

interface MobilAltMenuOzellikleri {
  anasayfayaDon?: () => void;
  subelerTiklandi?: () => void;
  mutfaklarTiklandi?: () => void;
  aktifSekme?: 'kesfet' | 'subeler' | 'mutfaklar' | 'sepet' | 'hesap';
}

export const MobilAltMenu: React.FC<MobilAltMenuOzellikleri> = ({
  anasayfayaDon,
  subelerTiklandi,
  mutfaklarTiklandi,
  aktifSekme = 'kesfet',
}) => {
  const { toplamUrunSayisi, sepetPaneliAc } = sepetHafizasiKullan();
  const { aktifKullanici, pencereAc, panelDegistir, cikisYap } = kullaniciHafizasiKullan();
  const { } = aramaVeFiltreKullan();
  const { ayar: topluAyar } = useCanliTopluSiparisAyarlari();

  const [gorunur, setGorunur] = useState<boolean>(true);
  const [kesfetAcik, setKesfetAcik] = useState<boolean>(false);
  const [hesapMenusuAcik, setHesapMenusuAcik] = useState<boolean>(false);
  const sonMisafirTelefon = typeof window !== 'undefined' ? localStorage.getItem('afyon_son_misafir_telefon') || '' : '';
  const aktifSiparisSayisi = useAktifSiparisSayisi(
    aktifKullanici?.kimlik,
    aktifKullanici?.telefon || sonMisafirTelefon
  );
  const sonKaydirmaYRef = useRef<number>(0);

  useEffect(() => {
    const kaydirmaKontrol = () => {
      const simdikiY = window.scrollY;
      const fark = simdikiY - sonKaydirmaYRef.current;

      if (simdikiY < 30) {
        setGorunur(true);
      } else if (fark > 8) {
        setGorunur(false);
      } else if (fark < -8) {
        setGorunur(true);
      }

      sonKaydirmaYRef.current = simdikiY;
    };

    window.addEventListener('scroll', kaydirmaKontrol, { passive: true });
    return () => window.removeEventListener('scroll', kaydirmaKontrol);
  }, []);

  const kesfetTiklandi = () => {
    setKesfetAcik(true);
    if (anasayfayaDon) {
      anasayfayaDon();
    }
  };

  const subelerSekmesiTiklandi = () => {
    setKesfetAcik(false);
    if (subelerTiklandi) {
      subelerTiklandi();
    }
  };

  const mutfaklarSekmesiTiklandi = () => {
    setKesfetAcik(false);
    if (mutfaklarTiklandi) {
      mutfaklarTiklandi();
    }
  };

  const siparislerimTiklandi = () => {
    panelDegistir('musteri');
  };

  const hesapTiklandi = () => {
    if (!aktifKullanici) {
      pencereAc();
      return;
    }
    setHesapMenusuAcik(true);
  };

  const paneleGit = () => {
    setHesapMenusuAcik(false);
    panelDegistir('musteri');
  };

  const guvenliCikisYap = () => {
    setHesapMenusuAcik(false);
    cikisYap();
    panelDegistir('vitrin');
  };

  const aktifSiparisSeridiGoster =
    aktifSiparisSayisi > 0 && (!aktifKullanici || aktifKullanici.rol === 'musteri');

  return (
    <>
      {aktifSiparisSeridiGoster && (
        <MobilAktifSiparisSeridi
          aktifSiparisSayisi={aktifSiparisSayisi}
          takipTiklandi={siparislerimTiklandi}
          altMenuGorunur={gorunur}
        />
      )}

      <nav
        aria-label="Mobil Alt Gezinti Menüsü"
        className={`fixed bottom-0 left-0 right-0 z-40 lg:hidden h-16 bg-[#180A1F]/95 backdrop-blur-md border-t border-purple-900/40 px-2 shadow-2xl grid grid-cols-5 ${
          topluAyar.aktif_mi ? 'md:grid-cols-6' : 'md:grid-cols-5'
        } items-center transition-transform duration-300 ease-in-out ${
          gorunur ? 'translate-y-0' : 'translate-y-full pointer-events-none'
        }`}
      >
        {/* 1. Keşfet Butonu */}
        <button
          type="button"
          onClick={kesfetTiklandi}
          className={`flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer py-1 px-1 min-w-0 ${
            aktifSekme === 'kesfet' ? 'text-amber-400 font-bold' : 'text-purple-200 hover:text-white'
          }`}
        >
          <Compass className="w-5 h-5 stroke-[2.2]" />
          <span className="text-[10px] font-bold tracking-wide whitespace-nowrap">Keşfet</span>
        </button>

        {/* 1.1 Toplu Sipariş (Tablette Keşfet'in Yanında Alt Menü) */}
        {topluAyar.aktif_mi && (
          <button
            type="button"
            onClick={() => {
              setKesfetAcik(false);
              window.dispatchEvent(new CustomEvent('afyon_toplu_siparis_ac'));
            }}
            className="hidden md:flex flex-col items-center justify-center gap-1 text-amber-300 hover:text-amber-200 transition-colors cursor-pointer py-1 px-1 min-w-0"
          >
            <UtensilsCrossed className="w-5 h-5 stroke-[2.2]" />
            <span className="text-[10px] font-bold tracking-wide whitespace-nowrap">Toplu Sipariş</span>
          </button>
        )}

        {/* 2. Şubeler Butonu */}
        <button
          type="button"
          onClick={subelerSekmesiTiklandi}
          className={`flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer py-1 px-1 min-w-0 ${
            aktifSekme === 'subeler' ? 'text-amber-400 font-bold' : 'text-purple-200 hover:text-white'
          }`}
        >
          <Building2 className="w-5 h-5 stroke-[2.2]" />
          <span className="text-[10px] font-bold tracking-wide whitespace-nowrap">Şubeler</span>
        </button>

        {/* 3. Mutfaklar Butonu */}
        <button
          type="button"
          onClick={mutfaklarSekmesiTiklandi}
          className={`flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer py-1 px-1 min-w-0 ${
            aktifSekme === 'mutfaklar' ? 'text-amber-400 font-bold' : 'text-purple-200 hover:text-white'
          }`}
        >
          <ChefHat className="w-5 h-5 stroke-[2.2]" />
          <span className="text-[10px] font-bold tracking-wide whitespace-nowrap">Mutfaklar</span>
        </button>

        {/* 4. Sepet Butonu */}
        <button
          type="button"
          onClick={sepetPaneliAc}
          className="relative flex flex-col items-center justify-center gap-1 text-purple-200 hover:text-white transition-colors cursor-pointer py-1 px-1 min-w-0"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5 stroke-[2]" />
            {toplamUrunSayisi > 0 && (
              <span className="absolute -top-1.5 -right-2.5 bg-amber-400 text-[#180A1F] text-[10px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center shadow-md animate-pulse">
                {toplamUrunSayisi > 99 ? '99+' : toplamUrunSayisi}
              </span>
            )}
          </div>
          <span className="text-[10px] font-semibold tracking-wide whitespace-nowrap">Sepetim</span>
        </button>

        {/* 5. Kullanıcı / Giriş Butonu */}
        <button
          type="button"
          onClick={hesapTiklandi}
          className="flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer py-1 px-1 min-w-0"
        >
          {aktifKullanici ? (
            <>
              <UserCheck className="w-5 h-5 text-emerald-400 stroke-[2.2]" />
              <span className="text-[10px] font-semibold text-emerald-400 tracking-wide truncate max-w-full whitespace-nowrap">
                {aktifKullanici.ad_soyad.split(' ')[0]}
              </span>
            </>
          ) : (
            <>
              <User className="w-5 h-5 stroke-[2] text-purple-200" />
              <span className="text-[10px] font-semibold text-purple-200 tracking-wide whitespace-nowrap">Giriş Yap</span>
            </>
          )}
        </button>
      </nav>

      {/* 📱 HESAP ÇEKMECESİ */}
      {hesapMenusuAcik && aktifKullanici && (
        <div className="fixed inset-0 z-50 lg:hidden flex items-end justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-sm bg-[#1C0A23] border border-purple-800/60 rounded-3xl p-5 shadow-2xl space-y-4 animate-in slide-in-from-bottom-5">
            <div className="flex items-center justify-between border-b border-purple-900/50 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-purple-800 flex items-center justify-center text-white shadow-md">
                  <UserCheck className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm leading-tight">{aktifKullanici.ad_soyad}</h3>
                  <div className="flex items-center gap-2 pt-0.5">
                    <span className="text-[11px] text-purple-300">{aktifKullanici.telefon}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHesapMenusuAcik(false)}
                className="p-1.5 rounded-xl bg-purple-950/60 text-purple-300 hover:text-white border border-purple-800/40 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={paneleGit}
                className="w-full py-3 px-4 rounded-2xl bg-[#6D237A] hover:bg-[#852C94] text-white font-bold text-xs flex items-center justify-between border border-[#9633A7] shadow-lg cursor-pointer transition-all"
              >
                <span className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-emerald-300" />
                  <span>Siparişlerim & Profilim</span>
                </span>
                <ArrowRight className="w-4 h-4 text-purple-300" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setHesapMenusuAcik(false);
                  if (typeof window !== 'undefined') {
                    localStorage.setItem('afyon_musteri_paneli_sekme', 'favoriler');
                  }
                  panelDegistir('musteri');
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-[#2A0E32] hover:bg-[#3D1448] text-white font-bold text-xs flex items-center justify-between border border-purple-800/60 shadow-md cursor-pointer transition-all"
              >
                <span className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                  <span>Favori Lezzetlerim</span>
                </span>
                <ArrowRight className="w-4 h-4 text-purple-300" />
              </button>

              <button
                type="button"
                onClick={guvenliCikisYap}
                className="w-full py-2.5 px-4 rounded-2xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 font-bold text-xs flex items-center justify-center gap-2 border border-rose-900/50 cursor-pointer transition-all"
              >
                <LogOut className="w-4 h-4" />
                <span>Güvenli Çıkış Yap</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {kesfetAcik && <MobilKesfetPenceresi acik={kesfetAcik} kapat={() => setKesfetAcik(false)} />}
    </>
  );
};
