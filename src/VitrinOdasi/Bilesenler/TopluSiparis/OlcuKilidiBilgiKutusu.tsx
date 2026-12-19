import React from 'react';
import { Lock, Scale } from 'lucide-react';
import { TopluOlcuBirimi } from '@/src/MalzemeCekmeceleri/TopluSiparis';

interface OlcuKilidiBilgiKutusuOzellikleri {
  birim: TopluOlcuBirimi;
  birimEtiketi: string;
  standartAciklama: string;
  minGramaj: number;
  birimFiyat: number;
}

export const OlcuKilidiBilgiKutusu: React.FC<OlcuKilidiBilgiKutusuOzellikleri> = ({
  birimEtiketi,
  standartAciklama,
  minGramaj,
  birimFiyat,
}) => {
  return (
    <div className="rounded-xl border border-amber-500/30 bg-[#230E2A] p-3.5 space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>Sabit Ölçü Standardı: {birimEtiketi}</span>
        </div>
        <span className="text-xs font-bold text-white tabular-nums">
          {birimFiyat.toLocaleString('tr-TR')} ₺ / {birimEtiketi}
        </span>
      </div>

      <p className="text-xs text-purple-100/90 leading-relaxed">{standartAciklama}</p>

      <div className="flex items-center gap-2 text-[11px] text-purple-300/90 pt-1 border-t border-purple-900/50 tabular-nums">
        <Scale className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span>Sabit Gramaj: En az {minGramaj} gr</span>
        <span aria-hidden="true">·</span>
        <span>Standart boy ve tek tip ambalaj</span>
      </div>
    </div>
  );
};
