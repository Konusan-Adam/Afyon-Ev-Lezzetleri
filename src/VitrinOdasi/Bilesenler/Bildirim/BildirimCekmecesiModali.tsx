import React, { useEffect, useMemo, useState } from 'react';
import { Bell, CheckCheck, X, ArrowUpRight } from 'lucide-react';
import { temaHafizasiKullan } from '@/src/OrtakHavuz/TemaHafizasi';
import { kullaniciHafizasiKullan } from '@/src/OrtakHavuz/KullaniciHafizasi';
import { useSistemBildirimleri } from '@/src/MalzemeCekmeceleri/Bildirim/useSistemBildirimleri';
import { MusteriSistemBildirimi } from '@/src/MalzemeCekmeceleri/Bildirim/SistemBildirimTipleri';

type FiltreSekmesi = 'tumu' | 'siparis' | 'toplu_ihale' | 'kampanya';

function turEtiketiAl(tur: string): string {
  switch (tur) {
    case 'siparis':
      return 'Sipariş';
    case 'toplu_ihale':
      return 'Toplu Sipariş';
    case 'kampanya':
      return 'Kampanya';
    case 'uyari':
      return 'Önemli Uyarı';
    case 'duyuru':
      return 'Duyuru';
    default:
      return 'Sistem Mesajı';
  }
}

function zamanMetniAl(tarih?: string): string {
  if (!tarih) return 'Az önce';
  const ms = Date.parse(tarih);
  if (Number.isNaN(ms)) return tarih;
  const farkDk = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  if (farkDk < 1) return 'Az önce';
  if (farkDk < 60) return `${farkDk} dk önce`;
  const farkSaat = Math.floor(farkDk / 60);
  if (farkSaat < 24) return `${farkSaat} saat önce`;
  return new Date(ms).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
}

