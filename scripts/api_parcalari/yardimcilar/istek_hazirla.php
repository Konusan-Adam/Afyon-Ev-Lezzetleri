<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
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

$ofset = isset($_GET['ofset']) ? (int)$_GET['ofset'] : (isset($govde['ofset']) ? (int)$govde['ofset'] : (isset($_GET['sayfa']) ? max(0, ((int)$_GET['sayfa'] - 1) * $maks) : (isset($govde['sayfa']) ? max(0, ((int)$govde['sayfa'] - 1) * $maks) : 0)));
if ($ofset < 0) $ofset = 0;

$yetkiliSunucuMu = sunucuAnahtariGecerliMi($API_GIZLI_ANAHTARI);
