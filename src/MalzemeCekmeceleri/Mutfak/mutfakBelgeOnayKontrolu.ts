export interface MutfakYasalOnayAlanlari {
  hijyen_onayli_mi?: boolean | number | string;
  esnaf_muafiyet_onayli_mi?: boolean | number | string;
  gida_kayit_onayli_mi?: boolean | number | string;
}

function onayDegeriTrueMu(deger: unknown): boolean {
  return deger === true || deger === 1 || deger === '1' || deger === 'true';
}

export function mutfakYasalOnayliMi(mutfak?: MutfakYasalOnayAlanlari | null): boolean {
  return Boolean(
    onayDegeriTrueMu(mutfak?.hijyen_onayli_mi) &&
      onayDegeriTrueMu(mutfak?.esnaf_muafiyet_onayli_mi) &&
      onayDegeriTrueMu(mutfak?.gida_kayit_onayli_mi)
  );
}
