import React, { useState } from 'react';
import { MapPin, Plus, Check, Trash2, Home, Briefcase } from 'lucide-react';
import { MusteriAdresi } from '@/src/veritabani/VeriTipleri';
import { teslimatHafizasiKullan } from '@/src/OrtakHavuz/TeslimatHafizasi';

interface AdreslerimSekmesiOzellikleri {
  kayitliAdresler: MusteriAdresi[];
}

export const AdreslerimSekmesi: React.FC<AdreslerimSekmesiOzellikleri> = ({ kayitliAdresler }) => {
  const {
    adresListesi,
    seciliAdres,
    haritaPenceresiAc,
    seciliAdresAyarla,
    adresSil,
  } = teslimatHafizasiKullan();

  const [silinenId, setSilinenId] = useState<string | null>(null);
  const [varsayilanYapilanId, setVarsayilanYapilanId] = useState<string | null>(null);

  const gosterilenAdresler = adresListesi.length > 0 ? adresListesi : kayitliAdresler;

  const adresSimgesi = (baslik: string) => {
    const kucuk = baslik.toLowerCase();
    if (kucuk.includes('ev')) return <Home className="w-4 h-4 text-[#DDAF53]" />;
    if (kucuk.includes('iş') || kucuk.includes('is')) return <Briefcase className="w-4 h-4 text-[#DDAF53]" />;
    return <MapPin className="w-4 h-4 text-[#DDAF53]" />;
  };

  const varsayilanYap = async (adr: MusteriAdresi) => {
    const kimlik = adr.kimlik || adr.id || '';
    if (!kimlik) return;
    setVarsayilanYapilanId(kimlik);
    try {
      await seciliAdresAyarla(adr);
    } finally {
      setVarsayilanYapilanId(null);
    }
  };

  const adresiKaldir = async (kimlik: string) => {
    if (!kimlik || silinenId === kimlik) return;
    setSilinenId(kimlik);
    try {
      await adresSil(kimlik);
    } finally {
      setSilinenId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 bg-[#180A1F] border border-[#3E1646] rounded-2xl p-4">
        <div>
          <h3 className="text-sm font-bold text-white">Kayıtlı Teslimat Adreslerim</h3>
          <p className="text-[11px] text-purple-300">
            Siparişlerde hızlı teslimat için haritadan yeni adres ekleyebilir veya varsayılanı değiştirebilirsiniz.
          </p>
        </div>
        <button
          type="button"
          onClick={haritaPenceresiAc}
          className="px-3.5 py-2 rounded-xl bg-[#6D237A] hover:bg-[#852C94] text-white text-xs font-bold flex items-center gap-1.5 border border-[#9633A7] cursor-pointer shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4 text-[#DDAF53]" />
          <span>Yeni Adres Ekle</span>
        </button>
      </div>

      {gosterilenAdresler.length === 0 ? (
        <div className="py-12 text-center text-gray-400 text-xs bg-[#180A1F] rounded-2xl border border-purple-900/40 px-4">
          <MapPin className="w-8 h-8 mx-auto mb-2 text-amber-400 opacity-50" />
          <p className="text-white font-semibold">Henüz kayıtlı bir adresiniz bulunmuyor.</p>
          <p className="text-[11px] text-purple-300 mt-1 mb-4">
            Haritadan konumunuzu seçerek ilk teslimat adresinizi hemen kaydedebilirsiniz.
          </p>
          <button
            type="button"
            onClick={haritaPenceresiAc}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#180A1F] font-bold text-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Haritadan Adres Ekle</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {gosterilenAdresler.map((adr) => {
            const adrKimlik = adr.kimlik || adr.id || '';
            const varsayilanMi = Boolean(
              adr.varsayilan_mi || (seciliAdres && (seciliAdres.kimlik || seciliAdres.id) === adrKimlik)
            );
            const baslik = adr.adres_basligi || adr.baslik || 'Adres';

            return (
              <div
                key={adrKimlik}
                className={`p-4 rounded-2xl bg-[#180A1F] border flex flex-col justify-between gap-3 transition-colors ${
                  varsayilanMi ? 'border-[#DDAF53]/70' : 'border-[#3E1646]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-[#2A102E] border border-[#521E5C] shrink-0">
                    {adresSimgesi(baslik)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-white text-xs">{baslik}</span>
                      {varsayilanMi && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          Varsayılan
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-purple-200/80 mt-1 leading-relaxed">
                      {adr.mahalle} {adr.cadde_sokak ? `${adr.cadde_sokak} ` : ''}
                      {adr.bina_no ? `No:${adr.bina_no} ` : ''}
                      {adr.daire_no && adr.daire_no !== adr.bina_no ? `D:${adr.daire_no} ` : ''}
                      {adr.ilce} / {adr.il || 'Afyonkarahisar'}
                    </p>
                    {(adr.acik_adres_tarifi || adr.adres_tarifi) && (
                      <p className="text-[11px] text-purple-300/60 mt-1 italic">
                        Tarif: {adr.acik_adres_tarifi || adr.adres_tarifi}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#3E1646]/70">
                  {!varsayilanMi && (
                    <button
                      type="button"
                      onClick={() => varsayilanYap(adr)}
                      disabled={varsayilanYapilanId === adrKimlik}
                      className="px-3 py-1.5 rounded-xl bg-[#2A102E] hover:bg-[#4D1857] text-[#F5D28A] text-[11px] font-bold flex items-center gap-1 border border-[#521E5C] cursor-pointer transition-colors disabled:opacity-60"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{varsayilanYapilanId === adrKimlik ? 'Ayarlanıyor...' : 'Varsayılan Yap'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => adresiKaldir(adrKimlik)}
                    disabled={silinenId === adrKimlik}
                    className="px-3 py-1.5 rounded-xl bg-rose-950/50 hover:bg-rose-900/70 text-rose-300 text-[11px] font-bold flex items-center gap-1 border border-rose-800/50 cursor-pointer transition-colors disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{silinenId === adrKimlik ? 'Siliniyor...' : 'Sil'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
