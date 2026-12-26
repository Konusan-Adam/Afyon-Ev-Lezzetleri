<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

function sistemHatasiKaydetVeBildir($pdo, $sutunHaritasi, $hataKodu, $mesaj, $kaynak, $uygulama, $tur = 'sistem_hatasi') {
    try {
        $temizMesaj = trim(preg_replace('/\s+/', ' ', (string)$mesaj));
        if ($temizMesaj === '') $temizMesaj = 'Bilinmeyen sistemsel hata';
        $temizMesaj = substr($temizMesaj, 0, 260);
        $temizKaynak = substr(trim((string)$kaynak) ?: '/', 0, 120);
        $temizUygulama = substr(trim((string)$uygulama) ?: 'Sunucu / API', 0, 60);
        $temizKod = preg_replace('/[^A-Za-z0-9\-]/', '', (string)$hataKodu);
        if ($temizKod === '') $temizKod = 'HT-' . strtoupper(substr(uniqid(), -6));

        $testMi = ($tur === 'test');
        if (!$testMi) {
            $kilitDosya = sys_get_temp_dir() . '/afy_err_' . md5($temizUygulama . '|' . $temizKaynak . '|' . substr($temizMesaj, 0, 120));
            $simdi = time();
            if (file_exists($kilitDosya) && ($simdi - (int)@file_get_contents($kilitDosya)) < 60) {
                return false;
            }
            @file_put_contents($kilitDosya, (string)$simdi, LOCK_EX);
        }

        $ozet = "[{$temizUygulama}] {$temizMesaj}";
        $simdiIso = date('c');

        $mevcutDurum = [];
        try {
            $s = $pdo->prepare("SELECT * FROM `genel_ayarlar` WHERE id = 'sistem_durumu' LIMIT 1");
            $s->execute();
            $satir = $s->fetch(PDO::FETCH_ASSOC);
            if ($satir) $mevcutDurum = satirCoz($satir);
        } catch (Exception $e) {}

        $otomatikAktif = $mevcutDurum['otomatik_hata_bildirimi'] ?? true;
        if (!$testMi && ($otomatikAktif === false || $otomatikAktif === 0 || $otomatikAktif === '0')) {
            return false;
        }

        $guncelDurum = array_merge($mevcutDurum, [
            'id' => 'sistem_durumu',
            'son_hata_ozeti' => $ozet,
            'son_hata_kaynagi' => $temizKaynak,
            'son_hata_zamani' => $simdiIso,
            'son_hata_kodu' => $temizKod,
            'guncellenme_tarihi' => $simdiIso,
        ]);
        tabloyaKaydet($pdo, 'genel_ayarlar', 'sistem_durumu', $guncelDurum, $sutunHaritasi);

        $bildirimId = 'pb_hata_' . preg_replace('/[^A-Za-z0-9]/', '', $temizKod);
        $baslik = $testMi ? "Test Hata Bildirimi ({$temizKod})" : "Sistem Hatası Algılandı ({$temizKod}) 🚨";
        $detay = "{$ozet} | Ekran: {$temizKaynak}";

        tabloyaKaydet($pdo, 'patron_bildirimleri', $bildirimId, [
            'id' => $bildirimId,
            'tur' => 'sistem_hatasi',
            'baslik' => $baslik,
            'detay' => $detay,
            'tarihSaat' => date('d.m.Y H:i:s'),
            'olusturma_tarihi' => $simdiIso,
            'okundu_mu' => false,
            'hedefSekme' => 'sistem_bakim_salteri',
            'hedef_sekme' => 'sistem_bakim_salteri',
            'ilgiliKimlik' => $temizKod,
            'ilgili_kimlik' => $temizKod,
        ], $sutunHaritasi);

        yoneticiBildirimFcmGonder($pdo, $baslik, $detay, [
            'bildirim_id' => $bildirimId,
            'tur' => 'sistem_hatasi',
            'hata_kodu' => $temizKod,
        ]);
        return true;
    } catch (Throwable $e) {
        return false;
    }
}
