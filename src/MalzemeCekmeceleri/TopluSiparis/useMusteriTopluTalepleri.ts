import { useEffect, useState, useCallback } from 'react';
import { canliFirebaseAktifMi } from '@/src/veritabani/FirebaseIstemcisi';
import {
  koleksiyonCokluFiltreliDinle,
  koleksiyonCokluSorgulaGetir,
} from '@/src/veritabani/FirebaseKoleksiyonServisi';
import { TopluSiparisPayi, TopluSiparisTalebi } from './TopluSiparisTipleri';
import { telefonSonOnHane, yerelTopluTalepleriGetir } from './topluSiparisServisi';

export function useMusteriTopluTalepleri(
  musteriId?: string,
  musteriTelefon?: string,
  etkinMi: boolean = true
) {
  const [talepler, setTalepler] = useState<TopluSiparisTalebi[]>(() => yerelTopluTalepleriGetir());
  const [yukleniyor, setYukleniyor] = useState<boolean>(false);

  const temizTel = telefonSonOnHane(musteriTelefon);

  const paylariBirlestir = useCallback(async (liste: TopluSiparisTalebi[]) => {
    if (!canliFirebaseAktifMi() || liste.length === 0) {
      setTalepler(liste);
      return;
    }

    try {
      const talepIdleri = liste.map((t) => t.id).filter(Boolean).slice(0, 10);
      const paylar = await koleksiyonCokluSorgulaGetir<TopluSiparisPayi>(
        'toplu_siparis_paylari',
        'talep_id',
        talepIdleri,
        50
      );

      const harita = new Map<string, TopluSiparisPayi[]>();
      for (const pay of paylar) {
        if (!pay?.talep_id) continue;
        const mevcut = harita.get(pay.talep_id) || [];
        mevcut.push(pay);
        harita.set(pay.talep_id, mevcut);
      }

      setTalepler(
        liste.map((t) => ({
          ...t,
          paylar: harita.get(t.id) || t.paylar || [],
        }))
      );
    } catch {
      setTalepler(liste);
    }
  }, []);

  useEffect(() => {
    if (!etkinMi) return;
    if (!canliFirebaseAktifMi() || (!musteriId && temizTel.length < 10)) {
      setTalepler(yerelTopluTalepleriGetir());
      return;
    }

    setYukleniyor(true);
    const sorguAlan = temizTel.length >= 10 ? 'musteri_telefon' : 'musteri_id';
    const sorguDegerleri =
      temizTel.length >= 10
        ? Array.from(new Set([temizTel, `0${temizTel}`]))
        : [musteriId as string];

    const durdur = koleksiyonCokluFiltreliDinle<TopluSiparisTalebi>(
      'toplu_siparis_talepleri',
      sorguAlan,
      sorguDegerleri,
      (canliListe) => {
        const yerel = yerelTopluTalepleriGetir();
        const birlesik = new Map<string, TopluSiparisTalebi>();
        for (const t of yerel) birlesik.set(t.id, t);
        for (const t of canliListe || []) birlesik.set(t.id, t);

        const sirali = Array.from(birlesik.values()).sort((a, b) =>
          (b.olusturma_tarihi || '').localeCompare(a.olusturma_tarihi || '')
        );
        void paylariBirlestir(sirali);
        setYukleniyor(false);
      },
      25
    );

    return () => durdur();
  }, [etkinMi, musteriId, temizTel, paylariBirlestir]);

  return { talepler, yukleniyor };
}