export const BildirimCekmecesiModali: React.FC = () => {
  const [acik, setAcik] = useState<boolean>(false);
  const [sekme, setSekme] = useState<FiltreSekmesi>('tumu');
  const { tema } = temaHafizasiKullan();
  const { goruntulenenPanel, panelDegistir } = kullaniciHafizasiKullan();
  const { bildirimler, okunmamisSayisi, yukleniyor, okunduIsaretle, tumunuOkunduIsaretle } =
    useSistemBildirimleri();

  const acikTema = tema === 'acik';

  useEffect(() => {
    const acHandler = () => setAcik(true);
    window.addEventListener('afyon_bildirim_kutusu_ac', acHandler);
    return () => window.removeEventListener('afyon_bildirim_kutusu_ac', acHandler);
  }, []);

  const suzulenler = useMemo(() => {
    if (sekme === 'tumu') return bildirimler;
    if (sekme === 'kampanya') {
      return bildirimler.filter((b) =>
        ['kampanya', 'duyuru', 'sistem', 'uyari'].includes(b.tur)
      );
    }
    return bildirimler.filter((b) => b.tur === sekme);
  }, [bildirimler, sekme]);

  const bildirimeTiklandi = (b: MusteriSistemBildirimi) => {
    okunduIsaretle(b.id);
    const eylem = (b.tiklama_eylemi || '').trim().toLowerCase();
    if (eylem === 'toplu_siparis') {
      setAcik(false);
      if (goruntulenenPanel !== 'vitrin') {
        panelDegistir('vitrin');
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('afyon_toplu_siparis_ac'));
        }, 60);
      } else {
        window.dispatchEvent(new CustomEvent('afyon_toplu_siparis_ac'));
      }
      return;
    }
    if (eylem === 'siparislerim') {
      setAcik(false);
      panelDegistir('musteri');
      return;
    }
    if (b.hedef_url) {
      const url = b.hedef_url.trim();
      if (url.startsWith('/')) {
        setAcik(false);
        window.history.pushState({}, '', url);
        window.dispatchEvent(new PopStateEvent('popstate'));
      } else if (url.startsWith('https://')) {
        window.location.href = url;
      }
    }
  };

  if (!acik) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex justify-end bg-black/65 backdrop-blur-xs"
      onClick={() => setAcik(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Bildirimler"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md h-full flex flex-col border-l shadow-2xl ${
          acikTema
            ? 'bg-[#FAF4EB] border-[#E4D5C4] text-[#260B2C]'
            : 'bg-[#17081B] border-[#3E1646] text-white'
        }`}
      >
        <div
          className={`flex items-center justify-between gap-3 px-5 py-4 border-b ${
            acikTema ? 'border-[#E6D5C3]' : 'border-[#33133A]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <h2 className="text-base font-bold leading-tight">Bildirimler</h2>
              <p className={`text-xs tabular-nums ${acikTema ? 'text-[#644669]' : 'text-purple-300/80'}`}>
                {okunmamisSayisi > 0 ? `${okunmamisSayisi} okunmamış mesaj` : 'Tüm bildirimler güncel'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {okunmamisSayisi > 0 && (
              <button
                type="button"
                onClick={tumunuOkunduIsaretle}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  acikTema
                    ? 'bg-amber-100 hover:bg-amber-200 text-amber-900'
                    : 'bg-[#2C1034] hover:bg-[#3E1649] text-amber-300'
                }`}
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Tümünü Okundu Yap</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setAcik(false)}
              aria-label="Kapat"
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                acikTema
                  ? 'bg-white border-[#E4D5C4] text-[#260B2C] hover:bg-amber-50'
                  : 'bg-[#240E2A] border-[#42184B] text-purple-200 hover:text-white'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          className={`flex items-center gap-1.5 px-5 py-3 border-b overflow-x-auto no-scrollbar ${
            acikTema ? 'border-[#E6D5C3] bg-[#F4ECE0]' : 'border-[#33133A] bg-[#130617]'
          }`}
        >
          {(
            [
              { kimlik: 'tumu', etiket: 'Tümü' },
              { kimlik: 'siparis', etiket: 'Siparişler' },
              { kimlik: 'toplu_ihale', etiket: 'Toplu İhale' },
              { kimlik: 'kampanya', etiket: 'Duyurular' },
            ] as const
          ).map((oge) => {
            const aktif = sekme === oge.kimlik;
            return (
              <button
                key={oge.kimlik}
                type="button"
                onClick={() => setSekme(oge.kimlik)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  aktif
                    ? 'bg-amber-500 text-[#130713]'
                    : acikTema
                    ? 'bg-white text-[#523557] hover:bg-amber-50'
                    : 'bg-[#240E2A] text-purple-200 hover:bg-[#34143D]'
                }`}
              >
                {oge.etiket}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {yukleniyor ? (
            <div className={`py-12 text-center text-xs ${acikTema ? 'text-[#644669]' : 'text-purple-300/70'}`}>
              Bildirimler yükleniyor...
            </div>
          ) : suzulenler.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <Bell className={`w-8 h-8 mx-auto ${acikTema ? 'text-[#9B7FA1]' : 'text-purple-400/50'}`} />
              <p className="text-sm font-semibold">Henüz bildiriminiz yok</p>
              <p className={`text-xs max-w-xs mx-auto ${acikTema ? 'text-[#644669]' : 'text-purple-300/75'}`}>
                Sipariş güncellemeleri, toplu ihale bildirimleri ve kampanya duyuruları burada toplanır.
              </p>
            </div>
          ) : (
            suzulenler.map((b) => {
              const yonlendirirMi = Boolean(b.tiklama_eylemi || b.hedef_url);
              return (
                <div
                  key={b.id}
                  onClick={() => bildirimeTiklandi(b)}
                  className={`rounded-xl p-4 border transition-colors cursor-pointer ${
                    !b.okundu_mu
                      ? acikTema
                        ? 'bg-amber-50/90 border-amber-300'
                        : 'bg-[#2A1032] border-amber-500/45'
                      : acikTema
                      ? 'bg-white border-[#E6D5C3] hover:border-amber-300'
                      : 'bg-[#1E0B24] border-[#381442] hover:border-purple-600/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] mb-1.5">
                    <div className={`flex items-center gap-1.5 ${acikTema ? 'text-[#644669]' : 'text-purple-300/80'}`}>
                      <span className="font-semibold text-amber-500">{turEtiketiAl(b.tur)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{b.gonderen_adi || 'Afyon Ev Lezzetleri'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{zamanMetniAl(b.olusturma_tarihi)}</span>
                    </div>
                    {!b.okundu_mu && (
                      <span className="text-[10px] font-bold text-amber-500 whitespace-nowrap">Yeni</span>
                    )}
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold leading-snug">{b.baslik}</h3>
                    {yonlendirirMi && <ArrowUpRight className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />}
                  </div>

                  <p className={`text-xs leading-relaxed mt-1.5 ${acikTema ? 'text-[#4C3251]' : 'text-purple-100/85'}`}>
                    {b.mesaj}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
