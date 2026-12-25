import React, { useState } from 'react';
import { ShoppingBag, Store } from 'lucide-react';
import { type MutfakSepetGrubu } from '@/src/OrtakHavuz';
import { KuponUygulamaAlani, SozlesmePenceresi } from '@/src/VitrinOdasi/Bilesenler';
import { DinamikSozlesmeListesi } from '@/src/VitrinOdasi/Bilesenler/HukukVeSozlesmeler/DinamikSozlesmeListesi';
import { type HukukiSozlesme } from '@/src/MalzemeCekmeceleri';
import { SepetElemani } from '@/src/veritabani/VeriTipleri';
import { type KuponHesaplamaSonucu } from '@/src/MalzemeCekmeceleri/useKuponHesaplayici';

interface SiparisOzetKartiOzellikleri {
  gruplar: MutfakSepetGrubu[];
  yukleniyor: boolean;
  gelAlMi?: boolean;
  formGecerli?: boolean;
  sozlesmeler: HukukiSozlesme[];
  sozlesmelerYukleniyor: boolean;
  okunanSozlesmeler: Record<string, boolean>;
  onaylananSozlesmeler: Record<string, boolean>;
  tumZorunluOnayli: boolean;
  onSozlesmeOkunduVeOnaylandi: (sozlesme: HukukiSozlesme) => void;
  onSozlesmeOnayDegis: (sozlesme: HukukiSozlesme, onay: boolean) => void;
  onSiparisiTamamla: () => void;
  kuponBilgisi?: KuponHesaplamaSonucu | null;
  girilenKod?: string;
  onKodDegis?: (kod: string) => void;
  onKuponUygula?: (kod?: string) => void;
  onKuponKaldir?: () => void;
  kuponHataMesaji?: string | null;
}

