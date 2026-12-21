import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, UtensilsCrossed, LogIn, UserCheck } from 'lucide-react';
import {
  TopluSiparisTalebi,
  useCanliTopluSiparisAyarlari,
  useMusteriTopluTalepleri,
} from '@/src/MalzemeCekmeceleri/TopluSiparis';
import { kullaniciHafizasiKullan } from '@/src/OrtakHavuz/KullaniciHafizasi';
import { TopluTalepFormu } from './TopluTalepFormu';
import { TopluTaleplerimListesi } from './TopluTaleplerimListesi';

interface TopluSiparisModaliOzellikleri {
  acik: boolean;
  onKapat: () => void;
  baslangicSekmesi?: 'yeni' | 'taleplerim';
}

export const TopluSiparisModali: React.FC<TopluSiparisModaliOzellikleri> = ({
  acik,
  onKapat,
  baslangicSekmesi = 'yeni',
}) => {
  const { aktifKullanici, pencereAc } = kullaniciHafizasiKullan();
  const { ayar } = useCanliTopluSiparisAyarlari();
  const sonMisafirTelefon =
    typeof window !== 'undefined' ? localStorage.getItem('afyon_son_misafir_telefon') || '' : '';

  const [aktifSekme, setAktifSekme] = useState<'yeni' | 'taleplerim'>(baslangicSekmesi);
  const [sonOlusanTalep, setSonOlusanTalep] = useState<TopluSiparisTalebi | null>(null);

  const { talepler, yukleniyor } = useMusteriTopluTalepleri(
    aktifKullanici?.kimlik,
    aktifKullanici?.telefon || sonMisafirTelefon,
    acik
  );

  useEffect(() => {
    if (acik) {
      setAktifSekme(baslangicSekmesi);
      setSonOlusanTalep(null);
    }
  }, [acik, baslangicSekmesi]);

  useEffect(() => {
    if (!acik || typeof window === 'undefined') return;
    const tusDinle = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onKapat();
    };
    window.addEventListener('keydown', tusDinle);
    return () => window.removeEventListener('keydown', tusDinle);
  }, [acik, onKapat]);

  if (!acik || typeof document === 'undefined') return null;

  const icerik = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="toplu-siparis-modal-baslik"
      onClick={onKapat}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl border border-[#4A1C57] bg-[#180A1F] text-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-purple-900/50 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-[#FFB703] shrink-0">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="toplu-siparis-modal-baslik" className="text-base sm:text-lg font-bold text-white truncate">
                {ayar.modalBaslik}
              </h2>
              <p className="text-xs text-purple-300/90 truncate">
                {ayar.modalAltBaslik}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onKapat}
            className="w-10 h-10 rounded-xl bg-purple-950/70 hover:bg-purple-900 border border-purple-800/50 text-purple-200 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Pencereyi kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-3 pb-2 border-b border-purple-900/40 shrink-0">
          <div className="inline-flex rounded-xl bg-[#120617] p-1 border border-purple-900/50 gap-1">
            <button
              type="button"
              onClick={() => setAktifSekme('yeni')}
              className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                aktifSekme === 'yeni'
                  ? 'bg-[#FFB703] text-[#180A1F]'
                  : 'text-purple-200 hover:text-white'
              }`}
            >
              Yeni Toplu Talep
            </button>
            <button
              type="button"
              onClick={() => setAktifSekme('taleplerim')}
              className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors tabular-nums ${
                aktifSekme === 'taleplerim'
                  ? 'bg-[#FFB703] text-[#180A1F]'
                  : 'text-purple-200 hover:text-white'
              }`}
            >
              Taleplerim ({talepler.length})
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {!aktifKullanici ? (
            <div className="rounded-2xl border border-amber-500/35 bg-[#230E2A] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-purple-100 leading-relaxed min-w-0">
                <span className="font-bold text-amber-300">Üye girişi ile devam edin</span>
                <span className="text-purple-300 block">
                  Kayıtlı adresleriniz ve geçmiş toplu talepleriniz otomatik getirilir; dilerseniz misafir olarak da talep açabilirsiniz.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => pencereAc('giris', 'musteri')}
                  className="px-3.5 py-2 rounded-xl bg-[#FFB703] hover:bg-[#FFC933] text-[#180A1F] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Giriş Yap</span>
                </button>
                <button
                  type="button"
                  onClick={() => pencereAc('kayit', 'musteri')}
                  className="px-3 py-2 rounded-xl border border-purple-700/70 bg-[#1A0920] hover:border-amber-400 text-purple-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Üye Ol
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/25 px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-emerald-100">
              <div className="flex items-center gap-2 min-w-0">
                <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate">
                  <span className="font-bold">{aktifKullanici.ad_soyad}</span> hesabıyla işlem yapılıyor
                </span>
              </div>
              {aktifKullanici.telefon && (
                <span className="text-emerald-300/90 tabular-nums shrink-0">{aktifKullanici.telefon}</span>
              )}
            </div>
          )}

          {sonOlusanTalep && aktifSekme === 'taleplerim' && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-100">
              <span className="font-bold">#{sonOlusanTalep.talep_kodu}</span> nolu toplu sipariş talebiniz
              alındı. Hazırlık durumunu buradan canlı takip edebilirsiniz.
            </div>
          )}

          {aktifSekme === 'yeni' ? (
            <TopluTalepFormu
              onBasarili={(yeniTalep) => {
                setSonOlusanTalep(yeniTalep);
                setAktifSekme('taleplerim');
              }}
            />
          ) : (
            <TopluTaleplerimListesi talepler={talepler} yukleniyor={yukleniyor} />
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(icerik, document.body);
};
