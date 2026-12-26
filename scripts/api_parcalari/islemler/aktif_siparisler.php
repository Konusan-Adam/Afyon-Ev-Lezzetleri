<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'aktif_siparisler_getir') {
        try {
            $pdo->exec("SET SESSION group_concat_max_len = 1048576");
        } catch (Exception $e) {}

        if ($koleksiyon === 'patron_bildirimleri') {
            $bildirimSutunlari = tabloFizikselSutunlariAl($pdo, 'patron_bildirimleri');
            $guncellemeVarMi = ($bildirimSutunlari === null || isset($bildirimSutunlari['guncellenme_tarihi']));
            $siraSutun = $guncellemeVarMi ? 'guncellenme_tarihi' : 'id';
            $zamanIfade = $guncellemeVarMi ? "COALESCE(CAST(guncellenme_tarihi AS CHAR), '')" : "''";
            $maxZamanIfade = $guncellemeVarMi ? "COALESCE(CAST(MAX(guncellenme_tarihi) AS CHAR), '')" : "''";
            $sonZaman = isset($_GET['son_zaman']) ? (string)$_GET['son_zaman'] : (isset($govde['son_zaman']) ? (string)$govde['son_zaman'] : '');
            $kontrolStmt = $pdo->query("SELECT COUNT(*) AS adet, {$maxZamanIfade} AS son_t, MD5(COALESCE(GROUP_CONCAT(CONCAT(id, ':', {$zamanIfade}) ORDER BY id SEPARATOR '|'), '')) AS imza FROM `patron_bildirimleri`");
            $ozet = $kontrolStmt->fetch(PDO::FETCH_ASSOC);
            $imza = ($ozet['adet'] ?? 0) . '|' . ($ozet['son_t'] ?? '') . '|' . ($ozet['imza'] ?? '');
            if ($sonZaman !== '' && $imza === $sonZaman) {
                yanitVer(["durum" => "basarili", "degisiklik_var" => false, "sunucu_zamani" => $imza]);
            }
            $stmt = $pdo->prepare("SELECT * FROM `patron_bildirimleri` ORDER BY `$siraSutun` DESC LIMIT " . (int)min($maks, 150) . " OFFSET " . (int)$ofset);
            $stmt->execute();
            $liste = [];
            while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $liste[] = satirCoz($satir);
            }
            yanitVer(["durum" => "basarili", "degisiklik_var" => true, "tam_liste" => ($ofset === 0), "sunucu_zamani" => $imza, "veriler" => $liste]);
        }

        $tablo = ($koleksiyon === 'sube_siparisleri') ? 'sube_siparisleri' : 'siparisler';
        $tabloSutunlari = tabloFizikselSutunlariAl($pdo, $tablo);
        $kuryeSutunVarMi = ($tabloSutunlari === null || isset($tabloSutunlari['kurye_id']));
        $durumSutunVarMi = ($tabloSutunlari === null || isset($tabloSutunlari['durum']));
        $mutfakSutunVarMi = ($tabloSutunlari === null || isset($tabloSutunlari['mutfak_id']));
        $subeSutunVarMi = ($tabloSutunlari === null || isset($tabloSutunlari['sube_id']));
        $guncellemeSutunVarMi = ($tabloSutunlari === null || isset($tabloSutunlari['guncellenme_tarihi']));
        $siraSutun = $guncellemeSutunVarMi ? 'guncellenme_tarihi' : 'id';

        $mutfakId = isset($_GET['mutfak_id']) ? trim((string)$_GET['mutfak_id']) : (isset($govde['mutfak_id']) ? trim((string)$govde['mutfak_id']) : '');
        $hamMutfakIdleri = isset($_GET['mutfak_idleri']) ? $_GET['mutfak_idleri'] : (isset($govde['mutfak_idleri']) ? $govde['mutfak_idleri'] : '');
        $mutfakIdListesi = [];
        if ($mutfakId !== '') {
            $mutfakIdListesi[$mutfakId] = true;
        }
        if (is_array($hamMutfakIdleri)) {
            foreach ($hamMutfakIdleri as $mid) {
                $temiz = trim((string)$mid);
                if ($temiz !== '') $mutfakIdListesi[$temiz] = true;
            }
        } elseif (is_string($hamMutfakIdleri) && trim($hamMutfakIdleri) !== '') {
            foreach (explode(',', $hamMutfakIdleri) as $mid) {
                $temiz = trim($mid);
                if ($temiz !== '') $mutfakIdListesi[$temiz] = true;
            }
        }
        $mutfakIdDizisi = array_keys($mutfakIdListesi);

        $subeId = isset($_GET['sube_id']) ? trim((string)$_GET['sube_id']) : (isset($govde['sube_id']) ? trim((string)$govde['sube_id']) : '');
        $kuryeId = isset($_GET['kurye_id']) ? trim((string)$_GET['kurye_id']) : (isset($govde['kurye_id']) ? trim((string)$govde['kurye_id']) : '');
        $sonZaman = isset($_GET['son_zaman']) ? (string)$_GET['son_zaman'] : (isset($govde['son_zaman']) ? (string)$govde['son_zaman'] : '');

        $kosullar = ["1=1"];
        if ($durumSutunVarMi) {
            $kosullar = ["COALESCE(`durum`, '') NOT IN ('teslim_edildi', 'teslim', 'tamamlandi', 'iptal', 'iptal_edildi', 'reddedildi', 'iade', 'iade_edildi', 'arsivlendi')"];
        }
        $parametreler = [];

        if (count($mutfakIdDizisi) === 1 && $tablo === 'siparisler' && $mutfakSutunVarMi) {
            $kosullar[] = "(`mutfak_id` = ? OR `mutfak_id` IS NULL)";
            $parametreler[] = $mutfakIdDizisi[0];
        } elseif (count($mutfakIdDizisi) > 1 && $tablo === 'siparisler' && $mutfakSutunVarMi) {
            $yerTutucu = implode(',', array_fill(0, count($mutfakIdDizisi), '?'));
            $kosullar[] = "(`mutfak_id` IN ($yerTutucu) OR `mutfak_id` IS NULL)";
            foreach ($mutfakIdDizisi as $mid) {
                $parametreler[] = $mid;
            }
        }
        if ($subeId !== '' && $tablo === 'sube_siparisleri' && $subeSutunVarMi) {
            $kosullar[] = "(`sube_id` = ? OR `sube_id` IS NULL)";
            $parametreler[] = $subeId;
        }
        if ($kuryeId !== '') {
            if ($tablo === 'siparisler' && $kuryeSutunVarMi) {
                $beklemedeHaricKosul = $durumSutunVarMi ? " AND COALESCE(`durum`, '') != 'beklemede'" : "";
                $kosullar[] = "(`kurye_id` = ? OR (COALESCE(`kurye_id`, '') IN ('', '0', 'null'){$beklemedeHaricKosul}))";
                $parametreler[] = $kuryeId;
            } elseif ($tablo === 'sube_siparisleri' && $durumSutunVarMi) {
                $kosullar[] = "COALESCE(`durum`, '') IN ('', 'teslime_hazir', 'paketlendi', 'kuryede', 'yolda')";
            }
        }

        $whereSql = implode(' AND ', $kosullar);
        $imzaDurumParcasi = $durumSutunVarMi ? ", ':', COALESCE(`durum`,'')" : "";
        $imzaKuryeParcasi = $kuryeSutunVarMi ? ", ':', COALESCE(`kurye_id`,'')" : "";
        $imzaZamanParcasi = $guncellemeSutunVarMi ? ", ':', COALESCE(CAST(`guncellenme_tarihi` AS CHAR),'')" : "";
        $maxZamanIfade = $guncellemeSutunVarMi ? "COALESCE(CAST(MAX(`guncellenme_tarihi`) AS CHAR), '')" : "''";
        $kontrolSql = "SELECT COUNT(*) AS adet, {$maxZamanIfade} AS son_t, MD5(COALESCE(GROUP_CONCAT(CONCAT(`id`{$imzaDurumParcasi}{$imzaKuryeParcasi}{$imzaZamanParcasi}) ORDER BY `id` SEPARATOR '|'), '')) AS imza FROM `$tablo` WHERE $whereSql";
        $kontrolStmt = $pdo->prepare($kontrolSql);
        $kontrolStmt->execute($parametreler);
        $ozet = $kontrolStmt->fetch(PDO::FETCH_ASSOC);
        $yeniImza = ($ozet['adet'] ?? 0) . '|' . ($ozet['son_t'] ?? '') . '|' . ($ozet['imza'] ?? '');

        if ($sonZaman !== '' && $yeniImza === $sonZaman) {
            yanitVer(["durum" => "basarili", "degisiklik_var" => false, "sunucu_zamani" => $yeniImza]);
        }

        $stmt = $pdo->prepare("SELECT * FROM `$tablo` WHERE $whereSql ORDER BY `$siraSutun` DESC LIMIT " . (int)$maks . " OFFSET " . (int)$ofset);
        $stmt->execute($parametreler);
        $bitmisDurumlar = ['teslim_edildi', 'teslim', 'tamamlandi', 'iptal', 'iptal_edildi', 'reddedildi', 'iade', 'iade_edildi', 'arsivlendi'];
        $liste = [];
        while ($satir = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $cozulen = satirCoz($satir);
            $cDurum = strtolower(trim((string)($cozulen['durum'] ?? '')));
            $cAsama = strtolower(trim((string)($cozulen['asama'] ?? '')));
            $cTeslim = $cozulen['teslim_edildi_mi'] ?? false;
            $cTamam = $cozulen['tamamlandi_mi'] ?? false;
            $cIptal = $cozulen['iptal_mi'] ?? false;
            if (
                in_array($cDurum, $bitmisDurumlar, true) ||
                in_array($cAsama, $bitmisDurumlar, true) ||
                $cTeslim === true || $cTeslim === 1 || $cTeslim === '1' || $cTeslim === 'true' ||
                $cTamam === true || $cTamam === 1 || $cTamam === '1' || $cTamam === 'true' ||
                $cIptal === true || $cIptal === 1 || $cIptal === '1' || $cIptal === 'true'
            ) {
                continue;
            }
            if (count($mutfakIdDizisi) > 0 && $tablo === 'siparisler') {
                $kayitMutfak = trim((string)($cozulen['mutfak_id'] ?? ($cozulen['mutfakId'] ?? '')));
                if ($kayitMutfak === '' || !in_array($kayitMutfak, $mutfakIdDizisi, true)) {
                    continue;
                }
            }
            if ($subeId !== '' && $tablo === 'sube_siparisleri') {
                $kayitSube = trim((string)($cozulen['sube_id'] ?? ($cozulen['subeId'] ?? '')));
                if ($kayitSube === '' || $kayitSube !== $subeId) {
                    continue;
                }
            }
            $liste[] = $cozulen;
        }
        yanitVer([
            "durum" => "basarili",
            "degisiklik_var" => true,
            "tam_liste" => ($ofset === 0),
            "sunucu_zamani" => $yeniImza,
            "veriler" => $liste
        ]);
    }
