<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'sitemap_xml') {
        header("Content-Type: application/xml; charset=utf-8");
        header("Cache-Control: public, max-age=1800");
        $taban = "https://afyonevlezzetleri.com.tr";
        $xmlKacis = function ($v) {
            return htmlspecialchars((string)$v, ENT_XML1 | ENT_QUOTES, 'UTF-8');
        };
        $adresler = [
            [$taban . '/', 'daily', '1.0'],
            [$taban . '/llms.txt', 'weekly', '0.5'],
            [$taban . '/gizlilik-politikasi/', 'monthly', '0.3'],
            [$taban . '/kullanim-kosullari/', 'monthly', '0.3'],
        ];
        $gorulen = [];
        foreach ($adresler as $a) $gorulen[$a[0]] = true;
        $ekleUrl = function ($yol, $freq, $prio) use ($taban, &$adresler, &$gorulen) {
            $tam = $taban . $yol;
            if (!isset($gorulen[$tam])) {
                $gorulen[$tam] = true;
                $adresler[] = [$tam, $freq, $prio];
            }
        };

        try {
            $katStmt = $pdo->query("SELECT id, ad, slug, ek_veri FROM `kategoriler` LIMIT 100");
            while ($r = $katStmt->fetch(PDO::FETCH_ASSOC)) {
                $b = satirCoz($r);
                $slug = turkceSlugPhp($b['slug'] ?? ($b['ad'] ?? ''));
                if ($slug !== '' && $slug !== 'tumu' && $slug !== 'hepsi') {
                    $ekleUrl('/kategori/' . $slug, 'daily', '0.8');
                }
            }
        } catch (Exception $e) {}

        try {
            $mutStmt = $pdo->query("SELECT id, ad, mutfak_adi, ek_veri FROM `mutfaklar` LIMIT 400");
            $mutListe = [];
            $mutSayac = [];
            while ($r = $mutStmt->fetch(PDO::FETCH_ASSOC)) {
                $b = satirCoz($r);
                if (!empty($b['askida_mi']) || ($b['onayli_mi'] ?? true) === false || ($b['onay_durumu'] ?? '') === 'reddedildi') continue;
                $temel = turkceSlugPhp($b['slug'] ?? ($b['mutfak_adi'] ?? ($b['ad'] ?? '')));
                if ($temel !== '') {
                    $mutSayac[$temel] = ($mutSayac[$temel] ?? 0) + 1;
                    $mutListe[] = [$b, $temel];
                }
            }
            foreach ($mutListe as [$b, $temel]) {
                $slug = (empty($b['slug']) && ($mutSayac[$temel] ?? 0) > 1)
                    ? ($temel . '-' . substr(str_replace('-', '', turkceSlugPhp($b['id'] ?? '')), -4))
                    : $temel;
                $ekleUrl('/mutfak/' . $slug, 'daily', '0.85');
            }
        } catch (Exception $e) {}

        $seoSlugHaritasi = [];
        try {
            $seoStmt = $pdo->query("SELECT id, urun_id, slug, ek_veri FROM `urun_seo_kayitlari` LIMIT 1000");
            while ($sr = $seoStmt->fetch(PDO::FETCH_ASSOC)) {
                $sb = satirCoz($sr);
                $uId = (string)($sb['urun_id'] ?? ($sb['id'] ?? ''));
                $sSlug = turkceSlugPhp($sb['slug'] ?? '');
                if ($uId !== '' && $sSlug !== '') {
                    $seoSlugHaritasi[$uId] = $sSlug;
                }
            }
        } catch (Exception $e) {}

        try {
            $yemStmt = $pdo->query("SELECT id, baslik, ek_veri FROM `yemekler` LIMIT 800");
            $yemListe = [];
            $yemSayac = [];
            while ($r = $yemStmt->fetch(PDO::FETCH_ASSOC)) {
                $b = satirCoz($r);
                if (($b['stokta_var_mi'] ?? true) === false || !empty($b['tukendi_mi']) || ($b['onayli_mi'] ?? true) === false || in_array(($b['onay_durumu'] ?? ''), ['beklemede', 'reddedildi'], true)) continue;
                $seoSlug = $seoSlugHaritasi[(string)($b['id'] ?? '')] ?? '';
                $temel = $seoSlug !== '' ? $seoSlug : turkceSlugPhp($b['slug'] ?? ($b['baslik'] ?? ''));
                if ($temel !== '') {
                    $yemSayac[$temel] = ($yemSayac[$temel] ?? 0) + 1;
                    $yemListe[] = [$b, $temel, $seoSlug !== ''];
                }
            }
            foreach ($yemListe as [$b, $temel, $ozelSeoMu]) {
                $slug = (!$ozelSeoMu && empty($b['slug']) && ($yemSayac[$temel] ?? 0) > 1)
                    ? ($temel . '-' . substr(str_replace('-', '', turkceSlugPhp($b['id'] ?? '')), -4))
                    : $temel;
                $ekleUrl('/urun/' . $slug, 'daily', '0.9');
            }
        } catch (Exception $e) {}

        try {
            $subStmt = $pdo->query("SELECT id, ad, ek_veri FROM `gel_al_subeleri` LIMIT 100");
            while ($r = $subStmt->fetch(PDO::FETCH_ASSOC)) {
                $b = satirCoz($r);
                if (($b['acik_mi'] ?? true) === false) continue;
                $slug = turkceSlugPhp($b['slug'] ?? ($b['ad'] ?? ($b['id'] ?? '')));
                if ($slug !== '') $ekleUrl('/sube/' . $slug, 'weekly', '0.75');
            }
        } catch (Exception $e) {}

        echo "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
        echo "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
        foreach ($adresler as $a) {
            echo "  <url>\n    <loc>" . $xmlKacis($a[0]) . "</loc>\n    <changefreq>" . $a[1] . "</changefreq>\n    <priority>" . $a[2] . "</priority>\n  </url>\n";
        }
        echo "</urlset>\n";
        exit();
    }
