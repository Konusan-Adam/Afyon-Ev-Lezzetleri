import React, { useEffect, useRef, useState } from 'react';
import { X, ShieldCheck, FileText, CheckCircle2, ChevronDown, AlertCircle } from 'lucide-react';
import { useCanliSozlesmeler } from '@/src/MalzemeCekmeceleri/HukukVeSozlesmeler/canliSozlesmeServisi';
import { HukukiSozlesme, SozlesmeTuru } from '@/src/MalzemeCekmeceleri/HukukVeSozlesmeler/tipler';

interface SozlesmePenceresiProps {
  tur: SozlesmeTuru | null;
  sozlesmeObj?: HukukiSozlesme | null;
  acikMi: boolean;
  onKapat: () => void;
  onOnayla?: (sozlesme: HukukiSozlesme) => void;
  onayButonuGoster?: boolean;
}

export const SozlesmePenceresi: React.FC<SozlesmePenceresiProps> = ({
  tur,
  sozlesmeObj,
  acikMi,
  onKapat,
  onOnayla,
  onayButonuGoster = true,
}) => {
  const [kaydirildiMi, setKaydirildiMi] = useState(false);
  const icerikAlaniRef = useRef<HTMLDivElement>(null);
  const { sozlesmeHaritasi, yukleniyor } = useCanliSozlesmeler('tumu');

  const hedefTur = tur || sozlesmeObj?.tur || null;
  const canliKayit = hedefTur ? sozlesmeHaritasi[hedefTur] : undefined;
  const sozlesme = canliKayit || sozlesmeObj || null;
  const aktifVeGecerliMi = Boolean(sozlesme && sozlesme.aktifMi !== false);

  useEffect(() => {
    setKaydirildiMi(false);
    if (!acikMi || !aktifVeGecerliMi) return;

    const kontrol = () => {
      const el = icerikAlaniRef.current;
      if (!el) return;
      if (el.scrollHeight <= el.clientHeight + 28) {
        setKaydirildiMi(true);
      }
    };

    const timer = window.setTimeout(kontrol, 80);
    return () => window.clearTimeout(timer);
  }, [acikMi, hedefTur, sozlesme?.icerik, aktifVeGecerliMi]);

  if (!acikMi || !hedefTur) return null;

  const kaydirmaKontrol = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollTop + clientHeight >= scrollHeight - 36) {
      setKaydirildiMi(true);
    }
  };

  const onaylaVeKapat = () => {
    if (!sozlesme || !kaydirildiMi) return;
    if (onOnayla) {
      onOnayla(sozlesme);
    }
    onKapat();
  };

  return (
    <div className="fixed inset-0 z-[10080] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#1A081D] border border-[#521E5C] rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-scaleUp">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#3D1445] bg-[#240C28]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#521E5C]/60 flex items-center justify-center border border-[#7B258B]">
              <FileText className="w-5 h-5 text-[#DDAF53]" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base leading-tight">
                {sozlesme?.baslik || 'Sözleşme Metni'}
              </h3>
              {sozlesme && (
                <div className="flex items-center gap-2 text-[11px] text-gray-400 mt-0.5">
                  <span className="text-[#DDAF53]">Versiyon {sozlesme.versiyon}</span>
                  {sozlesme.guncellenmeTarihi && (
                    <>
                      <span>•</span>
                      <span>Son Güncelleme: {sozlesme.guncellenmeTarihi}</span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onKapat}
            className="text-gray-400 hover:text-white p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          ref={icerikAlaniRef}
          onScroll={kaydirmaKontrol}
          className="p-6 overflow-y-auto flex-1 space-y-4 text-xs text-gray-300 leading-relaxed font-sans scrollbar-thin scrollbar-thumb-[#521E5C] scrollbar-track-transparent select-text"
        >
          {yukleniyor && !sozlesme ? (
            <div className="py-10 text-center text-purple-300 text-xs">
              Sözleşme metni Firestore üzerinden yükleniyor...
            </div>
          ) : !aktifVeGecerliMi || !sozlesme ? (
            <div className="bg-amber-950/40 border border-amber-700/50 p-4 rounded-2xl text-amber-200 flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
              <span>
                Bu sözleşme şu anda yayında değil veya yönetici tarafından pasife alınmıştır.
              </span>
            </div>
          ) : (
            <>
              <div className="bg-[#2A0F30]/60 p-3.5 rounded-2xl border border-[#521E5C]/50 text-[11px] text-amber-200/90 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  6502 Sayılı Tüketicinin Korunması Kanunu ve KVKK mevzuatına uygun olarak hazırlanmış resmi sözleşme metnidir.
                </span>
              </div>

              <div className="whitespace-pre-line font-mono text-[11.5px] text-gray-200 bg-[#120514] p-4 rounded-2xl border border-[#3D1445]">
                {sozlesme.icerik}
              </div>
            </>
          )}
        </div>

        <div className="p-4 border-t border-[#3D1445] bg-[#240C28] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-[11px] text-gray-400 flex items-center gap-1.5">
            <ChevronDown className={`w-3.5 h-3.5 text-[#DDAF53] ${kaydirildiMi ? '' : 'animate-bounce'}`} />
            <span>
              {!aktifVeGecerliMi
                ? 'Pencereyi kapatabilirsiniz.'
                : onayButonuGoster && !kaydirildiMi
                ? 'Onaylamak için lütfen metnin sonuna kadar okuyup kaydırın.'
                : 'Sözleşmeyi okuyup onaylayarak işleme devam edebilirsiniz.'}
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onKapat}
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border border-gray-700 text-gray-300 hover:bg-white/5 text-xs font-semibold cursor-pointer"
            >
              Kapat
            </button>
            {onayButonuGoster && aktifVeGecerliMi && (
              <button
                type="button"
                disabled={!kaydirildiMi}
                onClick={onaylaVeKapat}
                className={`flex-1 sm:flex-initial px-5 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                  kaydirildiMi
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-gray-950 shadow-lg shadow-amber-500/20 cursor-pointer'
                    : 'bg-purple-950/70 text-gray-500 border border-purple-900/50 cursor-not-allowed'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Okudum, Kabul Ediyorum</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
