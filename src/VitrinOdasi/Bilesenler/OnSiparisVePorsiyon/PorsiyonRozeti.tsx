import React from 'react';
import { Flame, AlertCircle } from 'lucide-react';

interface Props {
  yemekId?: string;
  birim?: string;
  sinirsizMi?: boolean;
  kalanStok?: number;
  stoktaVarMi?: boolean;
  tukendiMiProp?: boolean;
}

export const PorsiyonRozeti: React.FC<Props> = ({
  birim,
  sinirsizMi,
  kalanStok,
  stoktaVarMi,
  tukendiMiProp,
}) => {
  const aktifBirim = birim?.trim() || 'Porsiyon';
  const stokTakibiVar = sinirsizMi !== true && typeof kalanStok === 'number' && !Number.isNaN(kalanStok);
  const tukendiMi =
    stoktaVarMi === false ||
    tukendiMiProp === true ||
    (stokTakibiVar && Number(kalanStok) <= 0);

  if (tukendiMi) {
    return (
      <div className="bg-rose-950/90 backdrop-blur-md border border-rose-500/60 px-2 py-0.5 rounded-lg flex items-center gap-1 text-[10px] font-extrabold text-rose-300 shadow-lg">
        <AlertCircle className="w-3 h-3 text-rose-400" />
        <span>Tükendi</span>
      </div>
    );
  }

  if (!stokTakibiVar || kalanStok === undefined) {
    return null;
  }

  if (kalanStok >= 10) {
    return (
      <div className="bg-emerald-950/90 backdrop-blur-md border border-emerald-500/60 px-2 py-0.5 rounded-lg flex items-center gap-1 text-[10px] font-extrabold text-emerald-300 shadow-lg">
        <Flame className="w-3 h-3 text-emerald-400" />
        <span>{kalanStok} {aktifBirim} Stokta</span>
      </div>
    );
  }

  return (
    <div className="bg-rose-950/90 backdrop-blur-md border border-rose-500/80 px-2 py-0.5 rounded-lg flex items-center gap-1 text-[10px] font-black text-rose-200 shadow-lg animate-pulse">
      <Flame className="w-3 h-3 text-rose-400 fill-rose-400" />
      <span>Son {kalanStok} {aktifBirim} Kaldı</span>
    </div>
  );
};
