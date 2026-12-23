import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ArrowLeft, ZoomIn, ShoppingBag, Store, Flame, Check, Sparkles, Ban } from 'lucide-react';
import { SubeUrunu } from '@/src/veritabani/SubeTipleri';
import { sepetHafizasiKullan } from '@/src/OrtakHavuz/SepetHafizasi';
import { teslimatHafizasiKullan } from '@/src/OrtakHavuz/TeslimatHafizasi';
import { calismaSaatiDurumuHesapla } from '@/src/MalzemeCekmeceleri/OnSiparisVePorsiyon/calismaSaatiKontrolu';
import { useCanliDakika } from '@/src/MalzemeCekmeceleri/OnSiparisVePorsiyon/useCanliDakika';
import { TamEkranGorselModali } from '../Bilesenler/TamEkranGorselModali';
import { UrunAlerjenVeBesinRozetleri, AlerjenBesinSekmeTipi } from '../Bilesenler/UrunSecenekleri/UrunAlerjenVeBesinRozetleri';
import { AlerjenVeBesinDetayCekmecesi } from '../Bilesenler/UrunSecenekleri/AlerjenVeBesinDetayCekmecesi';
import { Yemek } from '@/src/veritabani/VeriTipleri';
import { useUrunDinamikSeo } from '@/src/MalzemeCekmeceleri/Seo/useUrunDinamikSeo';
import { turkceSlugOlustur } from '@/src/GirisKapisi/AdresUretici';

interface SubeUrunDetayModaliProps {
  urun: SubeUrunu | null;
  onKapat: () => void;
  onGelAlSecildi?: () => void;
}

