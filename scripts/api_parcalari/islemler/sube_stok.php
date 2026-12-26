<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'sube_stok_dus' || $islem === 'sube_stok_iade') {
        $kalemler = isset($govde['kalemler']) && is_array($govde['kalemler']) ? $govde['kalemler'] : [];
        if (count($kalemler) === 0) yanitVer(["durum" => "basarili"]);

        $dusumMu = ($islem === 'sube_stok_dus');
        $pdo->beginTransaction();
        $bul = $pdo->prepare("SELECT * FROM `sube_stoklari` WHERE id = ? FOR UPDATE");

        foreach ($kalemler as $kalem) {
            $urunId = isset($kalem['urunId']) ? (string)$kalem['urunId'] : '';
            $adet = isset($kalem['adet']) ? max(1, (int)$kalem['adet']) : 1;
            if (!gecerliBelgeIdMu($urunId)) continue;

            $bul->execute([$urunId]);
            $satir = $bul->fetch(PDO::FETCH_ASSOC);
            if (!$satir) continue;

            $veri = satirCoz($satir);
            $mevcutStok = max(0, (int)($veri['stok_adedi'] ?? 0));
            $mevcutSatilan = max(0, (int)($veri['satilan_adet'] ?? 0));

            if ($dusumMu) {
                if ($mevcutStok < $adet) {
                    $pdo->rollBack();
                    $ad = $veri['ad'] ?? 'Şube ürünü';
                    $mesaj = $mevcutStok <= 0 ? "\"$ad\" tezgahta tükendi." : "\"$ad\" için tezgahta sadece $mevcutStok adet kaldı.";
                    yanitVer(["durum" => "hata", "mesaj" => $mesaj], 409);
                }
                $veri['stok_adedi'] = $mevcutStok - $adet;
                $veri['satilan_adet'] = $mevcutSatilan + $adet;
            } else {
                $veri['stok_adedi'] = $mevcutStok + $adet;
                $veri['satilan_adet'] = max(0, $mevcutSatilan - $adet);
            }
            tabloyaKaydet($pdo, 'sube_stoklari', $urunId, $veri, $TABLO_SUTUNLARI);
        }
        $pdo->commit();
        yanitVer(["durum" => "basarili"]);
    }
