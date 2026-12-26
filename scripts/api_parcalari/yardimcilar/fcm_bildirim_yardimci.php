<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

function hedefFcmTokenleriniTopla($pdo, $hedefRol, $hedefId = '') {
    $tokenler = [];
    $ekle = function ($t) use (&$tokenler) {
        $temiz = trim((string)$t);
        if ($temiz !== '') $tokenler[$temiz] = true;
    };

    try {
        if ($hedefId !== '') {
            if ($hedefRol === 'mutfak') {
                $s = $pdo->prepare("SELECT fcm_token FROM `mutfaklar` WHERE id = ? LIMIT 1");
                $s->execute([$hedefId]);
                $ekle($s->fetchColumn());
            } elseif ($hedefRol === 'sube') {
                $s = $pdo->prepare("SELECT fcm_token FROM `gel_al_subeleri` WHERE id = ? LIMIT 1");
                $s->execute([$hedefId]);
                $ekle($s->fetchColumn());
            }
            $s2 = $pdo->prepare("SELECT DISTINCT fcm_token FROM `kullanicilar` WHERE (id = ? OR telefon = ? OR isletme_id = ?) AND fcm_token IS NOT NULL AND fcm_token != '' LIMIT 10");
            $s2->execute([$hedefId, $hedefId, $hedefId]);
            while ($r = $s2->fetch(PDO::FETCH_ASSOC)) $ekle($r['fcm_token'] ?? '');
            return array_keys($tokenler);
        }

        if ($hedefRol === 'admin') {
            $s = $pdo->query("SELECT DISTINCT fcm_token FROM `kullanicilar` WHERE rol IN ('admin', 'patron') AND fcm_token IS NOT NULL AND fcm_token != '' LIMIT 30");
            while ($r = $s->fetch(PDO::FETCH_ASSOC)) $ekle($r['fcm_token'] ?? '');
        } elseif ($hedefRol === 'mutfak') {
            $s1 = $pdo->query("SELECT DISTINCT fcm_token FROM `mutfaklar` WHERE fcm_token IS NOT NULL AND fcm_token != '' LIMIT 200");
            while ($r = $s1->fetch(PDO::FETCH_ASSOC)) $ekle($r['fcm_token'] ?? '');
            $s2 = $pdo->query("SELECT DISTINCT fcm_token FROM `kullanicilar` WHERE rol IN ('ev_mutfagi', 'ticari_restoran', 'mutfak', 'asci') AND fcm_token IS NOT NULL AND fcm_token != '' LIMIT 200");
            while ($r = $s2->fetch(PDO::FETCH_ASSOC)) $ekle($r['fcm_token'] ?? '');
        } elseif ($hedefRol === 'sube') {
            $s1 = $pdo->query("SELECT DISTINCT fcm_token FROM `gel_al_subeleri` WHERE fcm_token IS NOT NULL AND fcm_token != '' LIMIT 100");
            while ($r = $s1->fetch(PDO::FETCH_ASSOC)) $ekle($r['fcm_token'] ?? '');
            $s2 = $pdo->query("SELECT DISTINCT fcm_token FROM `kullanicilar` WHERE rol IN ('sube', 'gel_al_sube', 'sube_admin', 'sube_yetkilisi') AND fcm_token IS NOT NULL AND fcm_token != '' LIMIT 100");
            while ($r = $s2->fetch(PDO::FETCH_ASSOC)) $ekle($r['fcm_token'] ?? '');
        } elseif ($hedefRol === 'kurye') {
            $s = $pdo->query("SELECT DISTINCT fcm_token FROM `kullanicilar` WHERE rol = 'kurye' AND fcm_token IS NOT NULL AND fcm_token != '' LIMIT 150");
            while ($r = $s->fetch(PDO::FETCH_ASSOC)) $ekle($r['fcm_token'] ?? '');
        } elseif ($hedefRol === 'musteri') {
            $s = $pdo->query("SELECT DISTINCT fcm_token FROM `kullanicilar` WHERE rol = 'musteri' AND fcm_token IS NOT NULL AND fcm_token != '' LIMIT 300");
            while ($r = $s->fetch(PDO::FETCH_ASSOC)) $ekle($r['fcm_token'] ?? '');
        } else {
            $s1 = $pdo->query("SELECT DISTINCT fcm_token FROM `kullanicilar` WHERE fcm_token IS NOT NULL AND fcm_token != '' LIMIT 300");
            while ($r = $s1->fetch(PDO::FETCH_ASSOC)) $ekle($r['fcm_token'] ?? '');
            $s2 = $pdo->query("SELECT DISTINCT fcm_token FROM `mutfaklar` WHERE fcm_token IS NOT NULL AND fcm_token != '' LIMIT 150");
            while ($r = $s2->fetch(PDO::FETCH_ASSOC)) $ekle($r['fcm_token'] ?? '');
            $s3 = $pdo->query("SELECT DISTINCT fcm_token FROM `gel_al_subeleri` WHERE fcm_token IS NOT NULL AND fcm_token != '' LIMIT 100");
            while ($r = $s3->fetch(PDO::FETCH_ASSOC)) $ekle($r['fcm_token'] ?? '');
        }
    } catch (Exception $e) {}

    return array_keys($tokenler);
}

function sistemBildirimiOlusturVeFcmAt($pdo, $sutunHaritasi, $alanlar, $fcmGonder = true) {
    try {
        $id = isset($alanlar['id']) && $alanlar['id'] !== ''
            ? (string)$alanlar['id']
            : ('sb_' . str_replace('.', '', uniqid('', true)));
        $hedefRol = strtolower(trim((string)($alanlar['hedef_rol'] ?? 'tumu')));
        $hedefId = trim((string)($alanlar['hedef_id'] ?? ''));
        $baslik = trim((string)($alanlar['baslik'] ?? 'Afyon Ev Lezzetleri'));
        $mesaj = trim((string)($alanlar['mesaj'] ?? ''));
        if ($baslik === '' || $mesaj === '') return null;

        $kayit = [
            'id' => $id,
            'baslik' => $baslik,
            'mesaj' => $mesaj,
            'tur' => (string)($alanlar['tur'] ?? 'sistem'),
            'oncelik' => (string)($alanlar['oncelik'] ?? 'normal'),
            'hedef_rol' => $hedefRol,
            'hedef_id' => $hedefId,
            'gonderen_rol' => (string)($alanlar['gonderen_rol'] ?? 'sistem'),
            'gonderen_adi' => (string)($alanlar['gonderen_adi'] ?? 'Afyon Ev Lezzetleri'),
            'tiklama_eylemi' => (string)($alanlar['tiklama_eylemi'] ?? ''),
            'hedef_url' => (string)($alanlar['hedef_url'] ?? ''),
            'fcm_gonderildi_mi' => $fcmGonder ? 1 : 0,
            'aktif_mi' => 1,
            'bitis_tarihi' => (string)($alanlar['bitis_tarihi'] ?? ''),
            'olusturma_tarihi' => (string)($alanlar['olusturma_tarihi'] ?? date('c')),
        ];
        tabloyaKaydet($pdo, 'sistem_bildirimleri', $id, $kayit, $sutunHaritasi);

        if ($fcmGonder) {
            $tokenler = hedefFcmTokenleriniTopla($pdo, $hedefRol, $hedefId);
            foreach ($tokenler as $token) {
                fcmBildirimGonder($token, $baslik, $mesaj, [
                    'bildirim_id' => $id,
                    'tur' => $kayit['tur'],
                    'hedef_rol' => $hedefRol,
                ]);
            }
        }
        return $id;
    } catch (Exception $e) {
        return null;
    }
}
