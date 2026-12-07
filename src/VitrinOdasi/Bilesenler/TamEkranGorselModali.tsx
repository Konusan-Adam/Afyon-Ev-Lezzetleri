import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { gorselUrlGuvenliYap } from '@/src/MalzemeCekmeceleri/sunucuGorselYukleyici';

export interface TamEkranGorselOgesi {
  url: string;
  baslik?: string;
  altBilgi?: string;
}

interface TamEkranGorselModaliProps {
  acik: boolean;
  gorseller: TamEkranGorselOgesi[];
  baslangicIndeksi?: number;
  onKapat: () => void;
}

export const TamEkranGorselModali: React.FC<TamEkranGorselModaliProps> = ({
  acik,
  gorseller,
  baslangicIndeksi = 0,
  onKapat,
}) => {
  const gecerliGorseller = gorseller.filter((g) => Boolean(g?.url?.trim()));
  const [aktifIndeks, setAktifIndeks] = useState(baslangicIndeksi);

  useEffect(() => {
    if (!acik) return;
    const sinirliIndeks = Math.max(0, Math.min(baslangicIndeksi, Math.max(0, gecerliGorseller.length - 1)));
    setAktifIndeks(sinirliIndeks);
  }, [acik, baslangicIndeksi, gecerliGorseller.length]);

  useEffect(() => {
    if (!acik) return;
    const oncekiTasma = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const tusDinleyici = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onKapat();
      } else if (e.key === 'ArrowLeft' && gecerliGorseller.length > 1) {
        setAktifIndeks((i) => (i - 1 + gecerliGorseller.length) % gecerliGorseller.length);
      } else if (e.key === 'ArrowRight' && gecerliGorseller.length > 1) {
        setAktifIndeks((i) => (i + 1) % gecerliGorseller.length);
      }
    };

    window.addEventListener('keydown', tusDinleyici);
    return () => {
      document.body.style.overflow = oncekiTasma;
      window.removeEventListener('keydown', tusDinleyici);
    };
  }, [acik, gecerliGorseller.length, onKapat]);

  if (!acik || gecerliGorseller.length === 0) return null;

  const guvenliIndeks = Math.max(0, Math.min(aktifIndeks, gecerliGorseller.length - 1));
  const aktifGorsel = gecerliGorseller[guvenliIndeks];
  const gorselSrc = gorselUrlGuvenliYap(aktifGorsel.url) || '/marka_logosu.jpg';
  const cokluMu = gecerliGorseller.length > 1;

  const oncekiGorsel = (e: React.MouseEvent) => {
    e.stopPropagation();
    setAktifIndeks((i) => (i - 1 + gecerliGorseller.length) % gecerliGorseller.length);
  };

  const sonrakiGorsel = (e: React.MouseEvent) => {
    e.stopPropagation();
    setAktifIndeks((i) => (i + 1) % gecerliGorseller.length);
  };

  const icerik = (
    <div
      className="fixed inset-0 z-[120] bg-black/95 backdrop-blur-md flex flex-col justify-between select-none animate-fadeIn"
      onClick={(e) => {
        e.stopPropagation();
        onKapat();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={aktifGorsel.baslik || 'Tam Ekran Görsel'}
    >
      {/* Üst Başlık ve Kapatma Barı */}
      <div
        className="flex items-center justify-between gap-3 px-4 py-3.5 bg-gradient-to-b from-black/80 to-transparent shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          {aktifGorsel.baslik && (
            <h3 className="text-white text-sm sm:text-base font-extrabold truncate">
              {aktifGorsel.baslik}
            </h3>
          )}
          <div className="flex items-center gap-2 text-xs text-purple-200/80">
            {aktifGorsel.altBilgi && <span className="truncate">{aktifGorsel.altBilgi}</span>}
            {cokluMu && (
              <span className="text-amber-300 font-bold shrink-0">
                {guvenliIndeks + 1} / {gecerliGorseller.length}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onKapat();
          }}
          className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          aria-label="Tam ekran görseli kapat"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Orta Tam Ekran Görsel Alanı */}
      <div className="relative flex-1 flex items-center justify-center px-3 sm:px-12 py-2 overflow-hidden">
        {cokluMu && (
          <button
            type="button"
            onClick={oncekiGorsel}
            className="absolute left-2 sm:left-4 z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/70 hover:bg-black/90 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shadow-lg"
            aria-label="Önceki görsel"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        <img
          src={gorselSrc}
          alt={aktifGorsel.baslik || 'Ürün görseli'}
          onClick={(e) => e.stopPropagation()}
          onError={(e) => {
            (e.target as HTMLImageElement).src = '/marka_logosu.jpg';
          }}
          className="max-w-full max-h-[76dvh] sm:max-h-[80dvh] object-contain rounded-2xl shadow-2xl"
        />

        {cokluMu && (
          <button
            type="button"
            onClick={sonrakiGorsel}
            className="absolute right-2 sm:right-4 z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/70 hover:bg-black/90 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shadow-lg"
            aria-label="Sonraki görsel"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Alt Küçük Önizleme Şeridi (Çoklu Görsellerde) */}
      {cokluMu ? (
        <div
          className="px-4 py-3 bg-gradient-to-t from-black/90 to-transparent flex items-center justify-center gap-2 overflow-x-auto shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {gecerliGorseller.map((oge, idx) => {
            const kucukUrl = gorselUrlGuvenliYap(oge.url) || '/marka_logosu.jpg';
            const secili = idx === guvenliIndeks;
            return (
              <button
                key={`${idx}-${oge.url}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setAktifIndeks(idx);
                }}
                className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                  secili
                    ? 'border-amber-400 scale-105 shadow-lg shadow-amber-500/30'
                    : 'border-white/20 opacity-60 hover:opacity-100'
                }`}
                aria-label={oge.baslik || `Görsel ${idx + 1}`}
              >
                <img
                  src={kucukUrl}
                  alt={oge.baslik || `Görsel ${idx + 1}`}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/marka_logosu.jpg';
                  }}
                />
              </button>
            );
          })}
        </div>
      ) : (
        <div className="h-4 shrink-0" />
      )}
    </div>
  );

  if (typeof document === 'undefined') return icerik;
  return createPortal(icerik, document.body);
};
