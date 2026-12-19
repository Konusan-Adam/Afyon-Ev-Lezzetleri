export type TopluOlcuBirimi = 'adet' | 'kg' | 'porsiyon';

export interface KilitliOlcuKurali {
  birim: TopluOlcuBirimi;
  birimEtiketi: string;
  standartAciklama: string;
  minGramaj: number;
  enAzMiktar: number;
  artisAdimi: number;
  hizliMiktarlar: number[];
  tahminiBirimFiyat: number;
}

export interface HazirTopluUrunSecenegi {
  id: string;
  urunAdi: string;
  kategori: string;
  birim: TopluOlcuBirimi;
  standartAciklama: string;
  minGramaj: number;
  varsayilanBirimFiyat: number;
  enAzMiktar?: number;
  aktif_mi?: boolean;
}

export interface TopluSiparisAyarlari {
  aktif_mi: boolean;
  kartBaslik: string;
  kartAltBaslik: string;
  kartAciklama: string;
  kartButonMetni: string;
  kartRozetMetni: string;
  modalBaslik: string;
  modalAltBaslik: string;
  onayKutusuMetni: string;
  enAzGunOnceden: number;
  ihaleZamanAsimiSaat: number;
  komisyonOrani: number;
  teslimatToplamaUcreti: number;
  mutfakBasinaMinPayOrani: number;
  mutfakBasinaMaksPayOrani: number;
  vitrindenYemekSecimiAktif: boolean;
  teslimSaatleri: string[];
  olcuKurallari: Record<TopluOlcuBirimi, KilitliOlcuKurali>;
  hazirUrunler: HazirTopluUrunSecenegi[];
}

export const VARSAYILAN_TESLIM_SAATLERI: string[] = [
  '09:00 - 11:00 (Sabah İkram)',
  '11:30 - 13:30 (Öğle Vakti)',
  '14:00 - 17:00 (Gün / İkindi)',
  '18:00 - 20:00 (Akşam Daveti)',
];

export const KATEGORI_OLCU_KURALLARI: Record<TopluOlcuBirimi, KilitliOlcuKurali> = {
  adet: {
    birim: 'adet',
    birimEtiketi: 'Adet',
    standartAciklama: 'Standart boy el açması / tekil üretim (min. 110 gr/adet, kutulu paket)',
    minGramaj: 110,
    enAzMiktar: 20,
    artisAdimi: 10,
    hizliMiktarlar: [30, 50, 100, 150],
    tahminiBirimFiyat: 45,
  },
  kg: {
    birim: 'kg',
    birimEtiketi: 'Kg',
    standartAciklama: 'Net 1000 gr hassas tartım (sızdırmaz gıda kabında standart porsiyonlanmış)',
    minGramaj: 1000,
    enAzMiktar: 3,
    artisAdimi: 1,
    hizliMiktarlar: [3, 5, 10, 15],
    tahminiBirimFiyat: 380,
  },
  porsiyon: {
    birim: 'porsiyon',
    birimEtiketi: 'Porsiyon',
    standartAciklama: 'Tek kişilik standart sızdırmaz kap (min. 280 gr ana yemek/garnitür)',
    minGramaj: 280,
    enAzMiktar: 15,
    artisAdimi: 5,
    hizliMiktarlar: [20, 30, 50, 100],
    tahminiBirimFiyat: 165,
  },
};

