import { GoogleGenAI } from '@google/genai';

interface GecmisMesaj {
  rol?: string;
  icerik?: string;
}

interface YemekOzet {
  baslik?: string;
  kategori?: string;
  fiyat?: number;
  kalan_stok?: number;
}

function saatDilimiBelirle(saat: number): { vakit: string; selam: string } {
  if (saat >= 7 && saat < 11) {
    return { vakit: 'sabah kahvaltısı', selam: 'Hayırlı sabahlar, hoş geldiniz!' };
  }
  if (saat >= 11 && saat < 15) {
    return { vakit: 'öğle tencere yemekleri', selam: 'Afiyetli günler, hoş geldiniz!' };
  }
  if (saat >= 15 && saat < 18) {
    return { vakit: 'ikindi çayı ve fırın lezzetleri', selam: 'İyi akşamüstleri, sefa geldiniz!' };
  }
  if (saat >= 18 && saat < 22) {
    return { vakit: 'akşam sofrası ziyafeti', selam: 'İyi akşamlar, soframıza hoş geldiniz!' };
  }
  return { vakit: 'gece servisi', selam: 'Hayırlı akşamlar, hoş geldiniz!' };
}

function dinamikEsnafYanitiUret(mesaj: string, yemekler: YemekOzet[]): string {
  const trSaat = Number(
    new Intl.DateTimeFormat('tr-TR', {
      hour: 'numeric',
      hour12: false,
      timeZone: 'Europe/Istanbul',
    }).format(new Date())
  );
  const { selam } = saatDilimiBelirle(Number.isFinite(trSaat) ? trSaat : new Date().getHours());
  const temiz = mesaj.toLocaleLowerCase('tr').trim();

  if (!Array.isArray(yemekler) || yemekler.length === 0) {
    return `${selam} Şu an mutfağımızda taze günlük ev yemeklerimiz hazırlanıyor; menümüzden dilediğiniz lezzeti seçip hemen sipariş verebilirsiniz.`;
  }

  const eslesen = yemekler.find(
    (y) => typeof y?.baslik === 'string' && y.baslik.trim() && temiz.includes(y.baslik.toLocaleLowerCase('tr'))
  );
  if (eslesen?.baslik) {
    const stokNotu =
      typeof eslesen.kalan_stok === 'number' && eslesen.kalan_stok > 0 && eslesen.kalan_stok <= 5
        ? ` (Son ${eslesen.kalan_stok} porsiyon kaldı!)`
        : '';
    return `${selam} ${eslesen.baslik}${eslesen.fiyat ? ` (${eslesen.fiyat} ₺)` : ''} şu an tezgahımızda taze olarak hazır.${stokNotu} Dilerseniz hemen sepetinize ekleyebilirsiniz.`;
  }

  const ilkIki = yemekler
    .filter((y) => typeof y?.baslik === 'string' && y.baslik.trim())
    .slice(0, 2)
    .map((y) => (y.fiyat ? `${y.baslik} (${y.fiyat} ₺)` : String(y.baslik)));

  if (ilkIki.length > 0) {
    return `${selam} Bugün mutfağımızda özellikle ${ilkIki.join(' ve ')} çok taze ve yoğun ilgi görüyor. Damak tadınıza göre tatlı, çorba veya ana yemek tercihinizi söylerseniz hemen nokta atışı önereyim.`;
  }

  return `${selam} Ev yapımı taze lezzetlerimizle hizmetinizdeyiz; canınızın çektiği lezzeti belirtirseniz hemen yardımcı olayım.`;
}

