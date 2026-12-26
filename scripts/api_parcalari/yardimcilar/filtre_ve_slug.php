<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

function turkceSlugPhp($metin) {
    $harita = [
        'Ğ' => 'g', 'ğ' => 'g', 'Ü' => 'u', 'ü' => 'u',
        'Ş' => 's', 'ş' => 's', 'İ' => 'i', 'I' => 'i', 'ı' => 'i',
        'Ö' => 'o', 'ö' => 'o', 'Ç' => 'c', 'ç' => 'c',
    ];
    $donusmus = strtr((string)$metin, $harita);
    $donusmus = strtolower($donusmus);
    $donusmus = preg_replace('/[^a-z0-9]+/', '-', $donusmus);
    return trim((string)$donusmus, '-');
}

function bildirimMusteriyeUygunMu($belge) {
    $aktif = $belge['aktif_mi'] ?? true;
    if ($aktif === false || $aktif === 0 || $aktif === '0') return false;
    $hedefRol = strtolower(trim((string)($belge['hedef_rol'] ?? 'tumu')));
    if ($hedefRol !== 'tumu' && $hedefRol !== 'musteri') return false;
    $bitis = trim((string)($belge['bitis_tarihi'] ?? ''));
    if ($bitis !== '') {
        $bitisTs = strtotime($bitis);
        if ($bitisTs !== false && $bitisTs < time()) return false;
    }
    return true;
}

function degerlendirmeMusteriyeUygunMu($belge) {
    if (!is_array($belge)) return false;
    $onayli = $belge['onayli_mi'] ?? null;
    $durum = strtolower(trim((string)($belge['onay_durumu'] ?? '')));
    if ($onayli === false || $onayli === 0 || $onayli === '0') return false;
    if ($durum === 'beklemede' || $durum === 'reddedildi') return false;
    return ($onayli === true || $onayli === 1 || $onayli === '1' || $durum === 'onaylandi');
}
