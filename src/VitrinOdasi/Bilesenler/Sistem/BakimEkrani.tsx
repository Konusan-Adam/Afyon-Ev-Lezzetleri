import React from 'react';
import { Clock, RefreshCw, Wrench, AlertTriangle } from 'lucide-react';

interface BakimEkraniOzellikleri {
  baslik?: string;
  mesaj?: string;
  tahminiSure?: string;
  mod?: 'bakim' | 'hata';
  hataKodu?: string;
  kontrolEdiliyor?: boolean;
  onYenidenKontrolEt?: () => void;
  onSayfayiYenile?: () => void;
}

export const BakimEkrani: React.FC<BakimEkraniOzellikleri> = ({
  baslik,
  mesaj,
  tahminiSure,
  mod = 'bakim',
  hataKodu,
  kontrolEdiliyor = false,
  onYenidenKontrolEt,
  onSayfayiYenile,
}) => {
  const hataModu = mod === 'hata';
  const gosterilecekBaslik =
    baslik?.trim() ||
    (hataModu ? 'Kısa Bir Teknik Aksaklık Oluştu' : 'Kısa Bir Bakım Arasındayız');
  const gosterilecekMesaj =
    mesaj?.trim() ||
    (hataModu
      ? 'Ekibimiz durumdan otomatik olarak haberdar edildi ve üzerinde çalışıyor. Lütfen kısa süre sonra sayfayı yenileyin.'
      : 'Sizlere daha hızlı ve lezzetli bir deneyim sunmak için sistemimizi yeniliyoruz. Kısa süre içinde tekrar yayındayız.');

  const sayfayiYenile = () => {
    if (onSayfayiYenile) {
      onSayfayiYenile();
      return;
    }
    window.location.reload();
  };

  return (
    <main className="min-h-screen w-full bg-[#120415] text-white flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Yumuşak ortam ışığı */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-24 w-80 h-80 rounded-full bg-purple-700/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-24 w-80 h-80 rounded-full bg-amber-500/15 blur-3xl"
      />

      <section className="relative z-10 w-full max-w-lg rounded-3xl bg-gradient-to-b from-[#240B2D]/95 to-[#18071E]/95 border border-purple-700/40 shadow-2xl p-6 sm:p-9 text-center space-y-6">
        {/* Marka Logosu */}
        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            <img
              src="/marka_logosu.jpg"
              alt="Afyon Ev Lezzetleri"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-[#DDAF53]/60 shadow-lg"
            />
            <span
              className={`absolute -bottom-2 -right-2 w-8 h-8 rounded-xl flex items-center justify-center border shadow-md ${
                hataModu
                  ? 'bg-amber-950 border-amber-400/60 text-amber-300'
                  : 'bg-[#2C0E35] border-[#DDAF53]/60 text-[#F5D28A]'
              }`}
            >
              {hataModu ? (
                <AlertTriangle className="w-4 h-4" />
              ) : (
                <Wrench className="w-4 h-4" />
              )}
            </span>
          </div>
          <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#DDAF53]">
            Afyon Ev Lezzetleri
          </p>
        </div>

        {/* Başlık ve Mesaj */}
        <div className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
            {gosterilecekBaslik}
          </h1>
          <p className="text-sm sm:text-base text-purple-200/85 leading-relaxed max-w-md mx-auto">
            {gosterilecekMesaj}
          </p>
        </div>

        {/* Tahmini Süre veya Hata Referans Bilgisi */}
        {tahminiSure?.trim() && (
          <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#14061A]/90 border border-[#DDAF53]/35 text-[#F5D28A] text-sm font-bold">
            <Clock className="w-4 h-4 text-[#DDAF53] shrink-0" />
            <span>Tahmini Süre: {tahminiSure.trim()}</span>
          </div>
        )}

        {hataModu && hataKodu && (
          <p className="text-xs text-purple-300/65">
            Referans: <span className="font-mono text-purple-200/80">{hataKodu}</span>
          </p>
        )}

        {/* Eylem Butonları */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
          {onYenidenKontrolEt && !hataModu && (
            <button
              type="button"
              onClick={onYenidenKontrolEt}
              disabled={kontrolEdiliyor}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#DDAF53] to-[#C28F34] hover:from-[#ECC36A] hover:to-[#DDAF53] text-[#1C0721] font-extrabold text-sm shadow-lg transition-all cursor-pointer active:scale-[0.98] disabled:opacity-65"
            >
              <RefreshCw className={`w-4 h-4 ${kontrolEdiliyor ? 'animate-spin' : ''}`} />
              <span>{kontrolEdiliyor ? 'Kontrol Ediliyor...' : 'Tekrar Kontrol Et'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={sayfayiYenile}
            className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm transition-all cursor-pointer active:scale-[0.98] ${
              onYenidenKontrolEt && !hataModu
                ? 'bg-purple-900/50 hover:bg-purple-800/60 text-purple-100 border border-purple-600/40'
                : 'bg-gradient-to-r from-[#DDAF53] to-[#C28F34] hover:from-[#ECC36A] hover:to-[#DDAF53] text-[#1C0721] font-extrabold shadow-lg'
            }`}
          >
            <RefreshCw className="w-4 h-4" />
            <span>Sayfayı Yenile</span>
          </button>
        </div>

        <p className="text-xs text-purple-300/60 pt-2 border-t border-purple-900/50">
          Anlayışınız için teşekkür ederiz.
        </p>
      </section>
    </main>
  );
};
