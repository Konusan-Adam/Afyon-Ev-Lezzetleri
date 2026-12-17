<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/fcm_gonder.php';

date_default_timezone_set('Europe/Istanbul');
try {
    $pdo->exec("SET time_zone = '+03:00'");
} catch (Exception $e) {}

function hizSiniriKontrol($islem) {
    $ip = $_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    $dosya = sys_get_temp_dir() . '/afy_rl_' . md5($ip);
    $simdi = time();
    $kayit = file_exists($dosya) ? json_decode(@file_get_contents($dosya), true) : null;
    if (!is_array($kayit) || ($simdi - ($kayit['zaman'] ?? 0)) >= 60) {
        $kayit = ['zaman' => $simdi, 'toplam' => 0, 'siparis' => 0];
    }
    $kayit['toplam']++;
    if (in_array($islem, ['siparis_olustur_atomik', 'belge_ekle'], true)) {
        $kayit['siparis']++;
    }
    @file_put_contents($dosya, json_encode($kayit), LOCK_EX);

    if ($kayit['toplam'] > 300 || $kayit['siparis'] > 15) {
        http_response_code(429);
        echo json_encode(["durum" => "hata", "mesaj" => "Cok fazla istek gonderildi, lutfen biraz bekleyin"], JSON_UNESCAPED_UNICODE);
        exit();
    }
}

header("Content-Type: application/json; charset=utf-8");
header("Cache-Control: no-store, no-cache, must-revalidate, max-age=0");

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
    'degerlendirmeler' => ['siparis_id', 'mutfak_id', 'puan', 'yorum'],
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
    'sistem_uyari_bandi' => ['aktif_mi', 'metin']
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
    'patron_bildirimleri', 'kupon_kullanimlari'
];
function yanitVer($veri, $kod = 200) {
    http_response_code($kod);
    echo json_encode($veri, JSON_UNESCAPED_UNICODE);
    exit();
}

function gecerliKoleksiyonMu($ad, $tablolar) {
    return is_string($ad) && array_key_exists($ad, $tablolar);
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
        return $kayitDeger === $aranan || ($aranan === true && ($kayitDeger === 1 || $kayitDeger === '1')) || ($aranan === false && ($kayitDeger === 0 || $kayitDeger === '0'));
    }
    if (is_bool($kayitDeger)) return false;
    if ($kayitDeger === null) return $aranan === null;
    if (is_numeric($kayitDeger) && is_numeric($aranan)) {
        return (string)$kayitDeger === (string)$aranan;
    }
    return $kayitDeger === $aranan;
}

function satirCoz($satir) {
    $veri = [];
    if (!empty($satir['ek_veri'])) {
        $cozulen = json_decode($satir['ek_veri'], true);
        if (is_array($cozulen)) $veri = $cozulen;
    }
    foreach ($satir as $k => $v) {
        if ($k === 'ek_veri' || $k === 'guncellenme_tarihi') continue;
        if (!array_key_exists($k, $veri) && $v !== null) $veri[$k] = $v;
    }
    $veri['id'] = $satir['id'];
    return $veri;
}

function tabloyaKaydet($pdo, $koleksiyon, $belgeId, $veri, $sutunHaritasi) {
    $veri['id'] = $belgeId;
    $sutunlar = ['`id`', '`ek_veri`'];
    $degerler = [$belgeId, json_encode($veri, JSON_UNESCAPED_UNICODE)];
    $guncelleListesi = ["`ek_veri` = VALUES(`ek_veri`)", "`guncellenme_tarihi` = CURRENT_TIMESTAMP"];

    $izinliSutunlar = isset($sutunHaritasi[$koleksiyon]) ? $sutunHaritasi[$koleksiyon] : [];
    foreach ($izinliSutunlar as $alan) {
        if (array_key_exists($alan, $veri)) {
            $sutunlar[] = "`$alan`";
            $val = $veri[$alan];
            if (is_bool($val)) $val = $val ? 1 : 0;
            elseif (is_array($val)) $val = json_encode($val, JSON_UNESCAPED_UNICODE);
            $degerler[] = $val;
            $guncelleListesi[] = "`$alan` = VALUES(`$alan`)";
        }
    }

    $yerTutucu = implode(',', array_fill(0, count($degerler), '?'));
    $sql = "INSERT INTO `$koleksiyon` (" . implode(',', $sutunlar) . ") VALUES ($yerTutucu) ON DUPLICATE KEY UPDATE " . implode(',', $guncelleListesi);
    $stmt = $pdo->prepare($sql);
    $stmt->execute($degerler);
}

