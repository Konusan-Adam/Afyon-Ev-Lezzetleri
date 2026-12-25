import React from 'react';
import { Store, MessageCircle, Bike, QrCode, Ban, CheckCircle2, Star, ShieldCheck, Navigation } from 'lucide-react';
import { TestSiparis } from '@/src/veritabani/CanliVeriYardimcisi';
import { MutfakTipi } from '@/src/veritabani/VeriTipleri';
import { siparisDegerlendirildiMi } from '@/src/MalzemeCekmeceleri/Degerlendirme/degerlendirmeDeposu';
import { SiparisDurumCubugu } from './SiparisDurumCubugu';
import { TekrarSiparisButonu } from './TekrarSiparisButonu';
import { tarihSaatFormatla } from '@/src/MalzemeCekmeceleri/Ortak/tarihFormatlayici';
import {
  siparisIptalMi,
  siparisTamamlandiMi,
  siparisYoldaMi,
  siparisMusteriTarafindanIptalEdilebilirMi,
} from '@/src/MalzemeCekmeceleri/SiparisVeOdeme/siparisDurumYardimcisi';

export interface IptalTetiklemeBilgisi {
  id: string;
  kodu: string;
  odemeYontemi?: string;
  odemeDurumu?: string;
  paytrOid?: string;
  toplamTutar?: number;
}

interface MusteriSiparisKartiOzellikleri {
  siparis: TestSiparis;
  mutfak?: MutfakTipi;
  sepeteEkle: (mutfakId: string, yemekId: string, adet: number, fiyat: number) => Promise<boolean | void>;
  sepetPaneliAc: () => void;
  onTakipEt: (kod: string) => void;
  onQrAc: (kod: string) => void;
  onIptalEt: (bilgi: IptalTetiklemeBilgisi) => void;
  onDegerlendir: (bilgi: {
    siparisKimligi: string;
    siparisKodu: string;
    mutfakId: string;
    mutfakAdi: string;
    subeId?: string;
    subeAdi?: string;
    gelAlSubeMi?: boolean;
    yemekler: string[];
  }) => void;
}

