import React from 'react';
import { X, Radio } from 'lucide-react';
import { GelAlSubesi } from '@/src/veritabani/SubeTipleri';
import { youtubeGomuluUrlUret } from '@/src/MalzemeCekmeceleri/Sube/youtubeYardimcisi';

interface SubeCanliYayinModaliProps {
  sube: GelAlSubesi;
  onKapat: () => void;
}

export const SubeCanliYayinModali: React.FC<SubeCanliYayinModaliProps> = ({
  sube,
  onKapat,
}) => {
  // Canlı yayın linkini YouTube'un izin verdiği güvenli embed formatına dönüştür
  const gomuluYayinLinki = youtubeGomuluUrlUret(sube.youtube_canli_yayin_linki) ||
    (sube.youtube_canli_yayin_linki?.includes('/embed/') ? sube.youtube_canli_yayin_linki : null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4 animate-in fade-in">
      <div className="w-full max-w-2xl bg-[#180A1F] border border-rose-500/50 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Başlık Barı */}
        <div className="p-3 sm:p-4 bg-[#200A28] border-b border-purple-900/50 flex items-center justify-between">
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600/20 text-rose-400 border border-rose-500/40 text-xs font-black uppercase tracking-wider animate-pulse">
            <Radio className="w-3.5 h-3.5" />
            <span>CANLI YAYIN</span>
          </span>
          <button
            type="button"
            onClick={onKapat}
            className="w-8 h-8 rounded-full bg-black/50 hover:bg-black text-purple-300 hover:text-white flex items-center justify-center border border-purple-800/60 cursor-pointer transition-colors"
            title="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Video Yayın Alanı */}
        <div className="relative aspect-video w-full bg-black flex items-center justify-center overflow-hidden">
          {gomuluYayinLinki ? (
            <iframe
              src={gomuluYayinLinki}
              title={`${sube.ad} Canlı Yayın`}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <div className="relative w-full h-full">
              <img
                src={sube.gorsel || '/marka_logosu.jpg'}
                alt={sube.ad}
                className="w-full h-full object-cover opacity-60"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent flex flex-col items-center justify-center text-center p-6 space-y-3">
                <div className="w-14 h-14 rounded-full bg-rose-600/30 border border-rose-500 flex items-center justify-center text-rose-400 animate-ping">
                  <Radio className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-white font-black text-base">Şube Tezgahı Canlı İzleniyor</h4>
                  <p className="text-xs text-purple-200/80 max-w-sm">
                    Bu şubemizde günlük taze bükmeler, ağzıaçıklar ve yöresel yemekler %100 hijyenik koşullarda hazırlanıp sıcak tezgaha servis edilmektedir.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Alt Bilgi */}
        <div className="p-3 sm:p-4 bg-[#14061A] border-t border-purple-900/50 flex items-center justify-between gap-3">
          <h3 className="text-white font-extrabold text-sm sm:text-base truncate min-w-0">
            {sube.ad} Kamerası
          </h3>
          <button
            type="button"
            onClick={onKapat}
            className="shrink-0 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-purple-900/40 hover:bg-purple-900/70 text-white font-bold text-xs sm:text-sm transition-all cursor-pointer active:scale-95"
          >
            Yayından Çık
          </button>
        </div>
      </div>
    </div>
  );
};
