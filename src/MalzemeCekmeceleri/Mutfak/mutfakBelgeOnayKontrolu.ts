export interface MutfakYasalOnayAlanlari {
  hijyen_onayli_mi?: boolean;
  esnaf_muafiyet_onayli_mi?: boolean;
  gida_kayit_onayli_mi?: boolean;
}

export function mutfakYasalOnayliMi(mutfak?: MutfakYasalOnayAlanlari | null): boolean {
  return Boolean(
    mutfak?.hijyen_onayli_mi === true &&
      mutfak?.esnaf_muafiyet_onayli_mi === true &&
      mutfak?.gida_kayit_onayli_mi === true
  );
}
