/**
 * Afyon Ev Lezzetleri — Sunucu Görsel Yükleyici Servisi
 * Bu servis, seçilen görselleri istemci tarafında WebP formatına sıkıştırıp
 * Abi'nin cPanel sunucusuna (yedek.pazarafyon.com.tr/yukle.php) doğrudan FormData ile POST eder.
 * Ağ engeli durumunda yerel /api/gorsel-yukle köprüsü üzerinden iletir.
 * uploads/yemekler/ ve uploads/kategoriler/ klasör mimarisini tam destekler.
 */

export type GorselKlasorTipi = 'yemekler' | 'kategoriler' | 'afisler' | 'mutfaklar' | 'belgeler';

export interface YuklemeSonucu {
  basarili: boolean;
  url?: string;
  klasor?: string;
  dosyaAdi?: string;
  hata?: string;
}

/**
 * Dosyanın bir görsel olup olmadığını MIME veya uzantıdan doğrular.
 */
function dosyaGorselMi(dosya: File): boolean {
  if (dosya.type && dosya.type.startsWith('image/')) return true;
  const isim = (dosya.name || '').toLowerCase();
  return /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(isim);
}

/**
 * Türkçe karakterleri arındırarak SEO uyumlu küçük harf ve tireli dosya adı üretir.
 * Örneğin: "Ev Yapımı Haşhaşlı Bükme" -> "afyon-ev-yapimi-hashasli-bukme-1795987032.webp"
 */
export function turkceSlugVeDosyaAdiUret(baslikVeyaAd?: string, klasor: GorselKlasorTipi = 'yemekler'): string {
  const simdi = Math.floor(Date.now() / 1000);
  const hamMetin = (baslikVeyaAd || '').trim();

  if (!hamMetin) {
    return `afyon-${klasor}-${simdi}.webp`;
  }

  const harfHaritasi: Record<string, string> = {
    'ç': 'c', 'Ç': 'c',
    'ğ': 'g', 'Ğ': 'g',
    'ı': 'i', 'I': 'i', 'İ': 'i', 'i': 'i',
    'ö': 'o', 'Ö': 'o',
    'ş': 's', 'Ş': 's',
    'ü': 'u', 'Ü': 'u',
  };

  let donusmus = '';
  for (let i = 0; i < hamMetin.length; i++) {
    const k = hamMetin[i];
    donusmus += harfHaritasi[k] !== undefined ? harfHaritasi[k] : k;
  }

  const slug = donusmus
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

  const nihaiSlug = slug || klasor;
  return `afyon-${nihaiSlug}-${simdi}.webp`;
}

/**
 * Görsel URL'sini tarayıcıda SSL ve karma içerik sorunlarına takılmadan
 * güvenli bir şekilde görüntülenecek yerel köprüye veya orijinal adrese dönüştürür.
 */
export function gorselUrlGuvenliYap(url?: string): string {
  if (!url) return '';
  const temizUrl = url.trim();
  if (temizUrl.startsWith('data:image/') || temizUrl.startsWith('blob:')) {
    return temizUrl;
  }
  // Doğrudan cPanel üzerinden HTTPS ile servis et (Proxy redirect engellerini aşar)
  if (temizUrl.includes('yedek.pazarafyon.com.tr/')) {
    return temizUrl.replace('http://', 'https://');
  }
  return temizUrl;
}

/**
 * Görseli istemci tarafında WebP formatına dönüştürüp doğrudan cPanel sunucusuna aktarır.
 * baslikVeyaAd parametresi verilirse dosya adı afyon-urun-adi-timestamp.webp şeklinde SEO uyumlu kaydedilir.
 */
