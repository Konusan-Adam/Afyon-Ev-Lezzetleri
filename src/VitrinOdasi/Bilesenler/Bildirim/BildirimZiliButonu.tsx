import React from 'react';
import { Bell } from 'lucide-react';
import { useSistemBildirimleri } from '@/src/MalzemeCekmeceleri/Bildirim/useSistemBildirimleri';

interface BildirimZiliButonuProps {
  tema?: 'koyu' | 'acik';
  kompakt?: boolean;
  onClick?: () => void;
}

export const BildirimZiliButonu: React.FC<BildirimZiliButonuProps> = ({
  tema = 'koyu',
  kompakt = false,
  onClick,
}) => {
  const { bildirimler, okunmamisSayisi } = useSistemBildirimleri();
  const acikMi = tema === 'acik';

  if (!bildirimler || bildirimler.length === 0) {
    return null;
  }

  const ac = () => {
    if (onClick) {
      onClick();
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('afyon_bildirim_kutusu_ac'));
    }
  };

  if (kompakt) {
    return (
      <button
        type="button"
        onClick={ac}
        aria-label="Bildirimler"
        title="Bildirimler ve Duyurular"
        className="relative w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
      >
        <Bell className="w-4 h-4 text-[#FFB800]" />
        {okunmamisSayisi > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-amber-400 text-[#180A1F] text-[10px] font-black tabular-nums flex items-center justify-center leading-none">
            {okunmamisSayisi > 99 ? '99+' : okunmamisSayisi}
          </span>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={ac}
      aria-label="Bildirimler"
      title="Bildirimler ve Duyurular"
      className={`relative h-11 w-11 rounded-xl border flex items-center justify-center transition-all cursor-pointer shrink-0 ${
        acikMi
          ? 'bg-white hover:bg-amber-50 border-amber-200 text-amber-700 shadow-xs'
          : 'bg-[#230C28] hover:bg-[#35123E] border-purple-900/60 text-amber-400'
      }`}
    >
      <Bell className="w-4 h-4" />
      {okunmamisSayisi > 0 && (
        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-[#130713] text-[10px] font-black tabular-nums flex items-center justify-center shadow-sm leading-none">
          {okunmamisSayisi > 99 ? '99+' : okunmamisSayisi}
        </span>
      )}
    </button>
  );
};