export const MusteriSiparisKarti: React.FC<MusteriSiparisKartiOzellikleri> = ({
  siparis: sip,
  mutfak,
  sepeteEkle,
  sepetPaneliAc,
  onTakipEt,
  onQrAc,
  onIptalEt,
  onDegerlendir,
}) => {
  const iptalEdilebilir = siparisMusteriTarafindanIptalEdilebilirMi(sip);
  const yolda = siparisYoldaMi(sip.durum, sip.asama, sip.kurye_teslim_aldi_mi);
  const gelAlMi = sip.teslimat_tipi === 'gel_al';
  const subeMi = sip.siparis_kaynagi === 'sube' || Boolean(sip.sube_id) || mutfak?.tip === 'sube';
  const gelAlSubeMi = gelAlMi && subeMi;
  const tamamlandi = siparisTamamlandiMi(sip.durum);
  const iptal = siparisIptalMi(sip.durum);
  const aktifSiparisMi = !tamamlandi && !iptal;
  const puanlandi = siparisDegerlendirildiMi(sip.id, sip.siparis_kodu || sip.siparisKodu);
  const birimAdi = mutfak?.ad || sip.sube_adi || sip.mutfak_adi || 'Afyon Yöresel Mutfak';

  const whatsappLink = `https://wa.me/905423334455?text=${encodeURIComponent(
    `Merhaba, #${sip.siparis_kodu} kodlu siparişim ile ilgili bilgi ve destek almak istiyorum.`
  )}`;

  const subeYolTarifiUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${birimAdi} Afyonkarahisar`
  )}`;

  const noktaRengi = yolda
    ? 'bg-blue-400 animate-pulse'
    : iptal
    ? 'bg-red-400'
    : tamamlandi
    ? 'bg-emerald-400'
    : 'bg-amber-400 animate-ping';

  return (
    <div className="p-4 rounded-2xl bg-[#1C0922] border border-amber-500/40 shadow-lg space-y-3">
      <div className="flex items-center justify-between pb-3 border-b border-purple-900/40 gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${noktaRengi}`} />
          <span className="font-bold text-white text-xs">#{sip.siparis_kodu}</span>
          <span className="text-[10px] text-purple-300">({tarihSaatFormatla(sip.olusturma_tarihi)})</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {sip.odemeDurumu === 'odendi' && !iptal && (
            <span
              title={sip.paytrOid ? `PayTR Referans: ${sip.paytrOid}` : 'PayTR Online Ödeme'}
              className="text-[10px] font-bold text-emerald-300 bg-emerald-950/80 border border-emerald-700/60 px-2 py-0.5 rounded-full flex items-center gap-1"
            >
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              <span>PayTR ile Ödendi</span>
            </span>
          )}
          {iptal && sip.odemeDurumu === 'odendi' && (
            <span
              title={sip.iade_mesaji || 'PayTR İade Durumu'}
              className="text-[10px] font-bold text-amber-300 bg-amber-950/80 border border-amber-600/60 px-2 py-0.5 rounded-full flex items-center gap-1"
            >
              <ShieldCheck className="w-3 h-3 text-amber-400" />
              <span>
                {sip.iade_durumu === 'tamamlandi' || sip.iade_durumu === 'demo_iade'
                  ? 'PayTR İadesi Onaylandı (1-7 İş Günü)'
                  : 'PayTR İade Talebi İletildi'}
              </span>
            </span>
          )}
          <span className="text-xs font-extrabold text-amber-400">{sip.toplam_tutar} ₺</span>
        </div>
      </div>

      <div className="text-xs space-y-1">
        <div className="flex items-center justify-between">
          <div className="font-bold text-white flex items-center gap-1.5 flex-wrap">
            <Store className="w-3.5 h-3.5 text-amber-400" />
            <span>{birimAdi}</span>
            {gelAlMi && (
              <span className="text-[10px] font-bold text-emerald-300 bg-emerald-950/70 border border-emerald-700/60 px-2 py-0.5 rounded-full">
                Gel-Al
              </span>
            )}
          </div>
          {aktifSiparisMi && (
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-bold text-emerald-300 hover:text-white flex items-center gap-1.5 bg-emerald-950/70 hover:bg-emerald-900 px-3 py-1 rounded-xl border border-emerald-700/60 shadow-sm cursor-pointer transition-all"
            >
              <MessageCircle className="w-3.5 h-3.5 fill-emerald-400 text-emerald-950" />
              <span>WhatsApp Destek</span>
            </a>
          )}
        </div>
        <div className="text-gray-300 pl-5">
          {sip.elemanlar && sip.elemanlar.length > 0 ? (
            sip.elemanlar.map((e: { adet?: number; yemek_baslik?: string; baslik?: string }, i: number) => (
              <span key={i} className="inline-block mr-2">{e.adet}x {e.yemek_baslik || e.baslik}</span>
            ))
          ) : (
            <span className="text-gray-400 italic">Sipariş detayları hazırlanıyor</span>
          )}
        </div>
      </div>

      <SiparisDurumCubugu
        durum={sip.durum || 'beklemede'}
        asama={sip.asama}
        kuryeTeslimAldiMi={sip.kurye_teslim_aldi_mi}
        durumAciklamasi={sip.durum_aciklamasi}
        tahminiTeslimat={sip.tahmini_teslimat}
      />

      <div className="pt-2 border-t border-purple-900/40 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          {yolda && !gelAlMi && (
            <button
              type="button"
              onClick={() => onTakipEt(sip.siparis_kodu || sip.id)}
              className="text-xs font-black text-[#130713] bg-gradient-to-r from-amber-400 to-[#F5D28A] hover:brightness-110 px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/20 active:scale-95 transition-all"
            >
              <Bike className="w-4 h-4 stroke-[2.5]" />
              <span>Kuryeyi Canlı Takip Et 🛵</span>
            </button>
          )}
          {aktifSiparisMi && (
            <button
              type="button"
              onClick={() => onQrAc(sip.siparis_kodu || sip.id)}
              className="text-xs font-bold text-white bg-[#2A102E] hover:bg-[#3E1646] border border-purple-700/60 px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95 transition-all"
            >
              <QrCode className="w-4 h-4 text-amber-400" />
              <span>{gelAlMi ? 'Gel-Al QR / PIN Kodum 📱' : 'Teslimat QR Kodum 📱'}</span>
            </button>
          )}
          {gelAlMi && aktifSiparisMi && (
            <a
              href={subeYolTarifiUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold text-emerald-300 hover:text-white bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-700/60 px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Şubeye Yol Tarifi</span>
            </a>
          )}
        </div>

        {iptalEdilebilir && (
          <button
            type="button"
            onClick={() =>
              onIptalEt({
                id: sip.id,
                kodu: sip.siparis_kodu || sip.id,
                odemeYontemi: sip.odeme_yontemi,
                odemeDurumu: sip.odemeDurumu,
                paytrOid: sip.paytrOid,
                toplamTutar: sip.toplam_tutar,
              })
            }
            className="text-[11px] text-rose-300 hover:text-rose-200 bg-rose-950/60 hover:bg-rose-900/80 border border-rose-800/60 px-2.5 py-1 rounded-xl flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Ban className="w-3 h-3 text-rose-400" />
            <span>Siparişi İptal Et</span>
          </button>
        )}

        {(tamamlandi || iptal) && (
          <TekrarSiparisButonu
            mutfakId={sip.sube_id || sip.mutfak_id || ''}
            elemanlar={sip.elemanlar}
            sepeteEkleFonksiyonu={sepeteEkle}
            sepetPaneliAc={sepetPaneliAc}
          />
        )}

        {tamamlandi && (
          puanlandi ? (
            <span className="text-[11px] text-emerald-400 flex items-center gap-1 bg-emerald-950/60 border border-emerald-700/60 px-2.5 py-1 rounded-xl">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Değerlendirildi</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onDegerlendir({
                siparisKimligi: sip.id,
                siparisKodu: sip.siparis_kodu || sip.siparisKodu || sip.id,
                mutfakId: subeMi ? '' : (sip.mutfak_id || ''),
                mutfakAdi: birimAdi,
                subeId: subeMi ? (sip.sube_id || mutfak?.id || sip.mutfak_id || '') : undefined,
                subeAdi: subeMi ? (sip.sube_adi || birimAdi) : undefined,
                gelAlSubeMi,
                yemekler: (sip.elemanlar || []).map((e: { yemek_baslik?: string; baslik?: string }) => e.yemek_baslik || e.baslik || ''),
              })}
              className="bg-amber-500 hover:bg-amber-400 text-[#130713] text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-md cursor-pointer transition-transform active:scale-95"
            >
              <Star className="w-3.5 h-3.5 fill-[#130713]" />
              <span>{gelAlSubeMi ? 'Lezzeti & Hijyeni Puanla' : 'Lezzeti & Kuryeyi Puanla'}</span>
            </button>
          )
        )}
      </div>
    </div>
  );
};
