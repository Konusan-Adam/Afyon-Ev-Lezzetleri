export * from './GercekVeriYardimcisi';
import {
  TestSiparis,
  TestKurye,
  HakedisCekimTalebi,
  TestMusteri,
  TestVaryasyonSablonu,
  TestIptalGerekcesi,
} from './GercekVeriYardimcisi';
import { GelAlSubesi, KategoriTipi, KampanyaTipi, MutfakTipi, YemekTipi } from './VeriTipleri';

export const TEST_KATEGORILERI: KategoriTipi[] = [];
export const TEST_KAMPANYALARI: KampanyaTipi[] = [];
export const TEST_MUTFAKLARI: MutfakTipi[] = [];
export const TEST_YEMEKLERI: YemekTipi[] = [];
export const TEST_SIPARISLERI: TestSiparis[] = [];
export const TEST_KURYELERI: TestKurye[] = [];
export const TEST_HAKEDIS_TALEPLERI: HakedisCekimTalebi[] = [];
export const TEST_MUSTERILERI: TestMusteri[] = [];
export const TEST_VARYASYON_SABLONLARI: TestVaryasyonSablonu[] = [];
export const TEST_IPTAL_GEREKCELERI: TestIptalGerekcesi[] = [];
export const TEST_KURYE_TESLIMATLARI: any[] = [];
export const TEST_DEGERLENDIRMELERI: any[] = [];
export const TEST_GEL_AL_SUBELERI: GelAlSubesi[] = [];
