<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'sistem_bildirimi_yayinla') {
        if (!$yetkiliSunucuMu) {
            yanitVer(["durum" => "hata", "mesaj" => "Bildirim yayinlamak icin yetki anahtari gereklidir"], 403);
        }
        $baslik = trim((string)($govde['baslik'] ?? ''));
        $mesaj = trim((string)($govde['mesaj'] ?? ''));
        if ($baslik === '' || $mesaj === '') {
            yanitVer(["durum" => "hata", "mesaj" => "Baslik ve mesaj alanlari zorunludur"], 400);
        }
        $izinliRoller = ['tumu', 'musteri', 'mutfak', 'sube', 'kurye', 'admin'];
        $hedefRol = strtolower(trim((string)($govde['hedef_rol'] ?? 'tumu')));
        if (!in_array($hedefRol, $izinliRoller, true)) {
            yanitVer(["durum" => "hata", "mesaj" => "Gecersiz hedef_rol"], 400);
        }
        $fcmGonder = !isset($govde['fcm_gonder_mi']) || (bool)$govde['fcm_gonder_mi'];
        $yeniBildirimId = sistemBildirimiOlusturVeFcmAt($pdo, $TABLO_SUTUNLARI, [
            'id' => isset($govde['id']) ? (string)$govde['id'] : '',
            'baslik' => $baslik,
            'mesaj' => $mesaj,
            'tur' => (string)($govde['tur'] ?? 'sistem'),
            'oncelik' => (string)($govde['oncelik'] ?? 'normal'),
            'hedef_rol' => $hedefRol,
            'hedef_id' => (string)($govde['hedef_id'] ?? ''),
            'gonderen_rol' => (string)($govde['gonderen_rol'] ?? 'admin'),
            'gonderen_adi' => (string)($govde['gonderen_adi'] ?? 'Afyon Ev Lezzetleri'),
            'tiklama_eylemi' => (string)($govde['tiklama_eylemi'] ?? ''),
            'hedef_url' => (string)($govde['hedef_url'] ?? ''),
            'bitis_tarihi' => (string)($govde['bitis_tarihi'] ?? ''),
        ], $fcmGonder);
        yanitVer(["durum" => "basarili", "bildirim_id" => $yeniBildirimId]);
    }
