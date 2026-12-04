import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { useCanliSistemUyarisi } from '@/src/MalzemeCekmeceleri';

export const CanliSistemUyariBandi: React.FC = () => {
  const { uyariAyari, yukleniyor } = useCanliSistemUyarisi();
  const bandRef = useRef<HTMLElement>(null);
  const kayanSeritRef = useRef<HTMLDivElement>(null);
  const [animasyonSuresi, setAnimasyonSuresi] = useState<number>(45);

  const aktif = !yukleniyor && uyariAyari.aktif_mi && Boolean(uyariAyari.metin?.trim());
  const metin = (uyariAyari.metin || '').trim();

  useEffect(() => {
    if (aktif && bandRef.current) {
      const yukseklikGuncelle = () => {
        if (bandRef.current) {
          const yukseklik = bandRef.current.offsetHeight || 30;
          document.documentElement.style.setProperty('--sistem-uyari-yukseklik', `${yukseklik}px`);
        }
      };

      const hizGuncelle = () => {
        if (kayanSeritRef.current) {
          const yariGenislik = kayanSeritRef.current.scrollWidth / 2;
          if (yariGenislik > 0) {
            // Saniyede ~38px hız ile mobilde ve masaüstünde rahat okunabilir akış
            const sure = Math.max(20, Math.round(yariGenislik / 38));
            setAnimasyonSuresi(sure);
          }
        }
      };

      yukseklikGuncelle();
      hizGuncelle();

      let gozlemci: ResizeObserver | null = null;
      if (typeof ResizeObserver !== 'undefined') {
        gozlemci = new ResizeObserver(() => {
          yukseklikGuncelle();
          hizGuncelle();
        });
        gozlemci.observe(bandRef.current);
      }

      window.addEventListener('resize', yukseklikGuncelle);
      window.addEventListener('resize', hizGuncelle);
      return () => {
        gozlemci?.disconnect();
        window.removeEventListener('resize', yukseklikGuncelle);
        window.removeEventListener('resize', hizGuncelle);
        document.documentElement.style.setProperty('--sistem-uyari-yukseklik', '0px');
      };
    } else {
      document.documentElement.style.setProperty('--sistem-uyari-yukseklik', '0px');
    }
  }, [aktif, metin]);

  if (!aktif) {
    return null;
  }

  const vurgu = uyariAyari.vurgu_tipi || 'uyari';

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
      className={`sticky top-0 z-[60] w-full py-1.5 px-2.5 sm:px-4 text-white border-b shadow-md overflow-hidden select-none backdrop-blur-md ${ayarlar.arkaplan}`}
    >
      <div className="w-full max-w-7xl mx-auto flex flex-col sm:flex-row items-center gap-1 sm:gap-3 text-xs">
        {/* Üst/Sol Sabit Rozet */}
        <div
          className={`shrink-0 flex items-center justify-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[10px] sm:text-[11px] font-black tracking-wider uppercase shadow-xs ${ayarlar.rozetArkaplan}`}
        >
          <span className="w-2 h-2 rounded-full bg-red-400 animate-ping inline-block" />
          {ayarlar.ikon}
          <span>{ayarlar.etiket}</span>
        </div>

        {/* Alt/Sağ Kesintisiz Kayan Yazı Alanı */}
        <div className="w-full sm:flex-1 overflow-hidden relative whitespace-nowrap group cursor-default py-0.5 sm:py-0">
          <div
            ref={kayanSeritRef}
            style={{ animationDuration: `${animasyonSuresi}s` }}
            className="inline-flex items-center gap-8 animate-sonsuz-kayma group-hover:[animation-play-state:paused]"
          >
            <span className="font-bold tracking-wide text-xs">
              {metin}
            </span>
            <span className="text-white/60 text-xs">•</span>
            <span className="font-bold tracking-wide text-xs">
              {metin}
            </span>
            <span className="text-white/60 text-xs">•</span>
            <span className="font-bold tracking-wide text-xs">
              {metin}
            </span>
            <span className="text-white/60 text-xs">•</span>
            <span className="font-bold tracking-wide text-xs">
              {metin}
            </span>
            <span className="text-white/60 text-xs">•</span>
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
          animation-name: sonsuzKayma;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
      `}</style>
    </aside>
  );
};

