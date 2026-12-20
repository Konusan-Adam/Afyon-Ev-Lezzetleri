import React from 'react';
import { Store, ArrowRight, Sparkles } from 'lucide-react';
import { GelAlSubesi } from '@/src/veritabani/SubeTipleri';
import { teslimatHafizasiKullan } from '@/src/OrtakHavuz/TeslimatHafizasi';
import { MIN_VITRIN_SUBE_SAYISI } from '@/src/MalzemeCekmeceleri/gelAlSubeleriGetir';
import { KompaktSubeKarti } from '../SubeVitrini/KompaktSubeKarti';

interface GelAlSubelerSeridiProps {
  enYakinSube?: GelAlSubesi | null;
  subeSecildi?: (sube: GelAlSubesi) => void;
  tumSubeleriAcTiklandi?: () => void;
}

export const GelAlSubelerSeridi: React.FC<GelAlSubelerSeridiProps> = ({
  enYakinSube,
  subeSecildi,
  tumSubeleriAcTiklandi,
}) => {
  const { gelAlSubeleri } = teslimatHafizasiKullan();

  if (!gelAlSubeleri || gelAlSubeleri.length < MIN_VITRIN_SUBE_SAYISI) return null;

  return (
    <section className="w-full py-2 px-4 space-y-3">
      {/* Başlık Satırı */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Store className="w-4 h-4 text-amber-400" />
          <h3 className="text-white text-xs sm:text-sm font-bold tracking-wide">
            Gel-Al & Dağıtım Şubelerimiz
          </h3>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
            <Sparkles className="w-2.5 h-2.5" />
            Gel-Al %10 İndirimli
          </span>
        </div>

        {tumSubeleriAcTiklandi && gelAlSubeleri.length > 3 && (
          <button
            type="button"
            onClick={tumSubeleriAcTiklandi}
            className="text-[11px] sm:text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>Tüm Şubeler ({gelAlSubeleri.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Şube Kartları Izgarası: Alttaki yemek kartlarıyla birebir aynı sütun genişliğinde ve hizasında */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {gelAlSubeleri.map((sube) => {
          const subeId = sube.id || sube.kimlik;
          const enYakinMi = Boolean(
            enYakinSube && (enYakinSube.id === subeId || enYakinSube.kimlik === subeId)
          );
          return (
            <KompaktSubeKarti
              key={subeId || sube.ad}
              sube={sube}
              enYakinMi={enYakinMi}
              onSec={(secilen) => subeSecildi && subeSecildi(secilen)}
            />
          );
        })}
      </div>
    </section>
  );
};
