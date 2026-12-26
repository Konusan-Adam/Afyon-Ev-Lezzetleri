<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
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
