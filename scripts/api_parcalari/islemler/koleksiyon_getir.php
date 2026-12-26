<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'koleksiyon_getir') {
        $fizikselSutunlar = tabloFizikselSutunlariAl($pdo, $koleksiyon);
        $siraSutun = ($fizikselSutunlar === null || isset($fizikselSutunlar['guncellenme_tarihi'])) ? 'guncellenme_tarihi' : 'id';
        $stmt = $pdo->prepare("SELECT * FROM `$koleksiyon` ORDER BY `$siraSutun` DESC LIMIT " . (int)$maks . " OFFSET " . (int)$ofset);
        $stmt->execute();
        $liste = [];
        while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $cozulen = satirCoz($satir);
            if ($koleksiyon === 'sistem_ayarlari' && ($cozulen['id'] ?? '') === 'smtp_ayarlari') {
                $cozulen = smtpAyarlariniMaskeliGetir($pdo);
            }
            if ($koleksiyon === 'sistem_bildirimleri' && !$yetkiliSunucuMu && !bildirimMusteriyeUygunMu($cozulen)) {
                continue;
            }
            if ($koleksiyon === 'degerlendirmeler' && !$yetkiliSunucuMu && !degerlendirmeMusteriyeUygunMu($cozulen)) {
                continue;
            }
            $liste[] = $cozulen;
        }
        yanitVer(["durum" => "basarili", "veriler" => $liste]);
    }
