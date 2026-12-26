<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

function yanitVer($veri, $kod = 200) {
    http_response_code($kod);
    echo json_encode($veri, JSON_UNESCAPED_UNICODE);
    exit();
}

function arkaPlandaBildirimCalistir($yanitVeri, callable $islem, $kod = 200) {
    $fastcgiVar = function_exists('fastcgi_finish_request');
    $litespeedVar = function_exists('litespeed_finish_request');
    $arkaPlanDestegi = $fastcgiVar || $litespeedVar;
    if ($arkaPlanDestegi) {
        http_response_code($kod);
        echo json_encode($yanitVeri, JSON_UNESCAPED_UNICODE);
        if (function_exists('session_write_close')) @session_write_close();
        if ($litespeedVar) {
            litespeed_finish_request();
        } else {
            fastcgi_finish_request();
        }
    }
    try {
        $islem();
    } catch (Throwable $e) {}

    if (!$arkaPlanDestegi) {
        yanitVer($yanitVeri, $kod);
    }
    exit();
}

function yoneticiBildirimFcmGonder($pdo, $baslik, $icerik, $veri = []) {
    try {
        $stmt = $pdo->query("SELECT DISTINCT fcm_token FROM `kullanicilar` WHERE rol IN ('admin', 'patron') AND fcm_token IS NOT NULL AND fcm_token != '' LIMIT 20");
        while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
            if (!empty($satir['fcm_token'])) {
                fcmBildirimGonder($satir['fcm_token'], $baslik, $icerik, $veri);
            }
        }
    } catch (Exception $e) {}
}