export const HAZIR_TOPLU_URUNLER: HazirTopluUrunSecenegi[] = [
  {
    id: 'toplu_bukme',
    urunAdi: 'Afyon Haşhaşlı Bükme',
    kategori: 'Hamur İşleri',
    birim: 'adet',
    standartAciklama: '1 Adet = min. 110 gr standart fırın/saç boyu, tek tip kutuda',
    minGramaj: 110,
    varsayilanBirimFiyat: 45,
    enAzMiktar: 20,
    aktif_mi: true,
  },
  {
    id: 'toplu_agzi_acik',
    urunAdi: 'Afyon Ağzı Açık',
    kategori: 'Hamur İşleri',
    birim: 'adet',
    standartAciklama: '1 Adet = min. 100 gr standart boy kıymalı harç',
    minGramaj: 100,
    varsayilanBirimFiyat: 55,
    enAzMiktar: 20,
    aktif_mi: true,
  },
  {
    id: 'toplu_icli_kofte',
    urunAdi: 'Ev Usulü İçli Köfte',
    kategori: 'Hamur İşleri',
    birim: 'adet',
    standartAciklama: '1 Adet = min. 95 gr ince bulgur kaplamalı',
    minGramaj: 95,
    varsayilanBirimFiyat: 60,
    enAzMiktar: 20,
    aktif_mi: true,
  },
  {
    id: 'toplu_sarma',
    urunAdi: 'Zeytinyağlı Yaprak Sarma',
    kategori: 'Zeytinyağlılar',
    birim: 'kg',
    standartAciklama: '1 Kg = Net 1000 gr hassas terazi tartımı',
    minGramaj: 1000,
    varsayilanBirimFiyat: 420,
    enAzMiktar: 3,
    aktif_mi: true,
  },
  {
    id: 'toplu_manti',
    urunAdi: 'El Açması Afyon Mantısı',
    kategori: 'Hamur İşleri',
    birim: 'kg',
    standartAciklama: '1 Kg = Net 1000 gr hassas tartım (pişmiş veya çiğ tercihli)',
    minGramaj: 1000,
    varsayilanBirimFiyat: 360,
    enAzMiktar: 3,
    aktif_mi: true,
  },
  {
    id: 'toplu_baklava',
    urunAdi: 'Ev Yapımı Cevizli Baklava',
    kategori: 'Tatlılar',
    birim: 'kg',
    standartAciklama: '1 Kg = Net 1000 gr şerbetli net tartım',
    minGramaj: 1000,
    varsayilanBirimFiyat: 520,
    enAzMiktar: 3,
    aktif_mi: true,
  },
  {
    id: 'toplu_keskek',
    urunAdi: 'Afyon Keşkeği (Kişilik)',
    kategori: 'Ana Yemekler',
    birim: 'porsiyon',
    standartAciklama: '1 Porsiyon = min. 280 gr standart sızdırmaz sıcak kap',
    minGramaj: 280,
    varsayilanBirimFiyat: 175,
    enAzMiktar: 15,
    aktif_mi: true,
  },
  {
    id: 'toplu_pilav_kavurma',
    urunAdi: 'Etli Pilav / Mevlüt Menüsü',
    kategori: 'Ana Yemekler',
    birim: 'porsiyon',
    standartAciklama: '1 Porsiyon = min. 320 gr (200 gr pilav + 120 gr et) bölmeli kap',
    minGramaj: 320,
    varsayilanBirimFiyat: 210,
    enAzMiktar: 15,
    aktif_mi: true,
  },
];

export const VARSAYILAN_TOPLU_SIPARIS_AYARLARI: TopluSiparisAyarlari = {
  aktif_mi: true,
  kartBaslik: 'Toplu Sipariş Hizmeti',
  kartAltBaslik: 'Davet, Gün & Kurum Siparişi',
  kartAciklama: 'Bükme, sarma ve keşkek gibi davet lezzetleriniz standart gramajla tam vaktinde kapınızda.',
  kartButonMetni: 'Talep Aç',
  kartRozetMetni: 'Standart Gramaj Garantisi',
  modalBaslik: 'Toplu Sipariş Talebi',
  modalAltBaslik: 'Davet, gün ve kurum etkinlikleriniz için standart gramajda taze ev lezzetleri',
  onayKutusuMetni:
    'Toplu siparişimin belirlenen tarih, sabit gramaj ve standart ambalaj kurallarıyla hazırlanmasını onaylıyorum.',
  enAzGunOnceden: 1,
  ihaleZamanAsimiSaat: 6,
  komisyonOrani: 15,
  teslimatToplamaUcreti: 0,
  mutfakBasinaMinPayOrani: 10,
  mutfakBasinaMaksPayOrani: 100,
  vitrindenYemekSecimiAktif: true,
  teslimSaatleri: VARSAYILAN_TESLIM_SAATLERI,
  olcuKurallari: KATEGORI_OLCU_KURALLARI,
  hazirUrunler: HAZIR_TOPLU_URUNLER,
};

