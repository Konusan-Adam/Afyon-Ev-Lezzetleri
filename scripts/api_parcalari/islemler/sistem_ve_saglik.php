<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'sistem_hatasi_bildir') {
        if (!$yetkiliSunucuMu) hizSiniriKontrol($islem);
        $hataKodu = isset($govde['hata_kodu']) ? (string)$govde['hata_kodu'] : '';
        $mesaj = isset($govde['mesaj']) ? (string)$govde['mesaj'] : '';
        $kaynak = isset($govde['kaynak']) ? (string)$govde['kaynak'] : '/';
        $uygulama = isset($govde['uygulama']) ? (string)$govde['uygulama'] : 'Bilinmeyen Uygulama';
        $tur = isset($govde['tur']) ? (string)$govde['tur'] : 'sistem_hatasi';
        if ($tur === 'test' && !$yetkiliSunucuMu) {
            yanitVer(["durum" => "hata", "mesaj" => "Yetkisiz test istegi"], 403);
        }
        sistemHatasiKaydetVeBildir($pdo, $TABLO_SUTUNLARI, $hataKodu, $mesaj, $kaynak, $uygulama, $tur);
        yanitVer(["durum" => "basarili", "mesaj" => "Hata bildirimi alindi"]);
    }

    if ($islem === 'saglik') {
        if ($yetkiliSunucuMu) {
            $sayim = [];
            foreach (array_keys($TABLO_SUTUNLARI) as $tablo) {
                if (!fizikselTabloVarMi($pdo, $tablo)) {
                    $sayim[] = ["koleksiyon" => $tablo, "adet" => 0, "eksik" => true];
                    continue;
                }
                $adet = (int)$pdo->query("SELECT COUNT(*) FROM `$tablo`")->fetchColumn();
                $sayim[] = ["koleksiyon" => $tablo, "adet" => $adet];
            }
            yanitVer(["durum" => "basarili", "mesaj" => "Iliskisel MySQL API aktif", "koleksiyonlar" => $sayim]);
        }
        yanitVer(["durum" => "basarili", "mesaj" => "Iliskisel MySQL API aktif"]);
    }
