import { phpApiAdresiAl } from '@/src/veritabani/VeritabaniModu';

export interface SistemHatasiBildirimYuku {
  hata_kodu: string;
  mesaj: string;
  kaynak: string;
  uygulama?: string;
}

const VARSAYILAN_UYGULAMA_ADI = 'musteri_vitrini';
const TEKRAR_ENGEL_SURESI_MS = 15_000;
const OTURUM_MAKS_BILDIRIM = 10;

const gonderilenHataZamanlari = new Map<string, number>();
let oturumBildirimSayisi = 0;

function hataBildirimAdresiAl(): string {
  const temelAdres = phpApiAdresiAl();
  const ayirici = temelAdres.includes('?') ? '&' : '?';
  return `${temizleSorgu(temelAdres)}${ayirici}islem=sistem_hatasi_bildir`;
}

function temizleSorgu(url: string): string {
  return url.endsWith('&') || url.endsWith('?') ? url.slice(0, -1) : url;
}

export function sistemHatasiBildir(yuk: SistemHatasiBildirimYuku): void {
  if (typeof window === 'undefined') return;
  if (oturumBildirimSayisi >= OTURUM_MAKS_BILDIRIM) return;

  const hataKodu = (yuk.hata_kodu || 'BILINMEYEN_HATA').slice(0, 80);
  const mesaj = (yuk.mesaj || 'Beklenmeyen bir ekran hatası oluştu.').slice(0, 600);
  const kaynak = (yuk.kaynak || window.location.pathname || 'bilinmiyor').slice(0, 240);
  const uygulama = (yuk.uygulama || VARSAYILAN_UYGULAMA_ADI).slice(0, 60);

  const anahtar = `${hataKodu}|${mesaj}`;
  const simdi = Date.now();
  const sonZaman = gonderilenHataZamanlari.get(anahtar) || 0;
  if (simdi - sonZaman < TEKRAR_ENGEL_SURESI_MS) return;

  gonderilenHataZamanlari.set(anahtar, simdi);
  oturumBildirimSayisi += 1;

  try {
    void fetch(hataBildirimAdresiAl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        hata_kodu: hataKodu,
        mesaj,
        kaynak,
        uygulama,
      }),
      keepalive: true,
      cache: 'no-store',
    }).catch(() => {
      // Hata bildirimi kendi başına yeni bir hata üretmemelidir.
    });
  } catch {
    // Sessizce yut.
  }
}

export function onemsizTarayiciHatasiMi(mesaj: string, dosyaAdi?: string): boolean {
  const kucukMesaj = (mesaj || '').toLowerCase();
  if (!kucukMesaj.trim()) return true;
  if (kucukMesaj.includes('resizeobserver loop')) return true;
  if (kucukMesaj === 'script error.' && !dosyaAdi) return true;
  if (kucukMesaj.includes('aborterror') || kucukMesaj.includes('the user aborted a request')) {
    return true;
  }
  if (
    dosyaAdi &&
    (dosyaAdi.startsWith('chrome-extension://') ||
      dosyaAdi.startsWith('moz-extension://') ||
      dosyaAdi.startsWith('safari-extension://'))
  ) {
    return true;
  }
  return false;
}
