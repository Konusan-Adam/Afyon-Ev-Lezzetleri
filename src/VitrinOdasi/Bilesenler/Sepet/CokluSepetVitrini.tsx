import React, { useState, useEffect } from 'react';
import { ShoppingBag, X, UtensilsCrossed, ArrowRight, Zap, ArrowLeft, Sparkles, Check } from 'lucide-react';
import { sepetHafizasiKullan } from '@/src/OrtakHavuz/SepetHafizasi';
import { MutfakSepetGrubu } from '@/src/MalzemeCekmeceleri/Sepet/sepetGruplayici';
import { MutfakSepetKarti } from '@/src/VitrinOdasi/Bilesenler';
import { TeslimatTipiSecici } from '@/src/VitrinOdasi/Bilesenler';
import { OdemeEkraniPenceresi } from '@/src/VitrinOdasi/Bilesenler';
import { teslimatHafizasiKullan } from '@/src/OrtakHavuz';
import { KuryeUcretBilgiKarti } from '@/src/VitrinOdasi/Bilesenler';
import { mutfakMolaDurumuGetir } from '@/src/MalzemeCekmeceleri/OnSiparisVePorsiyon/yemekStokDurumu';
import { calismaSaatiDurumuHesapla } from '@/src/MalzemeCekmeceleri/OnSiparisVePorsiyon/calismaSaatiKontrolu';
import { useAdminKuponu } from '@/src/MalzemeCekmeceleri/useAdminKuponu';

