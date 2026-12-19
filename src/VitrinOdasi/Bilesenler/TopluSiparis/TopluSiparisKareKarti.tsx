import React from 'react';
import { ArrowRight, Scale, UtensilsCrossed } from 'lucide-react';
import { temaHafizasiKullan } from '@/src/OrtakHavuz/TemaHafizasi';
import { useCanliTopluSiparisAyarlari } from '@/src/MalzemeCekmeceleri/TopluSiparis';

export const TopluSiparisKareKarti: React.FC = () => {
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
    <div
      onClick={modaliAc}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          modaliAc();
        }
      }}
      className={`w-full rounded-2xl overflow-hidden border shadow-lg transition-all duration-200 relative mb-4 hidden lg:block cursor-pointer group ${
        acikMi
          ? 'bg-white border-amber-200 shadow-amber-900/5 text-gray-900'
          : 'bg-[#230C28] border-purple-900/60 shadow-purple-950/40 text-white'
      }`}
    >
      {/* Görsel Alanı (Kare Reklam İle Birebir h-32 Ölçüsü) */}
      <div className="relative w-full h-32 overflow-hidden bg-gradient-to-br from-[#3B1245] via-[#270B2E] to-[#16061A] flex items-center justify-center">
        <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-amber-500/10" />
        <div className="absolute -left-6 -bottom-8 w-28 h-28 rounded-full bg-purple-500/10" />

        <div className="relative z-10 flex items-center gap-3.5 px-4">
          <div className="w-14 h-14 rounded-2xl bg-[#18081C]/90 border border-amber-400/35 flex items-center justify-center text-[#FFB703] shadow-md group-hover:scale-105 transition-transform shrink-0">
            <UtensilsCrossed className="w-7 h-7" />
          </div>
          <div className="space-y-1 text-left">
            <div className="text-[11px] font-bold text-amber-300 tracking-wide">
              {ayar.olcuKurallari.adet.birimEtiketi} · {ayar.olcuKurallari.kg.birimEtiketi} · {ayar.olcuKurallari.porsiyon.birimEtiketi}
            </div>
            <div className="text-sm font-extrabold text-white leading-tight">
              {ayar.kartAltBaslik}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-purple-200/80">
              <Scale className="w-3 h-3 text-amber-400 shrink-0" />
              <span>Sabit gramaj ve tek tip ambalaj</span>
            </div>
          </div>
        </div>
      </div>

      {/* İçerik & Aksiyon Butonu (Kare Reklam İle Birebir Düzen) */}
      <div className="p-3.5 space-y-2.5">
        <div>
          <h4 className="font-black text-sm tracking-wide leading-tight line-clamp-1">
            {ayar.kartBaslik}
          </h4>
          <p
            className={`text-xs line-clamp-2 min-h-[2rem] mt-1 leading-relaxed ${
              acikMi ? 'text-gray-600' : 'text-purple-200/75'
            }`}
          >
            {ayar.kartAciklama}
          </p>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] font-semibold text-amber-400">{ayar.kartRozetMetni}</span>
          <span className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 group-hover:bg-amber-400 text-purple-950 font-black text-xs transition-all shadow-md">
            <span>{ayar.kartButonMetni}</span>
            <ArrowRight className="w-3 h-3" />
          </span>
        </div>
      </div>
    </div>
  );
};
