<?php
require_once __DIR__ . '/db.php';
header("Cache-Control: no-store, no-cache, must-revalidate, max-age=0");

// =========================================================================
// AFYON EV LEZZETLERİ — GÜVENLİ PHP / MARIADB API (cPanel public_html/api.php)
// =========================================================================
// 1) Aşağıdaki iki anahtarı güçlü, benzersiz değerlerle değiştirip sunucu
//    ortam değişkenlerinize (PHP_API_GIZLI_ANAHTARI / PHP_API_AKTARIM_ANAHTARI)
//    birebir aynı şekilde tanımlayın.
// 2) Tüm paneller (Vitrin, Mutfak, Patron, Şube, Kurye) sunucu köprüsüne
//    geçtiğinde $KATI_GUVENLIK_MODU değerini true yapın.
// =========================================================================
$API_GIZLI_ANAHTARI = getenv('PHP_API_GIZLI_ANAHTARI') ?: '5v2rJMA9-afyonevlezzetleri-5v2rJMA9';
$AKTARIM_ANAHTARI = getenv('PHP_API_AKTARIM_ANAHTARI') ?: 'afyonevlezzetleri-5v2rJMA9';
$KATI_GUVENLIK_MODU = false;

$HASSAS_KOLEKSIYONLAR = [
    'yonetim_guvenlik_kasasi',
    'sistem_ayarlari',
    'komisyon_ayarlari',
    'tedarikci_hakedisleri',
    'hakedis_talepleri',
    'hakedis_hareketleri',
    'faturalar',
    'paytr_oturumlari',
    'hukuki_onay_loglari'
];

$MUSTERI_YAZABILIR_KOLEKSIYONLAR = [
    'canli_trafik',
    'sepet_elemanlari',
    'ortak_sepetler',
    'ortak_sepet_elemanlari',
    'ortak_sepet_katilimcilari',
    'kacirilan_siparisler',
    'siparisler',
    'sube_siparisleri',
    'musteri_adresleri',
    'misafir_kullanicilar',
    'musteri_favorileri',
    'degerlendirmeler',
    'patron_bildirimleri',
    'kupon_kullanimlari'
];

$HERKESE_ACIK_KATALOG = [
    'kategoriler',
    'alt_kategoriler',
    'mutfaklar',
    'yemekler',
    'coklu_menuler',
    'gel_al_subeleri',
    'sube_stoklari',
    'kampanyalar',
    'genel_ayarlar',
    'reklam_ayarlari',
    'sozlesmeler',
    'mutfak_afisleri',
    'degerlendirmeler'
];

function yanitVer($veri, $kod = 200) {
    http_response_code($kod);
    echo json_encode($veri, JSON_UNESCAPED_UNICODE);
    exit();
}

function gecerliKoleksiyonMu($ad) {
    return is_string($ad) && preg_match('/^[a-z0-9_]{2,64}$/', $ad) === 1;
}

function gecerliBelgeIdMu($id) {
    return is_string($id) && strlen($id) > 0 && strlen($id) <= 200;
}

function gelenApiAnahtariAl() {
    if (isset($_SERVER['HTTP_X_API_KEY'])) {
        return trim((string)$_SERVER['HTTP_X_API_KEY']);
    }
    if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $auth = trim((string)$_SERVER['HTTP_AUTHORIZATION']);
        if (stripos($auth, 'Bearer ') === 0) {
            return trim(substr($auth, 7));
        }
    }
    return '';
}

function sunucuAnahtariGecerliMi($beklenen) {
    if (!is_string($beklenen) || $beklenen === '' || strpos($beklenen, 'BURAYA_') === 0) {
        return false;
    }
    $gelen = gelenApiAnahtariAl();
    return $gelen !== '' && hash_equals($beklenen, $gelen);
}

