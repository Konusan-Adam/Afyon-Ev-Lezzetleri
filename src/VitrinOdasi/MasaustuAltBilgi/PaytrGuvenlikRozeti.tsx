import React from 'react';
import { ShieldCheck, Lock } from 'lucide-react';
import { PaytrLogo, VisaLogo, MastercardLogo, TroyLogo } from './OdemeMarkaLogolari';

export const PaytrGuvenlikRozeti: React.FC = () => {
  return (
    <div className="mt-6 py-3 px-4 rounded-2xl bg-[#180A1F] border border-[#3E1649] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
      <div className="flex items-center gap-2 text-emerald-300 font-bold text-center sm:text-left">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>PayTR Güvencesiyle 256-Bit SSL Güvenli Ödeme (Visa / Mastercard / Troy)</span>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="h-7 px-2.5 rounded-md bg-[#270E30] border border-purple-700/60 flex items-center gap-1.5 text-[10px] font-black tracking-wide text-purple-100 shrink-0">
          <Lock className="w-3.5 h-3.5 text-amber-400" />
          256-BIT SSL
        </span>
        <PaytrLogo />
        <VisaLogo />
        <MastercardLogo />
        <TroyLogo />
      </div>
    </div>
  );
};
