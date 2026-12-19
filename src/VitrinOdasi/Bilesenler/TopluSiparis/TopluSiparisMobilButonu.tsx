import React from 'react';
import { ArrowRight, UtensilsCrossed } from 'lucide-react';
import { temaHafizasiKullan } from '@/src/OrtakHavuz/TemaHafizasi';
import { useCanliTopluSiparisAyarlari } from '@/src/MalzemeCekmeceleri/TopluSiparis';

export const TopluSiparisMobilButonu: React.FC = () => {
  const { tema } = temaHafizasiKullan();
  const { ayar } = useCanliTopluSiparisAyarlari();
  const acikMi = tema === 'acik';

  if (!ayar.aktif_mi) return null;

  const modaliAc = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('afyon_toplu_siparis_ac'));
    }
  };

  return (
    <div className="px-4 mt-2 mb-3 md:hidden">
      <button
        type="button"
        onClick={modaliAc}
        className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
          acikMi
            ? 'bg-white hover:bg-amber-50 border-amber-300 text-gray-900 shadow-xs'
            : 'bg-[#220B27] hover:bg-[#2E1035] border-amber-500/35 text-white'
        }`}
      >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-[#FFB703] shrink-0">
          <UtensilsCrossed className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-extrabold truncate">
            {ayar.kartBaslik}
          </div>
          <div className={`text-[11px] truncate ${acikMi ? 'text-gray-600' : 'text-purple-200/80'}`}>
            {ayar.kartAltBaslik}
          </div>
        </div>
      </div>

      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FFB703] text-[#180A1F] text-[11px] font-black shrink-0 whitespace-nowrap">
        <span>{ayar.kartButonMetni}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </span>
      </button>
    </div>
  );
};