function degerEslesirMi($kayitDeger, $aranan) {
    if (is_bool($aranan)) {
        return $kayitDeger === $aranan;
    }
    if (is_bool($kayitDeger)) {
        return false;
    }
    if ($kayitDeger === null) {
        return $aranan === null;
    }
    if (is_numeric($kayitDeger) && is_numeric($aranan)) {
        return (string)$kayitDeger === (string)$aranan;
    }
    return $kayitDeger === $aranan;
}

function belgeBirlestir($belgeId, $jsonMetin) {
    $veri = json_decode($jsonMetin, true);
    if (!is_array($veri)) {
        $veri = [];
    }
    return array_merge($veri, ["id" => $belgeId]);
}

$hamGovde = file_get_contents("php://input");
$govde = $hamGovde ? json_decode($hamGovde, true) : [];
if (!is_array($govde)) {
    $govde = [];
}

$islem = isset($_GET['islem']) ? $_GET['islem'] : (isset($govde['islem']) ? $govde['islem'] : '');
$koleksiyon = isset($_GET['koleksiyon']) ? $_GET['koleksiyon'] : (isset($govde['koleksiyon']) ? $govde['koleksiyon'] : '');
$belgeId = isset($_GET['belge_id']) ? $_GET['belge_id'] : (isset($govde['belge_id']) ? $govde['belge_id'] : '');
if ($belgeId === '' && $koleksiyon === 'canli_trafik') {
    if (isset($govde['oturumId'])) {
        $belgeId = (string)$govde['oturumId'];
    } elseif (isset($govde['id'])) {
        $belgeId = (string)$govde['id'];
    } elseif (isset($govde['veri']['oturumId'])) {
        $belgeId = (string)$govde['veri']['oturumId'];
    }
}
$maks = isset($_GET['maks']) ? (int)$_GET['maks'] : (isset($govde['maks']) ? (int)$govde['maks'] : 300);
if ($maks <= 0) $maks = 300;
if ($maks > 1000) $maks = 1000;

$yetkiliSunucuMu = sunucuAnahtariGecerliMi($API_GIZLI_ANAHTARI);

