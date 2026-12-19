import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ShieldAlert, X, ShoppingBag, CheckCircle2, Home, Store } from 'lucide-react';
import { BenzerSatisUrunu } from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/benzerSatisUrunleriBul';

interface EksikEvrakUyariModaliProps {
  acikMi: boolean;
  mutfakAdlari: string[];
  benzerUrunler: BenzerSatisUrunu[];
  onSepeteEkle: (urun: BenzerSatisUrunu) => Promise<boolean>;
  onKapat: () => void;
  onSatisaAcikUrunlereDon: () => void;
}

export const EksikEvrakUyariModali: React.FC<EksikEvrakUyariModaliProps> = ({
  acikMi,
  mutfakAdlari,
  benzerUrunler,
  onSepeteEkle,
  onKapat,
  onSatisaAcikUrunlereDon,
}) => {
  const [eklenenler, setEklenenler] = useState<Record<string, boolean>>({});
  const [ekleniyorId, setEkleniyorId] = useState<string | null>(null);

  useEffect(() => {
    if (!acikMi) {
      setEklenenler({});
      setEkleniyorId(null);
      return;
    }
    const tusDinleyici = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onKapat();
    };
    window.addEventListener('keydown', tusDinleyici);
    return () => window.removeEventListener('keydown', tusDinleyici);
  }, [acikMi, onKapat]);

  if (!acikMi) return null;

  const mutfakMetni = mutfakAdlari.length > 0 ? mutfakAdlari.join(', ') : 'Seçili mutfak';

  const urunEkleTiklandi = async (urun: BenzerSatisUrunu) => {
    const id = urun.yemek.id;
    if (!id || ekleniyorId) return;
    setEkleniyorId(id);
    const basarili = await onSepeteEkle(urun);
    if (basarili) {
      setEklenenler((prev) => ({ ...prev, [id]: true }));
    }
    setEkleniyorId(null);
  };

  const icerik = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="eksik-evrak-uyari-baslik"
      onClick={onKapat}
      className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 select-none animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg max-h-[90vh] bg-[#180A1F] border border-amber-400/60 rounded-3xl shadow-2xl overflow-hidden flex flex-col text-white animate-in zoom-in-95 duration-200"
      >
        <div className="h-2 w-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 shrink-0" />

        <button
          type="button"
          onClick={onKapat}
          aria-label="Uyarı penceresini kapat"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#2B1033] hover:bg-[#461854] text-purple-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer z-10"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          <div className="flex flex-col items-center text-center gap-2.5">
            <div className="w-14 h-14 rounded-2xl border border-amber-400/40 bg-amber-500/15 text-amber-300 flex items-center justify-center shadow-lg">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <span className="text-[11px] font-extrabold tracking-widest uppercase text-amber-300/90">
              Yasal Onay Süreci
            </span>
            <h3 id="eksik-evrak-uyari-baslik" className="text-lg sm:text-xl font-black text-white leading-snug">
              Bu Mutfaktan Şu Anda Sipariş Alınamıyor
            </h3>
          </div>

          <div className="bg-[#230E2C] border border-purple-800/60 rounded-2xl p-4 text-center space-y-2">
            <p className="text-sm font-semibold text-[#F5D28A] leading-relaxed">
              <span className="font-black text-white">{mutfakMetni}</span> mutfağımızın yasal belge onay süreci henüz tamamlanmadığı için maalesef şu anda satış yapılamamaktadır.
            </p>
            <p className="text-xs text-purple-200/85 leading-relaxed">
              Yaşadığınız aksaklıktan dolayı özür diler, anlayışınız ve ilginiz için teşekkür ederiz.
            </p>
          </div>

          {benzerUrunler.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold tracking-wide uppercase text-emerald-300">
                <Store className="w-4 h-4 shrink-0" />
                <span>Satışa Açık Benzer Ürünler</span>
              </div>
              <div className="space-y-2">
                {benzerUrunler.map((urun) => {
                  const eklendi = Boolean(eklenenler[urun.yemek.id]);
                  const ekleniyor = ekleniyorId === urun.yemek.id;
                  return (
                    <div
                      key={urun.yemek.id}
                      className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#220B2B] border border-[#4A1C55] hover:border-amber-400/50 transition-colors"
                    >
                      {urun.yemek.gorsel_url ? (
                        <img
                          src={urun.yemek.gorsel_url}
                          alt={urun.yemek.baslik}
                          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-purple-700/40"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-[#32123F] flex items-center justify-center text-amber-300 shrink-0">
                          <ShoppingBag className="w-5 h-5" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-white truncate">{urun.yemek.baslik}</p>
                        <p className="text-[11px] text-purple-200/75 truncate">{urun.mutfakAdi}</p>
                        <p className="text-xs font-extrabold text-[#F5D28A]">{urun.yemek.fiyat} ₺</p>
                      </div>
                      <button
                        type="button"
                        disabled={ekleniyor || eklendi}
                        onClick={() => urunEkleTiklandi(urun)}
                        className={`shrink-0 px-3 py-2 rounded-xl text-xs font-black transition-all cursor-pointer disabled:cursor-default ${
                          eklendi
                            ? 'bg-emerald-600/25 border border-emerald-400/50 text-emerald-200'
                            : 'bg-gradient-to-r from-amber-400 to-[#F5D28A] text-[#130713] hover:brightness-110'
                        }`}
                      >
                        {eklendi ? 'Eklendi' : ekleniyor ? '...' : 'Sepete Ekle'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="bg-[#220B2B] border border-purple-800/50 rounded-2xl p-3.5 text-center">
              <p className="text-xs text-purple-200/80 leading-relaxed">
                Şu anda satışa açık benzer bir ürün bulunmamaktadır. Mutfaklarımızın yasal onay süreçleri tamamlandığında memnuniyetle hizmetinizde olacağız.
              </p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={onSatisaAcikUrunlereDon}
              className="w-full sm:flex-1 min-h-[46px] py-3 px-4 rounded-xl font-black text-sm bg-gradient-to-r from-amber-400 via-amber-500 to-[#F5D28A] text-[#130713] shadow-lg shadow-amber-500/25 hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>Satışa Açık Ürünlere Dön</span>
            </button>
            <button
              type="button"
              onClick={onKapat}
              className="w-full sm:flex-1 min-h-[46px] py-3 px-4 rounded-xl font-bold text-sm bg-[#280F30] hover:bg-[#3D1449] text-purple-200 hover:text-white border border-purple-700/50 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Anladım, Kapat</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return icerik;
  return createPortal(icerik, document.body);
};
