import React from 'react';
import { TemaSaglayici } from './OrtakHavuz/TemaHafizasi';
import { AramaVeFiltreSaglayici } from './OrtakHavuz/AramaVeFiltreHafizasi';
import { KullaniciSaglayici } from './OrtakHavuz/KullaniciHafizasi';
import { FavoriSaglayici } from './OrtakHavuz/FavoriHafizasi';
import { SepetSaglayici } from './OrtakHavuz/SepetHafizasi';
import { OrtakSepetSaglayici } from './OrtakHavuz/OrtakSepetHafizasi';
import { TeslimatSaglayici } from './OrtakHavuz/TeslimatHafizasi';
import { OnSiparisSaglayici } from './OrtakHavuz/OnSiparisHafizasi';
import { OturumZamanlayicisiServisi } from './OrtakHavuz/OturumZamanlayicisiServisi';
import { AnaSayfaVitrini } from './VitrinOdasi/AnaSayfaVitrini';
import { CanliSistemUyariBandi } from './VitrinOdasi/ReklamVeDuyuru/CanliSistemUyariBandi';
import { BildirimCekmecesiModali } from './VitrinOdasi/Bilesenler/Bildirim/BildirimCekmecesiModali';
import { useCanliTrafikBildirici } from './MalzemeCekmeceleri/canliTrafikBildirici';
import { HataSiniri } from './VitrinOdasi/Bilesenler/Sistem/HataSiniri';
import { SistemDurumKorumasi } from './VitrinOdasi/Bilesenler/Sistem/SistemDurumKorumasi';

export default function App() {
  useCanliTrafikBildirici();

  return (
    <HataSiniri>
      <SistemDurumKorumasi>
        <TemaSaglayici>
          <AramaVeFiltreSaglayici>
            <KullaniciSaglayici>
              <FavoriSaglayici>
                <SepetSaglayici>
                  <TeslimatSaglayici>
                    <OrtakSepetSaglayici>
                      <OnSiparisSaglayici>
                        <OturumZamanlayicisiServisi />
                        <CanliSistemUyariBandi />
                        <AnaSayfaVitrini />
                        <BildirimCekmecesiModali />
                      </OnSiparisSaglayici>
                    </OrtakSepetSaglayici>
                  </TeslimatSaglayici>
                </SepetSaglayici>
              </FavoriSaglayici>
            </KullaniciSaglayici>
          </AramaVeFiltreSaglayici>
        </TemaSaglayici>
      </SistemDurumKorumasi>
    </HataSiniri>
  );
}
