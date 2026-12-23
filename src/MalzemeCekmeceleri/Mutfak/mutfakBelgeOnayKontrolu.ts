import {
  SATICI_TURU_ETIKETLERI,
  SaticiTuru,
  VERGI_BELGE_TIPI_ETIKETLERI,
  VergiBelgeTipi,
} from '@/src/veritabani/VeriTipleri';

export interface MutfakYasalOnayAlanlari {
  hijyen_onayli_mi?: boolean | number | string;
  esnaf_muafiyet_onayli_mi?: boolean | number | string;
  vergi_levhasi_onayli_mi?: boolean | number | string;
  vergi_muafiyet_onayli_mi?: boolean | number | string;
  vergi_belge_tipi?: VergiBelgeTipi;
  satici_turu?: SaticiTuru;
  gida_kayit_onayli_mi?: boolean | number | string;
}

function onayDegeriTrueMu(deger: unknown): boolean {
  return deger === true || deger === 1 || deger === '1' || deger === 'true';
}

export function mutfakVergiVeyaMuafiyetOnayliMi(mutfak?: MutfakYasalOnayAlanlari | null): boolean {
  return Boolean(
    onayDegeriTrueMu(mutfak?.esnaf_muafiyet_onayli_mi) ||
      onayDegeriTrueMu(mutfak?.vergi_levhasi_onayli_mi) ||
      onayDegeriTrueMu(mutfak?.vergi_muafiyet_onayli_mi)
  );
}

export function mutfakYasalOnayliMi(mutfak?: MutfakYasalOnayAlanlari | null): boolean {
  return Boolean(
    onayDegeriTrueMu(mutfak?.hijyen_onayli_mi) &&
      mutfakVergiVeyaMuafiyetOnayliMi(mutfak) &&
      onayDegeriTrueMu(mutfak?.gida_kayit_onayli_mi)
  );
}

export function mutfakVergiBelgeEtiketiGetir(mutfak?: MutfakYasalOnayAlanlari | null): string | null {
  if (mutfak?.vergi_belge_tipi && VERGI_BELGE_TIPI_ETIKETLERI[mutfak.vergi_belge_tipi]) {
    return VERGI_BELGE_TIPI_ETIKETLERI[mutfak.vergi_belge_tipi];
  }
  if (onayDegeriTrueMu(mutfak?.vergi_levhasi_onayli_mi)) {
    return VERGI_BELGE_TIPI_ETIKETLERI.vergi_levhali;
  }
  if (onayDegeriTrueMu(mutfak?.esnaf_muafiyet_onayli_mi)) {
    return VERGI_BELGE_TIPI_ETIKETLERI.gvk_onayli;
  }
  return null;
}

export function saticiTuruEtiketiGetir(saticiTuru?: SaticiTuru | string | null): string {
  if (saticiTuru === 'ticari_isletme' || saticiTuru === 'sube_alti_uretici') {
    return SATICI_TURU_ETIKETLERI[saticiTuru];
  }
  return SATICI_TURU_ETIKETLERI.sube_alti_uretici;
}
