import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, AlertCircle, Info, X, CheckCircle2, Home } from 'lucide-react';
import { SistemUyariBandiAyar } from '@/src/veritabani/VeriTipleri';

interface TestAsamasiUyariModaliProps {
  acikMi: boolean;
  uyariAyari: SistemUyariBandiAyar;
  onKapat: () => void;
  onAnaSayfayaDon?: () => void;
}

export const TestAsamasiUyariModali: React.FC<TestAsamasiUyariModaliProps> = ({
  acikMi,
  uyariAyari,
  onKapat,
  onAnaSayfayaDon,
}) => {
  useEffect(() => {
    if (!acikMi) return;
    const tusDinleyici = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onKapat();
    };
    window.addEventListener('keydown', tusDinleyici);
    return () => window.removeEventListener('keydown', tusDinleyici);
  }, [acikMi, onKapat]);

  if (!acikMi) return null;

  const vurgu = uyariAyari.vurgu_tipi || 'uyari';
  const gosterilecekMetin =
    uyariAyari.metin?.trim() ||
    'Sitemiz şu anda test aşamasındadır. Gerçek sipariş kabul edilmemektedir.';

  const tema =
    vurgu === 'acil'
      ? {
          ustSerit: 'from-rose-600 via-red-600 to-rose-700',
          cerceve: 'border-rose-500/60',
          ikonKutu: 'bg-rose-500/15 border-rose-500/40 text-rose-300',
          baslik: 'Sipariş Alımı Geçici Olarak Kapalı',
          etiket: 'ACİL SİSTEM BİLDİRİMİ',
          buton: 'from-rose-500 to-red-600 text-white shadow-rose-500/25',
          ikon: <AlertCircle className="w-8 h-8" />,
        }
      : vurgu === 'bilgi'
      ? {
          ustSerit: 'from-sky-500 via-indigo-600 to-blue-700',
          cerceve: 'border-sky-500/50',
          ikonKutu: 'bg-sky-500/15 border-sky-400/40 text-sky-300',
          baslik: 'Sistem Bilgilendirmesi',
          etiket: 'BİLGİLENDİRME',
          buton: 'from-sky-400 to-indigo-500 text-white shadow-sky-500/25',
          ikon: <Info className="w-8 h-8" />,
        }
      : {
          ustSerit: 'from-amber-500 via-orange-500 to-amber-600',
          cerceve: 'border-amber-400/60',
          ikonKutu: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
          baslik: 'Test Aşaması — Sipariş Alınmamaktadır',
          etiket: 'CANLI TEST YAYINI',
          buton: 'from-amber-400 via-amber-500 to-[#F5D28A] text-[#130713] shadow-amber-500/25',
          ikon: <AlertTriangle className="w-8 h-8" />,
        };

  const icerik = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="test-uyari-baslik"
      onClick={onKapat}
      className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 select-none animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-md bg-[#180A1F] border ${tema.cerceve} rounded-3xl shadow-2xl overflow-hidden text-white animate-in zoom-in-95 duration-200`}
      >
        <div className={`h-2 w-full bg-gradient-to-r ${tema.ustSerit}`} />

        <button
          type="button"
          onClick={onKapat}
          aria-label="Uyarı penceresini kapat"
          className="absolute top-5 right-4 w-9 h-9 rounded-full bg-[#2B1033] hover:bg-[#461854] text-purple-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-6 sm:p-7 text-center space-y-5">
          <div className="flex flex-col items-center gap-3">
            <div className={`w-16 h-16 rounded-2xl border flex items-center justify-center shadow-lg ${tema.ikonKutu}`}>
              {tema.ikon}
            </div>
            <span className="text-[11px] font-extrabold tracking-widest uppercase text-amber-300/90">
              {tema.etiket}
            </span>
            <h3 id="test-uyari-baslik" className="text-xl font-black text-white leading-snug text-balance">
              {tema.baslik}
            </h3>
          </div>

          <div className="bg-[#230E2C] border border-purple-800/60 rounded-2xl p-4">
            <p className="text-sm sm:text-base font-bold text-[#F5D28A] leading-relaxed">
              {gosterilecekMetin}
            </p>
          </div>

          <p className="text-xs text-purple-200/80 leading-relaxed">
            Sepetinizdeki ürünler korunmaktadır. Sistem canlı siparişe açıldığında ödemenizi güvenle tamamlayabilirsiniz.
          </p>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            {onAnaSayfayaDon && (
              <button
                type="button"
                onClick={onAnaSayfayaDon}
                className={`w-full sm:flex-1 min-h-[46px] py-3 px-4 rounded-xl font-black text-sm bg-gradient-to-r ${tema.buton} shadow-lg hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer`}
              >
                <Home className="w-4 h-4 shrink-0" />
                <span>Ana Sayfaya Dön</span>
              </button>
            )}
            <button
              type="button"
              onClick={onKapat}
              className={`w-full ${
                onAnaSayfayaDon
                  ? 'sm:flex-1 bg-[#280F30] hover:bg-[#3D1449] text-purple-200 hover:text-white border border-purple-700/50'
                  : `bg-gradient-to-r ${tema.buton} shadow-lg hover:brightness-110`
              } min-h-[46px] py-3 px-5 rounded-xl font-bold text-sm active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{onAnaSayfayaDon ? 'Sepette Kal' : 'Anladım, Kapat'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return icerik;
  return createPortal(icerik, document.body);
};
