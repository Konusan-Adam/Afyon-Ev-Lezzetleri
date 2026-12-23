<?php
// Afyon Ev Lezzetleri — Ayrı SEO & Bot Karşılama Modülü
// sitemap_xml, robots_txt, llms_txt ve urun_seo_sayfasi çıktılarını üretir.

function seoHtmlKacis($deger) {
    return htmlspecialchars((string)$deger, ENT_QUOTES | ENT_HTML5, 'UTF-8');
}

function seoXmlKacis($deger) {
    return htmlspecialchars((string)$deger, ENT_XML1 | ENT_QUOTES, 'UTF-8');
}

function seoGuvenliUrl($hamUrl, $varsayilan, $taban) {
    $temiz = trim((string)$hamUrl);
    if ($temiz === '') return $varsayilan;
    if (stripos($temiz, 'https://') === 0 || stripos($temiz, 'http://') === 0) {
        return $temiz;
    }
    if (strpos($temiz, '/') === 0 && strpos($temiz, '//') !== 0) {
        return rtrim($taban, '/') . $temiz;
    }
    return $varsayilan;
}

function seoGuvenliJsonLd($veri) {
    return json_encode(
        $veri,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
    );
}

function seoMetinKirp($metin, $maks) {
    $temiz = trim((string)preg_replace('/\s+/', ' ', (string)$metin));
    if (function_exists('mb_strlen') && function_exists('mb_substr')) {
        if (mb_strlen($temiz, 'UTF-8') <= $maks) return $temiz;
        return rtrim(mb_substr($temiz, 0, max(1, $maks - 1), 'UTF-8')) . '…';
    }
    if (strlen($temiz) <= $maks) return $temiz;
    return rtrim(substr($temiz, 0, max(1, $maks - 1))) . '…';
}

function seoSssListesiCoz($yemek, $seoKaydi, $mutfakAdi) {
    $hamListe = [];
    if (!empty($seoKaydi['sss']) && is_array($seoKaydi['sss'])) {
        $hamListe = $seoKaydi['sss'];
    } elseif (!empty($seoKaydi['faq']) && is_array($seoKaydi['faq'])) {
        $hamListe = $seoKaydi['faq'];
    } elseif (!empty($seoKaydi['sss_json']) && is_string($seoKaydi['sss_json'])) {
        $cozulmus = json_decode($seoKaydi['sss_json'], true);
        if (is_array($cozulmus)) $hamListe = $cozulmus;
    }

    $sss = [];
    foreach ($hamListe as $oge) {
        if (!is_array($oge)) continue;
        $soru = trim((string)($oge['soru'] ?? ($oge['question'] ?? '')));
        $cevap = trim((string)($oge['cevap'] ?? ($oge['answer'] ?? '')));
        if ($soru !== '' && $cevap !== '') {
            $sss[] = ['soru' => $soru, 'cevap' => $cevap];
        }
        if (count($sss) >= 12) break;
    }
    if (count($sss) > 0) return $sss;

    $ad = (string)($yemek['baslik'] ?? ($seoKaydi['seo_baslik'] ?? 'Afyon Ev Lezzeti'));
    $fiyat = (float)($yemek['fiyat'] ?? 0);
    $birim = (string)($yemek['birim'] ?? 'porsiyon');
    $fiyatMetni = $fiyat > 0 ? (number_format($fiyat, 2, ',', '.') . ' TL (' . $birim . ')') : 'ürün sayfasındaki güncel fiyattan';

    return [
        [
            'soru' => $ad . ' fiyatı nedir ve nasıl sipariş verilir?',
            'cevap' => $ad . ', Afyon Ev Lezzetleri üzerinde ' . $fiyatMetni . ' sunulmaktadır. Adrese teslimat veya Gel-Al seçeneğiyle online sipariş verebilirsiniz.',
        ],
        [
            'soru' => $ad . ' nerede hazırlanır?',
            'cevap' => 'Ürün ' . ($mutfakAdi !== '' ? $mutfakAdi : 'doğrulanmış Afyonkarahisar yöresel mutfakları') . ' tarafından günlük ve taze olarak hazırlanır.',
        ],
        [
            'soru' => $ad . ' teslimat kapsamı nedir?',
            'cevap' => 'Tazeliği korumak amacıyla öncelikli olarak Afyonkarahisar merkez ve çevresindeki teslimat bölgelerine gönderilir.',
        ],
    ];
}

