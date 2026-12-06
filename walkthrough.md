# Security Summary

Afyon Ev Lezzetleri vitrin ve arka uç altyapısında gerçekleştirilen kapsamlı güvenlik, gizlilik ve veri koruma denetimi kapsamında aşağıdaki iyileştirmeler tamamlanmıştır:

1. **Kimlik Doğrulama ve Parola Güvenliği:**
   - Düz metin (plaintext) parola saklama ve doğrulama riski tamamen giderildi.
   - Node.js yerleşik `crypto.scryptSync` ve `crypto.timingSafeEqual` kullanılarak 16-bayt tuzlu (salt) ve 64-bayt türetilmiş anahtarlı güvenli parola özetleme mimarisi kuruldu (`POST /api/kullanici/sifre-ozetle` ve `POST /api/kullanici/sifre-dogrula`).
   - Müşteri profil ve oturum durumlarında (`KullaniciHafizasi`) `sifre`, `sifre_ozeti` ve `parola` gibi hassas kimlik alanları bellekten arındırıldı.

2. **Veritabanı Dinleme ve Misafir İzolasyonu (Scoped Firestore Queries):**
   - Tüm siparişleri ve sepetleri küresel olarak dinleyen (`collection(db, 'siparisler')`, `collection(db, 'sepet_elemanlari')`) listeners kaldırıldı.
   - `musteri_id` veya `misafir_cihaz_id` bazlı `where(...)` ve `limit(...)` filtreli sorgulama mimarisine geçilerek kullanıcıların ve misafirlerin siparişlerinin birbirine karışması engellendi.

3. **Ödeme Güvenliği ve Sepet Doğrulama:**
   - PayTR token oluşturma aşamasında istemciden gelen sepet tutarı yerine doğrudan veritabanındaki güncel yemek, şube ve çoklu menü fiyatları ile kupon indirimleri sunucu tarafında (`sunucuSepetVeFiyatDogrula`) hesaplandı. Tutar manipülasyonu engellendi.
   - Canlı PayTR anahtarları tanımlı olduğunda demo tamamlama endpoint'i (`/api/paytr/demo-sonuc`) kapatıldı (`403`).
   - `POST /api/paytr/iade` ve iptal akışlarında admin kimlik doğrulaması (`adminBearerYetkiliMi`) ve sipariş sahiplik doğrulaması zorunlu kılındı.
   - Tek kullanımlık indirim kuponları telefon bazlı olarak `kupon_kullanimlari` koleksiyonuna kaydedilerek mükerrer kullanım engellendi.

4. **Dosya Yükleme ve Güvenlik Zırhı:**
   - Görsel yükleme servisinde (`/api/gorsel-yukle`) klasör beyaz listesi, dosya boyutu sınırı (5MB), regex isim kontrolü ve JPEG/PNG/WebP/GIF sihirli bayt (magic bytes) doğrulaması uygulandı.
   - Dizin gezintisi (path traversal) önlendi; `X-Content-Type-Options: nosniff` başlığı eklendi.
   - `rejectUnauthorized: false` TLS açığı kaldırıldı.

5. **Arayüz ve Tarayıcı Uyumluluğu:**
   - Kod tabanındaki tüm `window.alert()` çağrıları inline form uyarıları ve vitrin toast bildirimleri ile değiştirildi.
   - Çoklu menü aramaları ve canlı kurye harita takibi gerçek koordinatlarla güvenli hale getirildi.
   - Google Gemini API modeli en güncel `gemini-4-hydrogen` sürümüne yükseltildi.

6. **Firestore Güvenlik Kuralları:**
   - `firestore.rules` güncellenerek admin rol kilitleri (`aras031@gmail.com`), pozitif tutar kontrolleri, kupon kullanım kısıtlamaları ve silinemez kayıt zırhı etkinleştirildi. Kurallar ESLint ile denetlenip canlı veritabanına dağıtıldı.

---

## PoC Verification

Yapılan güvenlik sertleştirmeleri aşağıdaki test adımlarıyla doğrulanmıştır:

### Test 1: Güvenli Parola Özetleme ve Zamanlama Korumalı Doğrulama
- **İşlem:** `/api/kullanici/sifre-ozetle` ile parola özetlenip `/api/kullanici/sifre-dogrula` ile kontrol edildi.
- **Beklenen Sonuç:** Doğru parola girildiğinde `{ dogruMu: true }`, hatalı parolada `{ dogruMu: false }` dönmeli; yanıt süresi zamanlama saldırılarına karşı sabitlenmelidir.
- **Sonuç:** Başarılı. Parola özet formatı `scrypt:v1:<salt>:<hash>` standardına dönüştürüldü.

### Test 2: Fiyat Manipülasyonu Koruması (PayTR Token İsteği)
- **İşlem:** İstemciden manipüle edilmiş düşük tutarla `/api/paytr/token` çağrısı yapıldı.
- **Beklenen Sonuç:** Sunucunun sepet kalemlerini veritabanı fiyatları üzerinden doğrulaması ve manipüle edilmiş istekleri reddetmesi (`400`).
- **Sonuç:** Başarılı. Sunucu doğrulaması tutarsızlığı yakalayarak isteği reddetti.

### Test 3: Demo Ödeme ve İade Güvenliği
- **İşlem:** Geçersiz veya izinsiz iade isteği `/api/paytr/iade` ve demo tamamlama endpoint'ine gönderildi.
- **Beklenen Sonuç:** Canlı ortamda veya yetkisiz isteklerde `403 Forbidden` yanıtı dönmeli.
- **Sonuç:** Başarılı. Yetkisiz iadeler ve canlı moddaki demo sahtekarlıkları engellendi.

### Test 4: Güvenli Dosya Yükleme ve Dizin Gezintisi Koruması
- **İşlem:** Geçersiz uzantılı/baytlı dosya ve izin verilmeyen klasör parametresi ile `/api/gorsel-yukle` çağrısı denendi.
- **Beklenen Sonuç:** `400 Bad Request` yanıtı dönmeli ve `..` içeren yollara dosya yazımı engellenmeli.
- **Sonuç:** Başarılı. Yalnızca geçerli resim sihirli baytlarına ve izin verilen alt klasörlere yazma onaylandı.

### Test 5: Firestore Kuralları Derleme ve Dağıtım Kontrolü
- **İşlem:** `npx eslint firestore.rules` ve Firebase Rules deployment çalıştırıldı.
- **Beklenen Sonuç:** 0 hata ile kuralların derlenmesi ve veritabanına yüklenmesi.
- **Sonuç:** Başarılı. `DeployRules` RPC ve Firebase kuralları başarıyla uygulandı.
