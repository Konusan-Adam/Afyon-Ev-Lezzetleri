import { EtkilesimTipi } from './oturumDurumDeposu';

export interface YakalananEtkilesim {
  tip: EtkilesimTipi;
  ozet: string;
}

const HASSAS_ALAN_DESENI = /sifre|parola|pass|tel|phone|cep|kod|otp|pin|kart|cvv|iban|tc|mail|eposta|adres/i;
const ARAMA_ALAN_DESENI = /ara|search|yemek|mutfak|lezzet|kategori|filtre|filter/i;
const SEPET_EYLEM_DESENI = /sepete ekle|sepeti|sepet|siparişi|siparisi|artır|artir|eksilt|hemen al|onayla/i;

function metniKisalt(metin: string, maks: number = 90): string {
  return String(metin || '').replace(/\s+/g, ' ').trim().slice(0, maks);
}

export function hassasGirdiMi(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.closest('[data-hassas], [data-gizli-etkilesim]')) return true;
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const tip = (el.getAttribute('type') || '').toLowerCase();
    if (tip === 'password' || tip === 'tel' || tip === 'email') return true;
    const ipucu = `${el.name || ''} ${el.id || ''} ${el.getAttribute('autocomplete') || ''} ${el.getAttribute('placeholder') || ''}`;
    if (HASSAS_ALAN_DESENI.test(ipucu)) return true;
  }
  return false;
}

function kartBasligiBul(etkilesimEl: HTMLElement): string {
  const ozelVeri =
    etkilesimEl.getAttribute('data-yemek') ||
    etkilesimEl.getAttribute('data-mutfak') ||
    etkilesimEl.closest('[data-yemek]')?.getAttribute('data-yemek') ||
    etkilesimEl.closest('[data-mutfak]')?.getAttribute('data-mutfak');
  if (ozelVeri) return metniKisalt(ozelVeri, 80);

  const kart = etkilesimEl.closest('article, [data-kart], [role="dialog"]');
  if (!kart) return '';
  const baslikEl = kart.querySelector('h1, h2, h3, h4, [data-kart-baslik]');
  return baslikEl ? metniKisalt(baslikEl.textContent || '', 80) : '';
}

export function tiklamaHedefiniCoz(hedef: EventTarget | null): YakalananEtkilesim | null {
  if (!(hedef instanceof HTMLElement) || hassasGirdiMi(hedef)) return null;

  const eleman = hedef.closest<HTMLElement>(
    'button, a, [role="button"], [data-etkilesim], [data-kart], article'
  );
  if (!eleman || hassasGirdiMi(eleman)) return null;

  const etiket = metniKisalt(
    eleman.getAttribute('data-etkilesim') ||
      eleman.getAttribute('aria-label') ||
      eleman.getAttribute('title') ||
      eleman.innerText ||
      eleman.textContent ||
      '',
    80
  );

  const kartBasligi = kartBasligiBul(eleman);
  const etiketAlt = etiket.toLowerCase();
  const turEtiketi = eleman.tagName === 'ARTICLE' || eleman.hasAttribute('data-kart') ? 'Kart' : eleman.tagName === 'A' ? 'Bağlantı' : 'Buton';

  let ozet = '';
  if (etiket && kartBasligi && !etiket.toLowerCase().includes(kartBasligi.toLowerCase())) {
    ozet = `${turEtiketi}: ${etiket} - ${kartBasligi}`;
  } else if (etiket) {
    ozet = `${turEtiketi}: ${etiket}`;
  } else if (kartBasligi) {
    ozet = `Kart: ${kartBasligi}`;
  } else {
    return null;
  }

  const sepetMi =
    SEPET_EYLEM_DESENI.test(etiketAlt) ||
    ((etiket === '+' || etiketAlt === 'ekle') && Boolean(kartBasligi));

  return {
    tip: sepetMi ? 'sepet' : 'tiklama',
    ozet: ozet.slice(0, 220),
  };
}

export function aramaTeriminiCoz(hedef: EventTarget | null): string | null {
  if (!(hedef instanceof HTMLInputElement) || hassasGirdiMi(hedef)) return null;
  const tip = (hedef.getAttribute('type') || 'text').toLowerCase();
  if (tip !== 'search' && tip !== 'text') return null;

  const ipucu = `${hedef.name || ''} ${hedef.id || ''} ${hedef.getAttribute('aria-label') || ''} ${hedef.getAttribute('placeholder') || ''}`;
  if (tip !== 'search' && !ARAMA_ALAN_DESENI.test(ipucu)) return null;

  const deger = metniKisalt(hedef.value || '', 80);
  return deger.length >= 2 ? `Arama: ${deger}` : null;
}
