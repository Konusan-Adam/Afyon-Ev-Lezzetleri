# Afyon Ev Lezzetleri — Toplu Sipariş & Parçalı Kota Modülü Ajan Sözleşmesi

Müşteri vitrini tarafında **`toplu_siparis_talepleri`**, **`toplu_siparis_paylari`** ve canlı Admin yapılandırması (**`genel_ayarlar` -> `toplu_siparis_ayarlari`**) ile **`api.php` (`toplu_siparis_pay_al`)** atomik pay kilidi hazırlandı.
Mutfak ve Admin/Patron panellerindeki AI ajanlarına aşağıdaki iki komutu birebir verebilirsin.

---

## 0. Sunucu / Veritabanı Ön Hazırlık (Tek Seferlik)
1. MariaDB / phpMyAdmin üzerinde `scripts/toplu_siparis_tablolari.sql` dosyasını çalıştırarak `toplu_siparis_talepleri` ve `toplu_siparis_paylari` tablolarını oluştur.
2. Güncel `scripts/api.php` dosyasını sunucuya `api.php` olarak yükle (`toplu_siparis_pay_al` işlemi `genel_ayarlar/toplu_siparis_ayarlari` kaydından komisyon ve min/maks pay sınırlarını otomatik okur).

---

## 1. MUTFAK PANELİ AJANI İÇİN HAZIR KOMUT

> **Aşağıdaki metni kopyalayıp Mutfak Paneli AI ajanına ver:**

```text
Afyon Ev Lezzetleri Mutfak Paneli için "Toplu Sipariş İhaleleri" modülünü kur.
Mevcut normal sipariş akışına kesinlikle dokunma; ayrı dosya ve modül olarak yaz (%100 Türkçe isimlendirme).

Veritabanı & API Sözleşmesi (api.php ile birebir uyumlu):
1. Canlı Kuralları Okuma (Opsiyonel Bilgi Amaçlı):
   - `belge_getir` ile `genel_ayarlar` tablosundan `belge_id: "toplu_siparis_ayarlari"` kaydını okuyarak `mutfakBasinaMinPayOrani`, `mutfakBasinaMaksPayOrani` ve `komisyonOrani` değerlerini arayüzde mutfağa göster (yoksa varsayılan %10 min, %100 maks, %15 komisyon kabul et).
2. Açık İhaleleri Çekme:
   - `koleksiyon_getir` ile `toplu_siparis_talepleri` tablosundan (sunucu yetki anahtarı `X-Api-Key` ile) `durum` değeri `acik` veya `kismi_alindi` olan ve `kalan_miktar > 0` kayıtları getir.
   - Mutfak arayüzünde müşteri mahremiyetini koru: `musteri_telefon` ve tam `teslimat_adres` alanlarını GÖSTERME; sadece `talep_kodu`, `urun_adi`, `kategori`, `olcu_birimi` (`adet` | `kg` | `porsiyon`), `standart_aciklama`, `min_gramaj`, `toplam_miktar`, `kalan_miktar`, `birim_fiyat`, `teslim_tarihi`, `teslim_saati` ve `teslimat_mahalle` göster.
3. Evrak Kilidi Kontrolü:
   - Sadece `hijyen_onayli_mi`, `esnaf_muafiyet_onayli_mi` ve `gida_kayit_onayli_mi` alanlarının tamamı onaylı mutfaklar pay alabilsin; evrakı eksik mutfağa salt okunur uyarı göster.
4. Atomik Pay Üstlenme (Çakışmasız Kota Kilidi):
   - Mutfak `alinan_miktar` (min/maks oranına ve `kalan_miktar` sınırına uygun) seçip "Standart gramaj (`min_gramaj`) ve tek tip ambalaj şartını kabul ediyorum" onay kutusunu işaretlediğinde `api.php` üzerindeki `islem: "toplu_siparis_pay_al"` ucuna (yetkili `X-Api-Key` proxy üzerinden) şu payload ile POST at:
     {
       "islem": "toplu_siparis_pay_al",
       "koleksiyon": "toplu_siparis_paylari",
       "talep_id": "<talep_id>",
       "mutfak_id": "<mutfak_id>",
       "mutfak_adi": "<mutfak_adi>",
       "alinan_miktar": <int>,
       "standart_onaylandi_mi": true
     }
   - Sunucu min/maks pay sınırını ve komisyon hesabını (`toplam_hakedis`, `komisyon_orani`, `komisyon_tutari`, `net_hakedis`) atomik olarak kaydeder.
5. Üstlendiğim Toplu İşler Sekmesi:
   - `toplu_siparis_paylari` tablosundan `mutfak_id = <mutfak_id>` sorgula.
   - Durum akışı: `ustlenildi` (kota dolmayı bekliyor) -> `hazirlaniyor` (hedef %100 doldu, üretim kesinleşti) -> `teslime_hazir` (kurye/şube teslimine hazır) -> `teslim_edildi`.
   - Mutfak kendi payını hazırlayınca `belge_kaydet` ile kendi `toplu_siparis_paylari` kaydının durumunu `teslime_hazir` yapabilsin; brüt kazancını (`toplam_hakedis`), kesintiyi (`komisyon_tutari`) ve net kazancını (`net_hakedis`) görsün.
```

---

## 2. ADMİN / PATRON PANELİ AJANI İÇİN HAZIR KOMUT

> **Aşağıdaki metni kopyalayıp Admin / Patron Paneli AI ajanına ver:**

