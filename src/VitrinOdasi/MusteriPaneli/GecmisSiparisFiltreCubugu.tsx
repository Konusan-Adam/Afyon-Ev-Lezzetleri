import React from 'react';
import { Search, X } from 'lucide-react';

export type GecmisSiparisFiltresi = 'tumu' | 'teslim' | 'iptal';

interface Props {
  aramaMetni: string;
  onAramaDegis: (deger: string) => void;
  durumFiltresi: GecmisSiparisFiltresi;
  onFiltreDegis: (filtre: GecmisSiparisFiltresi) => void;
  sayilar: { tumu: number; teslim: number; iptal: number };
}

export const GecmisSiparisFiltreCubugu: React.FC<Props> = ({
  aramaMetni,
  onAramaDegis,
  durumFiltresi,
  onFiltreDegis,
  sayilar,
}) => {
  const filtreler: Array<{ id: GecmisSiparisFiltresi; etiket: string; sayi: number }> = [
    { id: 'tumu', etiket: 'Tümü', sayi: sayilar.tumu },
    { id: 'teslim', etiket: 'Teslim Edilenler', sayi: sayilar.teslim },
    { id: 'iptal', etiket: 'İptal Edilenler', sayi: sayilar.iptal },
  ];

  return (
    <div className="bg-[#180A1F] border border-purple-900/40 rounded-2xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
      <div className="relative flex-1">
        <Search className="w-3.5 h-3.5 text-purple-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={aramaMetni}
          onChange={(e) => onAramaDegis(e.target.value)}
          placeholder="Sipariş kodu, mutfak veya yemek ara..."
          className="w-full bg-[#130713] border border-purple-900/50 rounded-xl pl-8 pr-8 py-2 text-xs text-white placeholder:text-purple-400/50 focus:outline-none focus:border-amber-400"
        />
        {aramaMetni && (
          <button
            type="button"
            onClick={() => onAramaDegis('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-purple-400 hover:text-white cursor-pointer"
            aria-label="Aramayı temizle"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
        {filtreler.map((f) => {
          const aktif = durumFiltresi === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onFiltreDegis(f.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                aktif
                  ? 'bg-[#6D237A] text-white border border-amber-400/60'
                  : 'bg-[#130713] text-purple-300 border border-purple-900/40 hover:text-white'
              }`}
            >
              {f.etiket} ({f.sayi})
            </button>
          );
        })}
      </div>
    </div>
  );
};
