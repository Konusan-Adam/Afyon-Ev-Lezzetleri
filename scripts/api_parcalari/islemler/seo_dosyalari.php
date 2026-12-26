<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    $seoBotYolu = __DIR__ . '/../../seo_bot_yardimcisi.php';

    if ($islem === 'robots_txt') {
        if (file_exists($seoBotYolu)) {
            require_once $seoBotYolu;
            seoRobotsTxtYanitla();
        }
        header("Content-Type: text/plain; charset=utf-8");
        echo "User-agent: *\nAllow: /\nAllow: /urun/\nAllow: /llms.txt\nDisallow: /api/\nDisallow: /musteri\n\nSitemap: https://afyonevlezzetleri.com.tr/sitemap.xml\n";
        exit();
    }

    if ($islem === 'llms_txt') {
        if (file_exists($seoBotYolu)) {
            require_once $seoBotYolu;
            seoLlmsTxtYanitla($pdo);
        }
        header("Content-Type: text/plain; charset=utf-8");
        echo "# Afyon Ev Lezzetleri\n\n> Afyonkarahisar yöresel ev yemeklerini doğrulanmış yöresel mutfaklardan sunan yerel sipariş platformu.\n";
        exit();
    }

    if ($islem === 'urun_seo_sayfasi') {
        if (file_exists($seoBotYolu)) {
            require_once $seoBotYolu;
            $seoSlug = isset($_GET['slug']) ? (string)$_GET['slug'] : (isset($govde['slug']) ? (string)$govde['slug'] : '');
            seoUrunSayfasiYanitla($pdo, $seoSlug);
        }
        yanitVer(["durum" => "hata", "mesaj" => "SEO modulu yuklu degil"], 503);
    }