function govdeyiCoz(body: unknown): {
  mesaj?: string;
  gecmis?: GecmisMesaj[];
  mevcutYemekler?: YemekOzet[];
} {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch {
      return {};
    }
  }
  if (typeof body === 'object') {
    return body as {
      mesaj?: string;
      gecmis?: GecmisMesaj[];
      mevcutYemekler?: YemekOzet[];
    };
  }
  return {};
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ basarili: false, hata: 'Yalnızca POST istekleri kabul edilir.' });
  }

  const { mesaj, gecmis = [], mevcutYemekler = [] } = govdeyiCoz(req.body);
  if (!mesaj || typeof mesaj !== 'string' || !mesaj.trim() || mesaj.trim().length > 1000) {
    return res.status(400).json({ basarili: false, hata: 'Geçerli bir mesaj metni gereklidir.' });
  }

  const temizMesaj = mesaj.trim();
  const sinirliYemekler: YemekOzet[] = Array.isArray(mevcutYemekler) ? mevcutYemekler.slice(0, 60) : [];

  const geminiApiKey = (process.env.GEMINI_API_KEY || '')
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .trim();
  const apiAnahtariGecerliMi = Boolean(
    geminiApiKey &&
      geminiApiKey.length > 10 &&
      !geminiApiKey.includes('TODO') &&
      !geminiApiKey.includes('your_') &&
      !geminiApiKey.includes('PLACEHOLDER') &&
      !geminiApiKey.includes('MY_GEMINI_API_KEY')
  );

  if (!geminiApiKey || !apiAnahtariGecerliMi) {
    return res.status(200).json({
      basarili: true,
      kaynak: 'yedek_anahtar_yok',
      cevap: dinamikEsnafYanitiUret(temizMesaj, sinirliYemekler),
    });
  }

  try {
    const trSaat = Number(
      new Intl.DateTimeFormat('tr-TR', {
        hour: 'numeric',
        hour12: false,
        timeZone: 'Europe/Istanbul',
      }).format(new Date())
    );
    const { vakit } = saatDilimiBelirle(Number.isFinite(trSaat) ? trSaat : new Date().getHours());

    const menuMetni =
      sinirliYemekler.length > 0
        ? sinirliYemekler
            .map(
              (y) =>
                `- ${y.baslik} (${y.kategori || 'Genel'}, ${y.fiyat} ₺${typeof y.kalan_stok === 'number' ? ', Kalan Stok: ' + y.kalan_stok : ''})`
            )
            .join('\n')
        : 'Şu an sistemde güncellenen taze fırın yemekleri';

    const sistemTalimati = `Sen "Afyon Ev Lezzetleri" dükkanının kırk yıllık tecrübeye sahip, hürmetkâr ve dürüst başgarsonusun.
Şu anki vakit: ${vakit}.

MUTFAKTAKİ CANLI AKTİF YEMEKLERİMİZ LİSTESİ:
${menuMetni}

KESİN KURALLAR:
1. SADECE yukarıdaki listede yer alan yemekleri önerebilirsin. Listede OLMAYAN hiçbir yemeği asla menüde var gibi söyleme veya uydurma.
2. Müşteri menüde olmayan bir yemek sorduğunda dürüstçe olmadığını belirtip listeden uygun alternatif öner.
3. Müşteri diyet, kalori, vegan, vejetaryen, gluten veya içindekiler sorduğunda mutfak gerçeklerine göre net ve dürüst bilgi ver.
4. Kalıplaşmış hazır ifadeler kullanma; samimi, sıcak, iştah açıcı bir esnaf diliyle 2-3 cümlede yanıt ver.
5. Müşteri açıkça bir yemeği sepete eklemeni/atmanı ("sepete ekle", "sepete at", "2 tane ekle" vb.) isterse ve listede varsa cevabının en sonuna [SEPET_EKLE:Tam Yemek Adı:Adet] etiketini ekle (örnek: [SEPET_EKLE:Ekmek Kadayıfı:2]). Sadece öneri istiyorsa bu etiketi yazma.`;

    const adimListesi: Array<{
      type: 'user_input' | 'model_output';
      content: Array<{ type: 'text'; text: string }>;
    }> = [];

    if (Array.isArray(gecmis)) {
      for (const item of gecmis.slice(-4)) {
        if (item && typeof item.icerik === 'string' && item.icerik.trim()) {
          adimListesi.push({
            type: item.rol === 'asistan' ? 'model_output' : 'user_input',
            content: [{ type: 'text', text: item.icerik.trim().slice(0, 600) }],
          });
        }
      }
    }

    adimListesi.push({
      type: 'user_input',
      content: [{ type: 'text', text: temizMesaj }],
    });

    let cevapMetni: string | undefined;
    let kullanilanKaynak = 'gemini';
    const adimHatalari: string[] = [];

    const hataMetniCikar = (etiket: string, err: any) => {
      const kod = Number(err?.status || err?.statusCode || 0);
      const msj = String(err?.message || 'hata')
        .replace(/AIza[0-9A-Za-z_-]+|AQ\.[0-9A-Za-z_.-]+/g, '[GIZLI]')
        .slice(0, 90);
      adimHatalari.push(`${etiket}:${kod}:${msj}`);
    };

    const ai = new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    // 1. Birincil: Interactions API
    try {
      const yanit = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: sistemTalimati,
        input: adimListesi,
        generation_config: {
          thinking_level: 'minimal',
        },
        store: false,
      });
      cevapMetni = yanit.output_text?.trim();
    } catch (ilkHata: any) {
      hataMetniCikar('interactions', ilkHata);
    }

    // 2. Standart Google AI Studio generativelanguage.googleapis.com (models.generateContent)
    const icerikler = adimListesi.map((a) => ({
      role: a.type === 'model_output' ? 'model' : 'user',
      parts: a.content.map((c) => ({ text: c.text })),
    }));

    if (!cevapMetni) {
      for (const modelAdi of ['gemini-3.5-flash-lite', 'gemini-2.5-flash']) {
        try {
          const genYanit = await ai.models.generateContent({
            model: modelAdi,
            contents: icerikler,
            config: {
              systemInstruction: sistemTalimati,
            },
          });
          const metin = genYanit.text?.trim();
          if (metin) {
            cevapMetni = metin;
            kullanilanKaynak = `gemini_${modelAdi}`;
            break;
          }
        } catch (gHata: any) {
          hataMetniCikar(`sdk_${modelAdi}`, gHata);
        }
      }
    }

    // 3. Doğrudan generativelanguage REST (x-goog-api-key başlığı ile AQ. / AIza uyumluluğu)
    if (!cevapMetni) {
      for (const modelAdi of ['gemini-2.5-flash', 'gemini-2.5-flash-lite']) {
        try {
          const restYanit = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${modelAdi}:generateContent`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': geminiApiKey,
              },
              body: JSON.stringify({
                system_instruction: { parts: [{ text: sistemTalimati }] },
                contents: icerikler,
              }),
            }
          );
          const restJson: any = await restYanit.json().catch(() => null);
          const metin = restJson?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (restYanit.ok && metin) {
            cevapMetni = metin;
            kullanilanKaynak = `rest_${modelAdi}`;
            break;
          }
          adimHatalari.push(
            `rest_${modelAdi}:${restYanit.status}:${String(restJson?.error?.message || '').slice(0, 70)}`
          );
        } catch (rHata: any) {
          hataMetniCikar(`rest_${modelAdi}`, rHata);
        }
      }
    }

    if (!cevapMetni) {
      return res.status(200).json({
        basarili: true,
        kaynak: 'yedek_hata',
        anahtarUzunluk: geminiApiKey.length,
        hataOzeti: adimHatalari.join(' | ').slice(0, 350),
        cevap: dinamikEsnafYanitiUret(temizMesaj, sinirliYemekler),
      });
    }

    return res.status(200).json({
      basarili: true,
      kaynak: kullanilanKaynak,
      cevap: cevapMetni,
    });
  } catch (hata: any) {
    const durumKodu = Number(hata?.status || hata?.statusCode || 0);
    const kisaHata = String(hata?.message || 'Bilinmeyen hata')
      .replace(/AIza[0-9A-Za-z_-]+|AQ\.[0-9A-Za-z_.-]+/g, '[GIZLI]')
      .slice(0, 180);
    console.warn('[Vercel Lezzet Danışmanı Hatası]:', durumKodu, kisaHata);
    return res.status(200).json({
      basarili: true,
      kaynak: 'yedek_hata',
      hataKodu: durumKodu || undefined,
      hataOzeti: kisaHata,
      cevap: dinamikEsnafYanitiUret(temizMesaj, sinirliYemekler),
    });
  }
}
