import { SubeSiparisi } from '@/src/veritabani/SubeTipleri';
import { phpSiparisOlusturAtomik, type StokDusumKalemi } from '@/src/veritabani/PhpApiYazmaServisi';

export async function subeSiparisiOlustur(
  siparis: SubeSiparisi,
  kalemler?: StokDusumKalemi[]
): Promise<boolean> {
  return phpSiparisOlusturAtomik(
    'sube_siparisleri',
    siparis.id,
    siparis as unknown as Record<string, unknown>,
    kalemler
  );
}
