<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'belge_getir') {
        if (!gecerliBelgeIdMu($belgeId)) yanitVer(["durum" => "hata", "mesaj" => "Gecersiz belge ID"], 400);
        $stmt = $pdo->prepare("SELECT * FROM `$koleksiyon` WHERE id = ? LIMIT 1");
        $stmt->execute([$belgeId]);
        $satir = $stmt->fetch(PDO::FETCH_ASSOC);
        $cozulen = $satir ? satirCoz($satir) : null;
        if ($cozulen && $koleksiyon === 'sistem_ayarlari' && ($cozulen['id'] ?? '') === 'smtp_ayarlari') {
            $cozulen = smtpAyarlariniMaskeliGetir($pdo);
        }
        if ($cozulen && $koleksiyon === 'sistem_bildirimleri' && !$yetkiliSunucuMu && !bildirimMusteriyeUygunMu($cozulen)) {
            $cozulen = null;
        }
        if ($cozulen && $koleksiyon === 'degerlendirmeler' && !$yetkiliSunucuMu && !degerlendirmeMusteriyeUygunMu($cozulen)) {
            $cozulen = null;
        }
        yanitVer(["durum" => "basarili", "veri" => $cozulen]);
    }
