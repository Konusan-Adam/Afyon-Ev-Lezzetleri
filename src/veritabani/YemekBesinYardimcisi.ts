import { Yemek } from './VeriTipleri';
import { KaloriBilgisi, YasalAlerjenTanimi, yemekAlerjenListesiCoz } from './AlerjenVeBesinVerileri';

interface CozulmusBesinVeTarif {
  kalori: KaloriBilgisi;
  alerjenler: YasalAlerjenTanimi[];
  alerjenKodlari: string[];
  tarif: string;
  malzemeler: string[];
  orijinalMi: boolean;
}

// Afyon ev lezzetleri için geleneksel akıllı varsayılanlar (yemek nesnesinde alan yoksa devreye girer)
const AFYON_VARSAYILAN_LEZZET_BILGILERI: Record<
  string,
  {
    alerjenler: string[];
    kalori: KaloriBilgisi;
    tarif: string;
    malzemeler: string[];
  }
> = {
  manti: {
    alerjenler: ['gluten', 'sut_laktoz', 'yumurta'],
    kalori: { kalori: 520, protein: 22, karbonhidrat: 68, yag: 18, porsiyon_bilgisi: '1 Porsiyon (300g)' },
    tarif: 'Tescilli Afyonkarahisar usulü incecik açılan hamurumuz, satır kıyması ve ince kıyım soğanla elde bükülür. Hakiki tereyağı ve sarımsaklı süzme manda yoğurdu ile harmanlanarak servis edilir.',
    malzemeler: ['Özel amaçlı buğday unu', 'Dana satır kıyma', 'Süzme manda yoğurdu', 'Hakiki Afyon tereyağı', 'Kuru nane & pul biber', 'Kaya tuzu'],
  },
  bukme: {
    alerjenler: ['gluten', 'susam', 'sut_laktoz'],
    kalori: { kalori: 440, protein: 14, karbonhidrat: 52, yag: 20, porsiyon_bilgisi: '1 Adet Büyük Boy (220g)' },
    tarif: 'Haşhaş ezmesi ve hakiki tereyağı ile kat kat açılan çıtır hamur, haşlanmış yeşil mercimek ve karabiberli iç harçla buluşturulur. Taş tabanlı fırında altın sarısı olana dek fırınlanır.',
    malzemeler: ['Geleneksel buğday unu', 'Afyon sarı haşhaş ezmesi', 'Yeşil mercimek', 'Doğal tereyağı', 'Soğan ve tane karabiber'],
  },
  keskek: {
    alerjenler: ['gluten', 'sut_laktoz'],
    kalori: { kalori: 490, protein: 28, karbonhidrat: 48, yag: 21, porsiyon_bilgisi: '1 Porsiyon Güveç (350g)' },
    tarif: 'Aşurelik buğday ile lif lif ayrılmış dana gerdan eti, toprak çömlekte saatlerce dövülerek sakız kıvamına getirilir. Üzerine kızgın tereyağında yakılmış kırmızı toz biber gezdirilir.',
    malzemeler: ['Dövme buğday', 'Kemikli dana gerdan eti', 'Hakiki yayık tereyağı', 'Kırmızı toz biber', 'Et suyu ve kaya tuzu'],
  },
  sucuk: {
    alerjenler: ['hardal'],
    kalori: { kalori: 460, protein: 24, karbonhidrat: 4, yag: 39, porsiyon_bilgisi: '1 Porsiyon (180g)' },
    tarif: 'Afyonkarahisar meralarında yetişen danaların döş etinden, kimyon, sarımsak ve özel baharat karışımıyla doğal bağırsakta fermente edilen geleneksel sucuk.',
    malzemeler: ['Dana döş eti', 'Taşköprü sarımsağı', 'Acı ve tatlı toz biber', 'Kimyon', 'Yenibahar ve kaya tuzu'],
  },
  tatli: {
    alerjenler: ['gluten', 'sut_laktoz'],
    kalori: { kalori: 560, protein: 9, karbonhidrat: 84, yag: 22, porsiyon_bilgisi: '1 Porsiyon (200g)' },
    tarif: 'Özel gözenekli ekmek hamuru vişne şerbetiyle ağır ateşte demlendirilir. Üzerine taze günlük Afyon manda kaymağı eklenerek ılık servis edilir.',
    malzemeler: ['Kurutulmuş kadayıf ekmeği', 'Afyon vişnesi şerbeti', 'Taze manda kaymağı', 'Pancar şekeri', 'Limon suyu'],
  },
};

