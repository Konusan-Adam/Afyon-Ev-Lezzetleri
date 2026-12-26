<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'seo_sitemap_verisi') {
        if (!$yetkiliSunucuMu) {
            hizSiniriKontrol($islem);
        }

        $mutfaklar = [];
        try {
            $mStmt = $pdo->query("SELECT id, ad, mutfak_adi, aciklama, ilce, mahalle, puan, degerlendirme_sayisi, gorsel_url, onayli_mi, onay_durumu, acik_mi, askida_mi, ek_veri FROM `mutfaklar` LIMIT 400");
            while ($r = $mStmt->fetch(PDO::FETCH_ASSOC)) {
                $b = satirCoz($r);
                if (!empty($b['askida_mi']) || ($b['onayli_mi'] ?? true) === false || ($b['onay_durumu'] ?? '') === 'reddedildi') continue;
                $mutfaklar[] = [
                    'id' => (string)($b['id'] ?? ''),
                    'ad' => (string)($b['ad'] ?? ''),
                    'mutfak_adi' => (string)($b['mutfak_adi'] ?? ($b['ad'] ?? '')),
                    'aciklama' => (string)($b['aciklama'] ?? ''),
                    'ilce' => (string)($b['ilce'] ?? ''),
                    'mahalle' => (string)($b['mahalle'] ?? ''),
                    'puan' => (float)($b['puan'] ?? 0),
                    'degerlendirme_sayisi' => (int)($b['degerlendirme_sayisi'] ?? 0),
                    'gorsel_url' => (string)($b['gorsel_url'] ?? ''),
                    'acik_mi' => ($b['acik_mi'] ?? true) !== false,
                ];
            }
        } catch (Exception $e) {}

        $yemekler = [];
        try {
            $yStmt = $pdo->query("SELECT * FROM `yemekler` LIMIT 1000");
            while ($r = $yStmt->fetch(PDO::FETCH_ASSOC)) {
                $b = satirCoz($r);
                if (($b['onayli_mi'] ?? true) === false || in_array(($b['onay_durumu'] ?? ''), ['beklemede', 'reddedildi'], true)) continue;
                $yemekler[] = $b;
            }
        } catch (Exception $e) {}

        $seoKayitlari = [];
        try {
            $sStmt = $pdo->query("SELECT * FROM `urun_seo_kayitlari` LIMIT 1000");
            while ($r = $sStmt->fetch(PDO::FETCH_ASSOC)) {
                $seoKayitlari[] = satirCoz($r);
            }
        } catch (Exception $e) {}

        $seoAyarlari = null;
        try {
            $aStmt = $pdo->prepare("SELECT * FROM `genel_ayarlar` WHERE id = 'seo_ayarlari' LIMIT 1");
            $aStmt->execute();
            $aSatir = $aStmt->fetch(PDO::FETCH_ASSOC);
            if ($aSatir) {
                $aVeri = satirCoz($aSatir);
                if (!$yetkiliSunucuMu) {
                    unset($aVeri['indexnow_anahtari']);
                }
                $seoAyarlari = $aVeri;
            }
        } catch (Exception $e) {}

        yanitVer([
            "durum" => "basarili",
            "yemekler" => $yemekler,
            "mutfaklar" => $mutfaklar,
            "seo_kayitlari" => $seoKayitlari,
            "seo_ayarlari" => $seoAyarlari,
        ]);
    }
