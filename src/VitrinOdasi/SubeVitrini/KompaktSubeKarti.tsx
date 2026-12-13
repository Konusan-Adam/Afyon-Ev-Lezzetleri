import React from 'react';
import { Store, MapPin, ArrowRight, Ban, Clock, Sparkles } from 'lucide-react';
import { GelAlSubesi } from '@/src/veritabani/SubeTipleri';
import { calismaSaatiDurumuHesapla } from '@/src/MalzemeCekmeceleri/OnSiparisVePorsiyon/calismaSaatiKontrolu';
import { useCanliDakika } from '@/src/MalzemeCekmeceleri/OnSiparisVePorsiyon/useCanliDakika';

interface KompaktSubeKartiProps {
  sube: GelAlSubesi;
  enYakinMi?: boolean;
  onSec: (sube: GelAlSubesi) => void;
}

export const KompaktSubeKarti: React.FC<KompaktSubeKartiProps> = ({
  sube,
  enYakinMi,
  onSec,
}) => {
  const anlikDakika = useCanliDakika();
  const durum = calismaSaatiDurumuHesapla(sube, anlikDakika);
  const kapali = !durum.acikMi;
  const gorsel = sube.gorsel?.trim() || '/marka_logosu.jpg';

  return (
    <article
      onClick={() => onSec(sube)}
      className="group relative rounded-2xl overflow-hidden bg-[#1E0926] border border-[#521E5C]/70 hover:border-amber-400/60 shadow-lg hover:shadow-2xl hover:shadow-purple-950/60 transition-all duration-300 cursor-pointer flex flex-col justify-between"
    >
      {/* Üst: Geniş Kapak Afişi */}
      <div className="relative h-24 sm:h-26 w-full overflow-hidden bg-purple-950">
        <img
          src={gorsel}
          alt={sube.ad}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          onError={(e) => {
            (e.target as HTMLImageElement).src = '/marka_logosu.jpg';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1E0926] via-transparent to-black/50 pointer-events-none" />

        {/* Sol Üst: Açık / Kapalı Durumu */}
        <div className="absolute top-2 left-2 z-10">
          {kapali ? (
            <span className="px-2 py-0.5 rounded-lg text-[9px] font-black bg-rose-950/90 text-rose-200 border border-rose-500/60 flex items-center gap-1 shadow-md backdrop-blur-xs">
              <Ban className="w-2.5 h-2.5 text-rose-400" />
              <span>{durum.kapaliEtiketi}</span>
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-lg text-[9px] font-black bg-emerald-950/90 text-emerald-300 border border-emerald-500/50 flex items-center gap-1 shadow-md backdrop-blur-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Açık</span>
            </span>
          )}
        </div>

        {/* Sağ Üst: En Yakın / İndirim Rozeti */}
        <div className="absolute top-2 right-2 z-10 flex items-center gap-1">
          {enYakinMi && (
            <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-amber-500 text-black shadow-md">
              En Yakın
            </span>
          )}
          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/70 backdrop-blur-xs text-amber-300 border border-amber-400/40 flex items-center gap-1">
            <Sparkles className="w-2.5 h-2.5" />
            <span>%10 Gel-Al</span>
          </span>
        </div>

        {/* Sol Alt: Mahalle Rozeti */}
        <div className="absolute bottom-1.5 left-2 z-10">
          <span className="px-2 py-0.5 rounded bg-[#240E2A]/90 text-[9px] font-bold text-purple-200 border border-purple-700/50 flex items-center gap-1 shadow-sm">
            <Store className="w-2.5 h-2.5 text-amber-400 shrink-0" />
            <span className="truncate max-w-[160px]">{sube.mahalle || sube.ilce || 'Afyonkarahisar'}</span>
          </span>
        </div>
      </div>

      {/* Alt: Şube Bilgileri ve Eylem Satırı */}
      <div className="p-3 flex flex-col justify-between flex-1 gap-2">
        <div>
          <h4 className="text-white font-extrabold text-sm sm:text-base line-clamp-1 group-hover:text-amber-300 transition-colors">
            {sube.ad}
          </h4>
          <p className="text-[11px] text-purple-200/70 line-clamp-1 mt-0.5 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-purple-400 shrink-0" />
            <span className="truncate">{sube.adres}</span>
          </p>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-purple-900/40 gap-2">
          <div className="flex items-center gap-1 text-[11px] text-purple-300/80">
            <Clock className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
            <span>{sube.calisma_saatleri || '07:00 - 19:00'}</span>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 group-hover:brightness-110 text-gray-950 font-black text-xs flex items-center gap-1 transition-all shadow-md shadow-amber-500/20 shrink-0">
            <span>Şubeye Git</span>
            <ArrowRight className="w-3 h-3" />
          </div>
        </div>
      </div>
    </article>
  );
};