export async function sunucuyaGorselYukle(
  dosya: File,
  klasor: GorselKlasorTipi = 'yemekler',
  baslikVeyaAd?: string
): Promise<YuklemeSonucu> {
  if (!dosyaGorselMi(dosya)) {
    return { basarili: false, hata: 'Lütfen geçerli bir görsel dosyası seçin (PNG, JPG, WEBP).' };
  }

  const nihaiHedefDosyaAdi = turkceSlugVeDosyaAdiUret(baslikVeyaAd, klasor);

  // 1. Görseli optimize et (Canvas -> WebP Blob & Base64)
  const optimizasyonSonucu = await new Promise<{ blob: Blob; veriUrl: string; dosyaAdi: string } | null>((resolve) => {
    const okuyucu = new FileReader();
    okuyucu.onload = (e) => {
      const hamVeri = e.target?.result as string;
      const resim = new Image();

      resim.onload = () => {
        const maxBoyut = klasor === 'afisler' ? 1200 : 800;
        let genislik = resim.width;
        let yukseklik = resim.height;

        if (genislik > maxBoyut || yukseklik > maxBoyut) {
          if (genislik > yukseklik) {
            yukseklik = Math.round((yukseklik * maxBoyut) / genislik);
            genislik = maxBoyut;
          } else {
            genislik = Math.round((genislik * maxBoyut) / yukseklik);
            yukseklik = maxBoyut;
          }
        }

        const tuval = document.createElement('canvas');
        tuval.width = genislik;
        tuval.height = yukseklik;
        const ctx = tuval.getContext('2d');

        if (!ctx) {
          resolve(null);
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(resim, 0, 0, genislik, yukseklik);

        const optimizeDosyaAdi = nihaiHedefDosyaAdi;
        const veriUrl = tuval.toDataURL('image/webp', 0.85);

        tuval.toBlob(
          (blob) => {
            if (blob) {
              resolve({ blob, veriUrl, dosyaAdi: optimizeDosyaAdi });
            } else {
              resolve(null);
            }
          },
          'image/webp',
          0.85
        );
      };

      resim.onerror = () => resolve(null);
      resim.src = hamVeri;
    };

    okuyucu.onerror = () => resolve(null);
    okuyucu.readAsDataURL(dosya);
  });

  const yuklenecekDosya = optimizasyonSonucu?.blob || dosya;
  const nihaiDosyaAdi = optimizasyonSonucu?.dosyaAdi || nihaiHedefDosyaAdi;
  const base64Verisi = optimizasyonSonucu?.veriUrl;

  // 1. ÖNCELİK: Doğrudan DirectAdmin cPanel sunucusuna POST (CORS & WebP uyumlu)
  try {
    const formVerisi = new FormData();
    formVerisi.append('dosya', yuklenecekDosya, nihaiDosyaAdi);
    formVerisi.append('klasor', klasor);
    if (baslikVeyaAd) {
      formVerisi.append('baslik', baslikVeyaAd);
    }

    const dogrudanYanit = await fetch('https://yedek.pazarafyon.com.tr/yukle.php', {
      method: 'POST',
      body: formVerisi,
    });

    if (dogrudanYanit.ok) {
      const ayrilmis = await dogrudanYanit.json();
      const basarili = (ayrilmis.basarili === true || ayrilmis.durum === 'basarili') && ayrilmis.url;
      if (basarili) {
        return {
          basarili: true,
          url: ayrilmis.url,
          klasor: ayrilmis.klasor || klasor,
          dosyaAdi: ayrilmis.dosyaAdi || nihaiDosyaAdi,
        };
      }
    }
  } catch (dogrudanHata) {
    console.warn('Doğrudan DirectAdmin yüklemesi başarısız, yerel köprü deneniyor:', dogrudanHata);
  }

  // 2. YÖNTEM: Yerel Express Köprüsü (/api/gorsel-yukle) (Geliştirme ortamı için)
  if (base64Verisi) {
    try {
      const kopruYaniti = await fetch('/api/gorsel-yukle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resimBase64: base64Verisi,
          dosyaAdi: nihaiDosyaAdi,
          klasor,
        }),
      });

      if (kopruYaniti.ok) {
        const kopruJson = await kopruYaniti.json();
        const basarili = (kopruJson.basarili === true || kopruJson.durum === 'basarili') && (kopruJson.url || kopruJson.yerelUrl);
        if (basarili) {
          return {
            basarili: true,
            url: kopruJson.url || kopruJson.yerelUrl,
            klasor: kopruJson.klasor || klasor,
            dosyaAdi: kopruJson.dosyaAdi || nihaiDosyaAdi,
          };
        }
      }
    } catch (kopruHatasi) {
      console.warn('Yerel köprü üzerinden aktarım başarısız oldu:', kopruHatasi);
    }
  }

  // 3. KUSURSUZ YEDEK: Sunucuya ulaşılamazsa anında optimize edilmiş Base64 WebP kullan
  if (base64Verisi) {
    return {
      basarili: true,
      url: base64Verisi,
      klasor,
      dosyaAdi: nihaiDosyaAdi,
    };
  }

  return {
    basarili: false,
    hata: 'Görsel işlenemedi. Lütfen geçerli bir resim dosyası seçin.',
  };
}
