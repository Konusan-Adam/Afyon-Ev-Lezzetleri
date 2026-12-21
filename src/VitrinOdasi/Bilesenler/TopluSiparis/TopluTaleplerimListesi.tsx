import React, { useState } from 'react';
import { Calendar, ChefHat, Clock, Trash2 } from 'lucide-react';
import {
  KATEGORI_OLCU_KURALLARI,
  topluTalepIptalEt,
  TopluSiparisDurumu,
  TopluSiparisTalebi,
} from '@/src/MalzemeCekmeceleri/TopluSiparis';

interface TopluTaleplerimListesiOzellikleri {
  talepler: TopluSiparisTalebi[];
  yukleniyor: boolean;
}

function odemeOnayliMi(odemeDurumu?: string): boolean {
  const temiz = String(odemeDurumu || '').trim().toLowerCase();
  return temiz === 'odendi' || temiz === 'onaylandi';
}

function durumEtiketiGetir(
  durum: TopluSiparisDurumu,
  odemeDurumu?: string,
  kotaDolduMu: boolean = false
): { metin: string; renkSinifi: string } {
  if (durum === 'teslim_edildi') {
    return { metin: 'Teslim Edildi', renkSinifi: 'text-emerald-400' };
  }
  if (durum === 'iptal') {
    return { metin: 'İptal Edildi', renkSinifi: 'text-rose-300' };
  }

  if (durum === 'hedef_doldu' || durum === 'uretimde' || kotaDolduMu) {
    if (!odemeOnayliMi(odemeDurumu)) {
      return {
        metin: 'Kota doldu — ödeme onayı sonrası hazırlığa başlanacaktır',
        renkSinifi: 'text-amber-300',
      };
    }
    return { metin: 'Üretime alındı · Hazırlanıyor', renkSinifi: 'text-emerald-300' };
  }

  if (durum === 'kismi_alindi') {
    return { metin: 'Hazırlık Planlanıyor', renkSinifi: 'text-amber-300' };
  }

  return { metin: 'Planlama Aşamasında', renkSinifi: 'text-purple-200' };
}

export const TopluTaleplerimListesi: React.FC<TopluTaleplerimListesiOzellikleri> = ({
  talepler,
  yukleniyor,
}) => {
  const [iptalMesaji, setIptalMesaji] = useState<string | null>(null);
  const [islemdekiId, setIslemdekiId] = useState<string | null>(null);

  const iptaliTetikle = async (talep: TopluSiparisTalebi) => {
    setIptalMesaji(null);
    setIslemdekiId(talep.id);
    const sonuc = await topluTalepIptalEt(talep);
    setIslemdekiId(null);
    if (!sonuc.basarili && sonuc.hata) {
      setIptalMesaji(sonuc.hata);
    }
  };

  if (yukleniyor && talepler.length === 0) {
    return (
      <div className="py-12 text-center text-xs text-purple-300">
        Toplu sipariş talepleriniz yükleniyor...
      </div>
    );
  }

  if (talepler.length === 0) {
    return (
      <div className="rounded-2xl border border-purple-900/50 bg-[#230E2A] p-8 text-center space-y-2">
        <p className="text-sm font-semibold text-white">Henüz toplu sipariş talebiniz bulunmuyor.</p>
        <p className="text-xs text-purple-300/80">
          Davet, gün veya kurum siparişiniz için Yeni Talep sekmesinden standart ölçüyle talep oluşturabilirsiniz.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {iptalMesaji && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/50 px-3.5 py-2.5 text-xs text-amber-200">
          {iptalMesaji}
        </div>
      )}

      {talepler.map((talep) => {
        const olcuEtiket = KATEGORI_OLCU_KURALLARI[talep.olcu_birimi]?.birimEtiketi || talep.olcu_birimi;
        const toplam = Math.max(1, Number(talep.toplam_miktar) || 1);
        const ustlenilen = Math.min(
          toplam,
          Math.max(0, Number(talep.alinan_miktar ?? talep.ustlenilen_miktar) || 0)
        );
        const yuzde = Math.round((ustlenilen / toplam) * 100);
        const kotaDolduMu = ustlenilen >= toplam;
        const durumBilgi = durumEtiketiGetir(talep.durum, talep.odeme_durumu, kotaDolduMu);

        return (
          <div
            key={talep.id}
            className="rounded-2xl border border-purple-800/50 bg-[#210C28] p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-purple-300/90">
                  <span className="font-mono font-semibold text-amber-400">#{talep.talep_kodu}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-semibold ${durumBilgi.renkSinifi}`}>{durumBilgi.metin}</span>
                </div>
                <h4 className="text-sm font-bold text-white mt-0.5 truncate">{talep.urun_adi}</h4>
              </div>
              <div className="text-right shrink-0 tabular-nums">
                <div className="text-sm font-bold text-amber-300">
                  {Number(talep.toplam_tutar || 0).toLocaleString('tr-TR')} ₺
                </div>
                <div className="text-[11px] text-purple-300/80">
                  {toplam} {olcuEtiket}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="text-purple-200">
                  Hazırlık Planlaması: {ustlenilen} / {toplam} {olcuEtiket}
                </span>
                <span className="font-bold text-amber-300">%{yuzde}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#130718] overflow-hidden">
                <div
                  className="h-full bg-[#FFB703] transition-all duration-300"
                  style={{ width: `${yuzde}%` }}
                />
              </div>
            </div>

            {talep.paylar && talep.paylar.length > 0 && (
              <div className="pt-1 space-y-1 border-t border-purple-900/50">
                <div className="text-[11px] font-semibold text-purple-300 flex items-center gap-1.5">
                  <ChefHat className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>Hazırlayan Mutfaklar ({talep.paylar.length})</span>
                </div>
                <div className="space-y-1">
                  {talep.paylar.map((pay) => (
                    <div
                      key={pay.id}
                      className="flex items-center justify-between text-xs text-purple-100/90 tabular-nums"
                    >
                      <span className="truncate">{pay.mutfak_adi}</span>
                      <span className="font-semibold text-amber-300 shrink-0">
                        {pay.alinan_miktar} {olcuEtiket}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-purple-900/40 text-[11px] text-purple-300">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" />
                  {talep.teslim_tarihi}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-purple-400" />
                  {talep.teslim_saati}
                </span>
              </div>

              {talep.durum === 'acik' && ustlenilen === 0 && (
                <button
                  type="button"
                  disabled={islemdekiId === talep.id}
                  onClick={() => void iptaliTetikle(talep)}
                  className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200 font-semibold cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Talebi İptal Et</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