```text
Afyon Ev Lezzetleri Admin/Patron Paneli için "Toplu Sipariş Yönetimi & Noktasına Kadar Ayarlar" modülünü kur.
Mevcut sepet/sipariş akışına dokunma; ayrı dosya ve modül olarak yaz (%100 Türkçe isimlendirme).

Müşteri vitrini ve `api.php`, ayarları doğrudan `genel_ayarlar` koleksiyonundaki `toplu_siparis_ayarlari` belgesinden CANLI okur (`useCanliTopluSiparisAyarlari`). Patron bu ekrandan yaptığı her değişikliği anında müşteri vitrinine ve mutfak pay kilidine yansıtır.

1. Bölüm: "Toplu Sipariş Ayarları" Ekranı (`genel_ayarlar` -> `belge_id: "toplu_siparis_ayarlari"`):
   - Açılışta `belge_getir` ile oku; kayıt yoksa aşağıdaki varsayılanlarla doldur ve `belge_kaydet` (`X-Api-Key` ile) üzerinden kaydet:
   - Genel Anahtar & Vitrin Metinleri:
     * `aktif_mi` (boolean): Modülü tüm vitrinde (masaüstü kart, mobil buton, tablet alt menü, footer) aç/kapat.
     * `kartBaslik`, `kartAltBaslik`, `kartAciklama`, `kartButonMetni`, `kartRozetMetni`
     * `modalBaslik`, `modalAltBaslik`, `onayKutusuMetni`
   - Operasyon, Süre & Finans Kuralları:
     * `enAzGunOnceden` (number): Müşteri en erken kaç gün sonrasına talep açabilir (örn: 1).
     * `ihaleZamanAsimiSaat` (number): Kapanmayan ihale uyarısı kaç saat sonra düşsün (örn: 6).
     * `komisyonOrani` (number, %): Toplu sipariş mutfak paylarından kesilecek platform komisyonu (örn: 15).
     * `teslimatToplamaUcreti` (number, ₺): Toplama & teslimat bedeli (0 ise ücretsiz).
     * `mutfakBasinaMinPayOrani` (number, %): Tek mutfağın alabileceği minimum pay yüzdesi (örn: 10).
     * `mutfakBasinaMaksPayOrani` (number, %): Tek mutfağın alabileceği maksimum pay yüzdesi (örn: 100 — düşürülürse tek mutfak tüm işi tek başına kapatamaz).
     * `vitrindenYemekSecimiAktif` (boolean): Aşçıların vitrin yemeklerinin de toplu listede çıkıp çıkmayacağı.
     * `teslimSaatleri` (string[]): Seçilebilir teslimat saat pencereleri listesi (ekle/çıkar/düzenle).
   - 3 Sabit Birim Kuralı (`olcuKurallari.adet`, `olcuKurallari.kg`, `olcuKurallari.porsiyon`):
     * Her biri için ayrı düzenleme: `birimEtiketi`, `standartAciklama`, `minGramaj`, `enAzMiktar`, `artisAdimi`, `hizliMiktarlar` (sayı dizisi), `tahminiBirimFiyat`.
   - Hazır Toplu Ürün Kataloğu (`hazirUrunler` dizisi CRUD — yeni ürün ekle, fiyat/gramaj/min miktar güncelle, aktif/pasif yap, sil):
     * `{ id, urunAdi, kategori, birim: 'adet'|'kg'|'porsiyon', standartAciklama, minGramaj, varsayilanBirimFiyat, enAzMiktar, aktif_mi }`.

2. Bölüm: Canlı Talep & Parçalı Kota Yönetim Ekranı:
   - `toplu_siparis_talepleri` ve `toplu_siparis_paylari` tablolarını yetkili `X-Api-Key` ile çek.
   - Her talep için ilerleme çubuğu göster: `ustlenilen_miktar / toplam_miktar` (% doluluk), kilitli ölçü birimi (`olcu_birimi`, `min_gramaj`, `standart_aciklama`), kalan miktar (`kalan_miktar`), ara toplam / teslimat ücreti / toplam tutar, komisyon oranı, teslim zamanı ve müşterinin telefon/adres bilgisi.
   - Altında o talepten pay alan mutfakları (`toplu_siparis_paylari` içinde `talep_id` eşleşenler) listele: Mutfak Adı, Aldığı Miktar, Brüt Hakediş, Komisyon Tutarı, Net Hakediş, Durum (`ustlenildi` / `hazirlaniyor` / `teslime_hazir` / `teslim_edildi`).
   - Patron Kontrol & Müdahale Aksiyonları:
     * Kalan miktarı manuel bir şubeye/mutfağa `toplu_siparis_pay_al` ile tek tıkla ata.
     * Patron `toplu_siparis_talepleri` belgesinin HER alanını (`durum`, `birim_fiyat`, `toplam_tutar`, `teslim_tarihi`, `teslim_saati`, `komisyon_orani`, `notlar`) doğrudan düzenleyebilsin.
     * Bildirim bağlantısı: `patron_bildirimleri` içinden gelen `talep_kodu` veya `ilgiliKimlik` tıklandığında doğrudan Toplu Sipariş Yönetimi sekmesine açılsın.
     * Tüm paylar `teslime_hazir` olduğunda kurye ataması yapılarak tek noktadan müşteriye teslim edilsin; teslim sonrası talebin durumu `teslim_edildi` olarak kapansın.
```
