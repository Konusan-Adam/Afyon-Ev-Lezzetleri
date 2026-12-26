import crypto from 'crypto';

export interface CanliSozlesmeKaydi {
  id?: string;
  tur?: string;
  baslik?: string;
  versiyon?: string;
  icerik?: string;
  aktifMi?: boolean;
  aktif_mi?: boolean | number | string;
}

export interface SiparisKalemOzeti {
  ad: string;
  adet: number;
  birimFiyat: number;
  toplamFiyat: number;
}

export interface SozlesmeOzetBilgisi {
  tur: string;
  baslik: string;
  versiyon: string;
  metin_hash: string;
}

function htmlKacis(metin: unknown): string {
  return String(metin ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sha256Ozet(metin: string): string {
  return crypto.createHash('sha256').update(metin, 'utf8').digest('hex');
}

export function siparisKalemleriniCoz(elemanlar: unknown): SiparisKalemOzeti[] {
  if (!Array.isArray(elemanlar)) return [];
  return elemanlar
    .map((kalem) => {
      const k = (kalem || {}) as Record<string, unknown>;
      const adet = Math.max(1, Number(k.adet ?? k.miktar ?? 1) || 1);
      const birimFiyat = Number(k.birim_fiyat ?? k.fiyat ?? k.birimFiyat ?? 0) || 0;
      const toplamFiyat =
        Number(k.toplam_fiyat ?? k.toplam ?? birimFiyat * adet) || birimFiyat * adet;
      const ad = String(k.yemek_baslik || k.baslik || k.ad || k.urun_adi || 'Ürün');
      return { ad, adet, birimFiyat, toplamFiyat };
    })
    .filter((k) => Boolean(k.ad));
}

export function aktifSozlesmeMi(soz: CanliSozlesmeKaydi): boolean {
  if (soz.aktifMi === false) return false;
  const hamAktif = soz.aktif_mi;
  if (hamAktif === false || hamAktif === 0 || hamAktif === '0' || hamAktif === 'false') {
    return false;
  }
  return Boolean(soz.icerik && String(soz.icerik).trim().length > 0);
}

function metinYerTutuculariDoldur(
  icerik: string,
  bilgi: Record<string, string>
): string {
  return icerik
    .replace(/\{\{\s*siparis_kodu\s*\}\}/gi, bilgi.siparisKodu)
    .replace(/\{\{\s*musteri_adi\s*\}\}/gi, bilgi.musteriAdi)
    .replace(/\{\{\s*musteri_telefon\s*\}\}/gi, bilgi.musteriTelefon)
    .replace(/\{\{\s*adres\s*\}\}/gi, bilgi.adres)
    .replace(/\{\{\s*mutfak_adi\s*\}\}/gi, bilgi.mutfakAdi)
    .replace(/\{\{\s*toplam_tutar\s*\}\}/gi, bilgi.toplamTutarMetin)
    .replace(/\{\{\s*odeme_yontemi\s*\}\}/gi, bilgi.odemeYontemi)
    .replace(/\{\{\s*tarih\s*\}\}/gi, bilgi.tarih);
}

export function siparisSozlesmeEpostaPaketiOlustur(girdi: {
  siparisKodu: string;
  musteriAdi: string;
  musteriTelefon: string;
  adres: string;
  mutfakAdi: string;
  odemeYontemi: string;
  toplamTutar: number;
  kalemler: SiparisKalemOzeti[];
  sozlesmeler: CanliSozlesmeKaydi[];
  tarihMetni: string;
}): {
  konu: string;
  baslik: string;
  mesaj: string;
  html: string;
  sozlesmeOzetleri: SozlesmeOzetBilgisi[];
} {
  const toplamTutarMetin = `${girdi.toplamTutar.toFixed(2)} ₺`;
  const doldurma = {
    siparisKodu: girdi.siparisKodu,
    musteriAdi: girdi.musteriAdi,
    musteriTelefon: girdi.musteriTelefon,
    adres: girdi.adres,
    mutfakAdi: girdi.mutfakAdi,
    toplamTutarMetin,
    odemeYontemi: girdi.odemeYontemi,
    tarih: girdi.tarihMetni,
  };

  const kalemSatirlariHtml = girdi.kalemler
    .map(
      (k) =>
        `<tr><td style="padding:6px 8px;border-bottom:1px solid #eadff0;">${htmlKacis(k.ad)}</td>` +
        `<td style="padding:6px 8px;border-bottom:1px solid #eadff0;text-align:center;">${k.adet}</td>` +
        `<td style="padding:6px 8px;border-bottom:1px solid #eadff0;text-align:right;">${k.toplamFiyat.toFixed(2)} ₺</td></tr>`
    )
    .join('');

  const sozlesmeOzetleri: SozlesmeOzetBilgisi[] = [];
  const sozlesmeBloklariHtml = girdi.sozlesmeler
    .map((soz) => {
      const tur = String(soz.tur || soz.id || 'sozlesme');
      const baslik = String(
        soz.baslik ||
          (tur === 'on_bilgilendirme'
            ? '6502 Sayılı Kanun Ön Bilgilendirme Formu'
            : tur === 'mesafeli_satis'
              ? 'Mesafeli Satış Sözleşmesi'
              : 'Sipariş Sözleşmesi')
      );
      const versiyon = String(soz.versiyon || '1.0.0');
      const doldurulmusMetin = metinYerTutuculariDoldur(String(soz.icerik || '').trim(), doldurma);
      const hash = sha256Ozet(doldurulmusMetin);

      sozlesmeOzetleri.push({ tur, baslik, versiyon, metin_hash: hash });

      const guvenliMetinHtml = htmlKacis(doldurulmusMetin).replace(/\n/g, '<br />');
      return (
        `<section style="margin-top:18px;padding:14px;border:1px solid #d9c6e2;border-radius:10px;background:#faf7fc;">` +
        `<h3 style="margin:0 0 6px;color:#3b1448;font-size:15px;">${htmlKacis(baslik)} (v${htmlKacis(versiyon)})</h3>` +
        `<p style="margin:0 0 10px;font-size:11px;color:#6c4f78;">SHA-256 Özet: <code>${htmlKacis(hash)}</code></p>` +
        `<div style="font-size:12px;line-height:1.55;color:#2b1833;">${guvenliMetinHtml}</div>` +
        `</section>`
      );
    })
    .join('');

  const sozlesmeListeMetni = sozlesmeOzetleri
    .map((s) => `- ${s.baslik} (v${s.versiyon}) [SHA-256: ${s.metin_hash.slice(0, 12)}...]`)
    .join('\n');

  const konu = `Sipariş Sözleşmeleri ve Ön Bilgilendirme Formu (#${girdi.siparisKodu})`;
  const baslik = `#${girdi.siparisKodu} — Sipariş Sözleşmeleri ve Ön Bilgilendirme`;
  const mesaj =
    `Sayın ${girdi.musteriAdi},\n\n` +
    `${girdi.tarihMetni} tarihinde ${girdi.mutfakAdi} üzerinden oluşturduğunuz #${girdi.siparisKodu} kodlu ` +
    `(${toplamTutarMetin}) siparişinize ait onayladığınız sözleşme kopyaları aşağıdadır:\n\n` +
    `${sozlesmeListeMetni}\n\n` +
    `Afiyet olsun!\nAfyon Ev Lezzetleri`;

  const html =
    `<div style="font-family:Arial,sans-serif;max-width:680px;margin:0 auto;color:#2b1833;">` +
    `<h2 style="margin:0 0 8px;color:#3b1448;">${htmlKacis(baslik)}</h2>` +
    `<p style="margin:0 0 14px;font-size:13px;line-height:1.5;">Sayın <strong>${htmlKacis(girdi.musteriAdi)}</strong>, ` +
    `<strong>${htmlKacis(girdi.tarihMetni)}</strong> tarihinde oluşturduğunuz siparişinize ait ön bilgilendirme ve mesafeli satış sözleşmesi kopyaları aşağıda sunulmuştur.</p>` +
    `<div style="padding:12px;border-radius:10px;background:#f4edf8;border:1px solid #d9c6e2;font-size:12px;line-height:1.6;">` +
    `<div><strong>Sipariş Kodu:</strong> #${htmlKacis(girdi.siparisKodu)}</div>` +
    `<div><strong>Satıcı / Birim:</strong> ${htmlKacis(girdi.mutfakAdi)}</div>` +
    `<div><strong>Teslimat / Şube:</strong> ${htmlKacis(girdi.adres)}</div>` +
    `<div><strong>Ödeme Yöntemi:</strong> ${htmlKacis(girdi.odemeYontemi)}</div>` +
    `<div><strong>Toplam Tutar:</strong> ${htmlKacis(toplamTutarMetin)}</div>` +
    `</div>` +
    (kalemSatirlariHtml
      ? `<table style="width:100%;border-collapse:collapse;margin-top:14px;font-size:12px;">` +
        `<thead><tr style="background:#3b1448;color:#fff;">` +
        `<th style="padding:6px 8px;text-align:left;">Ürün</th>` +
        `<th style="padding:6px 8px;text-align:center;">Adet</th>` +
        `<th style="padding:6px 8px;text-align:right;">Tutar</th></tr></thead>` +
        `<tbody>${kalemSatirlariHtml}</tbody></table>`
      : '') +
    sozlesmeBloklariHtml +
    `<p style="margin-top:18px;font-size:11px;color:#6c4f78;">Bu e-posta 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği uyarınca zorunlu işlem bilgilendirmesi olarak gönderilmiştir.</p>` +
    `</div>`;

  return { konu, baslik, mesaj, html, sozlesmeOzetleri };
}