export function topluAyarlariBirlestir(
  gelen?: Partial<TopluSiparisAyarlari> | null
): TopluSiparisAyarlari {
  if (!gelen) return VARSAYILAN_TOPLU_SIPARIS_AYARLARI;

  const gelenKurallar = gelen.olcuKurallari || ({} as Partial<Record<TopluOlcuBirimi, KilitliOlcuKurali>>);

  return {
    ...VARSAYILAN_TOPLU_SIPARIS_AYARLARI,
    ...gelen,
    aktif_mi: gelen.aktif_mi !== false,
    vitrindenYemekSecimiAktif: gelen.vitrindenYemekSecimiAktif !== false,
    enAzGunOnceden: Math.max(0, Number(gelen.enAzGunOnceden ?? VARSAYILAN_TOPLU_SIPARIS_AYARLARI.enAzGunOnceden)),
    ihaleZamanAsimiSaat: Math.max(1, Number(gelen.ihaleZamanAsimiSaat ?? VARSAYILAN_TOPLU_SIPARIS_AYARLARI.ihaleZamanAsimiSaat)),
    komisyonOrani: Math.max(0, Math.min(80, Number(gelen.komisyonOrani ?? VARSAYILAN_TOPLU_SIPARIS_AYARLARI.komisyonOrani))),
    teslimatToplamaUcreti: Math.max(0, Number(gelen.teslimatToplamaUcreti ?? 0)),
    mutfakBasinaMinPayOrani: Math.max(1, Number(gelen.mutfakBasinaMinPayOrani ?? 10)),
    mutfakBasinaMaksPayOrani: Math.max(10, Math.min(100, Number(gelen.mutfakBasinaMaksPayOrani ?? 100))),
    teslimSaatleri:
      Array.isArray(gelen.teslimSaatleri) && gelen.teslimSaatleri.length > 0
        ? gelen.teslimSaatleri
        : VARSAYILAN_TESLIM_SAATLERI,
    olcuKurallari: {
      adet: { ...KATEGORI_OLCU_KURALLARI.adet, ...(gelenKurallar.adet || {}) },
      kg: { ...KATEGORI_OLCU_KURALLARI.kg, ...(gelenKurallar.kg || {}) },
      porsiyon: { ...KATEGORI_OLCU_KURALLARI.porsiyon, ...(gelenKurallar.porsiyon || {}) },
    },
    hazirUrunler:
      Array.isArray(gelen.hazirUrunler) && gelen.hazirUrunler.length > 0
        ? gelen.hazirUrunler
        : HAZIR_TOPLU_URUNLER,
  };
}

const ADET_ANAHTARLARI = ['bükme', 'bukme', 'ağzı açık', 'agzi acik', 'poğaça', 'pogaca', 'içli köfte', 'icli kofte', 'börek', 'borek', 'katmer', 'gözleme', 'gozleme'];
const KG_ANAHTARLARI = ['sarma', 'dolma', 'mantı', 'manti', 'baklava', 'kadayıf', 'kadayif', 'kurabiye', 'tatlı', 'tatli', 'erişte', 'eriste', 'tarhana', 'kg'];

export function kategoriyeGoreKilitliOlcuGetir(
  kategoriAdi?: string,
  urunBasligi?: string,
  olcuKurallari: Record<TopluOlcuBirimi, KilitliOlcuKurali> = KATEGORI_OLCU_KURALLARI
): KilitliOlcuKurali {
  const birlesik = `${kategoriAdi || ''} ${urunBasligi || ''}`.toLocaleLowerCase('tr-TR');

  if (ADET_ANAHTARLARI.some((k) => birlesik.includes(k))) {
    return olcuKurallari.adet || KATEGORI_OLCU_KURALLARI.adet;
  }

  if (KG_ANAHTARLARI.some((k) => birlesik.includes(k))) {
    return olcuKurallari.kg || KATEGORI_OLCU_KURALLARI.kg;
  }

  return olcuKurallari.porsiyon || KATEGORI_OLCU_KURALLARI.porsiyon;
}
