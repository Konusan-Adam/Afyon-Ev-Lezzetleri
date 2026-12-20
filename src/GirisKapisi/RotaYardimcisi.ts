import { PanelTipi } from '@/src/OrtakHavuz/KullaniciHafizasi';

/**
 * Tarayıcı adres çubuğundaki yolu, hash veya arama parametresini
 * analiz ederek ilgili APK / Panel tipini tespit eder.
 */
export function mevcutUrlPaneliniBul(): PanelTipi {
  if (typeof window === 'undefined') return 'vitrin';
  const yol = window.location.pathname.toLowerCase();
  const etiket = window.location.hash.toLowerCase();
  const parametre = new URLSearchParams(window.location.search).get('panel');

  if (yol.includes('musteri') || etiket.includes('musteri') || parametre === 'musteri') {
    return 'musteri';
  }
  return 'vitrin';
}

/**
 * Sayfa yenilenmeden adres çubuğunu ve başlığı ilgili APK rotasına eşitler.
 */
export function urlVeBasligiGuncelle(panel: PanelTipi): void {
  if (typeof window === 'undefined') return;

  const simdikiYol = window.location.pathname.toLowerCase();
  if (panel === 'musteri') {
    if (simdikiYol !== '/musteri' && !window.location.hash) {
      window.history.pushState({ panel }, '', '/musteri');
    }
  } else if (simdikiYol.startsWith('/musteri') && !window.location.hash) {
    window.history.pushState({ panel }, '', '/');
  }

  const basliklar: Record<PanelTipi, string> = {
    vitrin: 'Afyon Ev Lezzetleri — Müşteri Vitrini',
    musteri: 'Afyon Ev Lezzetleri — Müşteri Hesabım',
  };

  if (panel === 'musteri' || simdikiYol === '/' || simdikiYol.startsWith('/musteri')) {
    document.title = basliklar[panel] || 'Afyon Ev Lezzetleri';
  }
}
