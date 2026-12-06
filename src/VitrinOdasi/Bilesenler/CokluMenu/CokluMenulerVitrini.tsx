import React, { useState, useMemo, useRef } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { CokluMenuTipi } from '@/src/veritabani/VeriTipleri';
import { useCokluMenuler } from '@/src/MalzemeCekmeceleri/CokluMenu/useCokluMenuler';
import { sepetHafizasiKullan } from '@/src/OrtakHavuz/SepetHafizasi';
import { mutfakMolaDurumuGetir } from '@/src/MalzemeCekmeceleri/OnSiparisVePorsiyon/yemekStokDurumu';
import { useCanliDakika } from '@/src/MalzemeCekmeceleri/OnSiparisVePorsiyon/useCanliDakika';
import { CokluMenuKarti } from './CokluMenuKarti';
import { CokluMenuDetayModali } from './CokluMenuDetayModali';

interface CokluMenulerVitriniProps {
  mutfakId?: string;
  baslik?: string;
  kompaktMi?: boolean;
}

export const CokluMenulerVitrini: React.FC<CokluMenulerVitriniProps> = ({
  mutfakId,
  baslik = 'Menüler',
  kompaktMi = false,
}) => {
  const { cokluMenuler, yukleniyor } = useCokluMenuler(mutfakId);
  const { mutfaklarListesi } = sepetHafizasiKullan();
  const anlikDakika = useCanliDakika();
  const [seciliMenu, setSeciliMenu] = useState<CokluMenuTipi | null>(null);
  const kaydirmaKutusuRef = useRef<HTMLDivElement>(null);

  const siraliMenuler = useMemo(() => {
    const mutfakHaritasi = new Map(
      mutfaklarListesi.flatMap((m) => [
        ...(m.id ? [[m.id, m] as const] : []),
        ...(m.kimlik ? [[m.kimlik, m] as const] : []),
      ])
    );
    return [...cokluMenuler].sort((a, b) => {
      const aAcik = !mutfakMolaDurumuGetir(mutfakHaritasi.get(a.mutfak_id), anlikDakika).siparisEngelliMi ? 1 : 0;
      const bAcik = !mutfakMolaDurumuGetir(mutfakHaritasi.get(b.mutfak_id), anlikDakika).siparisEngelliMi ? 1 : 0;
      return bAcik - aAcik;
    });
  }, [cokluMenuler, mutfaklarListesi, anlikDakika]);

  const sagaKaydir = () => {
    if (kaydirmaKutusuRef.current) {
      kaydirmaKutusuRef.current.scrollBy({ left: 260, behavior: 'smooth' });
    }
  };

  if (yukleniyor || cokluMenuler.length === 0) {
    return null;
  }

  return (
    <section className={kompaktMi ? 'mb-6' : 'w-full py-3 px-4'}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <UtensilsCrossed className="w-4 h-4 text-amber-400" />
          <h3 className="text-white text-xs sm:text-sm font-bold tracking-wide">
            {baslik}
          </h3>
        </div>
        <span className="text-[11px] text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 rounded-full font-bold">
          {siraliMenuler.length} Menü
        </span>
      </div>

      <div className="relative">
        <div
          ref={kaydirmaKutusuRef}
          className={
            kompaktMi
              ? 'flex sm:grid grid-cols-1 md:grid-cols-2 gap-4 overflow-x-auto sm:overflow-x-visible no-scrollbar scroll-smooth pr-12 sm:pr-0'
              : 'flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4 overflow-x-auto sm:overflow-x-visible no-scrollbar scroll-smooth pr-12 sm:pr-0'
          }
        >
          {siraliMenuler.map((menu) => (
            <div key={menu.id} className="shrink-0 w-[280px] sm:w-auto">
              <CokluMenuKarti menu={menu} onSec={setSeciliMenu} />
            </div>
          ))}
        </div>

        {/* Sadece Mobilde Sağ Tarafta Sabit Ok İşareti (>) ile Yana Kaydırma Butonu */}
        <button
          type="button"
          onClick={sagaKaydir}
          className="sm:hidden absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#2A102E]/90 border border-[#521E5C] text-amber-400 hover:bg-[#481852] flex items-center justify-center shadow-lg backdrop-blur-md cursor-pointer transition-transform active:scale-95 z-10"
          title="Diğer Menüleri Gör"
          aria-label="Diğer Menüleri Gör"
        >
          <span className="text-sm font-extrabold">&gt;</span>
        </button>
      </div>

      {seciliMenu && (
        <CokluMenuDetayModali
          menu={seciliMenu}
          onKapat={() => setSeciliMenu(null)}
        />
      )}
    </section>
  );
};
