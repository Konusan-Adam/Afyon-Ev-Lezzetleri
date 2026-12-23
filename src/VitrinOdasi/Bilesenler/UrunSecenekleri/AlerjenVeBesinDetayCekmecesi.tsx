import React, { useState } from 'react';
import { X, Flame, AlertTriangle, ChefHat, ShieldCheck, Check, Sparkles, Info } from 'lucide-react';
import { Yemek } from '@/src/veritabani/VeriTipleri';
import { yemekBesinVeTarifiniCoz } from '@/src/veritabani/YemekBesinYardimcisi';
import { AlerjenBesinSekmeTipi } from './UrunAlerjenVeBesinRozetleri';
import { YASAL_14_ALERJEN } from '@/src/veritabani/AlerjenVeBesinVerileri';

interface AlerjenVeBesinDetayCekmecesiProps {
  yemek: Yemek;
  aktifSekme: AlerjenBesinSekmeTipi;
  onSekmeDegistir: (sekme: AlerjenBesinSekmeTipi) => void;
  onKapat: () => void;
}

export const AlerjenVeBesinDetayCekmecesi: React.FC<AlerjenVeBesinDetayCekmecesiProps> = ({
  yemek,
  aktifSekme,
  onSekmeDegistir,
  onKapat,
}) => {
  const cozulmus = yemekBesinVeTarifiniCoz(yemek);
  const { kalori, alerjenler, alerjenKodlari, tarif, malzemeler } = cozulmus;
  const [tumAlerjenleriGoster, setTumAlerjenleriGoster] = useState<boolean>(false);

  const toplamMakroGram =
    (kalori.protein || 0) + (kalori.karbonhidrat || 0) + (kalori.yag || 0) || 100;
  const proteinYuzdesi = Math.round(((kalori.protein || 0) / toplamMakroGram) * 100);
  const karbYuzdesi = Math.round(((kalori.karbonhidrat || 0) / toplamMakroGram) * 100);
  const yagYuzdesi = Math.round(((kalori.yag || 0) / toplamMakroGram) * 100);

  return (
    <div className="bg-[#200B26] border border-[#5E2269] rounded-2xl p-4 shadow-xl space-y-4 animate-in fade-in zoom-in-95">
      {/* Üst Başlık ve Kapat Butonu */}
      <div className="flex items-center justify-between pb-2 border-b border-[#3E1646]">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-[#37133E] border border-amber-500/40 text-amber-300">
            {aktifSekme === 'kalori' ? (
              <Flame className="w-4 h-4 fill-amber-400 text-amber-400" />
            ) : aktifSekme === 'alerjen' ? (
              <AlertTriangle className="w-4 h-4 text-rose-400" />
            ) : (
              <ChefHat className="w-4 h-4 text-purple-300" />
            )}
          </span>
          <div>
            <h4 className="text-xs sm:text-sm font-black text-white">
              {aktifSekme === 'kalori'
                ? 'Besin Değerleri ve Kalori Tablosu'
                : aktifSekme === 'alerjen'
                ? 'Yasal Alerjen Uyarısı ve Bildirimi'
                : 'Anne Eliyle Hazırlanış & Malzemeler'}
            </h4>
            <p className="text-[10px] text-purple-300/70 font-medium">{yemek.baslik}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onKapat}
          aria-label="Bilgi panelini kapat"
          className="w-7 h-7 rounded-full bg-black/40 hover:bg-black/80 text-gray-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer border border-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 3'lü Sekme Butonları */}
      <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#150619] rounded-xl border border-[#3E1646]">
        <button
          type="button"
          onClick={() => onSekmeDegistir('alerjen')}
          className={`py-1.5 px-2 rounded-lg text-[11px] font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            aktifSekme === 'alerjen'
              ? 'bg-rose-950 text-rose-200 border border-rose-500/60 shadow'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span className="truncate">Alerjenler ({alerjenler.length})</span>
        </button>

        <button
          type="button"
          onClick={() => onSekmeDegistir('kalori')}
          className={`py-1.5 px-2 rounded-lg text-[11px] font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            aktifSekme === 'kalori'
              ? 'bg-amber-950 text-amber-200 border border-amber-500/60 shadow'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
          <span className="truncate">{kalori.kalori} kcal</span>
        </button>

        <button
          type="button"
          onClick={() => onSekmeDegistir('tarif')}
          className={`py-1.5 px-2 rounded-lg text-[11px] font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            aktifSekme === 'tarif'
              ? 'bg-purple-950 text-purple-200 border border-purple-500/60 shadow'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <ChefHat className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="truncate">Anne Tarifi</span>
        </button>
      </div>

      {/* SEKME 1: YASAL ALERJENLER */}
      {aktifSekme === 'alerjen' && (
        <div className="space-y-3">
          <div className="bg-amber-950/40 border border-amber-600/40 p-2.5 rounded-xl flex items-start gap-2 text-[11px] text-amber-200 leading-snug">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>Türk Gıda Kodeksi</strong> uyarınca onaylı mutfağımız tarafından beyan edilen 14
              yasal alerjen bilgisidir.
            </span>
          </div>

          {alerjenler.length > 0 ? (
            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300">
                Bu Üründe Bulunan Alerjenler:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {alerjenler.map((al) => (
                  <div
                    key={al.kod}
                    className={`p-2.5 rounded-xl border flex items-start gap-2.5 shadow-sm ${al.renkSinifi}`}
                  >
                    <span className="text-xl shrink-0 p-1 bg-black/30 rounded-lg">{al.ikon}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-black leading-tight flex items-center gap-1">
                        <span>{al.ad}</span>
                      </div>
                      <p className="text-[10px] opacity-85 mt-0.5 leading-tight">{al.aciklama}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/50 text-emerald-200 text-xs flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Onaylı mutfağımız bu ürün için herhangi bir yasal alerjen bildirmemiştir.</span>
            </div>
          )}

          {/* Diğer Yasal 14 Alerjen Listesi İnceleme Butonu */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setTumAlerjenleriGoster((g) => !g)}
              className="text-[11px] text-purple-300 hover:text-amber-300 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Info className="w-3.5 h-3.5" />
              <span>
                {tumAlerjenleriGoster
                  ? 'Diğer Yasal 14 Alerjeni Gizle'
                  : 'Yasal 14 Alerjen Referans Listesini Gör'}
              </span>
            </button>

            {tumAlerjenleriGoster && (
              <div className="mt-2 p-2.5 rounded-xl bg-[#140517] border border-[#3E1646] grid grid-cols-2 gap-1.5 text-[10px]">
                {Object.values(YASAL_14_ALERJEN).map((tanim) => {
                  const urundeVar = alerjenKodlari.includes(tanim.kod);
                  return (
                    <div
                      key={tanim.kod}
                      className={`p-1.5 rounded-lg border flex items-center justify-between ${
                        urundeVar
                          ? 'bg-rose-950/70 border-rose-500/60 text-rose-200 font-bold'
                          : 'bg-black/30 border-[#2D0F33] text-gray-400'
                      }`}
                    >
                      <span className="truncate">
                        {tanim.ikon} {tanim.kisaAd}
                      </span>
                      {urundeVar ? (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-rose-900 text-rose-100 shrink-0">
                          Mevcut
                        </span>
                      ) : (
                        <span className="text-[9px] opacity-40 shrink-0">Yok</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <p className="text-[10px] text-gray-400 italic leading-relaxed pt-1">
            * Çapraz bulaşma riski: Üretim mutfağında aynı tezgâhta hazırlık yapıldığından hassas
            alerjiniz varsa lütfen sipariş notunda belirtiniz.
          </p>
        </div>
      )}

      {/* SEKME 2: BESİN DEĞERLERİ */}
      {aktifSekme === 'kalori' && (
        <div className="space-y-3">
          {/* Kalori Vurgusu */}
          <div className="bg-gradient-to-r from-[#381440] to-[#250C2A] p-3 rounded-xl border border-amber-500/40 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-amber-950/90 border border-amber-500/60 flex items-center justify-center">
                <Flame className="w-6 h-6 text-amber-400 fill-amber-400" />
              </div>
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-black text-amber-300 font-mono">
                    {kalori.kalori}
                  </span>
                  <span className="text-xs font-bold text-amber-400/90">kcal</span>
                </div>
                <p className="text-[10px] text-purple-200 font-medium">
                  {kalori.porsiyon_bilgisi || '1 Porsiyon Standart Sunum'}
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2 py-1 rounded-lg bg-black/40 text-purple-200 border border-purple-800/60">
              Doğal Ev Lezzeti
            </span>
          </div>

          {/* Makro Besin Dağılımı Mini Izgara */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-xl bg-[#1A081E] border border-blue-600/40 text-center">
              <span className="text-[10px] text-blue-300 font-bold uppercase tracking-wider block">
                Protein
              </span>
              <span className="text-base font-black text-white font-mono mt-0.5 block">
                {kalori.protein !== undefined ? `${kalori.protein}g` : '18g'}
              </span>
              <span className="text-[9px] text-blue-400 font-medium">~%{proteinYuzdesi}</span>
            </div>

            <div className="p-2.5 rounded-xl bg-[#1A081E] border border-amber-600/40 text-center">
              <span className="text-[10px] text-amber-300 font-bold uppercase tracking-wider block">
                Karb.
              </span>
              <span className="text-base font-black text-white font-mono mt-0.5 block">
                {kalori.karbonhidrat !== undefined ? `${kalori.karbonhidrat}g` : '54g'}
              </span>
              <span className="text-[9px] text-amber-400 font-medium">~%{karbYuzdesi}</span>
            </div>

            <div className="p-2.5 rounded-xl bg-[#1A081E] border border-rose-600/40 text-center">
              <span className="text-[10px] text-rose-300 font-bold uppercase tracking-wider block">
                Yağ
              </span>
              <span className="text-base font-black text-white font-mono mt-0.5 block">
                {kalori.yag !== undefined ? `${kalori.yag}g` : '20g'}
              </span>
              <span className="text-[9px] text-rose-400 font-medium">~%{yagYuzdesi}</span>
            </div>
          </div>

          {/* Makro Dağılım Çubuğu */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-gray-300 font-medium">
              <span>Makro Dağılımı (P/K/Y)</span>
              <span className="text-purple-300">Dengeli Ev Yemeği</span>
            </div>
            <div className="h-2 w-full rounded-full bg-black/40 overflow-hidden flex border border-white/10">
              <div
                style={{ width: `${Math.max(10, proteinYuzdesi)}%` }}
                className="bg-blue-500 h-full"
                title={`Protein: %${proteinYuzdesi}`}
              />
              <div
                style={{ width: `${Math.max(10, karbYuzdesi)}%` }}
                className="bg-amber-500 h-full"
                title={`Karbonhidrat: %${karbYuzdesi}`}
              />
              <div
                style={{ width: `${Math.max(10, yagYuzdesi)}%` }}
                className="bg-rose-500 h-full"
                title={`Yağ: %${yagYuzdesi}`}
              />
            </div>
          </div>

          <p className="text-[10px] text-gray-400 italic">
            * Değerler ev hanımının geleneksel pişirme reçetesine göre yaklaşık ortalama besin
            analizidir.
          </p>
        </div>
      )}

      {/* SEKME 3: ANNE TARİFİ & MALZEMELER */}
      {aktifSekme === 'tarif' && (
        <div className="space-y-3">
          {/* Ev Hanımının Pişirme Hikayesi */}
          <div className="bg-[#270E2C] border border-[#521E5C] p-3 rounded-xl space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-black text-[#F5D28A]">
              <ChefHat className="w-4 h-4 text-[#CFA353]" />
              <span>Ev Hanımının Pişirme Sırrı</span>
              <Sparkles className="w-3 h-3 text-amber-400 ml-auto" />
            </div>
            <p className="text-xs text-purple-100/90 leading-relaxed italic border-l-2 border-[#CFA353] pl-2.5 my-1">
              &quot;{tarif}&quot;
            </p>
          </div>

          {/* Doğal Malzemeler Listesi */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1">
              <span>Doğal & Katkısız Malzemeler ({malzemeler.length})</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {malzemeler.map((malzeme, idx) => (
                <div
                  key={idx}
                  className="px-2.5 py-1.5 rounded-lg bg-[#150619] border border-[#3E1646] text-xs text-purple-200 flex items-center gap-2"
                >
                  <span className="w-4 h-4 rounded-full bg-emerald-950 border border-emerald-500/60 text-emerald-300 flex items-center justify-center text-[10px] font-bold shrink-0">
                    ✓
                  </span>
                  <span className="truncate">{malzeme}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-purple-950/30 border border-purple-800/40 text-[10px] text-purple-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Tüm lezzetlerimiz hijyenik ev ortamında taze malzemelerle siparişe özel pişirilir.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
