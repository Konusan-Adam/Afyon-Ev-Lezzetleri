import React, { useMemo, useState } from 'react';
import { CokluMenuKalemiTipi, Yemek } from '@/src/veritabani/VeriTipleri';
import {
  AlerjenBesinSekmeTipi,
  UrunAlerjenVeBesinRozetleri,
} from '../UrunSecenekleri/UrunAlerjenVeBesinRozetleri';
import { AlerjenVeBesinDetayCekmecesi } from '../UrunSecenekleri/AlerjenVeBesinDetayCekmecesi';

interface CokluMenuKalemBesinRozetleriProps {
  kalem: CokluMenuKalemiTipi;
  mutfakId?: string;
}

export const CokluMenuKalemBesinRozetleri: React.FC<CokluMenuKalemBesinRozetleriProps> = ({
  kalem,
  mutfakId = '',
}) => {
  const [aktifSekme, setAktifSekme] = useState<AlerjenBesinSekmeTipi | null>(null);

  const kalemYemekNesnesi: Yemek = useMemo(
    () => ({
      id: kalem.id,
      mutfak_id: mutfakId,
      baslik: kalem.ad,
      aciklama: kalem.aciklama || '',
      fiyat: Number(kalem.fiyat) || 0,
      kategori: 'Çoklu Menü',
      gorsel_url: kalem.gorsel_url || '/marka_logosu.jpg',
      puan: 5,
      alerjenler: kalem.alerjenler,
      kalori_bilgisi: kalem.kalori_bilgisi,
      tarif: kalem.tarif,
      malzemeler: kalem.malzemeler,
    }),
    [kalem, mutfakId]
  );

  return (
    <div className="space-y-2">
      <UrunAlerjenVeBesinRozetleri
        yemek={kalemYemekNesnesi}
        aktifSekme={aktifSekme}
        onRozetSecildi={(sekme) => setAktifSekme((onceki) => (onceki === sekme ? null : sekme))}
      />
      {aktifSekme && (
        <AlerjenVeBesinDetayCekmecesi
          yemek={kalemYemekNesnesi}
          aktifSekme={aktifSekme}
          onSekmeDegistir={setAktifSekme}
          onKapat={() => setAktifSekme(null)}
        />
      )}
    </div>
  );
};