export const SiparisOzetKarti: React.FC<SiparisOzetKartiOzellikleri> = ({
  gruplar,
  yukleniyor,
  gelAlMi = false,
  formGecerli = true,
  sozlesmeler,
  sozlesmelerYukleniyor,
  okunanSozlesmeler,
  onaylananSozlesmeler,
  tumZorunluOnayli,
  onSozlesmeOkunduVeOnaylandi,
  onSozlesmeOnayDegis,
  onSiparisiTamamla,
  kuponBilgisi,
  girilenKod,
  onKodDegis,
  onKuponUygula,
  onKuponKaldir,
  kuponHataMesaji,
}) => {
  const [aktifSozlesme, setAktifSozlesme] = useState<HukukiSozlesme | null>(null);

  const toplamUrunTutari = gruplar.reduce((acc, g) => acc + g.araToplam, 0);
  const toplamTeslimatUcreti = gelAlMi ? 0 : gruplar.reduce((acc, g) => acc + g.teslimatUcreti, 0);
  const kuponIndirimi = kuponBilgisi?.gecerli ? kuponBilgisi.indirimTutari : 0;
  const odenecekTutar = Math.max(0, Math.round((toplamUrunTutari + toplamTeslimatUcreti - kuponIndirimi) * 100) / 100);

  const butonDevreDisi = yukleniyor || !formGecerli || !tumZorunluOnayli;

  return (
    <div className="bg-[#240C28] border border-[#521E5C] rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between text-[#F5D28A] font-bold text-sm border-b border-[#3E1646] pb-2">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-[#CFA353]" />
          <span>Sipariş Özeti ({gruplar.length} Mutfak)</span>
        </div>
        <span className="text-xs text-purple-300 font-normal">
          {gruplar.reduce((acc, g) => acc + g.elemanlar.reduce((eAcc, e) => eAcc + e.adet, 0), 0)} Adet Ürün
        </span>
      </div>

      <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
        {gruplar.map((grup) => (
          <div key={grup.mutfakId} className="bg-[#1A081D] p-2.5 rounded-xl border border-purple-900/40 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#F5D28A]">
              <span className="flex items-center gap-1 truncate">
                <Store className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">{grup.mutfak.ad}</span>
              </span>
              <span className="shrink-0 text-[11px] text-purple-300">
                {grup.araToplam} ₺ {gelAlMi ? '' : `(+${grup.teslimatUcreti} ₺ Kurye)`}
              </span>
            </div>

            <div className="space-y-1.5 pl-4">
              {grup.elemanlar.map((item: SepetElemani) => (
                <div key={item.id} className="space-y-0.5">
                  <div className="flex justify-between items-center text-[11px] text-gray-300">
                    <span className="truncate pr-2">
                      <strong className="text-amber-300">{item.adet}x</strong>{' '}
                      {item.yemek?.baslik || item.coklu_menu_baslik || 'Lezzet'}
                    </span>
                    <span className="font-semibold text-white shrink-0">
                      {item.adet * item.birim_fiyat} ₺
                    </span>
                  </div>
                  {item.varyasyon && (
                    <p className="text-[10px] text-purple-300/70 line-clamp-2 pl-3">
                      {item.varyasyon}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {onKuponUygula && onKodDegis && onKuponKaldir && (
        <div className="pt-1">
          <KuponUygulamaAlani
            girilenKod={girilenKod || ''}
            onKodDegis={onKodDegis}
            onUygula={onKuponUygula}
            onKaldir={onKuponKaldir}
            kuponBilgisi={kuponBilgisi || null}
            hataMesaji={kuponHataMesaji || null}
          />
        </div>
      )}

      <div className="border-t border-[#3E1646] pt-2 space-y-1 text-xs">
        <div className="flex justify-between text-gray-400">
          <span>Yemekler Ara Toplamı:</span>
          <span>{toplamUrunTutari} ₺</span>
        </div>
        <div className="flex justify-between text-gray-400">
          <span>{gelAlMi ? 'Teslimat Türü:' : `Kurye Teslimat Ücreti (${gruplar.length} Nokta):`}</span>
          <span className={gelAlMi ? 'text-emerald-400 font-semibold' : ''}>
            {gelAlMi ? 'Gel Al (0 ₺)' : (toplamTeslimatUcreti === 0 ? 'Ücretsiz' : `${toplamTeslimatUcreti} ₺`)}
          </span>
        </div>
        {kuponIndirimi > 0 && (
          <div className="flex justify-between text-emerald-400 font-bold">
            <span>Kupon İndirimi ({kuponBilgisi?.kod}):</span>
            <span>-{kuponIndirimi} ₺</span>
          </div>
        )}
        <div className="flex justify-between text-sm font-bold text-white pt-1.5 border-t border-[#3E1646]">
          <span>Genel Ödenecek Tutar:</span>
          <span className="text-[#F5D28A] text-lg">{odenecekTutar} ₺</span>
        </div>
      </div>

      <DinamikSozlesmeListesi
        sozlesmeler={sozlesmeler}
        yukleniyor={sozlesmelerYukleniyor}
        okunanTurler={okunanSozlesmeler}
        onaylananTurler={onaylananSozlesmeler}
        onSozlesmeAc={setAktifSozlesme}
        onOnayDegistir={onSozlesmeOnayDegis}
        altBilgiMetni="Sipariş vermek için tüm zorunlu sözleşmeleri açıp okuyarak onaylayınız."
      />

      <button
        type="button"
        disabled={butonDevreDisi}
        onClick={onSiparisiTamamla}
        className={`w-full py-3 px-4 rounded-xl font-black text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shadow-lg ${
          butonDevreDisi
            ? 'bg-purple-950/60 text-gray-500 border border-purple-900/40 cursor-not-allowed'
            : 'bg-gradient-to-r from-amber-500 via-amber-400 to-[#F5D28A] text-[#130713] hover:brightness-110 active:scale-[0.99] shadow-amber-500/20'
        }`}
      >
        {yukleniyor ? (
          <span>Siparişleriniz Oluşturuluyor...</span>
        ) : (
          <span>{gruplar.length > 1 ? `Tüm Sepeti Onayla (${odenecekTutar} ₺) 🚀` : `Siparişi Onayla (${odenecekTutar} ₺) 🚀`}</span>
        )}
      </button>

      {aktifSozlesme && (
        <SozlesmePenceresi
          tur={aktifSozlesme.tur}
          sozlesmeObj={aktifSozlesme}
          acikMi={Boolean(aktifSozlesme)}
          onKapat={() => setAktifSozlesme(null)}
          onOnayla={(soz) => {
            onSozlesmeOkunduVeOnaylandi(soz);
            setAktifSozlesme(null);
          }}
          onayButonuGoster={true}
        />
      )}
    </div>
  );
};
