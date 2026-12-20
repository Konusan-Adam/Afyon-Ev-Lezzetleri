# Afyon Ev Lezzetleri — Merkezi Sistem Bildirimleri & Mesaj Ağı (Ajan Sözleşmesi)

Bu belge, **Admin/Patron**, **Ev Mutfağı**, **Gel-Al Şube** ve **Kurye** panellerini geliştiren yapay zeka ajanlarının veya geliştiricilerin merkezi bildirim ağına eksiksiz bağlanması için hazırlanmış tek gerçek kaynaktır.

---

## 0. Sunucu ve Veritabanı Kurulumu (Tek Seferlik)

1. `scripts/sistem_bildirimleri_tablolari.sql` dosyasındaki SQL komutlarını **phpMyAdmin** üzerinden çalıştırarak şu iki tabloyu oluşturun:
   - `sistem_bildirimleri`
   - `sistem_bildirim_okumalari`
2. Güncellenmiş `scripts/api.php` dosyasını `api.afyonevlezzetleri.com.tr` sunucusuna yükleyin.

---

## 1. Veri Modeli

### `sistem_bildirimleri`
| Alan | Açıklama |
|---|---|
| `id` | Benzersiz bildirim kimliği |
| `baslik` | Kısa ve net bildirim başlığı |
| `mesaj` | Bildirim gövde metni |
| `tur` | `duyuru` \| `kampanya` \| `uyari` \| `siparis` \| `toplu_ihale` \| `sistem` |
| `oncelik` | `dusuk` \| `normal` \| `yuksek` \| `acil` |
| `hedef_rol` | `tumu` \| `musteri` \| `mutfak` \| `sube` \| `kurye` \| `admin` |
| `hedef_id` | Belirli bir mutfak/şube/kurye/müşteri kimliği (tüm role yayın için `NULL` veya boş) |
| `gonderen_rol` | `admin` \| `sistem` |
| `gonderen_adi` | Varsayılan `Afyon Ev Lezzetleri` |
| `tiklama_eylemi` | `toplu_siparis` \| `siparislerim` \| `mutfak_siparisleri` \| `sube_siparisleri` \| `kurye_gorevleri` \| boş |
| `hedef_url` | Uygulama içi yönlendirme adresi (ör: `/mutfak/...`, `/yemek/...`, `/kategori/...`) |
| `aktif` | `1` (yayında) / `0` (arşivlendi) |
| `bitis_tarihi` | Opsiyonel ISO tarih; süresi dolan mesaj otomatik gizlenir |
| `olusturma_tarihi` | ISO tarih (`Y-m-d\TH:i:s\Z`) |

### `sistem_bildirim_okumalari`
| Alan | Açıklama |
|---|---|
| `id` | `<bildirim_id>__<kullanici_kimligi>` |
| `bildirim_id` | `sistem_bildirimleri.id` |
| `kullanici_kimligi` | Okuyan kullanıcı / mutfak / şube / kurye kimliği |
| `rol` | Okuyan tarafın rolü |
| `okunma_tarihi` | ISO tarih |

---

## 2. Güvenlik Kuralları (`scripts/api.php`)

- `sistem_bildirimleri` tablosuna **yazma, güncelleme ve silme** işlemleri yalnızca geçerli `X-Api-Key` başlığına sahip sunucu/admin/panel isteklerine açıktır.
- Müşteri tarayıcısından (`!yetkiliSunucuMu`) yapılan okumalarda PHP API katmanı yalnızca `hedef_rol IN ('tumu', 'musteri')` ve `aktif = 1` olan, süresi dolmamış bildirimleri döndürür; `mutfak`, `sube`, `kurye` ve `admin` iç mesajları müşteriye sızdırılmaz.
- Otomatik sipariş durum değişiklikleri, kurye atamaları ve yeni toplu ihale talepleri `scripts/api.php` içindeki `sistemBildirimiOlusturVeFcmAt()` yardımcısı tarafından otomatik yayınlanır ve alıcıların kayıtlı `fcm_token` adreslerine push gönderilir.

---

## 3. Admin / Patron Panel Ajanı İçin Komut

Admin paneline **Merkezi Bildirim & Duyuru Yayın Merkezi** eklemek için ajanınıza şunu iletin:

