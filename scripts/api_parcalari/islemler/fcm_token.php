<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'fcm_token_kaydet') {
        $hedefTablo = isset($govde['hedef_tablo']) ? (string)$govde['hedef_tablo'] : ($koleksiyon !== '' ? $koleksiyon : 'kullanicilar');
        $hedefId = isset($govde['hedef_id']) ? (string)$govde['hedef_id'] : '';
        $token = isset($govde['fcm_token']) ? trim((string)$govde['fcm_token']) : '';

        if (!in_array($hedefTablo, ['kullanicilar', 'mutfaklar', 'gel_al_subeleri'], true) || !gecerliBelgeIdMu($hedefId) || $token === '') {
            yanitVer(["durum" => "hata", "mesaj" => "Gecersiz token parametreleri"], 400);
        }

        $stmt = $pdo->prepare("UPDATE `$hedefTablo` SET `fcm_token` = ?, `guncellenme_tarihi` = CURRENT_TIMESTAMP WHERE `id` = ?");
        $stmt->execute([$token, $hedefId]);
        $etkilenen = $stmt->rowCount();

        if ($etkilenen === 0) {
            try {
                $alternatif = $pdo->prepare("UPDATE `$hedefTablo` SET `fcm_token` = ?, `guncellenme_tarihi` = CURRENT_TIMESTAMP WHERE JSON_UNQUOTE(JSON_EXTRACT(`ek_veri`, '$.kimlik')) = ? LIMIT 1");
                $alternatif->execute([$token, $hedefId]);
                $etkilenen = $alternatif->rowCount();
            } catch (Exception $e) {}
        }

        yanitVer(["durum" => "basarili", "etkilenen" => $etkilenen]);
    }
