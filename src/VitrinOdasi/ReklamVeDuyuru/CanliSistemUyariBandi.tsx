import React, { useEffect, useRef } from 'react';
import { AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { useCanliSistemUyarisi } from '@/src/MalzemeCekmeceleri';

export const CanliSistemUyariBandi: React.FC = () => {
  const { uyariAyari, yukleniyor } = useCanliSistemUyarisi();
  const bandRef = useRef<HTMLElement>(null);

  const aktif = !yukleniyor && uyariAyari.aktif_mi && Boolean(uyariAyari.metin?.trim());

  useEffect(() => {
    if (aktif && bandRef.current) {
      const guncelle = () => {
        if (bandRef.current) {
          const yukseklik = bandRef.current.offsetHeight || 30;
          document.documentElement.style.setProperty('--sistem-uyari-yukseklik', `${yukseklik}px`);
        }
      };
      guncelle();
      window.addEventListener('resize', guncelle);
      return () => {
        window.removeEventListener('resize', guncelle);
        document.documentElement.style.setProperty('--sistem-uyari-yukseklik', '0px');
      };
    } else {
      document.documentElement.style.setProperty('--sistem-uyari-yukseklik', '0px');
    }
  }, [aktif, uyariAyari.metin]);

  if (!aktif) {
    return null;
  }

  const vurgu = uyariAyari.vurgu_tipi || 'uyari';
  const metin = uyariAyari.metin.trim();

  const stilSec = () => {
    switch (vurgu) {
      case 'acil':
        return {
          arkaplan: 'bg-gradient-to-r from-rose-700 via-red-600 to-rose-800 border-red-500/50',
          rozetArkaplan: 'bg-black/40 text-rose-200 border-rose-400/40',
          ikon: <AlertCircle className="w-3.5 h-3.5 text-rose-300 shrink-0" />,
          etiket: 'ACİL SİSTEM BİLDİRİMİ',
        };
      case 'bilgi':
        return {
          arkaplan: 'bg-gradient-to-r from-sky-700 via-indigo-700 to-blue-800 border-sky-400/40',
          rozetArkaplan: 'bg-black/40 text-sky-200 border-sky-300/40',
          ikon: <Info className="w-3.5 h-3.5 text-sky-300 shrink-0" />,
          etiket: 'SİSTEM BİLGİLENDİRMESİ',
        };
      case 'uyari':
      default:
        return {
          arkaplan: 'bg-gradient-to-r from-[#B45309] via-[#D97706] to-[#92400E] border-amber-300/40',
          rozetArkaplan: 'bg-black/40 text-amber-200 border-amber-400/40',
          ikon: <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />,
          etiket: 'CANLI TEST YAYINI',
        };
    }
  };

  const ayarlar = stilSec();

  return (
    <aside
      ref={bandRef}
      aria-label="Sistem Uyarı ve Test Bandı"
      className={`sticky top-0 z-[60] w-full py-1.5 px-2 sm:px-4 text-white border-b shadow-md overflow-hidden select-none backdrop-blur-md ${ayarlar.arkaplan}`}
    >
      <div className="w-full max-w-7xl mx-auto flex items-center gap-2 sm:gap-3 text-xs">
        {/* Sabit Sol Rozet */}
        <div
          className={`shrink-0 flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10px] sm:text-[11px] font-black tracking-wider uppercase shadow-xs ${ayarlar.rozetArkaplan}`}
        >
          <span className="w-2 h-2 rounded-full bg-red-400 animate-ping inline-block" />
          {ayarlar.ikon}
          <span>{ayarlar.etiket}</span>
        </div>

        {/* Kesintisiz Kayan Yazı Alanı */}
        <div className="flex-1 overflow-hidden relative whitespace-nowrap group cursor-default">
          <div className="inline-flex items-center gap-8 animate-sonsuz-kayma group-hover:[animation-play-state:paused]">
            <span className="font-bold tracking-wide text-[11px] sm:text-xs">
              {metin}
            </span>
            <span className="text-white/60 text-xs">•</span>
            <span className="font-bold tracking-wide text-[11px] sm:text-xs">
              {metin}
            </span>
            <span className="text-white/60 text-xs">•</span>
            <span className="font-bold tracking-wide text-[11px] sm:text-xs">
              {metin}
            </span>
            <span className="text-white/60 text-xs">•</span>
            <span className="font-bold tracking-wide text-[11px] sm:text-xs">
              {metin}
            </span>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes sonsuzKayma {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        .animate-sonsuz-kayma {
          display: inline-flex;
          animation: sonsuzKayma 28s linear infinite;
        }
      `}</style>
    </aside>
  );
};
