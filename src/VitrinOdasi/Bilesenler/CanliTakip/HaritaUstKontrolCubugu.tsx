import React from 'react';
import { Layers, Crosshair, Maximize2, Minimize2, Radio } from 'lucide-react';

interface HaritaUstKontrolCubuguProps {
  gpsAktifMi: boolean;
  uyduModuMu: boolean;
  tamEkranMi: boolean;
  onUyduDegistir: () => void;
  onTumunuGoster: () => void;
  onTamEkranDegistir: () => void;
}

export const HaritaUstKontrolCubugu: React.FC<HaritaUstKontrolCubuguProps> = ({
  gpsAktifMi,
  uyduModuMu,
  tamEkranMi,
  onUyduDegistir,
  onTumunuGoster,
  onTamEkranDegistir,
}) => {
  return (
    <div className="relative z-20 shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 bg-[#1C0821] border-b border-[#4A1C54]">
      <div className="flex items-center gap-2 min-w-0">
        <span className="relative flex w-2.5 h-2.5 shrink-0">
          {gpsAktifMi && (
            <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
          )}
          <span
            className={`relative inline-flex w-2.5 h-2.5 rounded-full ${
              gpsAktifMi ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
        </span>
        <Radio className="w-3.5 h-3.5 text-amber-300 shrink-0 hidden sm:block" />
        <span className="text-xs font-extrabold text-[#F5D28A] truncate">
          Canlı Kurye Haritası
        </span>
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
            gpsAktifMi
              ? 'bg-emerald-950/90 text-emerald-300 border-emerald-600/60'
              : 'bg-amber-950/90 text-amber-300 border-amber-600/60'
          }`}
        >
          {gpsAktifMi ? 'Canlı GPS' : 'Sinyal Aranıyor'}
        </span>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={onUyduDegistir}
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
            uyduModuMu
              ? 'bg-amber-500/20 text-amber-200 border-amber-400/70'
              : 'bg-[#361142] hover:bg-[#4A1859] text-purple-100 border-purple-500/50'
          }`}
          title={uyduModuMu ? 'Sokak Haritasına Geç' : 'Uydu Görünümüne Geç'}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{uyduModuMu ? 'Sokak Haritası' : 'Uydu Görünümü'}</span>
        </button>

        <button
          type="button"
          onClick={onTumunuGoster}
          className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 bg-[#361142] hover:bg-[#4A1859] text-amber-200 border border-amber-500/50 cursor-pointer transition-colors"
          title="Kurye ve teslimat adresini aynı ekrana sığdır"
        >
          <Crosshair className="w-3.5 h-3.5" />
          <span>Tümünü Göster</span>
        </button>

        <button
          type="button"
          onClick={onTamEkranDegistir}
          className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 bg-[#361142] hover:bg-[#4A1859] text-purple-100 border border-purple-500/50 cursor-pointer transition-colors"
          title={tamEkranMi ? 'Tam Ekrandan Çık' : 'Haritayı Tam Ekran Yap'}
        >
          {tamEkranMi ? (
            <>
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Küçült</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Tam Ekran</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
