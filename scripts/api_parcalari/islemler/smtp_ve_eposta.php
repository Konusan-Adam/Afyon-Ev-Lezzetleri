<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'smtp_ayarlari_getir') {
        if (!$yetkiliSunucuMu) yanitVer(["durum" => "hata", "mesaj" => "Yetkisiz istek"], 403);
        yanitVer(["durum" => "basarili", "ayarlar" => smtpAyarlariniMaskeliGetir($pdo)]);
    }

    if ($islem === 'smtp_ayarlari_kaydet') {
        if (!$yetkiliSunucuMu) yanitVer(["durum" => "hata", "mesaj" => "Yetkisiz istek"], 403);
        $mevcut = smtpAyarlariniGetir($pdo);
        $yeniSunucu = trim((string)($govde['sunucu'] ?? $mevcut['sunucu']));
        $yeniPort = max(1, min(65535, (int)($govde['port'] ?? $mevcut['port'] ?? 465)));
        $yeniGuvenlik = strtolower(trim((string)($govde['guvenlik'] ?? $mevcut['guvenlik'] ?? 'ssl')));
        if (!in_array($yeniGuvenlik, ['ssl', 'tls', 'yok'], true)) $yeniGuvenlik = 'ssl';
        $yeniKullanici = trim((string)($govde['kullanici'] ?? $mevcut['kullanici']));
        $yeniGonderenAdi = trim((string)($govde['gonderen_adi'] ?? ($mevcut['gonderen_adi'] ?: 'Afyon Ev Lezzetleri')));
        $yeniGonderenEposta = trim((string)($govde['gonderen_eposta'] ?? $mevcut['gonderen_eposta']));
        if ($yeniGonderenEposta === '') $yeniGonderenEposta = $yeniKullanici;
        $yeniAktif = array_key_exists('aktif_mi', $govde) ? (bool)$govde['aktif_mi'] : (bool)$mevcut['aktif_mi'];
        $girilenSifre = isset($govde['sifre']) ? (string)$govde['sifre'] : '';
        $sonSifre = $girilenSifre !== '' ? $girilenSifre : $mevcut['sifre'];

        if ($yeniGonderenEposta !== '' && !epostaGecerliMi($yeniGonderenEposta)) {
            yanitVer(["durum" => "hata", "mesaj" => "Gönderen e-posta adresi geçersiz."], 400);
        }

        $kayit = [
            'id' => 'smtp_ayarlari',
            'aktif_mi' => $yeniAktif,
            'sunucu' => $yeniSunucu,
            'port' => $yeniPort,
            'guvenlik' => $yeniGuvenlik,
            'kullanici' => $yeniKullanici,
            'sifre' => $sonSifre,
            'gonderen_adi' => $yeniGonderenAdi,
            'gonderen_eposta' => $yeniGonderenEposta,
            'guncellenme_tarihi' => date('c'),
        ];
        tabloyaKaydet($pdo, 'sistem_ayarlari', 'smtp_ayarlari', $kayit, $TABLO_SUTUNLARI);
        yanitVer([
            "durum" => "basarili",
            "mesaj" => "SMTP ayarları güvenle kaydedildi.",
            "ayarlar" => smtpAyarlariniMaskeliGetir($pdo),
        ]);
    }

    if ($islem === 'smtp_test_gonder') {
        if (!$yetkiliSunucuMu) yanitVer(["durum" => "hata", "mesaj" => "Yetkisiz istek"], 403);
        $alici = trim((string)($govde['alici_eposta'] ?? ''));
        if (!epostaGecerliMi($alici)) {
            yanitVer(["durum" => "hata", "mesaj" => "Geçerli bir test e-posta adresi giriniz."], 400);
        }
        $ayar = smtpAyarlariniGetir($pdo);
        $sablon = sablonlaEpostaOlustur('test', ['gonderen_eposta' => $ayar['gonderen_eposta']]);
        $sonuc = smtpEpostaGonder($pdo, $alici, $sablon['konu'], $sablon['html']);
        if ($sonuc['basarili']) {
            yanitVer(["durum" => "basarili", "mesaj" => "Test e-postası {$alici} adresine başarıyla gönderildi."]);
        }
        yanitVer(["durum" => "hata", "mesaj" => $sonuc['mesaj']], 502);
    }

    if ($islem === 'eposta_gonder') {
        if (!$yetkiliSunucuMu) yanitVer(["durum" => "hata", "mesaj" => "Yetkisiz istek"], 403);
        $sablonAdi = strtolower(trim((string)($govde['sablon'] ?? 'genel')));
        $alici = trim((string)($govde['alici_eposta'] ?? ''));
        $hedefId = trim((string)($govde['hedef_id'] ?? ''));
        $telefon = trim((string)($govde['telefon'] ?? ''));
        $aliciAdi = trim((string)($govde['alici_adi'] ?? ''));
        $veri = isset($govde['veri']) && is_array($govde['veri']) ? $govde['veri'] : [];

        if (!epostaGecerliMi($alici)) {
            $alici = kullaniciEpostaBul($pdo, $hedefId, $telefon);
        }
        if (!epostaGecerliMi($alici)) {
            yanitVer(["durum" => "hata", "mesaj" => "Alıcıya ait geçerli bir e-posta adresi bulunamadı."], 400);
        }

        if ($sablonAdi === 'genel' && !empty($veri['konu']) && !empty($veri['html'])) {
            $sablon = [
                'konu' => trim((string)$veri['konu']),
                'html' => (string)$veri['html'],
            ];
        } else {
            $sablon = sablonlaEpostaOlustur($sablonAdi, $veri);
        }
        $sonuc = smtpEpostaGonder($pdo, $alici, $sablon['konu'], $sablon['html'], $aliciAdi);
        if ($sonuc['basarili']) {
            yanitVer(["durum" => "basarili", "mesaj" => "E-posta gönderildi."]);
        }
        yanitVer(["durum" => "hata", "mesaj" => $sonuc['mesaj']], 502);
    }