function seoRobotsTxtYanitla() {
    header("Content-Type: text/plain; charset=utf-8");
    header("Cache-Control: public, max-age=3600");
    $taban = "https://afyonevlezzetleri.com.tr";
    echo "User-agent: *\n";
    echo "Allow: /\n";
    echo "Allow: /urun/\n";
    echo "Allow: /urun-seo/\n";
    echo "Allow: /yemek/\n";
    echo "Allow: /mutfak/\n";
    echo "Allow: /kategori/\n";
    echo "Allow: /sube/\n";
    echo "Allow: /llms.txt\n";
    echo "Allow: /gizlilik-politikasi/\n";
    echo "Allow: /kullanim-kosullari/\n";
    echo "Disallow: /api/\n";
    echo "Disallow: /musteri\n\n";
    echo "Sitemap: {$taban}/sitemap.xml\n";
    exit();
}

function seoLlmsTxtYanitla($pdo) {
    header("Content-Type: text/plain; charset=utf-8");
    header("Cache-Control: public, max-age=1800");
    $taban = "https://afyonevlezzetleri.com.tr";

    echo "# Afyon Ev Lezzetleri\n\n";
    echo "> Afyonkarahisar yöresel ev yemekleri, haşhaşlı ve mercimekli bükme, katmer, keşkek ve ekmek kadayıfını doğrulanmış yöresel mutfaklardan adrese teslimat veya Gel-Al olarak sunan yerel sipariş platformu.\n\n";
    echo "## Temel Bağlantılar\n";
    echo "- [Ana Sayfa]({$taban}/)\n";
    echo "- [Site Haritası]({$taban}/sitemap.xml)\n";
    echo "- [Gizlilik Politikası]({$taban}/gizlilik-politikasi/)\n";
    echo "- [Kullanım Koşulları]({$taban}/kullanim-kosullari/)\n\n";

    try {
        $katStmt = $pdo->query("SELECT id, ad, slug, ek_veri FROM `kategoriler` LIMIT 40");
        $katSatirlari = [];
        while ($r = $katStmt->fetch(PDO::FETCH_ASSOC)) {
            $b = satirCoz($r);
            $ad = trim((string)($b['ad'] ?? ''));
            $slug = turkceSlugPhp($b['slug'] ?? $ad);
            if ($ad !== '' && $slug !== '' && $slug !== 'tumu' && $slug !== 'hepsi') {
                $katSatirlari[] = "- [{$ad}]({$taban}/kategori/{$slug})";
            }
        }
        if (count($katSatirlari) > 0) {
            echo "## Kategoriler\n" . implode("\n", $katSatirlari) . "\n\n";
        }
    } catch (Exception $e) {}

    try {
        $mutStmt = $pdo->query("SELECT id, ad, mutfak_adi, ek_veri FROM `mutfaklar` LIMIT 60");
        $mutSatirlari = [];
        while ($r = $mutStmt->fetch(PDO::FETCH_ASSOC)) {
            $b = satirCoz($r);
            if (!empty($b['askida_mi']) || ($b['onayli_mi'] ?? true) === false || ($b['onay_durumu'] ?? '') === 'reddedildi') continue;
            $ad = trim((string)($b['mutfak_adi'] ?? ($b['ad'] ?? '')));
            $slug = turkceSlugPhp($b['slug'] ?? ($ad !== '' ? $ad : ($b['id'] ?? '')));
            if ($ad !== '' && $slug !== '') {
                $mutSatirlari[] = "- [{$ad}]({$taban}/mutfak/{$slug})";
            }
        }
        if (count($mutSatirlari) > 0) {
            echo "## Yöresel Mutfaklar ve İşletmeler\n" . implode("\n", $mutSatirlari) . "\n\n";
        }
    } catch (Exception $e) {}

    try {
        $yemStmt = $pdo->query("SELECT id, baslik, fiyat, ek_veri FROM `yemekler` LIMIT 120");
        $yemSatirlari = [];
        while ($r = $yemStmt->fetch(PDO::FETCH_ASSOC)) {
            $b = satirCoz($r);
            if (($b['stokta_var_mi'] ?? true) === false || !empty($b['tukendi_mi']) || ($b['onayli_mi'] ?? true) === false) continue;
            $ad = trim((string)($b['baslik'] ?? ''));
            $slug = turkceSlugPhp($b['slug'] ?? ($ad !== '' ? $ad : ($b['id'] ?? '')));
            $fiyat = (float)($b['fiyat'] ?? 0);
            if ($ad !== '' && $slug !== '') {
                $ek = $fiyat > 0 ? (' — ' . number_format($fiyat, 2, '.', '') . ' TL') : '';
                $yemSatirlari[] = "- [{$ad}]({$taban}/urun/{$slug}){$ek}";
            }
        }
        if (count($yemSatirlari) > 0) {
            echo "## Öne Çıkan Ürünler\n" . implode("\n", $yemSatirlari) . "\n\n";
        }
    } catch (Exception $e) {}

    exit();
}

