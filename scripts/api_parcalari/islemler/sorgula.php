<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'sorgula') {
        $alan = isset($govde['alan']) ? trim((string)$govde['alan']) : (isset($_GET['alan']) ? trim((string)$_GET['alan']) : '');
        $deger = array_key_exists('deger', $govde) ? $govde['deger'] : (isset($_GET['deger']) ? $_GET['deger'] : null);
        $degerler = isset($govde['degerler']) && is_array($govde['degerler']) ? $govde['degerler'] : null;
        $belgeIdleri = isset($govde['belge_idleri']) && is_array($govde['belge_idleri']) ? $govde['belge_idleri'] : null;

        if ($belgeIdleri !== null) {
            $temizIdler = array_values(array_filter($belgeIdleri, 'gecerliBelgeIdMu'));
            if (count($temizIdler) === 0) yanitVer(["durum" => "basarili", "veriler" => []]);
            $yerTutucular = implode(',', array_fill(0, count($temizIdler), '?'));
            $stmt = $pdo->prepare("SELECT * FROM `$koleksiyon` WHERE id IN ($yerTutucular) LIMIT " . (int)$maks);
            $stmt->execute($temizIdler);
            $liste = [];
            while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $cozulen = satirCoz($satir);
                if ($koleksiyon === 'sistem_ayarlari' && ($cozulen['id'] ?? '') === 'smtp_ayarlari') {
                    $cozulen = smtpAyarlariniMaskeliGetir($pdo);
                }
                if ($koleksiyon === 'sistem_bildirimleri' && !$yetkiliSunucuMu && !bildirimMusteriyeUygunMu($cozulen)) continue;
                if ($koleksiyon === 'degerlendirmeler' && !$yetkiliSunucuMu && !degerlendirmeMusteriyeUygunMu($cozulen)) continue;
                $liste[] = $cozulen;
            }
            yanitVer(["durum" => "basarili", "veriler" => $liste]);
        }

        if ($alan === '') {
            yanitVer(["durum" => "hata", "mesaj" => "Sorgu alani belirtilmedi"], 400);
        }

        $fizikselSutunlar = tabloFizikselSutunlariAl($pdo, $koleksiyon);
        $siraSutun = ($fizikselSutunlar === null || isset($fizikselSutunlar['guncellenme_tarihi'])) ? 'guncellenme_tarihi' : 'id';
        $izinliSutunlar = array_merge(['id'], $TABLO_SUTUNLARI[$koleksiyon]);
        $sqlSutun = ($alan === '__name__') ? 'id' : $alan;
        $sqlSutunKullanilabilir = in_array($sqlSutun, $izinliSutunlar, true)
            && ($sqlSutun === 'id' || $fizikselSutunlar === null || isset($fizikselSutunlar[$sqlSutun]));

        if ($sqlSutunKullanilabilir && $degerler !== null) {
            $temizDegerler = array_values(array_filter($degerler, function ($v) {
                return $v !== null && !is_bool($v) && !is_array($v);
            }));
            if (count($temizDegerler) === 0) yanitVer(["durum" => "basarili", "veriler" => []]);
            $yerTutucular = implode(',', array_fill(0, count($temizDegerler), '?'));
            $stmt = $pdo->prepare("SELECT * FROM `$koleksiyon` WHERE `$sqlSutun` IN ($yerTutucular) ORDER BY `$siraSutun` DESC LIMIT " . (int)$maks . " OFFSET " . (int)$ofset);
            $stmt->execute($temizDegerler);
            $liste = [];
            $gorulenId = [];
            while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $cozulen = satirCoz($satir);
                if ($koleksiyon === 'sistem_ayarlari' && ($cozulen['id'] ?? '') === 'smtp_ayarlari') {
                    $cozulen = smtpAyarlariniMaskeliGetir($pdo);
                }
                if ($koleksiyon === 'sistem_bildirimleri' && !$yetkiliSunucuMu && !bildirimMusteriyeUygunMu($cozulen)) continue;
                if ($koleksiyon === 'degerlendirmeler' && !$yetkiliSunucuMu && !degerlendirmeMusteriyeUygunMu($cozulen)) continue;
                $gorulenId[$satir['id']] = true;
                $liste[] = $cozulen;
            }
            if ($sqlSutun !== 'id' && $ofset === 0 && count($liste) < $maks) {
                $ekStmt = $pdo->prepare("SELECT * FROM `$koleksiyon` WHERE `$sqlSutun` IS NULL ORDER BY `$siraSutun` DESC LIMIT 500");
                $ekStmt->execute();
                while ($satir = $ekStmt->fetch(PDO::FETCH_ASSOC)) {
                    if (isset($gorulenId[$satir['id']])) continue;
                    $belge = satirCoz($satir);
                    if ($koleksiyon === 'sistem_ayarlari' && ($belge['id'] ?? '') === 'smtp_ayarlari') {
                        $belge = smtpAyarlariniMaskeliGetir($pdo);
                    }
                    if ($koleksiyon === 'sistem_bildirimleri' && !$yetkiliSunucuMu && !bildirimMusteriyeUygunMu($belge)) continue;
                    if ($koleksiyon === 'degerlendirmeler' && !$yetkiliSunucuMu && !degerlendirmeMusteriyeUygunMu($belge)) continue;
                    $kayitDeger = isset($belge[$alan]) ? $belge[$alan] : null;
                    foreach ($temizDegerler as $aday) {
                        if (degerEslesirMi($kayitDeger, $aday)) {
                            $liste[] = $belge;
                            $gorulenId[$satir['id']] = true;
                            break;
                        }
                    }
                    if (count($liste) >= $maks) break;
                }
            }
            yanitVer(["durum" => "basarili", "veriler" => $liste]);
        }

        if ($sqlSutunKullanilabilir && $degerler === null && !is_bool($deger) && $deger !== null) {
            $stmt = $pdo->prepare("SELECT * FROM `$koleksiyon` WHERE `$sqlSutun` = ? ORDER BY `$siraSutun` DESC LIMIT " . (int)$maks . " OFFSET " . (int)$ofset);
            $stmt->execute([$deger]);
            $liste = [];
            $gorulenId = [];
            while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $cozulen = satirCoz($satir);
                if ($koleksiyon === 'sistem_ayarlari' && ($cozulen['id'] ?? '') === 'smtp_ayarlari') {
                    $cozulen = smtpAyarlariniMaskeliGetir($pdo);
                }
                if ($koleksiyon === 'sistem_bildirimleri' && !$yetkiliSunucuMu && !bildirimMusteriyeUygunMu($cozulen)) continue;
                if ($koleksiyon === 'degerlendirmeler' && !$yetkiliSunucuMu && !degerlendirmeMusteriyeUygunMu($cozulen)) continue;
                $gorulenId[$satir['id']] = true;
                $liste[] = $cozulen;
            }
            if ($sqlSutun !== 'id' && $ofset === 0 && count($liste) < $maks) {
                $ekStmt = $pdo->prepare("SELECT * FROM `$koleksiyon` WHERE `$sqlSutun` IS NULL ORDER BY `$siraSutun` DESC LIMIT 500");
                $ekStmt->execute();
                while ($satir = $ekStmt->fetch(PDO::FETCH_ASSOC)) {
                    if (isset($gorulenId[$satir['id']])) continue;
                    $belge = satirCoz($satir);
                    if ($koleksiyon === 'sistem_ayarlari' && ($belge['id'] ?? '') === 'smtp_ayarlari') {
                        $belge = smtpAyarlariniMaskeliGetir($pdo);
                    }
                    if ($koleksiyon === 'sistem_bildirimleri' && !$yetkiliSunucuMu && !bildirimMusteriyeUygunMu($belge)) continue;
                    if ($koleksiyon === 'degerlendirmeler' && !$yetkiliSunucuMu && !degerlendirmeMusteriyeUygunMu($belge)) continue;
                    $kayitDeger = isset($belge[$alan]) ? $belge[$alan] : null;
                    if (degerEslesirMi($kayitDeger, $deger)) {
                        $liste[] = $belge;
                        $gorulenId[$satir['id']] = true;
                        if (count($liste) >= $maks) break;
                    }
                }
            }
            yanitVer(["durum" => "basarili", "veriler" => $liste]);
        }

        $taramaLimiti = max($maks * 10, 2000);
        $stmt = $pdo->prepare("SELECT * FROM `$koleksiyon` ORDER BY `$siraSutun` DESC LIMIT " . (int)$taramaLimiti);
        $stmt->execute();
        $liste = [];
        $atlanan = 0;
        while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $belge = satirCoz($satir);
            if ($koleksiyon === 'sistem_ayarlari' && ($belge['id'] ?? '') === 'smtp_ayarlari') {
                $belge = smtpAyarlariniMaskeliGetir($pdo);
            }
            if ($koleksiyon === 'sistem_bildirimleri' && !$yetkiliSunucuMu && !bildirimMusteriyeUygunMu($belge)) continue;
            if ($koleksiyon === 'degerlendirmeler' && !$yetkiliSunucuMu && !degerlendirmeMusteriyeUygunMu($belge)) continue;
            $kayitDeger = ($alan === 'id' || $alan === '__name__') ? $satir['id'] : (isset($belge[$alan]) ? $belge[$alan] : null);
            $eslesiyor = false;
            if ($degerler !== null) {
                foreach ($degerler as $aday) {
                    if (degerEslesirMi($kayitDeger, $aday)) { $eslesiyor = true; break; }
                }
            } else {
                $eslesiyor = degerEslesirMi($kayitDeger, $deger);
            }
            if ($eslesiyor) {
                if ($atlanan < $ofset) {
                    $atlanan++;
                    continue;
                }
                $liste[] = $belge;
                if (count($liste) >= $maks) break;
            }
        }
        yanitVer(["durum" => "basarili", "veriler" => $liste]);
    }
