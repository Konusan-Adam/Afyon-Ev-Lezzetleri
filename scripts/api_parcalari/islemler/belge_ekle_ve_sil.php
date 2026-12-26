<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'belge_ekle') {
        $yeniVeri = isset($govde['veri']) && is_array($govde['veri']) ? $govde['veri'] : [];
        if ($koleksiyon === 'degerlendirmeler' && !$yetkiliSunucuMu) {
            $yeniVeri['onayli_mi'] = false;
            $yeniVeri['onay_durumu'] = 'beklemede';
            unset($yeniVeri['yonetici_yaniti'], $yeniVeri['yonetici_yanit_tarihi']);
        }
        $yeniId = "b_" . str_replace('.', '', uniqid('', true));

        $pdo->beginTransaction();
        tabloyaKaydet($pdo, $koleksiyon, $yeniId, $yeniVeri, $TABLO_SUTUNLARI);
        $pdo->commit();

        arkaPlandaBildirimCalistir(["durum" => "basarili", "id" => $yeniId], function () use ($pdo, $TABLO_SUTUNLARI, $koleksiyon, $yeniId, $yeniVeri) {
            if ($koleksiyon === 'patron_bildirimleri') {
                $baslik = (string)($yeniVeri['baslik'] ?? 'Yeni Yönetim Bildirimi');
                $mesaj = (string)($yeniVeri['detay'] ?? ($yeniVeri['mesaj'] ?? 'Yeni bir sipariş veya sistem uyarısı var.'));
                yoneticiBildirimFcmGonder($pdo, $baslik, $mesaj, ["bildirim_id" => $yeniId]);
            } elseif ($koleksiyon === 'degerlendirmeler') {
                yeniDegerlendirmeBildirimiGonder($pdo, $TABLO_SUTUNLARI, $yeniId, $yeniVeri);
            } else {
                disOlayPatronBildirimiKontrolEt($pdo, $TABLO_SUTUNLARI, $koleksiyon, $yeniId, $yeniVeri, null);
            }
        });
    }

    if ($islem === 'belge_sil') {
        if (!gecerliBelgeIdMu($belgeId)) yanitVer(["durum" => "hata", "mesaj" => "Gecersiz belge ID"], 400);
        $sil = $pdo->prepare("DELETE FROM `$koleksiyon` WHERE id = ?");
        $sil->execute([$belgeId]);
        yanitVer(["durum" => "basarili"]);
    }
