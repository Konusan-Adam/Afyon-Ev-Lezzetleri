import React from 'react';
import { BookOpen, CheckCircle2, ShieldCheck } from 'lucide-react';
import { HukukiSozlesme } from '@/src/MalzemeCekmeceleri/HukukVeSozlesmeler/tipler';
import { sozlesmeAnahtariOlustur } from '@/src/MalzemeCekmeceleri/HukukVeSozlesmeler/canliSozlesmeServisi';

interface DinamikSozlesmeListesiProps {
  sozlesmeler: HukukiSozlesme[];
  yukleniyor: boolean;
  okunanTurler: Record<string, boolean>;
  onaylananTurler: Record<string, boolean>;
  onSozlesmeAc: (sozlesme: HukukiSozlesme) => void;
  onOnayDegistir: (sozlesme: HukukiSozlesme, onay: boolean) => void;
  altBilgiMetni?: string;
}

export function tumZorunluSozlesmelerOnayliMi(
  sozlesmeler: HukukiSozlesme[],
  okunanTurler: Record<string, boolean>,
  onaylananTurler: Record<string, boolean>,
  yukleniyor: boolean
): boolean {
  if (yukleniyor) return false;
  const zorunlular = sozlesmeler.filter((s) => s.zorunluMu !== false);
  return zorunlular.every((s) => {
    const anahtar = sozlesmeAnahtariOlustur(s);
    return Boolean(okunanTurler[anahtar]) && Boolean(onaylananTurler[anahtar]);
  });
}

export function onaylananSozlesmeleriGetir(
  sozlesmeler: HukukiSozlesme[],
  okunanTurler: Record<string, boolean>,
  onaylananTurler: Record<string, boolean>
): HukukiSozlesme[] {
  return sozlesmeler.filter((s) => {
    const anahtar = sozlesmeAnahtariOlustur(s);
    return Boolean(okunanTurler[anahtar]) && Boolean(onaylananTurler[anahtar]);
  });
}

export const DinamikSozlesmeListesi: React.FC<DinamikSozlesmeListesiProps> = ({
  sozlesmeler,
  yukleniyor,
  okunanTurler,
  onaylananTurler,
  onSozlesmeAc,
  onOnayDegistir,
  altBilgiMetni,
}) => {
  if (yukleniyor) {
    return (
      <div className="bg-[#1A081D] p-3 rounded-xl border border-[#521E5C] text-[11px] text-purple-300">
        Güncel yasal sözleşmeler yükleniyor...
      </div>
    );
  }

  if (sozlesmeler.length === 0) {
    return (
      <div className="bg-[#1A081D] p-3 rounded-xl border border-[#521E5C] text-[11px] text-gray-400">
        Bu adım için tanımlanmış aktif sözleşme bulunmamaktadır.
      </div>
    );
  }

  const zorunluEksikVarMi = !tumZorunluSozlesmelerOnayliMi(
    sozlesmeler,
    okunanTurler,
    onaylananTurler,
    yukleniyor
  );

  return (
    <div className="bg-[#1A081D] p-3 rounded-xl border border-purple-900/60 space-y-2">
      <div className="space-y-2">
        {sozlesmeler.map((s) => {
          const anahtar = sozlesmeAnahtariOlustur(s);
          const okunduMu = Boolean(okunanTurler[anahtar]);
          const onayliMi = okunduMu && Boolean(onaylananTurler[anahtar]);
          const zorunlu = s.zorunluMu !== false;

          return (
            <div
              key={anahtar}
              className={`p-2.5 rounded-lg border transition-colors ${
                onayliMi
                  ? 'bg-emerald-950/20 border-emerald-700/40'
                  : 'bg-[#240C28] border-[#521E5C]/80'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={onayliMi}
                  onChange={(e) => {
                    if (!okunduMu) {
                      onSozlesmeAc(s);
                      return;
                    }
                    onOnayDegistir(s, e.target.checked);
                  }}
                  className="mt-0.5 w-4 h-4 accent-[#DDAF53] rounded cursor-pointer shrink-0"
                />
                <div className="flex-1 min-w-0 text-[11px] leading-snug">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSozlesmeAc(s)}
                      className="text-[#DDAF53] font-semibold underline hover:text-amber-300 cursor-pointer text-left"
                    >
                      {s.kisaBaslik || s.baslik}
                    </button>
                    <span className="text-[10px] text-gray-500">v{s.versiyon}</span>
                    {zorunlu ? (
                      <span className="text-[10px] font-bold text-rose-400">* Zorunlu</span>
                    ) : (
                      <span className="text-[10px] text-purple-300/70">(İsteğe Bağlı)</span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className={`text-[10px] ${onayliMi ? 'text-emerald-400' : 'text-amber-300/80'}`}>
                      {onayliMi
                        ? 'Okundu ve onaylandı'
                        : okunduMu
                        ? 'Onay kutusunu işaretleyebilirsiniz'
                        : 'Onaylamak için sözleşmeyi açıp okuyunuz'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSozlesmeAc(s)}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer shrink-0"
                    >
                      {onayliMi ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <BookOpen className="w-3 h-3" />
                      )}
                      <span>{onayliMi ? 'Tekrar Oku' : 'Aç & Oku'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {zorunluEksikVarMi && (
        <p className="text-[10px] text-amber-300/85 flex items-center gap-1 pl-1">
          <ShieldCheck className="w-3 h-3 text-amber-400 shrink-0" />
          <span>
            {altBilgiMetni ||
              'Devam etmek için tüm zorunlu sözleşmeleri açıp okuyarak onaylayınız.'}
          </span>
        </p>
      )}
    </div>
  );
};