export const SubeUrunDetayModali: React.FC<SubeUrunDetayModaliProps> = ({
  urun,
  onKapat,
  onGelAlSecildi,
}) => {
  const { sepeteEkle, yukleniyor } = sepetHafizasiKullan();
  const { teslimatTipiDegistir, gelAlSubesiniIdIleSec, gelAlSubeleri } = teslimatHafizasiKullan();
  const [adet, setAdet] = useState<number>(1);
  const [eklendi, setEklendi] = useState<boolean>(false);
  const [tamEkranGorselAcik, setTamEkranGorselAcik] = useState<boolean>(false);
  const [aktifAlerjenBesinSekme, setAktifAlerjenBesinSekme] = useState<AlerjenBesinSekmeTipi | null>(null);
  const anlikDakika = useCanliDakika();
  const bagliSubeErken = urun
    ? gelAlSubeleri.find((s) => s.id === urun.sube_id || s.kimlik === urun.sube_id)
    : undefined;

  useUrunDinamikSeo(
    urun
      ? {
          id: urun.id,
          baslik: urun.ad,
          aciklama: urun.aciklama,
          kategori: urun.kategori,
          fiyat: urun.fiyat,
          gorsel_url: urun.gorsel_url,
          mutfak_adi: bagliSubeErken?.ad,
          tukendi_mi: urun.stok_adedi <= 0,
          slug: turkceSlugOlustur(urun.ad) || urun.id,
        }
      : null
  );

  if (!urun) return null;

  const bagliSube = gelAlSubeleri.find((s) => s.id === urun.sube_id || s.kimlik === urun.sube_id);
  const subeDurumu = calismaSaatiDurumuHesapla(bagliSube, anlikDakika);
  const subeKapaliMi = !subeDurumu.acikMi;
  const stokTukendi = urun.stok_adedi <= 0;
  const eklemeEngelli = stokTukendi || subeKapaliMi || yukleniyor;
  const urunGorsel = urun.gorsel_url || 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?w=800&q=80';

  const adreseSepeteAt = async () => {
    if (eklemeEngelli) return;
    teslimatTipiDegistir('teslimat');
    const basarili = await sepeteEkle(urun.sube_id, urun.id, adet, urun.fiyat);
    if (!basarili) return;
    setEklendi(true);
    setTimeout(() => {
      setEklendi(false);
      onKapat();
    }, 1200);
  };

  const gelAlSepeteAt = async () => {
    if (eklemeEngelli) return;
    gelAlSubesiniIdIleSec(urun.sube_id);
    teslimatTipiDegistir('gel_al');
    const basarili = await sepeteEkle(urun.sube_id, urun.id, adet, urun.fiyat);
    if (!basarili) return;
    if (onGelAlSecildi) onGelAlSecildi();
    setEklendi(true);
    setTimeout(() => {
      setEklendi(false);
      onKapat();
    }, 1200);
  };

  const icerik = (
    <>
      <div
        onClick={onKapat}
        className="fixed inset-0 z-[70] flex items-stretch sm:items-center justify-center bg-[#180A1F] sm:bg-black/80 sm:backdrop-blur-md p-0 sm:p-4 animate-in fade-in"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full h-[100dvh] sm:h-auto sm:max-w-lg bg-[#180A1F] border-0 sm:border sm:border-purple-800/80 rounded-none sm:rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 flex flex-col max-h-none sm:max-h-[90vh]"
        >
          {/* Üst Görsel ve Navigasyon Butonları */}
          <div className="relative h-64 w-full bg-purple-950 shrink-0">
            <img
              src={urunGorsel}
              alt={urun.ad}
              loading="lazy"
              onClick={() => setTamEkranGorselAcik(true)}
              className="w-full h-full object-cover cursor-zoom-in"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#180A1F] via-transparent to-black/45 pointer-events-none" />

            {/* Mobil Geri Dön Butonu */}
            <button
              type="button"
              onClick={onKapat}
              aria-label="Geri dön"
              className="sm:hidden absolute top-3.5 left-3.5 w-10 h-10 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center border border-white/20 transition-colors cursor-pointer shadow-lg"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            {/* Çatı Marka Rozeti */}
            <div className="absolute top-4 left-16 sm:left-4">
              <span className="px-3 py-1 rounded-xl bg-black/80 backdrop-blur-md text-xs font-black text-amber-300 border border-amber-400/50 shadow-lg flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>{urun.marka}</span>
              </span>
            </div>

            {/* Büyüteç Butonu */}
            <button
              type="button"
              onClick={() => setTamEkranGorselAcik(true)}
              aria-label="Görseli tam ekran aç"
              className="absolute top-3.5 sm:top-4 right-3.5 sm:right-16 w-10 h-10 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center border border-white/20 transition-colors cursor-pointer shadow-lg"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            {/* Masaüstü Kapatma Butonu */}
            <button
              type="button"
              onClick={onKapat}
              aria-label="Kapat"
              className="hidden sm:flex absolute top-4 right-4 w-10 h-10 rounded-full bg-black/70 hover:bg-black text-white items-center justify-center border border-white/20 transition-colors cursor-pointer shadow-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* İçerik Gövdesi */}
          <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {subeKapaliMi && (
            <div className="bg-rose-950/70 border border-rose-500/60 p-3 rounded-2xl flex items-center gap-2.5 text-rose-200 text-xs font-semibold">
              <Ban className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{subeDurumu.uyariMetni || 'Bu şube şu an kapalıdır.'}</span>
            </div>
          )}

          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-white">{urun.ad}</h2>
              <span className="text-xs text-amber-400 font-bold uppercase tracking-wider">{urun.kategori}</span>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-amber-400 font-mono">
                {(urun.fiyat * adet).toFixed(2)} ₺
              </span>
              <div className="text-[11px] text-gray-400">({urun.fiyat} ₺ / adet)</div>
            </div>
          </div>

          {/* Şık Alerjen, Kalori ve Anne Tarifi Rozetleri */}
          {(() => {
            const urunYemek: Yemek = {
              id: urun.id,
              mutfak_id: urun.sube_id,
              baslik: urun.ad,
              aciklama: urun.aciklama || '',
              fiyat: urun.fiyat,
              kategori: urun.kategori,
              gorsel_url: urunGorsel,
              puan: 5,
              alerjenler: urun.alerjenler,
              kalori_bilgisi: urun.kalori_bilgisi,
              tarif: urun.tarif,
              malzemeler: urun.malzemeler,
            };
            return (
              <>
                <UrunAlerjenVeBesinRozetleri
                  yemek={urunYemek}
                  aktifSekme={aktifAlerjenBesinSekme}
                  onRozetSecildi={(sekme) =>
                    setAktifAlerjenBesinSekme((onceki) => (onceki === sekme ? null : sekme))
                  }
                />
                {aktifAlerjenBesinSekme && (
                  <AlerjenVeBesinDetayCekmecesi
                    yemek={urunYemek}
                    aktifSekme={aktifAlerjenBesinSekme}
                    onSekmeDegistir={setAktifAlerjenBesinSekme}
                    onKapat={() => setAktifAlerjenBesinSekme(null)}
                  />
                )}
              </>
            );
          })()}

          <p className="text-xs text-purple-200/80 leading-relaxed bg-[#230D2C] p-3.5 rounded-2xl border border-purple-900/50">
            {urun.aciklama || 'Afyonkarahisar’ın geleneksel yöresel mutfağından günlük taze hazırlanan özel lezzet.'}
          </p>

          {/* Stok Durumu */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-[#250D2D] border border-purple-900/60">
            <span className="text-xs text-purple-300 font-semibold">Tezgah Anlık Stok:</span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1 shadow-sm ${
                stokTukendi
                  ? 'bg-rose-950 text-rose-300 border border-rose-600/60'
                  : 'bg-emerald-950 text-emerald-300 border border-emerald-500/50'
              }`}
            >
              <Flame className="w-3.5 h-3.5 fill-current" />
              <span>{stokTukendi ? 'Tükendi' : `${urun.stok_adedi} Adet Hazır`}</span>
            </span>
          </div>

          {/* Adet Seçici */}
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-bold text-gray-300">Porsiyon / Adet:</span>
            <div className="flex items-center gap-3 bg-[#230D2C] border border-purple-900/60 rounded-xl p-1">
              <button
                type="button"
                disabled={subeKapaliMi}
                onClick={() => setAdet(Math.max(1, adet - 1))}
                className="w-8 h-8 rounded-lg bg-purple-900/40 text-white font-bold hover:bg-purple-800 transition-colors cursor-pointer flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
              >
                -
              </button>
              <span className="w-8 text-center font-extrabold text-amber-400 text-sm">{adet}</span>
              <button
                type="button"
                disabled={subeKapaliMi}
                onClick={() => setAdet(Math.min(urun.stok_adedi || 10, adet + 1))}
                className="w-8 h-8 rounded-lg bg-purple-900/40 text-white font-bold hover:bg-purple-800 transition-colors cursor-pointer flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Alt Butonlar */}
        <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-[#14061A] border-t border-purple-900/60 grid grid-cols-2 gap-3 shrink-0">
          <button
            type="button"
            onClick={adreseSepeteAt}
            disabled={eklemeEngelli}
            className="py-3 px-4 rounded-xl bg-[#2E0F36] hover:bg-[#43144F] border border-purple-700/60 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-md active:scale-95"
          >
            {subeKapaliMi ? (
              <Ban className="w-4 h-4 text-rose-400" />
            ) : eklendi ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <ShoppingBag className="w-4 h-4 text-amber-400" />
            )}
            <span>{subeKapaliMi ? subeDurumu.kapaliEtiketi : eklendi ? 'Eklendi!' : 'Adrese Sepete Ekle'}</span>
          </button>

          <button
            type="button"
            onClick={gelAlSepeteAt}
            disabled={eklemeEngelli}
            className="py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-lg active:scale-95"
          >
            {subeKapaliMi ? <Ban className="w-4 h-4 text-black" /> : <Store className="w-4 h-4 text-black" />}
            <span>{subeKapaliMi ? 'Şube Kapalı' : 'Şubeden Gel-Al Al'}</span>
          </button>
        </div>

      </div>
    </div>

    <TamEkranGorselModali
      acik={tamEkranGorselAcik}
      gorseller={[
        {
          url: urunGorsel,
          baslik: urun.ad,
          altBilgi: `${urun.fiyat} ₺ • ${urun.marka}`,
        },
      ]}
      onKapat={() => setTamEkranGorselAcik(false)}
    />
    </>
  );

  if (typeof document === 'undefined') return icerik;
  return createPortal(icerik, document.body);
};
