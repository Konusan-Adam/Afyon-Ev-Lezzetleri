import React, { useState, useEffect, useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { AnaAfisOgesi } from '@/src/veritabani/GercekVeriYardimcisi';
import { gorselUrlGuvenliYap } from '@/src/MalzemeCekmeceleri/sunucuGorselYukleyici';
import { useMutfakAfisleri } from '@/src/MalzemeCekmeceleri/Mutfak/useMutfakAfisleri';

interface MobilKampanyaSliderOzellikleri {
  kampanyalar: AnaAfisOgesi[];
}

export const MobilKampanyaSlider: React.FC<MobilKampanyaSliderOzellikleri> = ({ kampanyalar }) => {
  const { afisler: mutfakAfisleri } = useMutfakAfisleri();
  const [aktifSira, setAktifSira] = useState<number>(0);
  const [dokunmaBaslangicX, setDokunmaBaslangicX] = useState<number | null>(null);

  const aktifListesi = useMemo<AnaAfisOgesi[]>(() => {
    const mutfakSlaytlari: AnaAfisOgesi[] = mutfakAfisleri.map((afis) => ({
      id: `mutfak-afis-${afis.id}`,
      baslik: afis.baslik,
      aciklama: afis.aciklama,
      gorsel_url: afis.gorsel_url,
      rozet: afis.rozet || 'MUTFAK AFİŞİ',
      mutfak_id: afis.mutfak_id,
      mutfak_adi: afis.mutfak_adi,
      konum_y: afis.konum_y,
      butonMetni: 'Mutfağa Git',
      aktif: true,
      aktif_mi: true,
    }));
    const aktifKampanyalar = kampanyalar.filter((k) => k.aktif !== false && k.aktif_mi !== false);
    return [...mutfakSlaytlari, ...aktifKampanyalar];
  }, [mutfakAfisleri, kampanyalar]);

  const toplamKampanya = aktifListesi.length;

  useEffect(() => {
    if (toplamKampanya <= 1) return;
    const zamanlayici = setInterval(() => {
      setAktifSira((onceki) => (onceki + 1) % toplamKampanya);
    }, 4500);

    return () => clearInterval(zamanlayici);
  }, [toplamKampanya]);

  if (!aktifListesi || toplamKampanya === 0) return null;

  const guvenliSira = aktifSira % toplamKampanya;
  const aktifKampanya = aktifListesi[guvenliSira] || aktifListesi[0];

  const dokunmaBasladi = (e: React.TouchEvent) => {
    setDokunmaBaslangicX(e.touches[0].clientX);
  };

  const dokunmaBitti = (e: React.TouchEvent) => {
    if (dokunmaBaslangicX === null) return;
    const fark = dokunmaBaslangicX - e.changedTouches[0].clientX;
    if (Math.abs(fark) > 40) {
      if (fark > 0) {
        setAktifSira((onceki) => (onceki + 1) % toplamKampanya);
      } else {
        setAktifSira((onceki) => (onceki - 1 + toplamKampanya) % toplamKampanya);
      }
    }
    setDokunmaBaslangicX(null);
  };

  const mutfakVitriniAc = () => {
    if (!aktifKampanya.mutfak_id || typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('afyon_mutfak_vitrini_ac', {
        detail: { mutfakId: aktifKampanya.mutfak_id },
      })
    );
  };

  const hamUrl = aktifKampanya.gorselVerisi || aktifKampanya.gorsel_url || aktifKampanya.gorselUrl || 'https://pngimg.com/uploads/pie/pie_PNG51.png';
  const gorselKaynagi = gorselUrlGuvenliYap(hamUrl) || '/marka_logosu.jpg';

  return (
    <div className="w-full px-4 select-none">
      <div
        onClick={aktifKampanya.mutfak_id ? mutfakVitriniAc : undefined}
        onTouchStart={dokunmaBasladi}
        onTouchEnd={dokunmaBitti}
        className="relative w-full max-w-2xl mx-auto flex items-center justify-between gap-3 h-[176px] sm:h-[192px] py-2 overflow-hidden cursor-pointer transition-opacity duration-300 bg-transparent"
      >
        {/* Sol Taraf: Sabit Yükseklikli Rozet, Başlık, Açıklama ve Buton */}
        <div className="flex-1 min-w-0 h-full z-10 flex flex-col justify-between py-1">
          <div className="flex items-center gap-1.5 h-5 overflow-hidden shrink-0">
            {aktifKampanya.rozet && (
              <div className="bg-[#431B47] text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded-md w-fit uppercase tracking-wider whitespace-nowrap shrink-0">
                {aktifKampanya.rozet}
              </div>
            )}
            {aktifKampanya.mutfak_adi && (
              <div className="bg-amber-500/20 text-amber-200 border border-amber-400/30 text-[10px] font-bold px-2 py-0.5 rounded-md truncate max-w-[140px]">
                {aktifKampanya.mutfak_adi}
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-1 my-auto py-1">
            <h2 className="text-white text-base sm:text-lg font-bold leading-tight line-clamp-2 max-w-[280px] sm:max-w-md">
              {aktifKampanya.baslik}
            </h2>

            <p className="text-purple-200/80 text-[11px] leading-snug max-w-[260px] sm:max-w-md line-clamp-2 min-h-[2rem]">
              {aktifKampanya.aciklama || '\u00A0'}
            </p>
          </div>

          <div className="shrink-0">
            {aktifKampanya.mutfak_id ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  mutfakVitriniAc();
                }}
                className="inline-flex items-center gap-1.5 text-white font-bold text-xs hover:opacity-90 transition-opacity w-fit cursor-pointer"
              >
                <span>{aktifKampanya.butonMetni || 'Mutfağa Git'}</span>
                <div className="w-4 h-4 rounded-full bg-white flex items-center justify-center shrink-0">
                  <ChevronRight size={11} className="text-[#1A0A1D] stroke-[3]" />
                </div>
              </button>
            ) : (
              <a
                href={aktifKampanya.butonHedefi === 'kayit' ? '#' : aktifKampanya.link || '#'}
                className="inline-flex items-center gap-1.5 text-white font-bold text-xs hover:opacity-90 transition-opacity w-fit"
              >
                <span>{aktifKampanya.butonMetni || 'Hemen Keşfet!'}</span>
                <div className="w-4 h-4 rounded-full bg-white flex items-center justify-center shrink-0">
                  <ChevronRight size={11} className="text-[#1A0A1D] stroke-[3]" />
                </div>
              </a>
            )}
          </div>
        </div>

        {/* Sağ Taraf: Sabit Kare Görsel Çerçevesi */}
        <div className="relative z-10 w-28 h-28 sm:w-36 sm:h-36 shrink-0 flex items-center justify-center overflow-hidden">
          <img
            src={gorselKaynagi}
            alt={aktifKampanya.baslik}
            className={`w-full h-full select-none pointer-events-none ${
              aktifKampanya.mutfak_id
                ? 'object-cover rounded-2xl border border-amber-400/30 shadow-lg'
                : 'object-contain drop-shadow-none bg-transparent'
            }`}
            style={aktifKampanya.mutfak_id ? { objectPosition: `center ${aktifKampanya.konum_y ?? 50}%` } : undefined}
            referrerPolicy="no-referrer"
          />
        </div>
      </div>

      {/* Sayfalama Göstergesi (Sabit Yükseklik) */}
      <div className="h-7 flex items-center justify-center mt-1 mb-1">
        {toplamKampanya > 1 && (
          <div className="bg-[#2D1233]/90 px-3 py-1 rounded-full flex items-center gap-1.5 shadow-sm">
            {aktifListesi.map((_, index) => {
              const aktif = index === guvenliSira;
              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => setAktifSira(index)}
                  className={`transition-all duration-300 cursor-pointer ${
                    aktif
                      ? 'w-5 h-2 rounded-full bg-[#E59B00]'
                      : 'w-2 h-2 rounded-full bg-white/25 hover:bg-white/40'
                  }`}
                  aria-label={`Kampanya ${index + 1}`}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
