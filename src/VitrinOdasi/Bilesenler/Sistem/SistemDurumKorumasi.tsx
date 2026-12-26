import React from 'react';
import { useCanliSistemDurumu } from '@/src/MalzemeCekmeceleri/Sistem/useCanliSistemDurumu';
import { BakimEkrani } from './BakimEkrani';

interface SistemDurumKorumasiOzellikleri {
  children: React.ReactNode;
}

export const SistemDurumKorumasi: React.FC<SistemDurumKorumasiOzellikleri> = ({
  children,
}) => {
  const { sistemDurumu, kontrolEdiliyor, yenidenKontrolEt } = useCanliSistemDurumu();

  if (sistemDurumu.bakim_modu_aktif === true) {
    return (
      <BakimEkrani
        mod="bakim"
        baslik={sistemDurumu.baslik}
        mesaj={sistemDurumu.mesaj}
        tahminiSure={sistemDurumu.tahmini_sure}
        kontrolEdiliyor={kontrolEdiliyor}
        onYenidenKontrolEt={() => {
          void yenidenKontrolEt();
        }}
      />
    );
  }

  return <>{children}</>;
};
