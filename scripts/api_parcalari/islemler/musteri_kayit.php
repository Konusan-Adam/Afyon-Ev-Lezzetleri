<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'musteri_kayit_ol') {
        if ($koleksiyon !== 'kullanicilar') {
            yanitVer(["durum" => "hata", "mesaj" => "Gecersiz kayit tablosu"], 400);
        }

        $adSoyad = isset($govde['ad_soyad']) ? trim((string)$govde['ad_soyad']) : '';
        if ($adSoyad === '' || strlen($adSoyad) > 120) {
            yanitVer(["durum" => "hata", "sebep" => "gecersiz_bilgi", "mesaj" => "Lütfen geçerli bir ad soyad giriniz."], 400);
        }

        $hamTel = isset($govde['telefon']) ? preg_replace('/\D/', '', (string)$govde['telefon']) : '';
        if (strpos($hamTel, '90') === 0 && strlen($hamTel) >= 12) {
            $hamTel = substr($hamTel, 2);
        } elseif (strpos($hamTel, '0') === 0 && strlen($hamTel) === 11) {
            $hamTel = substr($hamTel, 1);
        }
        $onHane = substr($hamTel, -10);
        $standartTel = $onHane !== '' ? ('0' . $onHane) : '';
        if (!preg_match('/^05\d{9}$/', $standartTel)) {
            yanitVer(["durum" => "hata", "sebep" => "gecersiz_bilgi", "mesaj" => "Lütfen 11 haneli geçerli bir cep telefonu numarası giriniz (05XX XXX XX XX)."], 400);
        }

        $eposta = isset($govde['eposta']) ? strtolower(trim((string)$govde['eposta'])) : '';
        $firebaseUid = '';
        $googleIdToken = isset($govde['google_id_token']) ? trim((string)$govde['google_id_token']) : '';

        if ($googleIdToken !== '') {
            $b64UrlCoz = function ($veri) {
                $s = strtr((string)$veri, '-_', '+/');
                $d = strlen($s) % 4;
                if ($d) $s .= str_repeat('=', 4 - $d);
                return base64_decode($s);
            };
            $jwtParca = explode('.', $googleIdToken);
            if (count($jwtParca) !== 3) {
                yanitVer(["durum" => "hata", "sebep" => "gecersiz_google_oturumu", "mesaj" => "Google oturumu doğrulanamadı. Lütfen tekrar giriş yapınız."], 401);
            }
            $jwtBaslik = json_decode($b64UrlCoz($jwtParca[0]), true);
            $jwtYuk = json_decode($b64UrlCoz($jwtParca[1]), true);
            $jwtImza = $b64UrlCoz($jwtParca[2]);
            $projeId = 'afyon-ev-lezzetleri-54dfc';

            if (
                !is_array($jwtBaslik) || ($jwtBaslik['alg'] ?? '') !== 'RS256' || empty($jwtBaslik['kid']) ||
                !is_array($jwtYuk) || ($jwtYuk['aud'] ?? '') !== $projeId ||
                ($jwtYuk['iss'] ?? '') !== ('https://securetoken.google.com/' . $projeId) ||
                empty($jwtYuk['exp']) || (int)$jwtYuk['exp'] <= time() ||
                empty($jwtYuk['sub']) || empty($jwtYuk['email']) ||
                ($jwtYuk['email_verified'] ?? false) !== true
            ) {
                yanitVer(["durum" => "hata", "sebep" => "gecersiz_google_oturumu", "mesaj" => "Google oturumu geçersiz veya süresi dolmuş. Lütfen tekrar giriş yapınız."], 401);
            }

            if (function_exists('openssl_verify')) {
                $onbellekDosya = sys_get_temp_dir() . '/afy_gcerts_v1.json';
                $sertifikalar = null;
                if (file_exists($onbellekDosya) && (time() - filemtime($onbellekDosya)) < 1800) {
                    $sertifikalar = json_decode(@file_get_contents($onbellekDosya), true);
                }
                if (!is_array($sertifikalar)) {
                    $baglam = stream_context_create(['http' => ['timeout' => 5]]);
                    $hamCert = @file_get_contents('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com', false, $baglam);
                    if ($hamCert !== false) {
                        $sertifikalar = json_decode($hamCert, true);
                        if (is_array($sertifikalar)) @file_put_contents($onbellekDosya, $hamCert, LOCK_EX);
                    }
                }
                $kid = (string)$jwtBaslik['kid'];
                if (!is_array($sertifikalar) || empty($sertifikalar[$kid])) {
                    yanitVer(["durum" => "hata", "sebep" => "gecersiz_google_oturumu", "mesaj" => "Google doğrulama sertifikasına ulaşılamadı. Lütfen tekrar deneyiniz."], 502);
                }
                $dogruMu = openssl_verify($jwtParca[0] . '.' . $jwtParca[1], $jwtImza, $sertifikalar[$kid], OPENSSL_ALGO_SHA256);
                if ($dogruMu !== 1) {
                    yanitVer(["durum" => "hata", "sebep" => "gecersiz_google_oturumu", "mesaj" => "Google oturum imzası doğrulanamadı."], 401);
                }
            } else {
                yanitVer(["durum" => "hata", "sebep" => "sunucu_hatasi", "mesaj" => "Sunucuda OpenSSL doğrulaması aktif değil."], 500);
            }

            $firebaseUid = (string)$jwtYuk['sub'];
            $eposta = strtolower(trim((string)$jwtYuk['email']));
        } else {
            $gelenUid = isset($govde['firebase_uid']) ? trim((string)$govde['firebase_uid']) : '';
            if ($gelenUid !== '') {
                yanitVer(["durum" => "hata", "sebep" => "gecersiz_google_oturumu", "mesaj" => "Google doğrulama belirteci eksik. Lütfen tekrar giriş yapınız."], 401);
            }
        }

        if ($eposta === '' || strlen($eposta) > 160 || !filter_var($eposta, FILTER_VALIDATE_EMAIL)) {
            yanitVer(["durum" => "hata", "sebep" => "gecersiz_bilgi", "mesaj" => "Kayıt için geçerli bir e-posta adresi zorunludur."], 400);
        }

        $hamSifre = isset($govde['sifre']) ? trim((string)$govde['sifre']) : '';
        $sifreOzet = '';
        if ($hamSifre !== '') {
            if (strlen($hamSifre) < 4 || strlen($hamSifre) > 128) {
                yanitVer(["durum" => "hata", "sebep" => "gecersiz_bilgi", "mesaj" => "Şifreniz en az 4 en fazla 128 karakter olmalıdır."], 400);
            }
            $sifreOzet = password_hash($hamSifre, PASSWORD_DEFAULT);
        } elseif ($firebaseUid === '') {
            yanitVer(["durum" => "hata", "sebep" => "gecersiz_bilgi", "mesaj" => "Kayıt için şifre veya Google doğrulaması gereklidir."], 400);
        }

        $guvenlikSoru = isset($govde['guvenlik_sorusu']) ? substr(trim((string)$govde['guvenlik_sorusu']), 0, 160) : '';
        $guvenlikCevap = isset($govde['guvenlik_cevabi']) ? substr(trim((string)$govde['guvenlik_cevabi']), 0, 120) : '';
        $guvenlikCevapOzet = $guvenlikCevap !== '' ? password_hash(strtolower($guvenlikCevap), PASSWORD_DEFAULT) : '';

        $yeniId = $standartTel . '_musteri';
        $pdo->beginTransaction();

        $kontrol = $pdo->prepare("SELECT id, rol FROM `kullanicilar` WHERE id = ? OR (`rol` = 'musteri' AND `telefon` IN (?, ?)) LIMIT 1 FOR UPDATE");
        $kontrol->execute([$yeniId, $standartTel, $onHane]);
        if ($kontrol->fetch(PDO::FETCH_ASSOC)) {
            $pdo->rollBack();
            yanitVer(["durum" => "hata", "sebep" => "telefon_kayitli", "mesaj" => "Bu telefon numarasına ait bir müşteri hesabı zaten kayıtlı."], 409);
        }

        $kayit = [
            'id' => $yeniId,
            'kimlik' => $yeniId,
            'firebase_uid' => $firebaseUid,
            'ad_soyad' => $adSoyad,
            'telefon' => $standartTel,
            'eposta' => $eposta,
            'sifre' => $sifreOzet,
            'rol' => 'musteri',
            'isletme_adi' => '',
            'arac_tipi' => '',
            'ilce' => 'Merkez',
            'guvenlik_sorusu' => $guvenlikSoru,
            'guvenlik_cevabi' => $guvenlikCevapOzet,
            'onayli_mi' => true,
            'onay_durumu' => 'onaylandi',
            'askida_mi' => false,
            'olusturma_tarihi' => date('c')
        ];

        tabloyaKaydet($pdo, 'kullanicilar', $yeniId, $kayit, $TABLO_SUTUNLARI);
        $pdo->commit();

        unset($kayit['sifre'], $kayit['guvenlik_cevabi']);
        arkaPlandaBildirimCalistir(["durum" => "basarili", "kullanici" => $kayit], function () use ($pdo, $eposta, $adSoyad) {
            if (epostaGecerliMi($eposta)) {
                $sablon = sablonlaEpostaOlustur('hosgeldin', ['ad_soyad' => $adSoyad, 'rol_etiketi' => 'Müşteri']);
                smtpEpostaGonder($pdo, $eposta, $sablon['konu'], $sablon['html'], $adSoyad);
            }
        }, 201);
    }