$hamGovde = file_get_contents("php://input");
$govde = $hamGovde ? json_decode($hamGovde, true) : [];
if (!is_array($govde)) $govde = [];

$islem = isset($_GET['islem']) ? $_GET['islem'] : (isset($govde['islem']) ? $govde['islem'] : '');
$koleksiyon = isset($_GET['koleksiyon']) ? $_GET['koleksiyon'] : (isset($govde['koleksiyon']) ? $govde['koleksiyon'] : '');
$belgeId = isset($_GET['belge_id']) ? $_GET['belge_id'] : (isset($govde['belge_id']) ? $govde['belge_id'] : '');

if ($belgeId === '' && $koleksiyon === 'canli_trafik') {
    if (isset($govde['oturumId'])) $belgeId = (string)$govde['oturumId'];
    elseif (isset($govde['id'])) $belgeId = (string)$govde['id'];
    elseif (isset($govde['veri']['oturumId'])) $belgeId = (string)$govde['veri']['oturumId'];
}

$maks = isset($_GET['maks']) ? (int)$_GET['maks'] : (isset($govde['maks']) ? (int)$govde['maks'] : 300);
if ($maks <= 0) $maks = 300;
if ($maks > 1000) $maks = 1000;

$yetkiliSunucuMu = sunucuAnahtariGecerliMi($API_GIZLI_ANAHTARI);
try {
    if ($islem === 'saglik') {
        if ($yetkiliSunucuMu) {
            $sayim = [];
            foreach (array_keys($TABLO_SUTUNLARI) as $tablo) {
                $adet = (int)$pdo->query("SELECT COUNT(*) FROM `$tablo`")->fetchColumn();
                $sayim[] = ["koleksiyon" => $tablo, "adet" => $adet];
            }
            yanitVer(["durum" => "basarili", "mesaj" => "Iliskisel MySQL API aktif", "koleksiyonlar" => $sayim]);
        }
        yanitVer(["durum" => "basarili", "mesaj" => "Iliskisel MySQL API aktif"]);
    }

    if ($islem === 'fcm_token_kaydet' && $koleksiyon === '' && isset($govde['hedef_tablo'])) {
        $koleksiyon = (string)$govde['hedef_tablo'];
    }

    if (!gecerliKoleksiyonMu($koleksiyon, $TABLO_SUTUNLARI)) {
        yanitVer(["durum" => "hata", "mesaj" => "Gecersiz veya tanimsiz tablo adi: " . $koleksiyon], 400);
    }

    if ($KATI_GUVENLIK_MODU && !$yetkiliSunucuMu) {
        hizSiniriKontrol($islem);

        if (in_array($koleksiyon, $HASSAS_KOLEKSIYONLAR, true)) {
            yanitVer(["durum" => "hata", "mesaj" => "Bu tabloya erisim icin yetki anahtari gereklidir"], 403);
        }

        $topluOkumaYasakli = ['kullanicilar', 'musteri_adresleri', 'misafir_kullanicilar', 'siparisler', 'sube_siparisleri', 'tamamlanan_siparisler', 'kacirilan_siparisler'];
        if ($islem === 'koleksiyon_getir' && in_array($koleksiyon, $topluOkumaYasakli, true)) {
            yanitVer(["durum" => "hata", "mesaj" => "Toplu veri okuma yetkisi yok"], 403);
        }

        if ($islem === 'belge_sil' && in_array($koleksiyon, ['siparisler', 'sube_siparisleri', 'tamamlanan_siparisler', 'kacirilan_siparisler'], true)) {
            yanitVer(["durum" => "hata", "mesaj" => "Siparis silme islemi icin yetki anahtari gereklidir"], 403);
        }

        if ($islem === 'belge_kaydet' && in_array($koleksiyon, ['siparisler', 'sube_siparisleri'], true)) {
            $gelenVeri = isset($govde['veri']) && is_array($govde['veri']) ? $govde['veri'] : [];
            $korumaliAlanlar = ['toplam_tutar', 'urun_tutari', 'odeme_durumu', 'komisyon_tutari', 'net_hakedis', 'paytr_oid'];
            foreach ($korumaliAlanlar as $kAlan) {
                if (array_key_exists($kAlan, $gelenVeri)) {
                    yanitVer(["durum" => "hata", "mesaj" => "Finansal siparis alanlari disaridan degistirilemez"], 403);
                }
            }
        }

        if ($islem === 'siparis_olustur_atomik' && isset($govde['veri']) && is_array($govde['veri'])) {
            if (($govde['veri']['odeme_durumu'] ?? '') === 'odendi') {
                $govde['veri']['odeme_durumu'] = 'bekliyor';
            }
        }

        $yazmaIslemiMi = in_array($islem, ['belge_kaydet', 'belge_ekle', 'belge_sil', 'sube_stok_dus', 'sube_stok_iade', 'siparis_olustur_atomik'], true);
        if ($yazmaIslemiMi && !in_array($koleksiyon, $MUSTERI_YAZABILIR_KOLEKSIYONLAR, true)) {
            yanitVer(["durum" => "hata", "mesaj" => "Yetkisiz yazma istegi"], 403);
        }
    }

    if ($islem === 'koleksiyon_getir') {
        $stmt = $pdo->prepare("SELECT * FROM `$koleksiyon` ORDER BY guncellenme_tarihi DESC LIMIT " . (int)$maks);
        $stmt->execute();
        $liste = [];
        while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $liste[] = satirCoz($satir);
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
            if (count($temizIdler) === 0) yanitVer(["durum" => "basarili", "veriler" => []]);
            $yerTutucular = implode(',', array_fill(0, count($temizIdler), '?'));
            $stmt = $pdo->prepare("SELECT * FROM `$koleksiyon` WHERE id IN ($yerTutucular) LIMIT " . (int)$maks);
            $stmt->execute($temizIdler);
            $liste = [];
            while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) $liste[] = satirCoz($satir);
            yanitVer(["durum" => "basarili", "veriler" => $liste]);
        }

        $izinliSutunlar = array_merge(['id'], $TABLO_SUTUNLARI[$koleksiyon]);
        $sqlSutun = ($alan === '__name__') ? 'id' : $alan;

        if (in_array($sqlSutun, $izinliSutunlar, true) && $degerler === null && !is_bool($deger) && $deger !== null) {
            $stmt = $pdo->prepare("SELECT * FROM `$koleksiyon` WHERE `$sqlSutun` = ? ORDER BY guncellenme_tarihi DESC LIMIT " . (int)$maks);
            $stmt->execute([$deger]);
            $liste = [];
            while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) $liste[] = satirCoz($satir);
            yanitVer(["durum" => "basarili", "veriler" => $liste]);
        }

        $stmt = $pdo->prepare("SELECT * FROM `$koleksiyon` ORDER BY guncellenme_tarihi DESC");
        $stmt->execute();
        $liste = [];
        while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $belge = satirCoz($satir);
            $kayitDeger = ($alan === 'id' || $alan === '__name__') ? $satir['id'] : (isset($belge[$alan]) ? $belge[$alan] : null);
            $eslesiyor = false;
            if ($degerler !== null) {
                foreach ($degerler as $aday) {
                    if (degerEslesirMi($kayitDeger, $aday)) { $eslesiyor = true; break; }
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
        if (!gecerliBelgeIdMu($belgeId)) yanitVer(["durum" => "hata", "mesaj" => "Gecersiz belge ID"], 400);
        $stmt = $pdo->prepare("SELECT * FROM `$koleksiyon` WHERE id = ? LIMIT 1");
        $stmt->execute([$belgeId]);
        $satir = $stmt->fetch(PDO::FETCH_ASSOC);
        yanitVer(["durum" => "basarili", "veri" => $satir ? satirCoz($satir) : null]);
    }
    if ($islem === 'belge_kaydet') {
        if (!gecerliBelgeIdMu($belgeId)) yanitVer(["durum" => "hata", "mesaj" => "Gecersiz belge ID"], 400);
        $yeniVeri = isset($govde['veri']) && is_array($govde['veri'])
            ? $govde['veri']
            : ($koleksiyon === 'canli_trafik' && is_array($govde) ? $govde : []);

        $birlestir = true;
        if (isset($govde['birlestir'])) $birlestir = $govde['birlestir'] !== false;
        elseif (isset($govde['merge'])) $birlestir = $govde['merge'] !== false;

        $oncekiDurum = '';
        $oncekiKuryeId = '';

        $pdo->beginTransaction();
        if ($birlestir) {
            $bul = $pdo->prepare("SELECT * FROM `$koleksiyon` WHERE id = ? FOR UPDATE");
            $bul->execute([$belgeId]);
            $mevcutSatir = $bul->fetch(PDO::FETCH_ASSOC);
            if ($mevcutSatir) {
                $mevcutVeri = satirCoz($mevcutSatir);
                $oncekiDurum = (string)($mevcutVeri['durum'] ?? '');
                $oncekiKuryeId = (string)($mevcutVeri['kurye_id'] ?? '');
                $yeniVeri = array_merge($mevcutVeri, $yeniVeri);
            }
        }

        tabloyaKaydet($pdo, $koleksiyon, $belgeId, $yeniVeri, $TABLO_SUTUNLARI);
        $pdo->commit();

        if ($koleksiyon === 'siparisler') {
            try {
                $yeniDurum = (string)($yeniVeri['durum'] ?? '');
                $yeniKuryeId = (string)($yeniVeri['kurye_id'] ?? '');

                if ($yeniKuryeId !== '' && $yeniKuryeId !== $oncekiKuryeId) {
                    $kStmt = $pdo->prepare("SELECT fcm_token FROM `kullanicilar` WHERE id = ? LIMIT 1");
                    $kStmt->execute([$yeniKuryeId]);
                    $kToken = (string)$kStmt->fetchColumn();
                    if ($kToken !== '') {
                        fcmBildirimGonder($kToken, "Yeni Kurye Görevi!", "Size yeni bir teslimat siparişi atandı.", ["siparis_id" => $belgeId]);
                    }
                } elseif ($yeniDurum === 'teslime_hazir' && $oncekiDurum !== 'teslime_hazir' && $yeniKuryeId === '') {
                    $kuryelerStmt = $pdo->query("SELECT fcm_token FROM `kullanicilar` WHERE rol = 'kurye' AND fcm_token IS NOT NULL AND fcm_token != '' LIMIT 50");
                    while ($kSatir = $kuryelerStmt->fetch(PDO::FETCH_ASSOC)) {
                        fcmBildirimGonder($kSatir['fcm_token'], "Teslime Hazır Sipariş!", "Mutfakta teslime hazır yeni bir paket bekliyor.", ["siparis_id" => $belgeId]);
                    }
                }
            } catch (Exception $e) {}
        }

        if ($koleksiyon === 'canli_trafik' && mt_rand(1, 25) === 1) {
            try {
                $pdo->query("DELETE FROM `canli_trafik` WHERE guncellenme_tarihi < (NOW() - INTERVAL 24 HOUR)");
            } catch (Exception $e) {}
        }

        yanitVer(["durum" => "basarili", "id" => $belgeId]);
    }

    if ($islem === 'belge_ekle') {
        $yeniVeri = isset($govde['veri']) && is_array($govde['veri']) ? $govde['veri'] : [];
        $yeniId = "b_" . str_replace('.', '', uniqid('', true));

        $pdo->beginTransaction();
        tabloyaKaydet($pdo, $koleksiyon, $yeniId, $yeniVeri, $TABLO_SUTUNLARI);
        $pdo->commit();

        yanitVer(["durum" => "basarili", "id" => $yeniId]);
    }

    if ($islem === 'belge_sil') {
        if (!gecerliBelgeIdMu($belgeId)) yanitVer(["durum" => "hata", "mesaj" => "Gecersiz belge ID"], 400);
        $sil = $pdo->prepare("DELETE FROM `$koleksiyon` WHERE id = ?");
        $sil->execute([$belgeId]);
        yanitVer(["durum" => "basarili"]);
    }

    if ($islem === 'sube_stok_dus' || $islem === 'sube_stok_iade') {
        $kalemler = isset($govde['kalemler']) && is_array($govde['kalemler']) ? $govde['kalemler'] : [];
        if (count($kalemler) === 0) yanitVer(["durum" => "basarili"]);

        $dusumMu = ($islem === 'sube_stok_dus');
        $pdo->beginTransaction();
        $bul = $pdo->prepare("SELECT * FROM `sube_stoklari` WHERE id = ? FOR UPDATE");

        foreach ($kalemler as $kalem) {
            $urunId = isset($kalem['urunId']) ? (string)$kalem['urunId'] : '';
            $adet = isset($kalem['adet']) ? max(1, (int)$kalem['adet']) : 1;
            if (!gecerliBelgeIdMu($urunId)) continue;

            $bul->execute([$urunId]);
            $satir = $bul->fetch(PDO::FETCH_ASSOC);
            if (!$satir) continue;

            $veri = satirCoz($satir);
            $mevcutStok = max(0, (int)($veri['stok_adedi'] ?? 0));
            $mevcutSatilan = max(0, (int)($veri['satilan_adet'] ?? 0));

            if ($dusumMu) {
                if ($mevcutStok < $adet) {
                    $pdo->rollBack();
                    $ad = $veri['ad'] ?? 'Şube ürünü';
                    $mesaj = $mevcutStok <= 0 ? "\"$ad\" tezgahta tükendi." : "\"$ad\" için tezgahta sadece $mevcutStok adet kaldı.";
                    yanitVer(["durum" => "hata", "mesaj" => $mesaj], 409);
                }
                $veri['stok_adedi'] = $mevcutStok - $adet;
                $veri['satilan_adet'] = $mevcutSatilan + $adet;
            } else {
                $veri['stok_adedi'] = $mevcutStok + $adet;
                $veri['satilan_adet'] = max(0, $mevcutSatilan - $adet);
            }
            tabloyaKaydet($pdo, 'sube_stoklari', $urunId, $veri, $TABLO_SUTUNLARI);
        }
        $pdo->commit();
        yanitVer(["durum" => "basarili"]);
    }
    if ($islem === 'aktif_siparisler_getir') {
        $tablo = ($koleksiyon === 'sube_siparisleri') ? 'sube_siparisleri' : 'siparisler';
        $mutfakId = isset($_GET['mutfak_id']) ? (string)$_GET['mutfak_id'] : (isset($govde['mutfak_id']) ? (string)$govde['mutfak_id'] : '');
        $subeId = isset($_GET['sube_id']) ? (string)$_GET['sube_id'] : (isset($govde['sube_id']) ? (string)$govde['sube_id'] : '');
        $kuryeId = isset($_GET['kurye_id']) ? (string)$_GET['kurye_id'] : (isset($govde['kurye_id']) ? (string)$govde['kurye_id'] : '');
        $sonZaman = isset($_GET['son_zaman']) ? (string)$_GET['son_zaman'] : (isset($govde['son_zaman']) ? (string)$govde['son_zaman'] : '');

        $kosullar = ["`durum` NOT IN ('teslim_edildi', 'iptal')"];
        $parametreler = [];

        if ($mutfakId !== '' && $tablo === 'siparisler') {
            $kosullar[] = "`mutfak_id` = ?";
            $parametreler[] = $mutfakId;
        }
        if ($subeId !== '' && $tablo === 'sube_siparisleri') {
            $kosullar[] = "`sube_id` = ?";
            $parametreler[] = $subeId;
        }
        if ($kuryeId !== '' && $tablo === 'siparisler') {
            $kosullar[] = "(`kurye_id` = ? OR `durum` = 'teslime_hazir')";
            $parametreler[] = $kuryeId;
        }

        $whereSql = implode(' AND ', $kosullar);

        if ($sonZaman !== '') {
            $kontrolStmt = $pdo->prepare("SELECT MAX(guncellenme_tarihi) FROM `$tablo` WHERE $whereSql");
            $kontrolStmt->execute($parametreler);
            $sonDbZaman = (string)$kontrolStmt->fetchColumn();
            if ($sonDbZaman !== '' && $sonDbZaman <= $sonZaman) {
                yanitVer(["durum" => "basarili", "degisiklik_var" => false, "sunucu_zamani" => $sonDbZaman]);
            }
        }

        $stmt = $pdo->prepare("SELECT * FROM `$tablo` WHERE $whereSql ORDER BY guncellenme_tarihi DESC LIMIT " . (int)$maks);
        $stmt->execute($parametreler);
        $liste = [];
        $enYeniZaman = '';
        while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
            if ($enYeniZaman === '' && isset($satir['guncellenme_tarihi'])) {
                $enYeniZaman = (string)$satir['guncellenme_tarihi'];
            }
            $liste[] = satirCoz($satir);
        }
        yanitVer([
            "durum" => "basarili",
            "degisiklik_var" => true,
            "sunucu_zamani" => $enYeniZaman,
            "veriler" => $liste
        ]);
    }

    if ($islem === 'fcm_token_kaydet') {
        $hedefTablo = isset($govde['hedef_tablo']) ? (string)$govde['hedef_tablo'] : ($koleksiyon !== '' ? $koleksiyon : 'kullanicilar');
        $hedefId = isset($govde['hedef_id']) ? (string)$govde['hedef_id'] : '';
        $token = isset($govde['fcm_token']) ? trim((string)$govde['fcm_token']) : '';

        if (!in_array($hedefTablo, ['kullanicilar', 'mutfaklar', 'gel_al_subeleri'], true) || !gecerliBelgeIdMu($hedefId) || $token === '') {
            yanitVer(["durum" => "hata", "mesaj" => "Gecersiz token parametreleri"], 400);
        }

        $stmt = $pdo->prepare("UPDATE `$hedefTablo` SET `fcm_token` = ? WHERE `id` = ?");
        $stmt->execute([$token, $hedefId]);
        yanitVer(["durum" => "basarili", "etkilenen" => $stmt->rowCount()]);
    }

    if ($islem === 'siparis_olustur_atomik') {
        $tablo = ($koleksiyon === 'sube_siparisleri') ? 'sube_siparisleri' : 'siparisler';
        $siparisVeri = isset($govde['veri']) && is_array($govde['veri']) ? $govde['veri'] : [];
        $stokKalemleri = isset($govde['stok_kalemleri']) && is_array($govde['stok_kalemleri']) ? $govde['stok_kalemleri'] : [];
        $yeniId = isset($govde['belge_id']) && gecerliBelgeIdMu((string)$govde['belge_id'])
            ? (string)$govde['belge_id']
            : "sip_" . str_replace('.', '', uniqid('', true));

        $pdo->beginTransaction();

        if ($tablo === 'sube_siparisleri' && count($stokKalemleri) > 0) {
            $bul = $pdo->prepare("SELECT * FROM `sube_stoklari` WHERE id = ? FOR UPDATE");
            foreach ($stokKalemleri as $kalem) {
                $uId = isset($kalem['urunId']) ? (string)$kalem['urunId'] : '';
                $adet = isset($kalem['adet']) ? max(1, (int)$kalem['adet']) : 1;
                if (!gecerliBelgeIdMu($uId)) continue;

                $bul->execute([$uId]);
                $satir = $bul->fetch(PDO::FETCH_ASSOC);
                if (!$satir) continue;

                $sVeri = satirCoz($satir);
                $mevcut = max(0, (int)($sVeri['stok_adedi'] ?? 0));
                if ($mevcut < $adet) {
                    $pdo->rollBack();
                    yanitVer(["durum" => "hata", "mesaj" => "\"" . ($sVeri['ad'] ?? 'Ürün') . "\" için yeterli stok kalmadı."], 409);
                }
                $sVeri['stok_adedi'] = $mevcut - $adet;
                $sVeri['satilan_adet'] = max(0, (int)($sVeri['satilan_adet'] ?? 0)) + $adet;
                tabloyaKaydet($pdo, 'sube_stoklari', $uId, $sVeri, $TABLO_SUTUNLARI);
            }
        }

                tabloyaKaydet($pdo, $tablo, $yeniId, $siparisVeri, $TABLO_SUTUNLARI);
        $pdo->commit();

        // Müşteriye cevabı anında ver, bağlantıyı kapat ve arka planda bildirimi fırlat
        $arkaPlanDestegi = function_exists('fastcgi_finish_request');
        if ($arkaPlanDestegi) {
            echo json_encode(["durum" => "basarili", "id" => $yeniId], JSON_UNESCAPED_UNICODE);
            fastcgi_finish_request();
        }

        try {
            if ($tablo === 'siparisler' && !empty($siparisVeri['mutfak_id'])) {
                $tStmt = $pdo->prepare("SELECT fcm_token FROM `mutfaklar` WHERE id = ? LIMIT 1");
                $tStmt->execute([$siparisVeri['mutfak_id']]);
                $token = (string)$tStmt->fetchColumn();
                if ($token !== '') {
                    fcmBildirimGonder($token, "Yeni Sipariş Geldi!", "Yeni bir ev lezzeti siparişiniz var. Hemen onaylayın.", ["siparis_id" => $yeniId]);
                }
            } elseif ($tablo === 'sube_siparisleri' && !empty($siparisVeri['sube_id'])) {
                $tStmt = $pdo->prepare("SELECT fcm_token FROM `gel_al_subeleri` WHERE id = ? LIMIT 1");
                $tStmt->execute([$siparisVeri['sube_id']]);
                $token = (string)$tStmt->fetchColumn();
                if ($token !== '') {
                    fcmBildirimGonder($token, "Yeni Şube Siparişi!", "Şubenize yeni bir sipariş düştü.", ["siparis_id" => $yeniId]);
                }
            }
        } catch (Exception $e) {}

        if (!$arkaPlanDestegi) {
            yanitVer(["durum" => "basarili", "id" => $yeniId]);
        }
        exit();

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
        if (!$gecerliAktarim) yanitVer(["durum" => "hata", "mesaj" => "Yetkisiz aktarim istegi"], 403);
        $belgeler = isset($govde['belgeler']) && is_array($govde['belgeler']) ? $govde['belgeler'] : [];
        $kaydedilen = 0;

        $pdo->beginTransaction();
        foreach ($belgeler as $belge) {
            if (!is_array($belge) || !isset($belge['id']) || !gecerliBelgeIdMu((string)$belge['id'])) continue;
            $bId = (string)$belge['id'];
            tabloyaKaydet($pdo, $koleksiyon, $bId, $belge, $TABLO_SUTUNLARI);
            $kaydedilen++;
        }
        $pdo->commit();
        yanitVer(["durum" => "basarili", "kaydedilen" => $kaydedilen]);
    }

    yanitVer(["durum" => "hata", "mesaj" => "Bilinmeyen islem"], 400);
} catch (Exception $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    yanitVer(["durum" => "hata", "mesaj" => "Sunucu islem hatasi: " . $e->getMessage()], 500);
}
?>
