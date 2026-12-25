import React from 'react';
import { akilliKuryeUcretiHesapla } from '@/src/MalzemeCekmeceleri/AkilliKurye/rotaKonsolidasyon';
import { mahalleyeGoreMesafeVeUcretBul } from '@/src/MalzemeCekmeceleri/AkilliKurye/mesafeHesaplayici';
import { kuryeAyarlariniGetir } from '@/src/MalzemeCekmeceleri/useKuryeAyarlari';

interface KuryeUcretBilgiKartiProps {
  mutfakSayisi: number;
  sepetToplamTutari: number;
  teslimatMahallesi?: string;
}

export const KuryeUcretBilgiKarti: React.FC<KuryeUcretBilgiKartiProps> = ({
  mutfakSayisi,
  sepetToplamTutari,
  teslimatMahallesi,
}) => {
  const bolgeBilgi = mahalleyeGoreMesafeVeUcretBul(teslimatMahallesi);
  const sonuc = akilliKuryeUcretiHesapla(mutfakSayisi, bolgeBilgi.bazUcret, sepetToplamTutari);
  const ayarlar = kuryeAyarlariniGetir();
  const ucretsizAktif = Boolean(ayarlar.ucretsiz_teslimat_aktif);
  const esikTutar = Number(ayarlar.ucretsiz_teslimat_esigi) || 500;
  const kalanEsik = Math.max(0, Math.round((esikTutar - sepetToplamTutari) * 100) / 100);
  const ilerlemeYuzde = Math.min(100, Math.max(0, Math.round((sepetToplamTutari / esikTutar) * 100)));

  return (
    <div className="bg-amber-950/30 border border-amber-900/50 rounded-xl p-3 text-xs space-y-2 my-2">
      <div className="flex items-center justify-between font-semibold text-amber-200">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Akıllı Kurye & Rota Sistemi
        </span>
        <span className="text-emerald-400 font-bold">
          {sonuc.ucretsizMi ? 'ÜCRETSİZ TESLİMAT' : `${sonuc.nihaiTeslimatUcreti} ₺`}
        </span>
      </div>

      <div className="text-amber-300/80 flex justify-between">
        <span>Bölge: {bolgeBilgi.bolgeAdi} (~{bolgeBilgi.mesafeKm} km)</span>
        {sonuc.konsolidasyonIndirimi > 0 && (
          <span className="text-emerald-400 font-medium">
            -{sonuc.konsolidasyonIndirimi} ₺ İndirim
          </span>
        )}
      </div>

      {ucretsizAktif && !sonuc.ucretsizMi && kalanEsik > 0 && (
        <div className="space-y-1 pt-0.5">
          <div className="flex items-center justify-between text-[11px] text-amber-200">
            <span>
              Sepetinize <strong className="text-[#F5D28A]">{kalanEsik} ₺</strong> daha ekleyin, teslimat{' '}
              <strong className="text-emerald-400">ÜCRETSİZ</strong> olsun!
            </span>
            <span className="text-[10px] text-amber-300/70 tabular-nums">%{ilerlemeYuzde}</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-purple-950/80 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${ilerlemeYuzde}%` }}
            />
          </div>
        </div>
      )}

      <p className="text-[11px] text-amber-400/70 italic border-t border-amber-900/30 pt-1">
        {sonuc.aciklama}
      </p>
    </div>
  );
};
