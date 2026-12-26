<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

function degerEslesirMi($kayitDeger, $aranan) {
    if (is_bool($aranan)) {
        return $kayitDeger === $aranan || ($aranan === true && ($kayitDeger === 1 || $kayitDeger === '1' || $kayitDeger === 'true')) || ($aranan === false && ($kayitDeger === 0 || $kayitDeger === '0' || $kayitDeger === 'false'));
    }
    if (is_bool($kayitDeger)) {
        return ($kayitDeger === true && ($aranan === 1 || $aranan === '1' || $aranan === 'true')) || ($kayitDeger === false && ($aranan === 0 || $aranan === '0' || $aranan === 'false'));
    }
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
        if ($k === 'ek_veri') continue;
        if ($v === null) continue;
        if ($k === 'guncellenme_tarihi') {
            if (!array_key_exists($k, $veri) || $veri[$k] === null || $veri[$k] === '') {
                $veri[$k] = $v;
            }
            continue;
        }
        if (!array_key_exists($k, $veri) || $veri[$k] === null || ($veri[$k] === '' && $v !== '')) {
            $veri[$k] = $v;
        }
    }
    $veri['id'] = $satir['id'];
    return $veri;
}

function fizikselTabloVarMi($pdo, $koleksiyon) {
    static $onbellek = [];
    if (array_key_exists($koleksiyon, $onbellek)) return $onbellek[$koleksiyon];
    if (!preg_match('/^[a-zA-Z0-9_]+$/', (string)$koleksiyon)) return false;
    try {
        $stmt = $pdo->prepare("SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ? LIMIT 1");
        $stmt->execute([$koleksiyon]);
        $varMi = (bool)$stmt->fetchColumn();
        $onbellek[$koleksiyon] = $varMi;
        return $varMi;
    } catch (Exception $e) {
        try {
            $q = $pdo->query("SHOW TABLES LIKE " . $pdo->quote($koleksiyon));
            $varMi = $q ? (bool)$q->fetchColumn() : false;
            $onbellek[$koleksiyon] = $varMi;
            return $varMi;
        } catch (Exception $e2) {
            return false;
        }
    }
}

function tabloFizikselSutunlariAl($pdo, $koleksiyon) {
    static $onbellek = [];
    if (isset($onbellek[$koleksiyon])) return $onbellek[$koleksiyon];
    try {
        $stmt = $pdo->query("SHOW COLUMNS FROM `$koleksiyon`");
        $mevcut = [];
        while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
            if (!empty($satir['Field'])) $mevcut[$satir['Field']] = true;
        }
        $onbellek[$koleksiyon] = $mevcut;
        return $mevcut;
    } catch (Exception $e) {
        return null;
    }
}

function tabloyaKaydet($pdo, $koleksiyon, $belgeId, $veri, $sutunHaritasi) {
    $veri['id'] = $belgeId;
    $ekVeriJson = json_encode($veri, JSON_UNESCAPED_UNICODE);
    if ($ekVeriJson === false) {
        $ekVeriJson = '{}';
    }
    $sutunlar = ['`id`', '`ek_veri`'];
    $degerler = [$belgeId, $ekVeriJson];
    $guncelleListesi = ["`ek_veri` = VALUES(`ek_veri`)", "`guncellenme_tarihi` = CURRENT_TIMESTAMP"];

    $fizikselSutunlar = tabloFizikselSutunlariAl($pdo, $koleksiyon);
    $izinliSutunlar = isset($sutunHaritasi[$koleksiyon]) ? $sutunHaritasi[$koleksiyon] : [];
    foreach ($izinliSutunlar as $alan) {
        if ($fizikselSutunlar !== null && !isset($fizikselSutunlar[$alan])) continue;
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