> `api.afyonevlezzetleri.com.tr/api.php` üzerinde `sistem_bildirimleri` ve `sistem_bildirim_okumalari` tabloları ile `islem: "sistem_bildirimi_yayinla"` uç noktası hazırlandı. Admin paneline "Sistem Bildirimleri & Duyurular" modülü ekle:
> 1. Form alanları: `baslik`, `mesaj`, `tur` (`duyuru` | `kampanya` | `uyari` | `toplu_ihale` | `sistem`), `oncelik` (`normal` | `yuksek` | `acil`), `hedef_rol` (`tumu` | `musteri` | `mutfak` | `sube` | `kurye`), opsiyonel `hedef_id` (tek bir mutfak/şube/kurye seçilirse), `tiklama_eylemi`, `hedef_url`, `bitis_tarihi` ve `fcm_gonder` (varsayılan `true`).
> 2. Gönderimde `X-Api-Key` ile `POST https://api.afyonevlezzetleri.com.tr/api.php` adresine `{ "islem": "sistem_bildirimi_yayinla", "veri": { ... } }` isteği at; yanıt içindeki `fcm_gonderilen` ve `fcm_basarili` sayılarını göster.
> 3. Mevcut bildirimleri listeleyip tek tıkla pasifleştirme (`aktif: 0`) veya silme imkanı sun.

---

## 4. Ev Mutfağı Panel Ajanı İçin Komut

> `api.afyonevlezzetleri.com.tr/api.php` üzerindeki merkezi `sistem_bildirimleri` ağına bağlan. Mutfak panelinin üst barına okunmamış sayaçlı bir Bildirim Zili ve çekmece/modal ekle:
> 1. `X-Api-Key` ile `sistem_bildirimleri` tablosunu 15 saniyede bir ve `afyon_fcm_bildirim` olayı geldiğinde sorgula; `aktif == 1`, süresi geçmemiş ve `(hedef_rol === 'tumu' || hedef_rol === 'mutfak')` olup `hedef_id` boşsa veya mutfağın kendi `id`/`kimlik` değerine eşitse göster.
> 2. Okundu takibi için `sistem_bildirim_okumalari` tablosuna `id: "${bildirimId}__${mutfakId}"` kaydı yaz.
> 3. `tiklama_eylemi === 'toplu_ihale' || tiklama_eylemi === 'toplu_siparis'` ise Toplu İhale ekranına, `mutfak_siparisleri` / `siparislerim` ise Siparişler sekmesine yönlendir; yeni yüksek/acil bildirimlerde kısa uyarı sesi çal.

---

## 5. Gel-Al Şube Panel Ajanı İçin Komut

> `api.afyonevlezzetleri.com.tr/api.php` üzerindeki merkezi `sistem_bildirimleri` ağına bağlan. Şube panelinin üst barına okunmamış sayaçlı Bildirim Zili ve mesaj kutusu ekle:
> 1. `X-Api-Key` ile `sistem_bildirimleri` tablosunu sorgula; `aktif == 1`, süresi geçmemiş ve `(hedef_rol === 'tumu' || hedef_rol === 'sube')` olup `hedef_id` boşsa veya şubenin kendi `id`/`kimlik` değerine eşitse listele.
> 2. Okundu işaretlenenleri `sistem_bildirim_okumalari` tablosuna `id: "${bildirimId}__${subeId}"`, `rol: "sube"` olarak kaydet.
> 3. `tiklama_eylemi === 'sube_siparisleri'` veya `siparislerim` olduğunda şube sipariş listesine odaklan.

---

## 6. Kurye Panel Ajanı İçin Komut

> `api.afyonevlezzetleri.com.tr/api.php` üzerindeki merkezi `sistem_bildirimleri` ağına bağlan. Kurye uygulamasının üst kısmına okunmamış sayaçlı Bildirim Zili ve açılır liste ekle:
> 1. `X-Api-Key` ile `sistem_bildirimleri` tablosunu dinle; `aktif == 1`, süresi geçmemiş ve `(hedef_rol === 'tumu' || hedef_rol === 'kurye')` olup `hedef_id` boşsa veya kuryenin kendi `kullanici_id`/`kurye_id` değerine eşitse göster.
> 2. Okunan bildirimleri `sistem_bildirim_okumalari` tablosuna `id: "${bildirimId}__${kuryeId}"`, `rol: "kurye"` ile yaz.
> 3. `tiklama_eylemi === 'kurye_gorevleri'` veya `siparislerim` ise aktif teslimat/görev sekmesini aç.