export const CokluSepetVitrini: React.FC = () => {
  const {
    sepetPaneliAcik,
    sepetPaneliKapat,
    mutfakGruplari,
    mutfaklarListesi,
    subelerListesi,
    toplamUrunSayisi,
    toplamSepetTutari,
    toplamTeslimatUcreti,
  } = sepetHafizasiKullan();

  const { teslimatTipi, seciliAdres } = teslimatHafizasiKullan();
  const { kupon: adminKupon } = useAdminKuponu();
  const [topluOdemeAcik, setTopluOdemeAcik] = useState<boolean>(false);
  const [kuponHazirlandi, setKuponHazirlandi] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem('afyon_hazir_kupon_kodu'));
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!sepetPaneliAcik) return;
    const tusDinle = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sepetPaneliKapat();
      }
    };
    const geriDinle = () => {
      sepetPaneliKapat();
    };

    window.addEventListener('keydown', tusDinle);
    window.addEventListener('afyon_geri_tusu_tetiklendi', geriDinle);

    return () => {
      window.removeEventListener('keydown', tusDinle);
      window.removeEventListener('afyon_geri_tusu_tetiklendi', geriDinle);
    };
  }, [sepetPaneliAcik, sepetPaneliKapat]);

  if (!sepetPaneliAcik) return null;

  const gelAlMi = teslimatTipi === 'gel_al';
  const gercekTeslimatUcreti = gelAlMi ? 0 : toplamTeslimatUcreti;
  const nihaiGenelToplam = toplamSepetTutari + gercekTeslimatUcreti;

  const tumMinTutarlarUygun = mutfakGruplari.every((g) => g.minTutarUlasildi);
  const moladaMutfakVar = mutfakGruplari.some((g) => {
    const subeGrubu = g.mutfakId.startsWith('sube') || g.mutfak?.tip === 'sube';
    if (subeGrubu) {
      const canliSube = subelerListesi.find((s) => (s.id || s.kimlik) === g.mutfakId);
      return canliSube ? !calismaSaatiDurumuHesapla(canliSube).acikMi : !calismaSaatiDurumuHesapla(g.mutfak).acikMi;
    }
    const canliMutfak = mutfaklarListesi.find((m) => m.id === g.mutfakId || m.kimlik === g.mutfakId) || g.mutfak;
    return mutfakMolaDurumuGetir(canliMutfak).siparisEngelliMi;
  });
  const odemeEngelli = !tumMinTutarlarUygun || moladaMutfakVar;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden select-none">
      {/* Arka Plan Karartması */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
        onClick={sepetPaneliKapat}
      />

      {/* Kayar Panel / Tam Sayfa Sepet */}
      <div className="fixed inset-0 sm:inset-x-auto sm:inset-y-0 sm:right-0 flex justify-end z-50 pointer-events-none">
        <div className="pointer-events-auto w-full sm:max-w-md bg-[#130713] border-t sm:border-t-0 sm:border-l border-[#3E1646] rounded-none text-white flex flex-col shadow-2xl h-full sm:h-full animate-in slide-in-from-bottom sm:slide-in-from-right duration-300">
          {/* Üst Bar */}
          <div className="p-3.5 sm:p-4 border-b border-[#3E1646] bg-[#1A0A1D] flex items-center justify-between shrink-0 gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={sepetPaneliKapat}
                className="p-2 rounded-xl bg-[#2A102E] hover:bg-[#4D1857] text-[#F5D28A] hover:text-white flex items-center justify-center transition-colors cursor-pointer border border-[#521E5C] active:scale-95 shrink-0"
                title="Geri Dön (Alışverişe Devam Et)"
                aria-label="Alışverişe Dön"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-[#DDAF53] min-w-0">
                <ShoppingBag className="w-5 h-5 text-[#E0B25B] shrink-0" />
                <h2 className="font-bold text-sm sm:text-base text-white truncate">
                  Sepetim <span className="text-[#DDAF53] text-xs font-normal">({mutfakGruplari.length} Mutfak)</span>
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={sepetPaneliKapat}
              className="w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-[#2A102E] hover:bg-[#4D1857] text-[#CFA353] hover:text-white flex items-center justify-center transition-colors cursor-pointer border border-[#521E5C] active:scale-95 shrink-0"
              title="Sepeti Kapat"
              aria-label="Kapat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Teslimat Tipi Seçimi (Gel Al / Kurye) */}
          <div className="px-4 py-2.5 bg-[#1F0C24] border-b border-[#3E1646]">
            <TeslimatTipiSecici />
          </div>

          {/* İçerik / Mutfaklar Listesi */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {mutfakGruplari.length === 0 ? (
              <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center p-6 text-gray-400">
                <div className="w-16 h-16 rounded-full bg-[#2A102E] border border-[#521E5C] flex items-center justify-center mb-4 text-[#DDAF53]">
                  <UtensilsCrossed className="w-8 h-8" />
                </div>
                <h3 className="font-bold text-white text-base mb-1">Sepetiniz Henüz Boş</h3>
                <p className="text-xs text-[#9866A3] max-w-xs mb-5">
                  Afyon ev lezzetlerinden dilediğiniz mutfağın yemeklerini sepete ekleyebilirsiniz.
                </p>
                <button
                  type="button"
                  onClick={sepetPaneliKapat}
                  className="py-3 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-[#F5D28A] text-[#130713] font-black text-sm flex items-center gap-2 shadow-lg shadow-amber-500/20 active:scale-95 hover:brightness-110 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Lezzetleri Keşfet</span>
                </button>
              </div>
            ) : (
              <>
                {mutfakGruplari.map((grup: MutfakSepetGrubu) => (
                  <MutfakSepetKarti key={grup.mutfakId} grup={grup} />
                ))}

                {/* 🌟 AKILLI KURYE & ROTA BİLGİ KARTI */}
                {!gelAlMi && (
                  <KuryeUcretBilgiKarti
                    mutfakSayisi={mutfakGruplari.length}
                    sepetToplamTutari={toplamSepetTutari}
                    teslimatMahallesi={seciliAdres?.mahalle}
                  />
                )}

                {adminKupon.aktif && adminKupon.kod && (
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-bold text-[#F5D28A]">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="truncate">{adminKupon.kod}</span>
                      </div>
                      <p className="text-[11px] text-purple-200/80 truncate mt-0.5">
                        {adminKupon.baslik} (Min. {adminKupon.minSepetTutari} ₺)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          localStorage.setItem('afyon_hazir_kupon_kodu', adminKupon.kod);
                          setKuponHazirlandi(true);
                        } catch {}
                      }}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                        kuponHazirlandi
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-amber-500 hover:bg-amber-400 text-[#180A1F]'
                      }`}
                    >
                      {kuponHazirlandi && <Check className="w-3.5 h-3.5" />}
                      <span>{kuponHazirlandi ? 'Ödemede Uygulanacak' : 'Kuponu Kullan'}</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* 🌟 TEK TIKLA TÜM SEPETİ SATIN ALMA ALT ÇUBUĞU (MASTER CHECKOUT FOOTER) */}
          {mutfakGruplari.length > 0 && (
            <div className="p-4 bg-[#1C0922] border-t border-[#3E1646] space-y-3 shadow-2xl">
              <div className="flex items-center justify-between text-xs text-gray-300">
                <div>
                  <span className="text-gray-400">Sepet Toplamı: </span>
                  <strong className="text-white">{toplamSepetTutari} ₺</strong>
                </div>
                <div>
                  <span className="text-gray-400">Kurye ({mutfakGruplari.length} Mutfak): </span>
                  <strong className={gelAlMi ? 'text-emerald-400' : 'text-amber-300'}>
                    {gelAlMi ? 'Gel Al (0 ₺)' : (gercekTeslimatUcreti === 0 ? 'Ücretsiz' : `${gercekTeslimatUcreti} ₺`)}
                  </strong>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm font-black border-t border-purple-900/40 pt-2">
                <span className="text-gray-200">Genel Ödenecek Tutar:</span>
                <span className="text-xl font-extrabold text-amber-400">{nihaiGenelToplam} ₺</span>
              </div>

              <button
                type="button"
                disabled={odemeEngelli}
                onClick={() => !odemeEngelli && setTopluOdemeAcik(true)}
                className={`w-full py-3.5 px-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all shadow-lg active:scale-98 ${
                  !odemeEngelli
                    ? 'bg-gradient-to-r from-amber-500 via-amber-400 to-[#F5D28A] text-[#130713] hover:brightness-110 shadow-amber-500/25 cursor-pointer'
                    : 'bg-purple-950/60 text-gray-500 border border-purple-900/40 cursor-not-allowed'
                }`}
              >
                <Zap className="w-4 h-4 fill-[#130713]" />
                <span>
                  {moladaMutfakVar
                    ? 'Moladaki / Kapalı Mutfak Sepette'
                    : mutfakGruplari.length > 1
                    ? `Tüm ${mutfakGruplari.length} Mutfağı Tek Seferde Satın Al (${nihaiGenelToplam} ₺) 🚀`
                    : `Siparişi Tamamla (${nihaiGenelToplam} ₺) 🚀`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={sepetPaneliKapat}
                className="w-full py-2 text-center text-xs font-bold text-purple-300 hover:text-[#F5D28A] transition-colors cursor-pointer flex items-center justify-center gap-1.5 active:scale-98"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Alışverişe Devam Et (Ana Sayfa)</span>
              </button>

              {(!tumMinTutarlarUygun || moladaMutfakVar) && (
                <p className="text-[10px] text-amber-300/80 text-center">
                  {moladaMutfakVar
                    ? '* Sepetinizde şu an dinlenmede veya kapalı mutfak bulunuyor.'
                    : '* Lütfen her mutfağın minimum sepet tutarını tamamlayınız.'}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Toplu Ödeme Modalı */}
      {topluOdemeAcik && (
        <OdemeEkraniPenceresi
          gruplar={mutfakGruplari}
          onKapat={() => setTopluOdemeAcik(false)}
        />
      )}
    </div>
  );
};
