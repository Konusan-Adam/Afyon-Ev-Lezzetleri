import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  belgeKaydet,
  canliFirebaseAktifMi,
  koleksiyonSorgulaGetir,
  koleksiyonuCanliDinle,
} from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { kullaniciHafizasiKullan } from '@/src/OrtakHavuz/KullaniciHafizasi';
import { MusteriSistemBildirimi, SistemBildirimi } from './SistemBildirimTipleri';

const YEREL_OKUNANLAR_ANAHTARI = 'afyon_okunan_sistem_bildirimleri_v1';

function yerelOkunanlariGetir(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const ham = localStorage.getItem(YEREL_OKUNANLAR_ANAHTARI);
    const parsed = ham ? JSON.parse(ham) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function yerelOkunanlariKaydet(idler: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(YEREL_OKUNANLAR_ANAHTARI, JSON.stringify(idler.slice(-200)));
  } catch {
    // Sessiz devam
  }
}

function bildirimAktifMi(b: SistemBildirimi): boolean {
  if (b.aktif_mi === false || b.aktif_mi === 0) return false;
  if (b.bitis_tarihi) {
    const bitisMs = Date.parse(b.bitis_tarihi);
    if (!Number.isNaN(bitisMs) && bitisMs < Date.now()) return false;
  }
  return true;
}

function kullaniciHedefiEslesiyorMu(
  b: SistemBildirimi,
  kullaniciKimlik?: string,
  kullaniciTelefon?: string
): boolean {
  const rol = (b.hedef_rol || 'tumu').toLowerCase();
  if (rol !== 'tumu' && rol !== 'musteri') return false;

  const hedefId = (b.hedef_id || '').trim();
  if (!hedefId) return true;

  const adaylar = [kullaniciKimlik, kullaniciTelefon]
    .map((x) => (x || '').trim())
    .filter(Boolean);
  if (adaylar.length === 0) return false;

  return adaylar.some((aday) => aday === hedefId || hedefId.includes(aday) || aday.includes(hedefId));
}

export function useSistemBildirimleri() {
  const { aktifKullanici } = kullaniciHafizasiKullan();
  const [hamBildirimler, setHamBildirimler] = useState<SistemBildirimi[]>([]);
  const [okunanIdler, setOkunanIdler] = useState<string[]>(() => yerelOkunanlariGetir());
  const [yukleniyor, setYukleniyor] = useState<boolean>(true);

  const sonMisafirTel =
    typeof window !== 'undefined' ? localStorage.getItem('afyon_son_misafir_telefon') || '' : '';
  const musteriKimlik = aktifKullanici?.kimlik || aktifKullanici?.id || '';
  const musteriTelefon = aktifKullanici?.telefon || sonMisafirTel;
  const okumaKullaniciAnahtari = musteriKimlik || (musteriTelefon ? `misafir_${musteriTelefon}` : '');

  useEffect(() => {
    if (!canliFirebaseAktifMi()) {
      setYukleniyor(false);
      return;
    }

    const durdur = koleksiyonuCanliDinle<SistemBildirimi>(
      'sistem_bildirimleri',
      (veriler) => {
        setHamBildirimler(Array.isArray(veriler) ? veriler : []);
        setYukleniyor(false);
      },
      100
    );

    return () => durdur();
  }, []);

  // Oturum açmış veya misafir kullanıcının sunucudaki okunma kayıtlarını birleştir
  useEffect(() => {
    if (!okumaKullaniciAnahtari || !canliFirebaseAktifMi()) return;
    let iptal = false;
    koleksiyonSorgulaGetir<{ bildirim_id?: string }>(
      'sistem_bildirim_okumalari',
      'kullanici_id',
      okumaKullaniciAnahtari,
      150
    )
      .then((kayitlar) => {
        if (iptal || !Array.isArray(kayitlar) || kayitlar.length === 0) return;
        const sunucuIdleri = kayitlar
          .map((k) => k.bildirim_id)
          .filter((id): id is string => Boolean(id));
        if (sunucuIdleri.length === 0) return;
        setOkunanIdler((onceki) => {
          const birlesik = Array.from(new Set([...onceki, ...sunucuIdleri]));
          yerelOkunanlariKaydet(birlesik);
          return birlesik;
        });
      })
      .catch(() => {});

    return () => {
      iptal = true;
    };
  }, [okumaKullaniciAnahtari]);

  const bildirimler = useMemo<MusteriSistemBildirimi[]>(() => {
    const okunanKume = new Set(okunanIdler);
    return hamBildirimler
      .filter((b) => bildirimAktifMi(b) && kullaniciHedefiEslesiyorMu(b, musteriKimlik, musteriTelefon))
      .sort((a, b) => {
        const tA = Date.parse(a.olusturma_tarihi || '') || 0;
        const tB = Date.parse(b.olusturma_tarihi || '') || 0;
        return tB - tA;
      })
      .map((b) => ({
        ...b,
        okundu_mu: okunanKume.has(b.id),
      }));
  }, [hamBildirimler, okunanIdler, musteriKimlik, musteriTelefon]);

  const okunmamisSayisi = useMemo(
    () => bildirimler.filter((b) => !b.okundu_mu).length,
    [bildirimler]
  );

  const okunduIsaretle = useCallback(
    (bildirimId: string) => {
      if (!bildirimId) return;
      setOkunanIdler((onceki) => {
        if (onceki.includes(bildirimId)) return onceki;
        const guncel = [...onceki, bildirimId];
        yerelOkunanlariKaydet(guncel);
        return guncel;
      });
      if (okumaKullaniciAnahtari && canliFirebaseAktifMi()) {
        const kayitId = `${bildirimId}__${okumaKullaniciAnahtari}`.slice(0, 190);
        void belgeKaydet('sistem_bildirim_okumalari', kayitId, {
          bildirim_id: bildirimId,
          kullanici_id: okumaKullaniciAnahtari,
          okunma_tarihi: new Date().toISOString(),
        }).catch(() => {});
      }
    },
    [okumaKullaniciAnahtari]
  );

  const tumunuOkunduIsaretle = useCallback(() => {
    const okunmayanlar = bildirimler.filter((b) => !b.okundu_mu);
    if (okunmayanlar.length === 0) return;

    const yeniIdler = okunmayanlar.map((b) => b.id);
    setOkunanIdler((onceki) => {
      const guncel = Array.from(new Set([...onceki, ...yeniIdler]));
      yerelOkunanlariKaydet(guncel);
      return guncel;
    });

    if (okumaKullaniciAnahtari && canliFirebaseAktifMi()) {
      const simdi = new Date().toISOString();
      yeniIdler.slice(0, 25).forEach((bildirimId) => {
        const kayitId = `${bildirimId}__${okumaKullaniciAnahtari}`.slice(0, 190);
        void belgeKaydet('sistem_bildirim_okumalari', kayitId, {
          bildirim_id: bildirimId,
          kullanici_id: okumaKullaniciAnahtari,
          okunma_tarihi: simdi,
        }).catch(() => {});
      });
    }
  }, [bildirimler, okumaKullaniciAnahtari]);

  return {
    bildirimler,
    okunmamisSayisi,
    yukleniyor,
    okunduIsaretle,
    tumunuOkunduIsaretle,
  };
}
