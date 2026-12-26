<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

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
        $kayit = ['zaman' => $simdi, 'toplam' => 0, 'siparis' => 0, 'yoklama' => 0];
    }
    if ($islem === 'aktif_siparisler_getir') {
        $kayit['yoklama'] = ($kayit['yoklama'] ?? 0) + 1;
    } else {
        $kayit['toplam']++;
    }
    if (in_array($islem, ['siparis_olustur_atomik', 'belge_ekle', 'musteri_kayit_ol', 'sistem_bildirimi_yayinla'], true)) {
        $kayit['siparis']++;
    }
    @file_put_contents($dosya, json_encode($kayit), LOCK_EX);

    if ($kayit['toplam'] > 300 || ($kayit['yoklama'] ?? 0) > 600 || $kayit['siparis'] > 15) {
        http_response_code(429);
        echo json_encode(["durum" => "hata", "mesaj" => "Cok fazla istek gonderildi, lutfen biraz bekleyin"], JSON_UNESCAPED_UNICODE);
        exit();
    }
}

header("Content-Type: application/json; charset=utf-8");
header("Cache-Control: no-store, no-cache, must-revalidate, max-age=0");

register_shutdown_function(function () {
    $sonHata = error_get_last();
    if (!$sonHata) return;
    $kritikTipler = [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR, E_USER_ERROR];
    if (!in_array($sonHata['type'] ?? 0, $kritikTipler, true)) return;
    @error_log('[Afyon Kritik Hata] ' . ($sonHata['message'] ?? '') . ' (' . ($sonHata['file'] ?? '') . ':' . ($sonHata['line'] ?? 0) . ')');
    if (!headers_sent()) {
        http_response_code(503);
        header("Content-Type: application/json; charset=utf-8");
    }
    echo json_encode([
        "durum" => "bakim",
        "mesaj" => "Sistem gecici olarak bakima alindi. Lutfen kisa sure sonra tekrar deneyiniz."
    ], JSON_UNESCAPED_UNICODE);
});
