<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

function gecerliKoleksiyonMu($ad, $tablolar) {
    return is_string($ad) && array_key_exists($ad, $tablolar);
}

function gecerliBelgeIdMu($id) {
    return is_string($id) && strlen($id) > 0 && strlen($id) <= 200;
}

function gelenApiAnahtariAl() {
    $adaySunucu = ['HTTP_X_API_KEY', 'REDIRECT_HTTP_X_API_KEY'];
    foreach ($adaySunucu as $anahtar) {
        if (!empty($_SERVER[$anahtar])) {
            return trim((string)$_SERVER[$anahtar]);
        }
    }
    $adayAuth = ['HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION'];
    foreach ($adayAuth as $anahtar) {
        if (!empty($_SERVER[$anahtar])) {
            $auth = trim((string)$_SERVER[$anahtar]);
            if (stripos($auth, 'Bearer ') === 0) {
                return trim(substr($auth, 7));
            }
        }
    }
    $basliklar = null;
    if (function_exists('getallheaders')) {
        $basliklar = @getallheaders();
    } elseif (function_exists('apache_request_headers')) {
        $basliklar = @apache_request_headers();
    }
    if (is_array($basliklar)) {
        foreach ($basliklar as $k => $v) {
            $kl = strtolower((string)$k);
            if ($kl === 'x-api-key' && trim((string)$v) !== '') {
                return trim((string)$v);
            }
            if ($kl === 'authorization') {
                $auth = trim((string)$v);
                if (stripos($auth, 'Bearer ') === 0) {
                    return trim(substr($auth, 7));
                }
            }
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
