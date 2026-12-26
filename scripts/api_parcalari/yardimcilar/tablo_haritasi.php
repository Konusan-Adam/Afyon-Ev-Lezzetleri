<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

$API_GIZLI_ANAHTARI = getenv('PHP_API_GIZLI_ANAHTARI') ?: '5v2rJMA9-afyonevlezzetleri-5v2rJMA9';
$AKTARIM_ANAHTARI = getenv('PHP_API_AKTARIM_ANAHTARI') ?: 'afyonevlezzetleri-5v2rJMA9';
$KATI_GUVENLIK_MODU = true;

$TABLO_SUTUNLARI = [
    'kategoriler' => ['ad', 'slug', 'ikon', 'aciklama', 'sira'],
    'alt_kategoriler' => ['ust_kategori_id', 'ad', 'sira'],
    'mutfaklar' => ['ad', 'mutfak_adi', 'aciklama', 'adres', 'ilce', 'mahalle', 'min_siparis_tutari', 'teslimat_ucreti', 'puan', 'degerlendirme_sayisi', 'gorsel_url', 'onayli_mi', 'onay_durumu', 'acik_mi', 'askida_mi', 'tip'],
    'yemekler' => ['mutfak_id', 'baslik', 'aciklama', 'fiyat', 'birim', 'gunluk_stok', 'kalan_stok', 'sinirsiz_stok', 'kategori', 'alt_kategori', 'gorsel_url', 'populer', 'puan', 'stokta_var_mi', 'tukendi_mi', 'onayli_mi'],
    'coklu_menuler' => ['mutfak_id', 'mutfak_adi', 'baslik', 'aciklama', 'fiyat_tipi', 'fiyat', 'stokta_var_mi', 'tukendi_mi', 'onayli_mi'],
    'siparisler' => ['siparis_kodu', 'musteri_id', 'mutfak_id', 'kurye_id', 'durum', 'toplam_tutar', 'odeme_yontemi', 'odeme_durumu', 'teslimat_tipi', 'olusturma_tarihi'],
    'sube_siparisleri' => ['siparis_kodu', 'sube_id', 'sube_adi', 'musteri_id', 'musteri_adi', 'musteri_telefon', 'durum', 'toplam_tutar', 'odeme_yontemi', 'odeme_durumu', 'pin_kodu', 'olusturma_tarihi'],
    'kacirilan_siparisler' => ['musteri_id', 'mutfak_id', 'sebep', 'olusturma_tarihi'],
    'gel_al_subeleri' => ['ad', 'adres', 'ilce', 'mahalle', 'telefon', 'acik_mi'],
    'sube_stoklari' => ['sube_id', 'yemek_id', 'ad', 'fiyat', 'stok_adedi', 'satilan_adet', 'kategori', 'hazir_mi', 'tedarikci_id'],
    'kullanicilar' => ['ad_soyad', 'telefon', 'eposta', 'rol', 'isletme_adi', 'sube_id', 'onayli_mi'],
    'sepet_elemanlari' => ['musteri_id', 'yemek_id', 'mutfak_id', 'adet', 'birim_fiyat'],
    'ortak_sepetler' => ['sepet_kodu', 'olusturan_musteri_kimligi', 'durum'],
    'ortak_sepet_elemanlari' => ['ortak_sepet_kimligi', 'yemek_kimligi', 'adet', 'fiyat'],
    'ortak_sepet_katilimcilari' => ['ortak_sepet_kimligi', 'katilimci_adi'],
    'musteri_adresleri' => ['musteri_kimligi', 'baslik', 'mahalle', 'ilce', 'telefon', 'varsayilan_mi'],
    'misafir_kullanicilar' => [],
    'musteri_favorileri' => ['musteri_id', 'hedef_id'],
    'degerlendirmeler' => ['siparis_id', 'mutfak_id', 'puan', 'yorum', 'onayli_mi'],
    'kupon_kullanimlari' => ['musteri_id', 'kupon_kodu'],
    'tedarikci_hakedisleri' => ['sube_id', 'tedarikci_id', 'urun_id', 'toplam_hakedis', 'durum', 'tarih'],
    'hakedis_talepleri' => ['mutfak_id', 'tutar', 'durum'],
    'hakedis_hareketleri' => ['mutfak_id', 'tutar'],
    'faturalar' => ['siparis_id'],
    'paytr_oturumlari' => ['siparis_id', 'durum'],
    'hukuki_onay_loglari' => ['kullanici_id'],
    'canli_trafik' => ['oturumId', 'kaynak'],
    'genel_ayarlar' => [],
    'sistem_ayarlari' => [],
    'reklam_ayarlari' => [],
    'sozlesmeler' => ['konum', 'icerik'],
    'yonetim_guvenlik_kasasi' => ['telefon'],
    'komisyon_ayarlari' => ['tip', 'hedefId', 'oran', 'aktif_mi'],
    'mutfak_afisleri' => ['mutfak_id', 'mutfak_adi', 'baslik', 'aktif_mi', 'onayli_mi'],
    'kampanyalar' => ['baslik', 'aktif_mi'],
    'patron_bildirimleri' => ['tur'],
    'tamamlanan_siparisler' => ['siparis_kodu', 'musteri_id', 'mutfak_id', 'kurye_id', 'durum', 'toplam_tutar', 'odeme_yontemi', 'odeme_durumu', 'teslimat_tipi', 'olusturma_tarihi'],
    'kurye_konumlari' => ['siparis_id', 'kurye_id', 'enlem', 'boylam'],
    'sistem_uyari_bandi' => ['aktif_mi', 'metin'],
    'toplu_siparis_talepleri' => ['talep_kodu', 'musteri_id', 'musteri_adi', 'musteri_telefon', 'urun_id', 'urun_adi', 'kategori', 'olcu_birimi', 'standart_aciklama', 'min_gramaj', 'toplam_miktar', 'kalan_miktar', 'ustlenilen_miktar', 'alinan_miktar', 'birim_fiyat', 'toplam_tutar', 'teslim_tarihi', 'teslim_saati', 'teslimat_mahalle', 'durum', 'odeme_durumu', 'olusturma_tarihi'],
    'toplu_siparis_paylari' => ['talep_id', 'talep_kodu', 'mutfak_id', 'mutfak_adi', 'alinan_miktar', 'birim_fiyat', 'toplam_hakedis', 'olcu_birimi', 'standart_onaylandi_mi', 'durum', 'olusturma_tarihi'],
    'sistem_bildirimleri' => ['baslik', 'mesaj', 'tur', 'oncelik', 'hedef_rol', 'hedef_id', 'gonderen_rol', 'gonderen_adi', 'tiklama_eylemi', 'hedef_url', 'fcm_gonderildi_mi', 'aktif_mi', 'bitis_tarihi', 'olusturma_tarihi'],
    'sistem_bildirim_okumalari' => ['bildirim_id', 'kullanici_id', 'okunma_tarihi'],
    'urun_seo_kayitlari' => ['urun_id', 'mutfak_id', 'slug', 'seo_baslik', 'seo_aciklama', 'og_baslik', 'og_aciklama', 'og_gorsel', 'kanonik_url', 'anahtar_kelimeler', 'sss_json', 'aktif_mi', 'otomatik_durum', 'kilitli_mi', 'puan', 'son_bot_bildirim_tarihi'],
    'kuryeler' => ['ad_soyad', 'telefon', 'arac_tipi', 'plaka', 'ilce', 'onayli_mi', 'aktif_mi', 'musait_mi'],
    'kurye_ayarlari' => []
];

$HASSAS_KOLEKSIYONLAR = [
    'yonetim_guvenlik_kasasi', 'sistem_ayarlari', 'komisyon_ayarlari',
    'tedarikci_hakedisleri', 'hakedis_talepleri', 'hakedis_hareketleri',
    'faturalar', 'paytr_oturumlari', 'hukuki_onay_loglari'
];

$MUSTERI_YAZABILIR_KOLEKSIYONLAR = [
    'canli_trafik', 'sepet_elemanlari', 'ortak_sepetler', 'ortak_sepet_elemanlari',
    'ortak_sepet_katilimcilari', 'kacirilan_siparisler', 'siparisler', 'sube_siparisleri',
    'musteri_adresleri', 'misafir_kullanicilar', 'musteri_favorileri', 'degerlendirmeler',
    'patron_bildirimleri', 'kupon_kullanimlari', 'toplu_siparis_talepleri', 'sistem_bildirim_okumalari'
];
