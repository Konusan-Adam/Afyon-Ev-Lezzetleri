<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

function disOlayPatronBildirimiKontrolEt($pdo, $sutunHaritasi, $koleksiyon, $belgeId, $veri, $mevcutSatir = null) {
    if (!empty($mevcutSatir)) return;
    try {
        $bildirimId = '';
        $tur = 'genel';
        $baslik = '';
        $detay = '';
        $hedefSekme = '';
        $ilgiliKimlik = $belgeId;

        if ($koleksiyon === 'hakedis_talepleri') {
            $mutfakAdi = trim((string)($veri['mutfak_adi'] ?? ($veri['isletme_adi'] ?? 'Bir Mutfak')));
            $tutar = (float)($veri['tutar'] ?? 0);
            $bildirimId = "pb_hak_" . $belgeId;
            $tur = 'hakedis_talebi';
            $baslik = 'Yeni Hakediş Ödeme Talebi 💰';
            $detay = $tutar > 0 ? "{$mutfakAdi} {$tutar} ₺ hakediş ödemesi talep etti." : "{$mutfakAdi} yeni hakediş talebi oluşturdu.";
            $hedefSekme = 'mutfaklar';
        } elseif ($koleksiyon === 'mutfak_afisleri') {
            $mutfakAdi = trim((string)($veri['mutfak_adi'] ?? 'Bir Mutfak'));
            $afisBaslik = trim((string)($veri['baslik'] ?? 'Yeni Vitrin Afişi'));
            $bildirimId = "pb_afis_" . $belgeId;
            $tur = 'mutfak_afis_talebi';
            $baslik = 'Yeni Mutfak Afiş Talebi 📣';
            $detay = "{$mutfakAdi} ({$afisBaslik}) onay bekliyor.";
            $hedefSekme = 'mutfak_afisleri';
        } elseif ($koleksiyon === 'coklu_menuler') {
            $mutfakAdi = trim((string)($veri['mutfak_adi'] ?? 'Bir Mutfak'));
            $menuBaslik = trim((string)($veri['baslik'] ?? 'Çoklu Menü'));
            $bildirimId = "pb_cm_" . $belgeId;
            $tur = 'yeni_yemek';
            $baslik = 'Yeni Çoklu Menü Onay Bekliyor 📦';
            $detay = "{$mutfakAdi} - {$menuBaslik} onay bekliyor.";
            $hedefSekme = 'coklu_menuler';
        } elseif ($koleksiyon === 'yemekler') {
            $onayli = $veri['onayli_mi'] ?? true;
            if ($onayli === false || $onayli === 0 || $onayli === '0') {
                $yemekAdi = trim((string)($veri['baslik'] ?? ($veri['ad'] ?? 'Yeni Yemek')));
                $bildirimId = "pb_yem_" . $belgeId;
                $tur = 'yeni_yemek';
                $baslik = 'Yeni Yemek Onay Bekliyor 🍲';
                $detay = "{$yemekAdi} menü onayı için bekliyor.";
                $hedefSekme = 'yemekler';
            }
        } elseif ($koleksiyon === 'mutfaklar') {
            $onayli = $veri['onayli_mi'] ?? true;
            $onayDurum = strtolower(trim((string)($veri['onay_durumu'] ?? '')));
            if ($onayli === false || $onayli === 0 || $onayli === '0' || $onayDurum === 'beklemede') {
                $mutfakAdi = trim((string)($veri['mutfak_adi'] ?? ($veri['ad'] ?? 'Yeni Mutfak')));
                $bildirimId = "pb_mut_" . $belgeId;
                $tur = 'yeni_mutfak';
                $baslik = 'Yeni Mutfak Başvurusu ⚠️';
                $detay = "{$mutfakAdi} mutfak kaydı oluşturdu. Onay bekliyor.";
                $hedefSekme = 'mutfaklar';
            }
        } elseif ($koleksiyon === 'kullanicilar') {
            $rol = strtolower(trim((string)($veri['rol'] ?? '')));
            $onayli = $veri['onayli_mi'] ?? true;
            if ($rol === 'kurye' && ($onayli === false || $onayli === 0 || $onayli === '0')) {
                $kuryeAdi = trim((string)($veri['ad_soyad'] ?? 'Yeni Kurye'));
                $bildirimId = "pb_kur_" . $belgeId;
                $tur = 'yeni_kurye';
                $baslik = 'Yeni Kurye Başvurusu 🛵';
                $detay = "{$kuryeAdi} kurye olmak için başvurdu. Onay bekliyor.";
                $hedefSekme = 'kuryeler';
            }
        }

        if ($bildirimId === '' || $baslik === '') return;

        tabloyaKaydet($pdo, 'patron_bildirimleri', $bildirimId, [
            'id' => $bildirimId,
            'tur' => $tur,
            'baslik' => $baslik,
            'detay' => $detay,
            'ilgili_kimlik' => $ilgiliKimlik,
            'ilgiliKimlik' => $ilgiliKimlik,
            'hedef_sekme' => $hedefSekme,
            'hedefSekme' => $hedefSekme,
            'okundu_mu' => false,
            'olusturma_tarihi' => date('c'),
        ], $sutunHaritasi);

        yoneticiBildirimFcmGonder($pdo, $baslik, $detay, [
            'bildirim_id' => $bildirimId,
            'tur' => $tur,
            'hedef_id' => $belgeId,
        ]);
    } catch (Exception $e) {}
}
