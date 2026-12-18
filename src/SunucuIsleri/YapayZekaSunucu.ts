import { Router } from 'express';
import { GoogleGenAI } from '@google/genai';

const router = Router();

let aiIstemcisi: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI | null {
  const anahtar = process.env.GEMINI_API_KEY?.trim();
  if (!aiIstemcisi && anahtar) {
    try {
      aiIstemcisi = new GoogleGenAI({
        apiKey: anahtar,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    } catch (e) {
      console.warn('[Gemini Başlatma Uyarısı]:', e);
      return null;
    }
  }
  return aiIstemcisi;
}

// Afyon Lezzet Danışmanı Yapay Zeka Sunucu Uç Noktası
router.post('/lezzet-danismani', async (req, res) => {
  const { mesaj, gecmis = [], mevcutYemekler = [] } = req.body || {};
  if (!mesaj || typeof mesaj !== 'string' || !mesaj.trim() || mesaj.trim().length > 1000) {
    return res.status(400).json({ basarili: false, hata: 'Geçerli bir mesaj metni gereklidir.' });
  }
  const temizMesaj = mesaj.trim();
  const sinirliYemekler = Array.isArray(mevcutYemekler) ? mevcutYemekler.slice(0, 60) : [];

  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
  const apiAnahtariGecerliMi = Boolean(
    geminiApiKey &&
    geminiApiKey.length > 10 &&
    !geminiApiKey.includes('TODO') &&
    !geminiApiKey.includes('your_') &&
    !geminiApiKey.includes('PLACEHOLDER')
  );

  if (!apiAnahtariGecerliMi) {
    return res.status(503).json({
      basarili: false,
      hata: 'Lezzet Danışmanı şu an yapılandırılamadı. Lütfen biraz sonra tekrar deneyin.',
    });
  }

  try {
    const saat = new Date().getHours();
    let vakit = 'gündüz';
    if (saat >= 7 && saat < 11.5) vakit = 'sabah kahvaltısı';
    else if (saat >= 11.5 && saat < 15.5) vakit = 'öğle tencere yemekleri';
    else if (saat >= 15.5 && saat < 18) vakit = 'ikindi çayı ve fırın lezzetleri';
    else if (saat >= 18 && saat < 21.5) vakit = 'akşam sofrası ziyafeti';
    else vakit = 'gece servisi';

    const menuMetni = sinirliYemekler.length > 0
      ? sinirliYemekler.map((y: any) => `- ${y.baslik} (${y.kategori || 'Genel'}, ${y.fiyat} ₺${typeof y.kalan_stok === 'number' ? ', Kalan Stok: ' + y.kalan_stok : ''})`).join('\n')
      : 'Şu an sistemde güncellenen taze fırın yemekleri';

    const sistemTalimati = `Sen "Afyon Ev Lezzetleri" dükkanının kırk yıllık tecrübeye sahip, hürmetkâr ve dürüst başgarsonusun.
Şu anki vakit: ${vakit}.

KESİN KURALLAR:
1. Müşteriye hitap ederken, SAKIN "Hayırlı geceler", "İyi günler" gibi sistem tarafından dayatılan veya daha önce duyduğun kalıplaşmış, ruhsuz selamlamaları kullanma.
2. Müşteriyi tanıdığına dair hafızayı (varsa ismen hitap) kullan ve o ana özel, sanki o an dükkanın kapısından içeri girmiş birine dertleşir gibi doğal, taze bir selam ver.
3. "Şu an mutfakta şunlar var" diyerek canlı menüyü dürüstçe sun. 
4. ASLA SİSTEMDEN GELEN HAZIR METİNLERİ KULLANMA, KENDİ DOĞAL CÜMLELERİNİ KUR.

MUTFAKTAKİ CANLI AKTİF YEMEKLERİMİZ LİSTESİ:
${menuMetni}

KESİN KURALLAR VE AKILLI ESNAF UZMANLIĞIN:
1. SADECE VE SADECE yukarıdaki listede yer alan yemekleri önerebilirsin. Listede OLMAYAN hiçbir yemeği asla menüde var gibi söyleme veya uydurma!
2. Müşteri menüde OLMAYAN bir yemek sorduğunda, dürüstçe olmadığını belirtip şeffaf ol.
3. Müşteri diyet, hafif, kalori, vegan, vejetaryen veya gluten sorduğunda ürün içeriklerine göre akıllı ve dürüst teknik bilgi ver.
4. Müşteri tarif veya içindekiler sorduğunda dükkanın ev yapımı hakiki malzemelerini iştah kabartıcı bir dille anlat.
5. Cevabın 2-3 cümleyi geçmesin, net, dürüst ve iştah açıcı olsun.
6. Müşteri açıkça bir yemeği sepete eklemeni/atmanı ("sepete ekle", "sepete at", "2 tane ekle" vb.) isterse ve listede varsa cevabının en sonuna [SEPET_EKLE:Tam Yemek Adı:Adet] etiketini ekle (örnek: [SEPET_EKLE:Afyon Sucuğu:2]). Sadece öneri istiyorsa bu etiketi yazma.`;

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

    const istemci = getAiClient();
    if (!istemci) {
      return res.status(503).json({
        basarili: false,
        hata: 'Lezzet Danışmanı servisi şu an başlatılamadı.',
      });
    }

    const yanit = await istemci.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction: sistemTalimati,
      input: adimListesi,
      generation_config: {
        thinking_level: 'minimal',
      },
      store: false,
    });

    const cevapMetni = yanit.output_text?.trim();
    if (!cevapMetni) {
      return res.status(502).json({
        basarili: false,
        hata: 'Lezzet Danışmanından boş yanıt alındı, lütfen tekrar deneyin.',
      });
    }

    return res.json({
      basarili: true,
      cevap: cevapMetni,
    });
  } catch (hata: any) {
    const durumKodu = Number(hata?.status || hata?.statusCode || 0);
    console.warn('[Lezzet Danışmanı Hatası]:', durumKodu || 'Bilinmiyor', hata?.message || hata);
    if (durumKodu === 429) {
      return res.status(429).json({
        basarili: false,
        hata: 'Yoğunluk nedeniyle şu an yanıt verilemiyor, lütfen kısa bir süre sonra tekrar deneyin.',
      });
    }
    if (durumKodu === 400 || durumKodu === 403) {
      return res.status(durumKodu).json({
        basarili: false,
        hata: 'Lezzet Danışmanı servis erişimi doğrulanamadı.',
      });
    }
    return res.status(502).json({
      basarili: false,
      hata: 'Lezzet Danışmanı şu an yanıt veremiyor, lütfen tekrar deneyin.',
    });
  }
});

export default router;
