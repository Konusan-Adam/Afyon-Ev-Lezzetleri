import express from 'express';
import { phpPostIstegi } from '../veritabani/PhpApiIstekYardimcisi';
import { phpBelgeGetir, phpKoleksiyonGetir } from '../veritabani/PhpApiOkumaServisi';
import { phpBelgeKaydet } from '../veritabani/PhpApiYazmaServisi';
import {
  CanliSozlesmeKaydi,
  aktifSozlesmeMi,
  siparisKalemleriniCoz,
  siparisSozlesmeEpostaPaketiOlustur,
} from './EpostaSozlesmeSablonu';

const router = express.Router();

const GECERLI_BELGE_ID = /^[A-Za-z0-9._-]{3,160}$/;
const VARSAYILAN_SIPARIS_SOZLESMELERI = new Set(['on_bilgilendirme', 'mesafeli_satis']);
const islenenSiparisler = new Map<string, number>();

function odemeYontemiEtiketi(ham?: string): string {
  switch (String(ham || '').toLowerCase()) {
    case 'kredi_karti':
    case 'kart':
    case 'paytr':
      return 'Online Kredi / Banka Kartı';
    case 'kapida_kart':
      return 'Kapıda Kredi Kartı';
    case 'kapida_nakit':
    case 'nakit':
      return 'Kapıda Nakit';
    case 'gel_al':
      return 'Şubede Ödeme (Gel-Al)';
    default:
      return ham ? String(ham) : 'Belirtilmedi';
  }
}

function sonOnHaneTelefon(ham: unknown): string {
  const rakam = String(ham || '').replace(/\D/g, '');
  return rakam.length >= 10 ? rakam.slice(-10) : '';
}

