import { useEffect } from 'react';
import { urunSeoKaydiniGetir } from './urunSeoServisi';
import { urunSeoPaketiOlustur, UrunSeoTemelBilgisi } from './urunSeoSemaUretici';
import {
  anasayfaSeoVerisiAl,
  sayfaSeoBilgisiniUygula,
} from '@/src/GirisKapisi/SayfaBaslikYoneticisi';
import { turkceSlugOlustur } from '@/src/GirisKapisi/AdresUretici';

export function useUrunDinamikSeo(
  urun: UrunSeoTemelBilgisi | null,
  kanonikYol?: string
): void {
  const urunId = urun?.id || '';

  useEffect(() => {
    if (!urun || !urunId || typeof document === 'undefined') {
      return;
    }

    let iptal = false;
    const slug = urun.slug || turkceSlugOlustur(urun.baslik) || urunId;
    const hedefYol = kanonikYol || `/urun/${slug}`;

    // Önce mevcut ürün bilgileriyle anında meta ve Product + MenuItem + FAQPage JSON-LD uygula
    const ilkPaket = urunSeoPaketiOlustur(urun, null, hedefYol);
    sayfaSeoBilgisiniUygula({
      baslik: ilkPaket.baslik,
      aciklama: ilkPaket.aciklama,
      ogBaslik: ilkPaket.ogBaslik,
      ogAciklama: ilkPaket.ogAciklama,
      gorsel: ilkPaket.ogGorsel,
      kanonikYol: hedefYol,
      kanonikUrl: ilkPaket.kanonikUrl,
      ogTip: 'product',
      anahtarKelimeler: ilkPaket.anahtarKelimeler,
      sema: ilkPaket.yapisalVeri,
    });

    // Ardından urun_seo_kayitlari tablosundan özel SEO kaydını okuyup zenginleştir
    void urunSeoKaydiniGetir(urunId).then((seoKaydi) => {
      if (iptal || !seoKaydi) return;
      const zenginPaket = urunSeoPaketiOlustur(urun, seoKaydi, hedefYol);
      sayfaSeoBilgisiniUygula({
        baslik: zenginPaket.baslik,
        aciklama: zenginPaket.aciklama,
        ogBaslik: zenginPaket.ogBaslik,
        ogAciklama: zenginPaket.ogAciklama,
        gorsel: zenginPaket.ogGorsel,
        kanonikYol: hedefYol,
        kanonikUrl: zenginPaket.kanonikUrl,
        ogTip: 'product',
        anahtarKelimeler: zenginPaket.anahtarKelimeler,
        sema: zenginPaket.yapisalVeri,
      });
    });

    return () => {
      iptal = true;
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/urun/')) {
        sayfaSeoBilgisiniUygula(anasayfaSeoVerisiAl());
      }
    };
  }, [
    urunId,
    urun?.baslik,
    urun?.aciklama,
    urun?.fiyat,
    urun?.gorsel_url,
    urun?.mutfak_adi,
    urun?.tukendi_mi,
    kanonikYol,
  ]);
}
