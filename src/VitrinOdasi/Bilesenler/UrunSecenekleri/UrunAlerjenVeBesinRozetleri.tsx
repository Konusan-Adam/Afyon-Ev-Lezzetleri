import React from 'react';
import { Flame, AlertTriangle, ChefHat, Sparkles } from 'lucide-react';
import { Yemek } from '@/src/veritabani/VeriTipleri';
import { yemekBesinVeTarifiniCoz } from '@/src/veritabani/YemekBesinYardimcisi';

export type AlerjenBesinSekmeTipi = 'alerjen' | 'kalori' | 'tarif';

interface UrunAlerjenVeBesinRozetleriProps {
  yemek: Yemek;
  onRozetSecildi: (sekme: AlerjenBesinSekmeTipi) => void;
  aktifSekme?: AlerjenBesinSekmeTipi | null;
}

export const UrunAlerjenVeBesinRozetleri: React.FC<UrunAlerjenVeBesinRozetleriProps> = ({
  yemek,
  onRozetSecildi,
  aktifSekme,
}) => {
  const cozulmus = yemekBesinVeTarifiniCoz(yemek);
  const kaloriDegeri = cozulmus.kalori.kalori;
  const alerjenSayisi = cozulmus.alerjenler.length;
  const tarifVarMi = Boolean(cozulmus.tarif || (cozulmus.malzemeler && cozulmus.malzemeler.length > 0));

  return (
    <div className="w-full flex items-center gap-1.5 sm:gap-2 flex-wrap py-1">
      {/* 1. Kalori Rozeti */}
      {kaloriDegeri > 0 && (
        <button
          type="button"
          onClick={() => onRozetSecildi('kalori')}
          title="Besin değerleri ve kalori tablosunu görüntüle"
          className={`group inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] font-black whitespace-nowrap transition-all cursor-pointer shadow-sm active:scale-95 ${
            aktifSekme === 'kalori'
              ? 'bg-amber-500 text-black border border-amber-300 ring-2 ring-amber-400/30'
              : 'bg-amber-950/70 hover:bg-amber-900/80 text-amber-300 border border-amber-500/50 hover:border-amber-400'
          }`}
        >
          <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0 group-hover:animate-pulse" />
          <span>{kaloriDegeri} kcal</span>
        </button>
      )}

      {/* 2. Yasal Alerjen Uyarısı Rozeti */}
      <button
        type="button"
        onClick={() => onRozetSecildi('alerjen')}
        title="Yasal 14 alerjen uyarısı ve içerik tablosunu görüntüle"
        className={`group inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] font-black whitespace-nowrap transition-all cursor-pointer shadow-sm active:scale-95 ${
          aktifSekme === 'alerjen'
            ? 'bg-rose-500 text-white border border-rose-300 ring-2 ring-rose-400/30'
            : alerjenSayisi > 0
            ? 'bg-rose-950/70 hover:bg-rose-900/80 text-rose-300 border border-rose-500/50 hover:border-rose-400'
            : 'bg-emerald-950/70 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-500/50'
        }`}
      >
        <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
        <span>
          {alerjenSayisi > 0 ? `${alerjenSayisi} Alerjen` : 'Alerjen'}
        </span>
      </button>

      {/* 3. Anne Tarifi Rozeti */}
      {tarifVarMi && (
        <button
          type="button"
          onClick={() => onRozetSecildi('tarif')}
          title="Ev hanımının geleneksel pişirme hikayesi ve malzemeleri"
          className={`group inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] font-black whitespace-nowrap transition-all cursor-pointer shadow-sm active:scale-95 ${
            aktifSekme === 'tarif'
              ? 'bg-[#8F3CA5] text-white border border-purple-300 ring-2 ring-purple-400/30'
              : 'bg-[#2E0F36] hover:bg-[#43144F] text-purple-200 hover:text-amber-300 border border-purple-500/50 hover:border-amber-400/60'
          }`}
        >
          <ChefHat className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>Anne Tarifi</span>
          <Sparkles className="w-3 h-3 text-amber-400/80 shrink-0" />
        </button>
      )}
    </div>
  );
};