try {
    if ($islem === 'saglik') {
        if ($yetkiliSunucuMu) {
            $sayim = $pdo->query("SELECT koleksiyon, COUNT(*) AS adet FROM afy_belgeler GROUP BY koleksiyon")->fetchAll(PDO::FETCH_ASSOC);
            yanitVer([
                "durum" => "basarili",
                "mesaj" => "API ve MariaDB aktif",
                "koleksiyonlar" => $sayim
            ]);
        }
        yanitVer([
            "durum" => "basarili",
            "mesaj" => "API ve MariaDB aktif"
        ]);
    }

    if (!gecerliKoleksiyonMu($koleksiyon)) {
        yanitVer(["durum" => "hata", "mesaj" => "Gecersiz koleksiyon adi"], 400);
    }

    // Katı güvenlik modu açıksa:
    // - Hassas koleksiyonlar (yönetim, kasa, ödeme, hakediş vb.) yalnızca geçerli X-Api-Key ile erişilebilir.
    // - Müşteri yazabilir koleksiyonları (sepet, sipariş, adres vb.) doğrudan müşteri akışında yazılabilir.
    // - Stok düşme/iade ve diğer koleksiyonlara yazma işlemleri sunucu yetki anahtarı gerektirir.
    if ($KATI_GUVENLIK_MODU && !$yetkiliSunucuMu) {
        if (in_array($koleksiyon, $HASSAS_KOLEKSIYONLAR, true)) {
            yanitVer(["durum" => "hata", "mesaj" => "Bu koleksiyona erisim icin yetki anahtari gereklidir"], 403);
        }
        $yazmaIslemiMi = in_array($islem, ['belge_kaydet', 'belge_ekle', 'belge_sil', 'sube_stok_dus', 'sube_stok_iade'], true);
        if ($yazmaIslemiMi && !in_array($koleksiyon, $MUSTERI_YAZABILIR_KOLEKSIYONLAR, true)) {
            yanitVer(["durum" => "hata", "mesaj" => "Yetkisiz yazma istegi"], 403);
        }
    }

    if ($islem === 'koleksiyon_getir') {
        $stmt = $pdo->prepare("SELECT belge_id, veri FROM afy_belgeler WHERE koleksiyon = ? ORDER BY guncellenme_tarihi DESC LIMIT " . (int)$maks);
        $stmt->execute([$koleksiyon]);
        $liste = [];
        while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $liste[] = belgeBirlestir($satir['belge_id'], $satir['veri']);
        }
        yanitVer(["durum" => "basarili", "veriler" => $liste]);
    }

    if ($islem === 'sorgula') {
        $alan = isset($govde['alan']) ? (string)$govde['alan'] : (isset($_GET['alan']) ? (string)$_GET['alan'] : '');
        $deger = array_key_exists('deger', $govde) ? $govde['deger'] : (isset($_GET['deger']) ? $_GET['deger'] : null);
        $degerler = isset($govde['degerler']) && is_array($govde['degerler']) ? $govde['degerler'] : null;
        $belgeIdleri = isset($govde['belge_idleri']) && is_array($govde['belge_idleri']) ? $govde['belge_idleri'] : null;

        if ($belgeIdleri !== null) {
            $temizIdler = array_values(array_filter($belgeIdleri, 'gecerliBelgeIdMu'));
            if (count($temizIdler) === 0) {
                yanitVer(["durum" => "basarili", "veriler" => []]);
            }
            $yerTutucular = implode(',', array_fill(0, count($temizIdler), '?'));
            $stmt = $pdo->prepare("SELECT belge_id, veri FROM afy_belgeler WHERE koleksiyon = ? AND belge_id IN ($yerTutucular) LIMIT " . (int)$maks);
            $stmt->execute(array_merge([$koleksiyon], $temizIdler));
            $liste = [];
            while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $liste[] = belgeBirlestir($satir['belge_id'], $satir['veri']);
            }
            yanitVer(["durum" => "basarili", "veriler" => $liste]);
        }

        $stmt = $pdo->prepare("SELECT belge_id, veri FROM afy_belgeler WHERE koleksiyon = ?");
        $stmt->execute([$koleksiyon]);
        $liste = [];
        while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $belge = belgeBirlestir($satir['belge_id'], $satir['veri']);
            $kayitDeger = ($alan === 'id' || $alan === '__name__')
                ? $satir['belge_id']
                : (isset($belge[$alan]) ? $belge[$alan] : null);

            $eslesiyor = false;
            if ($degerler !== null) {
                foreach ($degerler as $aday) {
                    if (degerEslesirMi($kayitDeger, $aday)) {
                        $eslesiyor = true;
                        break;
                    }
                }
            } else {
                $eslesiyor = degerEslesirMi($kayitDeger, $deger);
            }

            if ($eslesiyor) {
                $liste[] = $belge;
                if (count($liste) >= $maks) break;
            }
        }
        yanitVer(["durum" => "basarili", "veriler" => $liste]);
    }

    if ($islem === 'belge_getir') {
        if (!gecerliBelgeIdMu($belgeId)) {
            yanitVer(["durum" => "hata", "mesaj" => "Gecersiz belge ID"], 400);
        }
        $stmt = $pdo->prepare("SELECT belge_id, veri FROM afy_belgeler WHERE koleksiyon = ? AND belge_id = ? LIMIT 1");
        $stmt->execute([$koleksiyon, $belgeId]);
        $satir = $stmt->fetch(PDO::FETCH_ASSOC);
        yanitVer([
            "durum" => "basarili",
            "veri" => $satir ? belgeBirlestir($satir['belge_id'], $satir['veri']) : null
        ]);
    }

    if ($islem === 'belge_kaydet') {
        if (!gecerliBelgeIdMu($belgeId)) {
            yanitVer(["durum" => "hata", "mesaj" => "Gecersiz belge ID"], 400);
        }
        $yeniVeri = isset($govde['veri']) && is_array($govde['veri'])
            ? $govde['veri']
            : ($koleksiyon === 'canli_trafik' && is_array($govde) ? $govde : []);
        $birlestir = true;
        if (isset($govde['birlestir'])) {
            $birlestir = $govde['birlestir'] !== false;
        } elseif (isset($govde['merge'])) {
            $birlestir = $govde['merge'] !== false;
        }

        $pdo->beginTransaction();
        if ($birlestir) {
            $bul = $pdo->prepare("SELECT veri FROM afy_belgeler WHERE koleksiyon = ? AND belge_id = ? FOR UPDATE");
            $bul->execute([$koleksiyon, $belgeId]);
            $mevcutSatir = $bul->fetch(PDO::FETCH_ASSOC);
            if ($mevcutSatir) {
                $mevcutVeri = json_decode($mevcutSatir['veri'], true);
                if (is_array($mevcutVeri)) {
                    $yeniVeri = array_merge($mevcutVeri, $yeniVeri);
                }
            }
        }
        $yeniVeri['id'] = $belgeId;
        $json = json_encode($yeniVeri, JSON_UNESCAPED_UNICODE);

        $kaydet = $pdo->prepare("
            INSERT INTO afy_belgeler (koleksiyon, belge_id, veri)
            VALUES (?, ?, ?)
            ON DUPLICATE KEY UPDATE veri = VALUES(veri), guncellenme_tarihi = CURRENT_TIMESTAMP
        ");
        $kaydet->execute([$koleksiyon, $belgeId, $json]);
        $pdo->commit();

        if ($koleksiyon === 'canli_trafik' && mt_rand(1, 25) === 1) {
            try {
                $pdo->query("DELETE FROM afy_belgeler WHERE koleksiyon = 'canli_trafik' AND guncellenme_tarihi < (NOW() - INTERVAL 24 HOUR)");
            } catch (Exception $e) {}
        }

        yanitVer(["durum" => "basarili", "id" => $belgeId]);
    }

    if ($islem === 'belge_ekle') {
        $yeniVeri = isset($govde['veri']) && is_array($govde['veri']) ? $govde['veri'] : [];
        $yeniId = "b_" . str_replace('.', '', uniqid('', true));
        $yeniVeri['id'] = $yeniId;
        $json = json_encode($yeniVeri, JSON_UNESCAPED_UNICODE);

        $ekle = $pdo->prepare("INSERT INTO afy_belgeler (koleksiyon, belge_id, veri) VALUES (?, ?, ?)");
        $ekle->execute([$koleksiyon, $yeniId, $json]);

        yanitVer(["durum" => "basarili", "id" => $yeniId]);
    }

    if ($islem === 'belge_sil') {
        if (!gecerliBelgeIdMu($belgeId)) {
            yanitVer(["durum" => "hata", "mesaj" => "Gecersiz belge ID"], 400);
        }
        $sil = $pdo->prepare("DELETE FROM afy_belgeler WHERE koleksiyon = ? AND belge_id = ?");
        $sil->execute([$koleksiyon, $belgeId]);
        yanitVer(["durum" => "basarili"]);
    }

    if ($islem === 'sube_stok_dus' || $islem === 'sube_stok_iade') {
        $kalemler = isset($govde['kalemler']) && is_array($govde['kalemler']) ? $govde['kalemler'] : [];
        if (count($kalemler) === 0) {
            yanitVer(["durum" => "basarili"]);
        }

        $dusumMu = ($islem === 'sube_stok_dus');
        $pdo->beginTransaction();
        $bul = $pdo->prepare("SELECT veri FROM afy_belgeler WHERE koleksiyon = 'sube_stoklari' AND belge_id = ? FOR UPDATE");
        $guncelle = $pdo->prepare("UPDATE afy_belgeler SET veri = ?, guncellenme_tarihi = CURRENT_TIMESTAMP WHERE koleksiyon = 'sube_stoklari' AND belge_id = ?");

        foreach ($kalemler as $kalem) {
            $urunId = isset($kalem['urunId']) ? (string)$kalem['urunId'] : '';
            $adet = isset($kalem['adet']) ? max(1, (int)$kalem['adet']) : 1;
            if (!gecerliBelgeIdMu($urunId)) continue;

            $bul->execute([$urunId]);
            $satir = $bul->fetch(PDO::FETCH_ASSOC);
            if (!$satir) continue;

            $veri = json_decode($satir['veri'], true);
            if (!is_array($veri)) continue;

            $mevcutStok = max(0, (int)(isset($veri['stok_adedi']) ? $veri['stok_adedi'] : 0));
            $mevcutSatilan = max(0, (int)(isset($veri['satilan_adet']) ? $veri['satilan_adet'] : 0));

            if ($dusumMu) {
                if ($mevcutStok < $adet) {
                    $pdo->rollBack();
                    $ad = isset($veri['ad']) ? $veri['ad'] : 'Şube ürünü';
                    $mesaj = $mevcutStok <= 0
                        ? "\"$ad\" tezgahta tükendi."
                        : "\"$ad\" için tezgahta sadece $mevcutStok adet kaldı (İstenen: $adet adet).";
                    yanitVer(["durum" => "hata", "mesaj" => $mesaj], 409);
                }
                $veri['stok_adedi'] = $mevcutStok - $adet;
                $veri['satilan_adet'] = $mevcutSatilan + $adet;
            } else {
                $veri['stok_adedi'] = $mevcutStok + $adet;
                $veri['satilan_adet'] = max(0, $mevcutSatilan - $adet);
            }

            $guncelle->execute([json_encode($veri, JSON_UNESCAPED_UNICODE), $urunId]);
        }
        $pdo->commit();
        yanitVer(["durum" => "basarili"]);
    }

    if ($islem === 'toplu_aktar') {
        $gelenAnahtar = isset($govde['anahtar']) ? (string)$govde['anahtar'] : '';
        $gecerliAktarim = $yetkiliSunucuMu || (
            is_string($AKTARIM_ANAHTARI) &&
            $AKTARIM_ANAHTARI !== '' &&
            strpos($AKTARIM_ANAHTARI, 'BURAYA_') !== 0 &&
            $gelenAnahtar !== '' &&
            hash_equals($AKTARIM_ANAHTARI, $gelenAnahtar)
        );
        if (!$gecerliAktarim) {
            yanitVer(["durum" => "hata", "mesaj" => "Yetkisiz aktarim istegi"], 403);
        }
        $belgeler = isset($govde['belgeler']) && is_array($govde['belgeler']) ? $govde['belgeler'] : [];
        $kaydedilen = 0;

        $pdo->beginTransaction();
        $stmt = $pdo->prepare("
            INSERT INTO afy_belgeler (koleksiyon, belge_id, veri)
            VALUES (?, ?, ?)
            ON DUPLICATE KEY UPDATE veri = VALUES(veri), guncellenme_tarihi = CURRENT_TIMESTAMP
        ");
        foreach ($belgeler as $belge) {
            if (!is_array($belge) || !isset($belge['id']) || !gecerliBelgeIdMu((string)$belge['id'])) {
                continue;
            }
            $bId = (string)$belge['id'];
            $stmt->execute([$koleksiyon, $bId, json_encode($belge, JSON_UNESCAPED_UNICODE)]);
            $kaydedilen++;
        }
        $pdo->commit();
        yanitVer(["durum" => "basarili", "kaydedilen" => $kaydedilen]);
    }

    yanitVer(["durum" => "hata", "mesaj" => "Bilinmeyen islem"], 400);
} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    yanitVer(["durum" => "hata", "mesaj" => "Sunucu islem hatasi"], 500);
}
