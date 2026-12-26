<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

function yeniDegerlendirmeBildirimiGonder($pdo, $sutunHaritasi, $degerlendirmeId, $veri) {
    try {
        $subeId = trim((string)($veri['sube_id'] ?? ''));
        $subeAdi = trim((string)($veri['sube_adi'] ?? ''));
        $mutfakAdi = trim((string)($veri['mutfak_adi'] ?? ''));
        $tur = strtolower(trim((string)($veri['tur'] ?? '')));
        $subeMi = ($tur === 'sube' || $subeId !== '');
        $hedefEtiket = $subeMi
            ? ($subeAdi !== '' ? " [{$subeAdi}]" : '')
            : ($mutfakAdi !== '' ? " [{$mutfakAdi}]" : '');

        $musteriAdi = trim((string)($veri['musteri_adi'] ?? 'Afyonlu Misafir'));
        if ($musteriAdi === '') $musteriAdi = 'Afyonlu Misafir';
        $lezzetPuani = (float)($veri['lezzet_puani'] ?? ($veri['puan'] ?? 0));
        $kuryePuani = (float)($veri['kurye_puani'] ?? 0);
        $hijyenPuani = (float)($veri['hijyen_puani'] ?? 0);
        $siparisKodu = trim((string)($veri['siparis_kodu'] ?? ($veri['siparis_id'] ?? ($veri['siparis_kimligi'] ?? ''))));
        $siparisEtiket = $siparisKodu !== '' ? " (#{$siparisKodu})" : '';
        $yorum = trim((string)($veri['yorum_metni'] ?? ($veri['yorum'] ?? '')));
        if ($yorum !== '') {
            if (function_exists('mb_strlen') && function_exists('mb_substr')) {
                $kisaYorum = mb_strlen($yorum, 'UTF-8') > 140 ? (mb_substr($yorum, 0, 140, 'UTF-8') . '...') : $yorum;
            } else {
                $kisaYorum = strlen($yorum) > 140 ? (substr($yorum, 0, 140) . '...') : $yorum;
            }
        } else {
            $kisaYorum = '';
        }

        $lezzetYazi = (floor($lezzetPuani) == $lezzetPuani) ? (string)(int)$lezzetPuani : (string)$lezzetPuani;
        $kuryeYazi = (floor($kuryePuani) == $kuryePuani) ? (string)(int)$kuryePuani : (string)$kuryePuani;
        $hijyenYazi = (floor($hijyenPuani) == $hijyenPuani) ? (string)(int)$hijyenPuani : (string)$hijyenPuani;
        $baslikTemel = $subeMi ? 'Yeni Şube Değerlendirmesi' : 'Yeni Değerlendirme';
        $baslik = $lezzetPuani > 0 ? "{$baslikTemel} ({$lezzetYazi}/5) ⭐" : "{$baslikTemel} ⭐";
        if ($kisaYorum !== '') {
            $mesaj = "{$musteriAdi}{$hedefEtiket}{$siparisEtiket}: {$kisaYorum}";
        } else {
            $parcalar = [];
            if ($lezzetPuani > 0) $parcalar[] = "lezzet {$lezzetYazi}/5";
            if ($kuryePuani > 0 && !$subeMi) $parcalar[] = "kurye {$kuryeYazi}/5";
            if ($hijyenPuani > 0 && $subeMi) $parcalar[] = "hijyen {$hijyenYazi}/5";
            $mesaj = $musteriAdi . $hedefEtiket . $siparisEtiket . (count($parcalar) > 0 ? (' ' . implode(', ', $parcalar)) : '') . ' puan verdi.';
        }

        $patronBildirimId = "pb_deg_" . $degerlendirmeId;
        tabloyaKaydet($pdo, 'patron_bildirimleri', $patronBildirimId, [
            'id' => $patronBildirimId,
            'tur' => 'yeni_degerlendirme',
            'baslik' => $baslik,
            'detay' => $mesaj,
            'ilgili_kimlik' => $degerlendirmeId,
            'ilgiliKimlik' => $degerlendirmeId,
            'hedef_sekme' => 'musteriler_yorumlar',
            'hedefSekme' => 'musteriler_yorumlar',
            'subeId' => $subeId,
            'okundu_mu' => false,
            'olusturma_tarihi' => date('c'),
        ], $sutunHaritasi);

        yoneticiBildirimFcmGonder($pdo, $baslik, $mesaj, [
            'bildirim_id' => $patronBildirimId,
            'tur' => 'yeni_degerlendirme',
            'degerlendirme_id' => $degerlendirmeId,
            'kaynak_tur' => $subeMi ? 'sube' : 'mutfak',
            'sube_id' => $subeId,
        ]);

        if ($subeMi && $subeId !== '') {
            sistemBildirimiOlusturVeFcmAt($pdo, $sutunHaritasi, [
                'baslik' => $baslik,
                'mesaj' => $mesaj,
                'tur' => 'degerlendirme',
                'oncelik' => 'normal',
                'hedef_rol' => 'sube',
                'hedef_id' => $subeId,
                'tiklama_eylemi' => 'yorumlar',
            ], true);
        }
    } catch (Exception $e) {}
}
