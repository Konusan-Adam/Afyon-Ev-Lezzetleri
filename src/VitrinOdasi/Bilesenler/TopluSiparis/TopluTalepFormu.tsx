import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, AlertCircle, Send } from 'lucide-react';
import {
  HazirTopluUrunSecenegi,
  KATEGORI_OLCU_KURALLARI,
  kategoriyeGoreKilitliOlcuGetir,
  topluSiparisTalebiOlustur,
  TopluSiparisTalebi,
  useCanliTopluSiparisAyarlari,
} from '@/src/MalzemeCekmeceleri/TopluSiparis';
import { kullaniciHafizasiKullan } from '@/src/OrtakHavuz/KullaniciHafizasi';
import { teslimatHafizasiKullan } from '@/src/OrtakHavuz/TeslimatHafizasi';
import { useYemekler } from '@/src/MalzemeCekmeceleri/YemekCekmecesi';
import { OlcuKilidiBilgiKutusu } from './OlcuKilidiBilgiKutusu';

interface TopluTalepFormuOzellikleri {
  onBasarili: (talep: TopluSiparisTalebi) => void;
}

function gunSonraTarihiGetir(gunSayisi: number): string {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(0, gunSayisi));
  return d.toISOString().split('T')[0];
}

export const TopluTalepFormu: React.FC<TopluTalepFormuOzellikleri> = ({ onBasarili }) => {
  const { aktifKullanici } = kullaniciHafizasiKullan();
  const { seciliAdres } = teslimatHafizasiKullan();
  const { yemekler } = useYemekler();
  const { ayar } = useCanliTopluSiparisAyarlari();

  const aktifHazirUrunler = useMemo(() => {
    const filtreli = ayar.hazirUrunler.filter((u) => u.aktif_mi !== false);
    return filtreli.length > 0 ? filtreli : ayar.hazirUrunler;
  }, [ayar.hazirUrunler]);

  const canliSecenekler: HazirTopluUrunSecenegi[] = useMemo(() => {
    if (!ayar.vitrindenYemekSecimiAktif) {
      return aktifHazirUrunler;
    }
    const hazirAdlar = new Set(aktifHazirUrunler.map((u) => u.urunAdi.toLocaleLowerCase('tr-TR')));
    const vitrindenEk: HazirTopluUrunSecenegi[] = (yemekler || [])
      .filter((y) => y.onayli_mi !== false && y.baslik && !hazirAdlar.has(y.baslik.toLocaleLowerCase('tr-TR')))
      .slice(0, 12)
      .map((y) => {
        const kural = kategoriyeGoreKilitliOlcuGetir(y.kategori, y.baslik, ayar.olcuKurallari);
        return {
          id: y.id,
          urunAdi: y.baslik,
          kategori: y.kategori || 'Ev Lezzetleri',
          birim: kural.birim,
          standartAciklama: kural.standartAciklama,
          minGramaj: kural.minGramaj,
          enAzMiktar: kural.enAzMiktar,
          varsayilanBirimFiyat: Number(y.fiyat) > 0 ? Number(y.fiyat) : kural.tahminiBirimFiyat,
          aktif_mi: true,
        };
      });
    return [...aktifHazirUrunler, ...vitrindenEk];
  }, [aktifHazirUrunler, ayar.olcuKurallari, ayar.vitrindenYemekSecimiAktif, yemekler]);

  const enErkenTarih = useMemo(() => gunSonraTarihiGetir(ayar.enAzGunOnceden), [ayar.enAzGunOnceden]);

  const [secilenUrunId, setSecilenUrunId] = useState<string>(aktifHazirUrunler[0]?.id || '');
  const [ozelUrunAdi, setOzelUrunAdi] = useState<string>('');
  const [miktar, setMiktar] = useState<number>(50);
  const [teslimTarihi, setTeslimTarihi] = useState<string>(enErkenTarih);
  const [teslimSaati, setTeslimSaati] = useState<string>(
    ayar.teslimSaatleri[2] || ayar.teslimSaatleri[0] || ''
  );

  useEffect(() => {
    if (teslimTarihi < enErkenTarih) {
      setTeslimTarihi(enErkenTarih);
    }
  }, [enErkenTarih, teslimTarihi]);

  useEffect(() => {
    if (ayar.teslimSaatleri.length > 0 && !ayar.teslimSaatleri.includes(teslimSaati)) {
      setTeslimSaati(ayar.teslimSaatleri[0]);
    }
  }, [ayar.teslimSaatleri, teslimSaati]);

  const kayitliAd =
    aktifKullanici?.ad_soyad ||
    (typeof window !== 'undefined' ? localStorage.getItem('afyon_son_misafir_ad') || '' : '');
  const kayitliTel =
    aktifKullanici?.telefon ||
    (typeof window !== 'undefined' ? localStorage.getItem('afyon_son_misafir_telefon') || '' : '');

  const [musteriAdi, setMusteriAdi] = useState<string>(kayitliAd);
  const [musteriTelefon, setMusteriTelefon] = useState<string>(kayitliTel);
  const hazirAdres = [
    seciliAdres?.cadde_sokak,
    seciliAdres?.bina_no ? `No:${seciliAdres.bina_no}` : '',
    seciliAdres?.daire_no ? `D:${seciliAdres.daire_no}` : '',
    seciliAdres?.acik_adres_tarifi || seciliAdres?.adres_tarifi,
  ]
    .filter(Boolean)
    .join(', ');

  const [mahalle, setMahalle] = useState<string>(seciliAdres?.mahalle || '');
  const [adres, setAdres] = useState<string>(hazirAdres);
  const [notlar, setNotlar] = useState<string>('');
  const [standartOnayi, setStandartOnayi] = useState<boolean>(false);
  const [hata, setHata] = useState<string | null>(null);
  const [gonderiliyor, setGonderiliyor] = useState<boolean>(false);

  const seciliUrun = useMemo(() => {
    return canliSecenekler.find((u) => u.id === secilenUrunId) || canliSecenekler[0];
  }, [canliSecenekler, secilenUrunId]);

  const olcuKurali =
    ayar.olcuKurallari[seciliUrun.birim] || KATEGORI_OLCU_KURALLARI[seciliUrun.birim];

  const urunEnAzMiktar =
    seciliUrun.enAzMiktar && seciliUrun.enAzMiktar > 0
      ? seciliUrun.enAzMiktar
      : olcuKurali.enAzMiktar;

  useEffect(() => {
    if (miktar < urunEnAzMiktar) {
      setMiktar(urunEnAzMiktar);
    }
  }, [miktar, urunEnAzMiktar]);

  const urunDegistir = (yeniId: string) => {
    setSecilenUrunId(yeniId);
    const bulunan = canliSecenekler.find((u) => u.id === yeniId);
    if (bulunan) {
      const kural = ayar.olcuKurallari[bulunan.birim] || KATEGORI_OLCU_KURALLARI[bulunan.birim];
      const minSinir = bulunan.enAzMiktar && bulunan.enAzMiktar > 0 ? bulunan.enAzMiktar : kural.enAzMiktar;
      const varsayilanSecim = kural.hizliMiktarlar.find((h) => h >= minSinir) || minSinir;
      setMiktar(kural.hizliMiktarlar[1] && kural.hizliMiktarlar[1] >= minSinir ? kural.hizliMiktarlar[1] : varsayilanSecim);
    }
    setHata(null);
  };

  const miktarDegistir = (yeniMiktar: number) => {
    setMiktar(Math.max(urunEnAzMiktar, Math.round(yeniMiktar)));
  };

  const urunAraToplam = Math.round(seciliUrun.varsayilanBirimFiyat * miktar);
  const teslimatUcreti = Math.max(0, ayar.teslimatToplamaUcreti);
  const tahminiTutar = urunAraToplam + teslimatUcreti;

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    setHata(null);
    setGonderiliyor(true);

    const sonuc = await topluSiparisTalebiOlustur(
      {
        musteri_id: aktifKullanici?.kimlik || '',
        musteri_adi: musteriAdi,
        musteri_telefon: musteriTelefon,
        urun_id: seciliUrun.id,
        urun_adi: ozelUrunAdi.trim() ? `${seciliUrun.urunAdi} (${ozelUrunAdi.trim()})` : seciliUrun.urunAdi,
        kategori: seciliUrun.kategori,
        olcu_birimi: seciliUrun.birim,
        standart_aciklama: seciliUrun.standartAciklama,
        min_gramaj: seciliUrun.minGramaj,
        en_az_miktar: urunEnAzMiktar,
        toplam_miktar: miktar,
        birim_fiyat: seciliUrun.varsayilanBirimFiyat,
        teslimat_ucreti: teslimatUcreti,
        komisyon_orani: ayar.komisyonOrani,
        ihale_zaman_asimi_saat: ayar.ihaleZamanAsimiSaat,
        teslim_tarihi: teslimTarihi,
        teslim_saati: teslimSaati,
        teslimat_mahalle: mahalle,
        teslimat_adres: adres,
        notlar,
        standart_onayi: standartOnayi,
      },
      ayar.olcuKurallari
    );

    setGonderiliyor(false);
    if (!sonuc.basarili || !sonuc.talep) {
      setHata(sonuc.hata || 'Talep oluşturulurken hata oluştu.');
      return;
    }
    onBasarili(sonuc.talep);
  };

  const inputSinifi =
    'w-full rounded-xl border border-purple-800/60 bg-[#230E2A] px-3.5 py-2.5 text-sm text-white placeholder-purple-300/50 focus:border-amber-400 focus:outline-none';

  return (
    <form onSubmit={gonder} className="space-y-4">
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-purple-200">
          Toplu Sipariş Edilecek Ürün
        </label>
        <select
          value={seciliUrun.id}
          onChange={(e) => urunDegistir(e.target.value)}
          className={inputSinifi}
        >
          {canliSecenekler.map((u) => {
            const kuralEtiketi = (ayar.olcuKurallari[u.birim] || KATEGORI_OLCU_KURALLARI[u.birim]).birimEtiketi;
            return (
              <option key={u.id} value={u.id} className="bg-[#1A0920] text-white">
                {u.urunAdi} — {kuralEtiketi}
              </option>
            );
          })}
        </select>
      </div>

      <OlcuKilidiBilgiKutusu
        birim={seciliUrun.birim}
        birimEtiketi={olcuKurali.birimEtiketi}
        standartAciklama={seciliUrun.standartAciklama}
        minGramaj={seciliUrun.minGramaj}
        birimFiyat={seciliUrun.varsayilanBirimFiyat}
      />

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-purple-200">
            Toplam Talep Miktarı (En az {urunEnAzMiktar} {olcuKurali.birimEtiketi})
          </span>
          <span className="font-bold text-amber-300 tabular-nums">
            Tahmini Toplam: {tahminiTutar.toLocaleString('tr-TR')} ₺
            {teslimatUcreti > 0 ? ` (+${teslimatUcreti.toLocaleString('tr-TR')} ₺ teslimat)` : ''}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => miktarDegistir(miktar - olcuKurali.artisAdimi)}
            className="h-11 w-11 rounded-xl border border-purple-800/60 bg-[#230E2A] text-white hover:border-amber-400 flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Miktarı azalt"
          >
            <Minus className="w-4 h-4" />
          </button>
          <input
            type="number"
            min={urunEnAzMiktar}
            step={olcuKurali.artisAdimi}
            value={miktar}
            onChange={(e) => setMiktar(Math.max(1, Number(e.target.value) || urunEnAzMiktar))}
            className={`${inputSinifi} text-center font-bold tabular-nums`}
          />
          <span className="text-xs font-bold text-purple-200 shrink-0 min-w-[54px]">
            {olcuKurali.birimEtiketi}
          </span>
          <button
            type="button"
            onClick={() => miktarDegistir(miktar + olcuKurali.artisAdimi)}
            className="h-11 w-11 rounded-xl border border-purple-800/60 bg-[#230E2A] text-white hover:border-amber-400 flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Miktarı artır"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {olcuKurali.hizliMiktarlar
            .filter((hizli) => hizli >= urunEnAzMiktar)
            .map((hizli) => (
              <button
                key={hizli}
                type="button"
                onClick={() => setMiktar(hizli)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                  miktar === hizli
                    ? 'bg-amber-500 text-black font-bold'
                    : 'bg-[#230E2A] text-purple-200 hover:text-white border border-purple-800/50'
                }`}
              >
                {hizli} {olcuKurali.birimEtiketi}
              </button>
            ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-purple-200">Teslim Tarihi</label>
          <input
            type="date"
            min={enErkenTarih}
            value={teslimTarihi}
            onChange={(e) => setTeslimTarihi(e.target.value)}
            className={inputSinifi}
            required
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-purple-200">Teslim Saat Penceresi</label>
          <select
            value={teslimSaati}
            onChange={(e) => setTeslimSaati(e.target.value)}
            className={inputSinifi}
          >
            {ayar.teslimSaatleri.map((saat) => (
              <option key={saat} value={saat} className="bg-[#1A0920] text-white">
                {saat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-purple-200">Ad Soyad</label>
          <input
            type="text"
            value={musteriAdi}
            onChange={(e) => setMusteriAdi(e.target.value)}
            placeholder="Örn: Ahmet Yılmaz"
            className={inputSinifi}
            required
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-purple-200">Cep Telefonu</label>
          <input
            type="tel"
            value={musteriTelefon}
            onChange={(e) => setMusteriTelefon(e.target.value)}
            placeholder="05XX XXX XX XX"
            className={inputSinifi}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-purple-200">Mahalle</label>
          <input
            type="text"
            value={mahalle}
            onChange={(e) => setMahalle(e.target.value)}
            placeholder="Örn: Selçuklu Mahallesi"
            className={inputSinifi}
            required
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-purple-200">Ek Ürün / İçerik Notu (İsteğe bağlı)</label>
          <input
            type="text"
            value={ozelUrunAdi}
            onChange={(e) => setOzelUrunAdi(e.target.value)}
            placeholder="Örn: Mercimekli veya peynirli karışık"
            className={inputSinifi}
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-xs font-semibold text-purple-200">Açık Teslimat Adresi ve Notlar</label>
        <textarea
          rows={2}
          value={adres}
          onChange={(e) => setAdres(e.target.value)}
          placeholder="Cadde, sokak, bina/daire veya etkinlik alanı bilgisi..."
          className={inputSinifi}
          required
        />
        <input
          type="text"
          value={notlar}
          onChange={(e) => setNotlar(e.target.value)}
          placeholder="Davet notu (örn: sıcak teslimat, servis ekipmanı vb.)"
          className={`${inputSinifi} mt-2`}
        />
      </div>

      <label className="flex items-start gap-2.5 text-xs text-purple-200 cursor-pointer pt-1">
        <input
          type="checkbox"
          checked={standartOnayi}
          onChange={(e) => setStandartOnayi(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-amber-500 rounded cursor-pointer shrink-0"
        />
        <span>{ayar.onayKutusuMetni}</span>
      </label>

      {hata && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{hata}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={gonderiliyor}
        className="w-full h-12 rounded-xl bg-[#FFB703] hover:bg-[#FFC933] disabled:opacity-60 text-[#180A1F] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        {gonderiliyor ? (
          <span>Talebiniz Gönderiliyor...</span>
        ) : (
          <>
            <Send className="w-4 h-4" />
            <span>Toplu Sipariş Talebi Oluştur</span>
          </>
        )}
      </button>
    </form>
  );
};
