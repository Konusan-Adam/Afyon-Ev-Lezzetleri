<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'siparis_olustur_atomik') {
        $tablo = ($koleksiyon === 'sube_siparisleri') ? 'sube_siparisleri' : 'siparisler';
        $siparisVeri = isset($govde['veri']) && is_array($govde['veri']) ? $govde['veri'] : [];
        $stokKalemleri = isset($govde['stok_kalemleri']) && is_array($govde['stok_kalemleri'])
            ? $govde['stok_kalemleri']
            : (isset($govde['kalemler']) && is_array($govde['kalemler']) ? $govde['kalemler'] : []);
        $yeniId = isset($govde['belge_id']) && gecerliBelgeIdMu((string)$govde['belge_id'])
            ? (string)$govde['belge_id']
            : "sip_" . str_replace('.', '', uniqid('', true));

        $pdo->beginTransaction();

        if ($tablo === 'sube_siparisleri' && count($stokKalemleri) > 0) {
            $bul = $pdo->prepare("SELECT * FROM `sube_stoklari` WHERE id = ? FOR UPDATE");
            foreach ($stokKalemleri as $kalem) {
                $uId = isset($kalem['urunId']) ? (string)$kalem['urunId'] : '';
                $adet = isset($kalem['adet']) ? max(1, (int)$kalem['adet']) : 1;
                if (!gecerliBelgeIdMu($uId)) continue;

                $bul->execute([$uId]);
                $satir = $bul->fetch(PDO::FETCH_ASSOC);
                if (!$satir) continue;

                $sVeri = satirCoz($satir);
                $mevcut = max(0, (int)($sVeri['stok_adedi'] ?? 0));
                if ($mevcut < $adet) {
                    $pdo->rollBack();
                    yanitVer(["durum" => "hata", "mesaj" => "\"" . ($sVeri['ad'] ?? 'Ürün') . "\" için yeterli stok kalmadı."], 409);
                }
                $sVeri['stok_adedi'] = $mevcut - $adet;
                $sVeri['satilan_adet'] = max(0, (int)($sVeri['satilan_adet'] ?? 0)) + $adet;
                tabloyaKaydet($pdo, 'sube_stoklari', $uId, $sVeri, $TABLO_SUTUNLARI);
            }
        }

        tabloyaKaydet($pdo, $tablo, $yeniId, $siparisVeri, $TABLO_SUTUNLARI);
        $pdo->commit();

        arkaPlandaBildirimCalistir(["durum" => "basarili", "id" => $yeniId], function () use ($pdo, $tablo, $yeniId, $siparisVeri) {
            $siparisKodu = (string)($siparisVeri['siparis_kodu'] ?? $yeniId);
            if ($tablo === 'siparisler' && !empty($siparisVeri['mutfak_id'])) {
                $tStmt = $pdo->prepare("SELECT fcm_token FROM `mutfaklar` WHERE id = ? LIMIT 1");
                $tStmt->execute([$siparisVeri['mutfak_id']]);
                $token = (string)$tStmt->fetchColumn();
                if ($token !== '') {
                    fcmBildirimGonder($token, "Yeni Sipariş Geldi!", "#{$siparisKodu} ev lezzeti siparişiniz bekliyor.", ["siparis_id" => $yeniId]);
                }
                if (($siparisVeri['siparis_kaynagi'] ?? '') !== 'sube') {
                    yoneticiBildirimFcmGonder($pdo, "Yeni Mutfak Siparişi!", "#{$siparisKodu} nolu yeni sipariş mutfağa iletildi.", ["siparis_id" => $yeniId]);
                }
            } elseif ($tablo === 'sube_siparisleri' && !empty($siparisVeri['sube_id'])) {
                $tStmt = $pdo->prepare("SELECT fcm_token FROM `gel_al_subeleri` WHERE id = ? LIMIT 1");
                $tStmt->execute([$siparisVeri['sube_id']]);
                $token = (string)$tStmt->fetchColumn();
                if ($token !== '') {
                    fcmBildirimGonder($token, "Yeni Şube Siparişi!", "#{$siparisKodu} nolu sipariş şubeye düştü.", ["siparis_id" => $yeniId]);
                }
                yoneticiBildirimFcmGonder($pdo, "Yeni Şube Siparişi!", "#{$siparisKodu} nolu yeni şube siparişi oluşturuldu.", ["siparis_id" => $yeniId]);
            }
        });
    }