router.post('/eposta/siparis-sozlesme-gonder', async (req, res) => {
  const {
    siparisId,
    tablo,
    musteriId,
    musteriTelefon,
    sozlesmeTurleri,
  } = (req.body || {}) as Record<string, unknown>;

  const temizSiparisId = typeof siparisId === 'string' ? siparisId.trim() : '';
  if (!GECERLI_BELGE_ID.test(temizSiparisId)) {
    return res.status(400).json({ basarili: false, mesaj: 'Geçersiz sipariş kimliği.' });
  }

  const hedefTablo = tablo === 'sube_siparisleri' ? 'sube_siparisleri' : 'siparisler';
  const anahtar = `${hedefTablo}:${temizSiparisId}`;
  const sonIslemZamani = islenenSiparisler.get(anahtar) || 0;
  if (Date.now() - sonIslemZamani < 10 * 60 * 1000) {
    return res.json({ basarili: true, atlandi: true, mesaj: 'Sözleşme e-postası zaten gönderildi.' });
  }

  try {
    const siparis = await phpBelgeGetir<Record<string, unknown>>(hedefTablo, temizSiparisId);
    if (!siparis) {
      return res.status(404).json({ basarili: false, mesaj: 'Sipariş kaydı bulunamadı.' });
    }

    const talepEdenId = typeof musteriId === 'string' ? musteriId.trim() : '';
    const talepEdenTel = sonOnHaneTelefon(musteriTelefon);
    const kayitMusteriId = String(siparis.musteri_id || '').trim();
    const kayitMusteriTel = sonOnHaneTelefon(siparis.musteri_telefon);

    const sahipEslesiyor =
      (Boolean(talepEdenId) && Boolean(kayitMusteriId) && talepEdenId === kayitMusteriId) ||
      (talepEdenTel.length === 10 && kayitMusteriTel.length === 10 && talepEdenTel === kayitMusteriTel);

    if (!sahipEslesiyor) {
      return res.status(403).json({ basarili: false, mesaj: 'Bu sipariş için e-posta tetikleme yetkiniz yok.' });
    }

    if (siparis.sozlesme_eposta_gonderildi_mi === true || siparis.sozlesme_eposta_gonderildi_mi === 1) {
      islenenSiparisler.set(anahtar, Date.now());
      return res.json({ basarili: true, atlandi: true, mesaj: 'Sözleşme e-postası daha önce gönderilmiş.' });
    }

    const aliciEposta = String(siparis.musteri_eposta || siparis.eposta || '').trim().toLowerCase();
    const aliciAdi = String(siparis.musteri_adi || 'Değerli Müşterimiz').trim();
    const hedefId = kayitMusteriId && !kayitMusteriId.startsWith('misafir-') ? kayitMusteriId : '';
    const aliciTelefon = String(siparis.musteri_telefon || '').trim();

    if (!aliciEposta && !hedefId && !aliciTelefon) {
      return res.json({ basarili: false, atlandi: true, mesaj: 'Müşteriye ait e-posta bilgisi bulunmuyor.' });
    }

    const siparisKodu = String(siparis.siparis_kodu || temizSiparisId);
    const mutfakAdi = String(siparis.sube_adi || siparis.mutfak_adi || 'Afyon Ev Lezzetleri');
    const adres = String(siparis.teslimat_adresi_metni || siparis.adres || 'Afyonkarahisar');
    const odemeYontemi = odemeYontemiEtiketi(String(siparis.odeme_yontemi || ''));
    const toplamTutar = Number(siparis.toplam_tutar ?? siparis.tutar ?? 0) || 0;
    const kalemler = siparisKalemleriniCoz(siparis.elemanlar);

    const istenenTurler = Array.isArray(sozlesmeTurleri)
      ? new Set(sozlesmeTurleri.map((t) => String(t).trim().toLowerCase()).filter(Boolean))
      : VARSAYILAN_SIPARIS_SOZLESMELERI;
    VARSAYILAN_SIPARIS_SOZLESMELERI.forEach((t) => istenenTurler.add(t));

    const tumSozlesmeler = await phpKoleksiyonGetir<CanliSozlesmeKaydi>('sozlesmeler', 50).catch(() => []);
    const ilgiliSozlesmeler = tumSozlesmeler.filter((s) => {
      if (!aktifSozlesmeMi(s)) return false;
      const tur = String(s.tur || s.id || '').toLowerCase();
      return istenenTurler.has(tur);
    });

    const tarihMetni = new Intl.DateTimeFormat('tr-TR', {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone: 'Europe/Istanbul',
    }).format(new Date());

    // 1. Sipariş Alındı / Dijital Fiş E-postası (api.php siparis_ozeti şablonu)
    const ozetYanit = await phpPostIstegi('eposta_gonder', {
      sablon: 'siparis_ozeti',
      alici_eposta: aliciEposta,
      hedef_id: hedefId,
      telefon: aliciTelefon,
      alici_adi: aliciAdi,
      veri: {
        siparis_kodu: siparisKodu,
        durum: String(siparis.durum || 'beklemede'),
        musteri_adi: aliciAdi,
        mutfak_adi: mutfakAdi,
        adres,
        odeme_yontemi: odemeYontemi,
        tutar: toplamTutar,
        kalemler: siparis.elemanlar || [],
      },
    });

    // 2. Mesafeli Satış ve 6502 Ön Bilgilendirme Formu E-postası
    let sozlesmeBasarili = false;
    let sozlesmeOzetleri: Array<{ tur: string; baslik: string; versiyon: string; metin_hash: string }> = [];
    if (ilgiliSozlesmeler.length > 0) {
      const paket = siparisSozlesmeEpostaPaketiOlustur({
        siparisKodu,
        musteriAdi: aliciAdi,
        musteriTelefon: aliciTelefon,
        adres,
        mutfakAdi,
        odemeYontemi,
        toplamTutar,
        kalemler,
        sozlesmeler: ilgiliSozlesmeler,
        tarihMetni,
      });
      sozlesmeOzetleri = paket.sozlesmeOzetleri;

      const sozYanit = await phpPostIstegi('eposta_gonder', {
        sablon: 'genel',
        alici_eposta: aliciEposta,
        hedef_id: hedefId,
        telefon: aliciTelefon,
        alici_adi: aliciAdi,
        veri: {
          konu: paket.konu,
          baslik: paket.baslik,
          mesaj: paket.mesaj,
          icerik: paket.mesaj,
          html: paket.html,
          siparis_kodu: siparisKodu,
          musteri_adi: aliciAdi,
          mutfak_adi: mutfakAdi,
          adres,
          odeme_yontemi: odemeYontemi,
          tutar: toplamTutar,
          kalemler: siparis.elemanlar || [],
          sozlesmeler: paket.sozlesmeOzetleri,
          tarih: tarihMetni,
        },
      });
      sozlesmeBasarili = sozYanit.durum === 'basarili';
    }

    const genelBasarili = ozetYanit.durum === 'basarili' || sozlesmeBasarili;
    if (genelBasarili) {
      islenenSiparisler.set(anahtar, Date.now());
      await phpBelgeKaydet(hedefTablo, temizSiparisId, {
        sozlesme_eposta_gonderildi_mi: true,
        sozlesme_eposta_tarihi: new Date().toISOString(),
        sozlesme_ozetleri: sozlesmeOzetleri,
      });
    }

    return res.json({
      basarili: genelBasarili,
      siparis_ozeti_gonderildi: ozetYanit.durum === 'basarili',
      sozlesmeler_gonderildi: sozlesmeBasarili,
      sozlesme_sayisi: sozlesmeOzetleri.length,
    });
  } catch (hata) {
    console.warn('[Sunucu Sipariş/Sözleşme E-posta Hatası]:', hata);
    return res.status(502).json({
      basarili: false,
      mesaj: 'Sözleşme e-postası gönderilirken geçici bir hata oluştu.',
    });
  }
});

export default router;
