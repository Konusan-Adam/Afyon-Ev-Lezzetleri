<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'belge_kaydet') {
        if (!gecerliBelgeIdMu($belgeId)) yanitVer(["durum" => "hata", "mesaj" => "Gecersiz belge ID"], 400);
        $yeniVeri = isset($govde['veri']) && is_array($govde['veri'])
            ? $govde['veri']
            : ($koleksiyon === 'canli_trafik' && is_array($govde) ? $govde : []);

        $birlestir = true;
        if (isset($govde['birlestir'])) $birlestir = $govde['birlestir'] !== false;
        elseif (isset($govde['merge'])) $birlestir = $govde['merge'] !== false;

        $oncekiDurum = '';
        $oncekiKuryeId = '';
        $oncekiOdemeDurumu = '';
        $hazirlananPaylar = [];
        $mevcutSatir = null;
        $mevcutVeri = [];

        $pdo->beginTransaction();
        if ($birlestir) {
            $bul = $pdo->prepare("SELECT * FROM `$koleksiyon` WHERE id = ? FOR UPDATE");
            $bul->execute([$belgeId]);
            $mevcutSatir = $bul->fetch(PDO::FETCH_ASSOC);
            if ($mevcutSatir) {
                $mevcutVeri = satirCoz($mevcutSatir);
                $oncekiDurum = (string)($mevcutVeri['durum'] ?? '');
                $oncekiKuryeId = (string)($mevcutVeri['kurye_id'] ?? '');
                $oncekiOdemeDurumu = strtolower(trim((string)($mevcutVeri['odeme_durumu'] ?? ($mevcutVeri['odemeDurumu'] ?? ''))));
                $yeniVeri = array_merge($mevcutVeri, $yeniVeri);
            }
        }

        if ($koleksiyon === 'degerlendirmeler' && !$yetkiliSunucuMu) {
            $yeniVeri['onayli_mi'] = false;
            $yeniVeri['onay_durumu'] = 'beklemede';
            unset($yeniVeri['yonetici_yaniti'], $yeniVeri['yonetici_yanit_tarihi']);
        }

        if ($koleksiyon === 'toplu_siparis_talepleri') {
            if (!$yetkiliSunucuMu) {
                if (!empty($mevcutSatir)) {
                    $mevcutUstlenilen = max(0, (int)($mevcutVeri['alinan_miktar'] ?? ($mevcutVeri['ustlenilen_miktar'] ?? 0)));
                    if ($mevcutUstlenilen > 0 || ($yeniVeri['durum'] ?? '') !== 'iptal') {
                        $pdo->rollBack();
                        yanitVer(["durum" => "hata", "mesaj" => "Pay alimi baslamis talep yalnizca yonetim panelinden guncellenebilir"], 403);
                    }
                    $mevcutVeri['durum'] = 'iptal';
                    $yeniVeri = $mevcutVeri;
                } else {
                    $urunAdiTemiz = trim((string)($yeniVeri['urun_adi'] ?? ''));
                    if ($urunAdiTemiz === '') {
                        $pdo->rollBack();
                        yanitVer(["durum" => "hata", "mesaj" => "Urun adi zorunludur"], 400);
                    }
                    $izinliBirimler = ['adet', 'kg', 'porsiyon'];
                    $gelenBirim = (string)($yeniVeri['olcu_birimi'] ?? '');
                    $toplamMiktar = max(0, (int)($yeniVeri['toplam_miktar'] ?? 0));
                    if (!in_array($gelenBirim, $izinliBirimler, true) || $toplamMiktar <= 0) {
                        $pdo->rollBack();
                        yanitVer(["durum" => "hata", "mesaj" => "Gecersiz olcu birimi veya miktar"], 400);
                    }
                    $yeniVeri['kalan_miktar'] = $toplamMiktar;
                    $yeniVeri['ustlenilen_miktar'] = 0;
                    $yeniVeri['alinan_miktar'] = 0;
                    $yeniVeri['durum'] = 'acik';
                    if (trim((string)($yeniVeri['odeme_durumu'] ?? '')) === '') {
                        $yeniVeri['odeme_durumu'] = 'beklemede';
                    }
                }
            } elseif (empty($mevcutSatir)) {
                $urunAdiTemiz = trim((string)($yeniVeri['urun_adi'] ?? ''));
                if ($urunAdiTemiz === '') {
                    $pdo->rollBack();
                    yanitVer(["durum" => "hata", "mesaj" => "Urun adi zorunludur"], 400);
                }
                if (!isset($yeniVeri['alinan_miktar'])) {
                    $yeniVeri['alinan_miktar'] = max(0, (int)($yeniVeri['ustlenilen_miktar'] ?? 0));
                }
                if (trim((string)($yeniVeri['odeme_durumu'] ?? '')) === '') {
                    $yeniVeri['odeme_durumu'] = 'beklemede';
                }
            }
        }

        tabloyaKaydet($pdo, $koleksiyon, $belgeId, $yeniVeri, $TABLO_SUTUNLARI);

        if ($koleksiyon === 'toplu_siparis_talepleri' && $yetkiliSunucuMu && !empty($mevcutSatir)) {
            $yeniOdemeDurumu = strtolower(trim((string)($yeniVeri['odeme_durumu'] ?? ($yeniVeri['odemeDurumu'] ?? ''))));
            $yeniOdemeOnayli = in_array($yeniOdemeDurumu, ['odendi', 'onaylandi'], true);
            $oncekiOdemeOnayli = in_array($oncekiOdemeDurumu, ['odendi', 'onaylandi'], true);

            if ($yeniOdemeOnayli && !$oncekiOdemeOnayli) {
                $payStmt = $pdo->prepare("SELECT * FROM `toplu_siparis_paylari` WHERE talep_id = ? FOR UPDATE");
                $payStmt->execute([$belgeId]);
                while ($paySatir = $payStmt->fetch(PDO::FETCH_ASSOC)) {
                    $payVeri = satirCoz($paySatir);
                    $payDurum = strtolower(trim((string)($payVeri['durum'] ?? 'ustlenildi')));
                    if (in_array($payDurum, ['ustlenildi', 'odeme_bekliyor', 'beklemede', ''], true)) {
                        $payVeri['durum'] = 'hazirlaniyor';
                        $payVeri['odeme_durumu'] = $yeniOdemeDurumu;
                        $payVeri['guncellenme_tarihi'] = date('c');
                        tabloyaKaydet($pdo, 'toplu_siparis_paylari', (string)$payVeri['id'], $payVeri, $TABLO_SUTUNLARI);
                        $hazirlananPaylar[] = [
                            'mutfak_id' => (string)($payVeri['mutfak_id'] ?? ''),
                            'mutfak_adi' => (string)($payVeri['mutfak_adi'] ?? 'Mutfak'),
                            'miktar' => (float)($payVeri['alinan_miktar'] ?? ($payVeri['ustlenilen_miktar'] ?? 0)),
                            'birim' => (string)($payVeri['olcu_birimi'] ?? ($yeniVeri['olcu_birimi'] ?? 'adet')),
                        ];
                    }
                }
            }
        }

        $pdo->commit();

        if ($koleksiyon === 'canli_trafik' && mt_rand(1, 25) === 1) {
            try {
                $pdo->query("DELETE FROM `canli_trafik` WHERE guncellenme_tarihi < (NOW() - INTERVAL 24 HOUR)");
            } catch (Exception $e) {}
        }

        require __DIR__ . '/belge_kaydet_bildirim.php';
    }