function seoUrunSayfasiYanitla($pdo, $hamSlug) {
    $taban = "https://afyonevlezzetleri.com.tr";
    $varsayilanGorsel = $taban . "/marka_logosu.jpg";
    $temizSlug = substr(turkceSlugPhp(urldecode((string)$hamSlug)), 0, 140);

    header("Content-Type: text/html; charset=utf-8");
    header("Vary: User-Agent");
    header("Cache-Control: public, max-age=300");

    $seoKaydi = null;
    $bulunanYemek = null;
    $mutfakAdi = 'Afyon Ev Lezzetleri';

    if ($temizSlug !== '') {
        try {
            $sStmt = $pdo->prepare("SELECT * FROM `urun_seo_kayitlari` WHERE slug = ? LIMIT 5");
            $sStmt->execute([$temizSlug]);
            while ($r = $sStmt->fetch(PDO::FETCH_ASSOC)) {
                $c = satirCoz($r);
                if (($c['aktif_mi'] ?? 1) !== 0 && ($c['aktif_mi'] ?? true) !== false && ($c['aktif_mi'] ?? '1') !== '0') {
                    $seoKaydi = $c;
                    break;
                }
            }
        } catch (Exception $e) {}

        try {
            $yStmt = $pdo->query("SELECT * FROM `yemekler` LIMIT 800");
            $yemekListe = [];
            $sayac = [];
            while ($r = $yStmt->fetch(PDO::FETCH_ASSOC)) {
                $b = satirCoz($r);
                $t = turkceSlugPhp($b['slug'] ?? ($b['baslik'] ?? ''));
                if ($t !== '') $sayac[$t] = ($sayac[$t] ?? 0) + 1;
                $yemekListe[] = [$b, $t];
            }
            foreach ($yemekListe as [$b, $t]) {
                $idSlug = turkceSlugPhp($b['id'] ?? '');
                $cokluSlug = (empty($b['slug']) && $t !== '' && ($sayac[$t] ?? 0) > 1)
                    ? ($t . '-' . substr(str_replace('-', '', $idSlug), -4))
                    : $t;
                if (
                    $cokluSlug === $temizSlug ||
                    $t === $temizSlug ||
                    $idSlug === $temizSlug ||
                    ($seoKaydi && !empty($seoKaydi['urun_id']) && (string)($b['id'] ?? '') === (string)$seoKaydi['urun_id'])
                ) {
                    $bulunanYemek = $b;
                    break;
                }
            }
        } catch (Exception $e) {}

        if (!$seoKaydi && $bulunanYemek && !empty($bulunanYemek['id'])) {
            try {
                $uStmt = $pdo->prepare("SELECT * FROM `urun_seo_kayitlari` WHERE urun_id = ? OR id = ? LIMIT 5");
                $uStmt->execute([(string)$bulunanYemek['id'], (string)$bulunanYemek['id']]);
                while ($r = $uStmt->fetch(PDO::FETCH_ASSOC)) {
                    $c = satirCoz($r);
                    if (($c['aktif_mi'] ?? 1) !== 0 && ($c['aktif_mi'] ?? true) !== false && ($c['aktif_mi'] ?? '1') !== '0') {
                        $seoKaydi = $c;
                        break;
                    }
                }
            } catch (Exception $e) {}
        }

        if ($bulunanYemek && !empty($bulunanYemek['mutfak_id'])) {
            try {
                $mStmt = $pdo->prepare("SELECT id, ad, mutfak_adi, ek_veri FROM `mutfaklar` WHERE id = ? LIMIT 1");
                $mStmt->execute([(string)$bulunanYemek['mutfak_id']]);
                $mSatir = $mStmt->fetch(PDO::FETCH_ASSOC);
                if ($mSatir) {
                    $mCoz = satirCoz($mSatir);
                    $mutfakAdi = trim((string)($mCoz['mutfak_adi'] ?? ($mCoz['ad'] ?? $mutfakAdi)));
                }
            } catch (Exception $e) {}
        }
    }

    if (!$bulunanYemek && !$seoKaydi) {
        http_response_code(404);
        $kanonik = $taban . '/urun/' . rawurlencode($temizSlug !== '' ? $temizSlug : 'urun');
        echo "<!doctype html><html lang=\"tr\"><head><meta charset=\"UTF-8\" /><meta name=\"robots\" content=\"noindex, follow\" />";
        echo "<title>Ürün Bulunamadı — Afyon Ev Lezzetleri</title>";
        echo "<link rel=\"canonical\" href=\"" . seoHtmlKacis($kanonik) . "\" /></head>";
        echo "<body style=\"font-family:system-ui,sans-serif;background:#130713;color:#f5eff7;padding:32px;\">";
        echo "<h1>Ürün Bulunamadı</h1><p><a href=\"{$taban}/\" style=\"color:#fbbf24;\">Ana Sayfaya Dön</a></p></body></html>";
        exit();
    }

    $urunId = (string)($bulunanYemek['id'] ?? ($seoKaydi['urun_id'] ?? ($seoKaydi['id'] ?? $temizSlug)));
    $urunAdi = trim((string)($bulunanYemek['baslik'] ?? ($seoKaydi['baslik'] ?? ($seoKaydi['seo_baslik'] ?? $temizSlug))));
    $kategori = trim((string)($bulunanYemek['kategori'] ?? ($seoKaydi['kategori'] ?? 'Yöresel Ev Lezzetleri')));
    $fiyat = (float)($bulunanYemek['fiyat'] ?? ($seoKaydi['fiyat'] ?? 0));
    $birim = trim((string)($bulunanYemek['birim'] ?? ($seoKaydi['birim'] ?? 'porsiyon')));
    $tukendi = !empty($bulunanYemek['tukendi_mi']) || ($bulunanYemek['stokta_var_mi'] ?? true) === false;
    $kanonikUrl = seoGuvenliUrl($seoKaydi['kanonik_url'] ?? ($seoKaydi['canonical_url'] ?? ''), $taban . '/urun/' . $temizSlug, $taban);

    $baslik = seoMetinKirp($seoKaydi['seo_baslik'] ?? ($seoKaydi['meta_title'] ?? ($urunAdi . ' Fiyatı & Siparişi — Afyon Ev Lezzetleri')), 70);
    $aciklama = seoMetinKirp($seoKaydi['seo_aciklama'] ?? ($seoKaydi['meta_description'] ?? ($bulunanYemek['aciklama'] ?? ($urunAdi . ' (' . $kategori . ') - ' . $mutfakAdi . ' mutfağından günlük taze ev yapımı sipariş.'))), 160);
    $ogBaslik = seoMetinKirp($seoKaydi['og_baslik'] ?? ($seoKaydi['og_title'] ?? $baslik), 80);
    $ogAciklama = seoMetinKirp($seoKaydi['og_aciklama'] ?? ($seoKaydi['og_description'] ?? $aciklama), 180);
    $ogGorsel = seoGuvenliUrl($seoKaydi['og_gorsel'] ?? ($seoKaydi['og_image'] ?? ($bulunanYemek['gorsel_url'] ?? '')), $varsayilanGorsel, $taban);

    $sssListesi = seoSssListesiCoz($bulunanYemek ?: ['baslik' => $urunAdi, 'fiyat' => $fiyat, 'birim' => $birim], $seoKaydi ?: [], $mutfakAdi);

    $teklif = [
        '@type' => 'Offer',
        'url' => $kanonikUrl,
        'priceCurrency' => 'TRY',
        'price' => number_format($fiyat, 2, '.', ''),
        'availability' => $tukendi ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
        'itemCondition' => 'https://schema.org/NewCondition',
        'seller' => [
            '@type' => 'FoodEstablishment',
            'name' => $mutfakAdi,
            'servesCuisine' => 'Yöresel Mutfak / Ev Lezzetleri',
        ],
    ];

    $jsonLd = [
        '@context' => 'https://schema.org',
        '@graph' => [
            [
                '@type' => 'Product',
                '@id' => $kanonikUrl . '#product',
                'name' => $urunAdi,
                'description' => $aciklama,
                'category' => $kategori,
                'image' => [$ogGorsel],
                'sku' => $urunId,
                'brand' => ['@type' => 'Brand', 'name' => 'Afyon Ev Lezzetleri'],
                'offers' => $teklif,
            ],
            [
                '@type' => 'MenuItem',
                '@id' => $kanonikUrl . '#menuitem',
                'name' => $urunAdi,
                'description' => $aciklama,
                'image' => $ogGorsel,
                'offers' => $teklif,
            ],
            [
                '@type' => 'FAQPage',
                '@id' => $kanonikUrl . '#faq',
                'mainEntity' => array_map(function ($s) {
                    return [
                        '@type' => 'Question',
                        'name' => $s['soru'],
                        'acceptedAnswer' => ['@type' => 'Answer', 'text' => $s['cevap']],
                    ];
                }, $sssListesi),
            ],
        ],
    ];

    $fiyatMetni = $fiyat > 0 ? (number_format($fiyat, 2, ',', '.') . ' TL / ' . $birim) : 'Güncel fiyat ürün sayfasında';
    echo "<!doctype html>\n<html lang=\"tr\">\n<head>\n";
    echo "  <meta charset=\"UTF-8\" />\n";
    echo "  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" />\n";
    echo "  <title>" . seoHtmlKacis($baslik) . "</title>\n";
    echo "  <meta name=\"description\" content=\"" . seoHtmlKacis($aciklama) . "\" />\n";
    if (!empty($seoKaydi['anahtar_kelimeler'])) {
        echo "  <meta name=\"keywords\" content=\"" . seoHtmlKacis($seoKaydi['anahtar_kelimeler']) . "\" />\n";
    }
    echo "  <meta name=\"robots\" content=\"index, follow, max-image-preview:large\" />\n";
    echo "  <meta property=\"og:type\" content=\"product\" />\n";
    echo "  <meta property=\"og:site_name\" content=\"Afyon Ev Lezzetleri\" />\n";
    echo "  <meta property=\"og:title\" content=\"" . seoHtmlKacis($ogBaslik) . "\" />\n";
    echo "  <meta property=\"og:description\" content=\"" . seoHtmlKacis($ogAciklama) . "\" />\n";
    echo "  <meta property=\"og:image\" content=\"" . seoHtmlKacis($ogGorsel) . "\" />\n";
    echo "  <meta property=\"og:url\" content=\"" . seoHtmlKacis($kanonikUrl) . "\" />\n";
    echo "  <meta name=\"twitter:card\" content=\"summary_large_image\" />\n";
    echo "  <meta name=\"twitter:title\" content=\"" . seoHtmlKacis($ogBaslik) . "\" />\n";
    echo "  <meta name=\"twitter:description\" content=\"" . seoHtmlKacis($ogAciklama) . "\" />\n";
    echo "  <meta name=\"twitter:image\" content=\"" . seoHtmlKacis($ogGorsel) . "\" />\n";
    echo "  <link rel=\"canonical\" href=\"" . seoHtmlKacis($kanonikUrl) . "\" />\n";
    echo "  <script type=\"application/ld+json\">" . seoGuvenliJsonLd($jsonLd) . "</script>\n";
    echo "</head>\n<body style=\"font-family:system-ui,-apple-system,sans-serif;background:#130713;color:#f5eff7;margin:0;padding:24px;line-height:1.6;\">\n";
    echo "  <main style=\"max-width:820px;margin:0 auto;\">\n";
    echo "    <img src=\"" . seoHtmlKacis($ogGorsel) . "\" alt=\"" . seoHtmlKacis($urunAdi) . "\" style=\"width:100%;max-height:420px;object-fit:cover;border-radius:16px;margin-bottom:20px;\" />\n";
    echo "    <h1>" . seoHtmlKacis($urunAdi) . "</h1>\n";
    echo "    <p style=\"color:#fbbf24;font-weight:700;font-size:18px;\">" . seoHtmlKacis($fiyatMetni) . "</p>\n";
    echo "    <p>" . seoHtmlKacis($aciklama) . "</p>\n";
    echo "    <p>Mutfak: <strong>" . seoHtmlKacis($mutfakAdi) . "</strong> &middot; Kategori: <strong>" . seoHtmlKacis($kategori) . "</strong></p>\n";
    echo "    <section aria-label=\"Sıkça Sorulan Sorular\"><h2>Sıkça Sorulan Sorular</h2>\n";
    foreach ($sssListesi as $s) {
        echo "      <h3>" . seoHtmlKacis($s['soru']) . "</h3><p>" . seoHtmlKacis($s['cevap']) . "</p>\n";
    }
    echo "    </section>\n";
    echo "    <p><a href=\"" . seoHtmlKacis($kanonikUrl) . "\" style=\"color:#fbbf24;font-weight:700;\">Ürünü Canlı Vitrinde Görüntüle</a></p>\n";
    echo "  </main>\n</body>\n</html>";
    exit();
}