function anahtarKelimedenVarsayilanBul(baslik: string) {
  const kucuk = baslik.toLowerCase();
  if (kucuk.includes('mantı') || kucuk.includes('manti')) return AFYON_VARSAYILAN_LEZZET_BILGILERI.manti;
  if (kucuk.includes('bükme') || kucuk.includes('bukme') || kucuk.includes('ağzıaçık') || kucuk.includes('borek') || kucuk.includes('börek')) return AFYON_VARSAYILAN_LEZZET_BILGILERI.bukme;
  if (kucuk.includes('keşkek') || kucuk.includes('keskek')) return AFYON_VARSAYILAN_LEZZET_BILGILERI.keskek;
  if (kucuk.includes('sucuk') || kucuk.includes('köfte') || kucuk.includes('kofte') || kucuk.includes('et') || kucuk.includes('kavurma')) return AFYON_VARSAYILAN_LEZZET_BILGILERI.sucuk;
  if (kucuk.includes('kadayıf') || kucuk.includes('kadayif') || kucuk.includes('tatlı') || kucuk.includes('tatli') || kucuk.includes('kaymak')) return AFYON_VARSAYILAN_LEZZET_BILGILERI.tatli;

  return {
    alerjenler: ['gluten', 'sut_laktoz'],
    kalori: { kalori: 420, protein: 16, karbonhidrat: 45, yag: 18, porsiyon_bilgisi: '1 Porsiyon (~250g)' },
    tarif: 'Ev hanımımızın aile yadigarı tarifle, günlük taze köy malzemeleri ve geleneksel pişirme yöntemleriyle hazırladığı tescilli lezzet.',
    malzemeler: ['Doğal un ve taze tahıllar', 'Köy tereyağı', 'Taze mevsim baharatları', 'Doğal kaynak suyu ve kaya tuzu'],
  };
}

export function yemekBesinVeTarifiniCoz(yemek: Yemek): CozulmusBesinVeTarif {
  const ozelAlerjen = Array.isArray(yemek.alerjenler) && yemek.alerjenler.length > 0;
  const ozelKalori = Boolean(yemek.kalori_bilgisi && yemek.kalori_bilgisi.kalori > 0);
  const ozelTarif = Boolean(yemek.tarif && yemek.tarif.trim().length > 0);
  const ozelMalzeme = Array.isArray(yemek.malzemeler) && yemek.malzemeler.length > 0;

  const varsayilan = anahtarKelimedenVarsayilanBul(yemek.baslik || '');

  const finalAlerjenKodlari = ozelAlerjen ? (yemek.alerjenler as string[]) : varsayilan.alerjenler;
  const finalKalori = ozelKalori ? (yemek.kalori_bilgisi as KaloriBilgisi) : varsayilan.kalori;
  const finalTarif = ozelTarif ? (yemek.tarif as string) : varsayilan.tarif;
  const finalMalzemeler = ozelMalzeme ? (yemek.malzemeler as string[]) : varsayilan.malzemeler;

  return {
    kalori: finalKalori,
    alerjenler: yemekAlerjenListesiCoz(finalAlerjenKodlari),
    alerjenKodlari: finalAlerjenKodlari,
    tarif: finalTarif,
    malzemeler: finalMalzemeler,
    orijinalMi: ozelAlerjen || ozelKalori || ozelTarif || ozelMalzeme,
  };
}
