<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'toplu_siparis_pay_al') {
        $talepId = isset($govde['talep_id']) ? (string)$govde['talep_id'] : '';
        $mutfakId = isset($govde['mutfak_id']) ? (string)$govde['mutfak_id'] : '';
        $mutfakAdi = isset($govde['mutfak_adi']) ? trim((string)$govde['mutfak_adi']) : '';
        $alinanMiktar = isset($govde['alinan_miktar']) ? (int)$govde['alinan_miktar'] : 0;
        $standartOnay = !empty($govde['standart_onaylandi_mi']);

        if (!gecerliBelgeIdMu($talepId) || !gecerliBelgeIdMu($mutfakId) || $alinanMiktar <= 0 || !$standartOnay) {
            yanitVer(["durum" => "hata", "mesaj" => "Gecersiz pay parametreleri veya standart gramaj onayi eksik"], 400);
        }

        $pdo->beginTransaction();

        $mStmt = $pdo->prepare("SELECT * FROM `mutfaklar` WHERE id = ? LIMIT 1");
        $mStmt->execute([$mutfakId]);
        $mutfakSatir = $mStmt->fetch(PDO::FETCH_ASSOC);
        if (!$mutfakSatir) {
            $pdo->rollBack();
            yanitVer(["durum" => "hata", "mesaj" => "Mutfak kaydi bulunamadi"], 404);
        }
        $mutfakVeri = satirCoz($mutfakSatir);
        $evrakOnayli = function ($deger) {
            return $deger === true || $deger === 1 || $deger === '1' || $deger === 'true';
        };
        if (
            !$evrakOnayli($mutfakVeri['hijyen_onayli_mi'] ?? false) ||
            !(
                $evrakOnayli($mutfakVeri['esnaf_muafiyet_onayli_mi'] ?? false) ||
                $evrakOnayli($mutfakVeri['vergi_levhasi_onayli_mi'] ?? false) ||
                $evrakOnayli($mutfakVeri['vergi_muafiyet_onayli_mi'] ?? false)
            ) ||
            !$evrakOnayli($mutfakVeri['gida_kayit_onayli_mi'] ?? false)
        ) {
            $pdo->rollBack();
            yanitVer(["durum" => "hata", "mesaj" => "Mutfagin yasal evrak onaylari tamamlanmadan toplu is ustlenilemez"], 403);
        }

        $tStmt = $pdo->prepare("SELECT * FROM `toplu_siparis_talepleri` WHERE id = ? FOR UPDATE");
        $tStmt->execute([$talepId]);
        $talepSatir = $tStmt->fetch(PDO::FETCH_ASSOC);
        if (!$talepSatir) {
            $pdo->rollBack();
            yanitVer(["durum" => "hata", "mesaj" => "Toplu siparis talebi bulunamadi"], 404);
        }

        $talepVeri = satirCoz($talepSatir);
        $talepDurum = (string)($talepVeri['durum'] ?? 'acik');
        if (!in_array($talepDurum, ['acik', 'kismi_alindi'], true)) {
            $pdo->rollBack();
            yanitVer(["durum" => "hata", "mesaj" => "Bu toplu siparis artik pay alimina acik degil"], 409);
        }

        $ayarVeri = [];
        try {
            $aStmt = $pdo->prepare("SELECT * FROM `genel_ayarlar` WHERE id = 'toplu_siparis_ayarlari' LIMIT 1");
            $aStmt->execute();
            $aSatir = $aStmt->fetch(PDO::FETCH_ASSOC);
            if ($aSatir) $ayarVeri = satirCoz($aSatir);
        } catch (Exception $e) {}

        $minPayOrani = max(1, min(100, (float)($ayarVeri['mutfakBasinaMinPayOrani'] ?? 10)));
        $maksPayOrani = max(10, min(100, (float)($ayarVeri['mutfakBasinaMaksPayOrani'] ?? 100)));
        $ayarKomisyonOrani = max(0, min(80, (float)($ayarVeri['komisyonOrani'] ?? 15)));

        $kalan = max(0, (int)($talepVeri['kalan_miktar'] ?? 0));
        if ($alinanMiktar > $kalan) {
            $pdo->rollBack();
            yanitVer(["durum" => "hata", "mesaj" => "Kalan miktar yetersiz. Kalan: " . $kalan], 409);
        }

        $toplamTalepMiktar = max(1, (int)($talepVeri['toplam_miktar'] ?? $kalan));
        $minPayAdet = max(1, (int)ceil($toplamTalepMiktar * ($minPayOrani / 100)));
        if ($kalan >= $minPayAdet && $alinanMiktar < $minPayAdet) {
            $pdo->rollBack();
            yanitVer(["durum" => "hata", "mesaj" => "Mutfak basina en az %{$minPayOrani} ({$minPayAdet} birim) pay alinabilir"], 400);
        }

        if ($maksPayOrani < 100) {
            $maksPayAdet = max($minPayAdet, (int)floor($toplamTalepMiktar * ($maksPayOrani / 100)));
            $oncekiStmt = $pdo->prepare("SELECT COALESCE(SUM(alinan_miktar), 0) FROM `toplu_siparis_paylari` WHERE talep_id = ? AND mutfak_id = ? AND durum != 'iptal'");
            $oncekiStmt->execute([$talepId, $mutfakId]);
            $mutfakOncekiMiktar = (int)$oncekiStmt->fetchColumn();
            if (($mutfakOncekiMiktar + $alinanMiktar) > $maksPayAdet) {
                $pdo->rollBack();
                yanitVer(["durum" => "hata", "mesaj" => "Tek mutfak bu talepten en fazla %{$maksPayOrani} ({$maksPayAdet} birim) ustlenebilir"], 400);
            }
        }

        $yeniKalan = $kalan - $alinanMiktar;
        $oncekiUstlenilen = max(0, (int)($talepVeri['alinan_miktar'] ?? ($talepVeri['ustlenilen_miktar'] ?? 0)));
        $yeniUstlenilen = $oncekiUstlenilen + $alinanMiktar;
        $yeniDurum = ($yeniKalan === 0) ? 'hedef_doldu' : 'kismi_alindi';
        $birimFiyat = (float)($talepVeri['birim_fiyat'] ?? 0);
        $toplamHakedis = round($birimFiyat * $alinanMiktar, 2);
        $komisyonOrani = max(0, min(80, (float)($talepVeri['komisyon_orani'] ?? $ayarKomisyonOrani)));
        $komisyonTutari = round($toplamHakedis * ($komisyonOrani / 100), 2);
        $netHakedis = round($toplamHakedis - $komisyonTutari, 2);

        $talepVeri['kalan_miktar'] = $yeniKalan;
        $talepVeri['ustlenilen_miktar'] = $yeniUstlenilen;
        $talepVeri['alinan_miktar'] = $yeniUstlenilen;
        $talepVeri['durum'] = $yeniDurum;
        tabloyaKaydet($pdo, 'toplu_siparis_talepleri', $talepId, $talepVeri, $TABLO_SUTUNLARI);

        $payId = "pay_" . str_replace('.', '', uniqid('', true));
        $cozulenMutfakAdi = $mutfakAdi !== '' ? $mutfakAdi : (string)($mutfakVeri['mutfak_adi'] ?? ($mutfakVeri['ad'] ?? 'Afyon Yöresel Mutfak'));
        $odemeDurumHam = strtolower(trim((string)($talepVeri['odeme_durumu'] ?? ($talepVeri['odemeDurumu'] ?? 'bekliyor'))));
        $odemeOnayliMi = in_array($odemeDurumHam, ['odendi', 'onaylandi'], true);
        $payVeri = [
            'id' => $payId,
            'talep_id' => $talepId,
            'talep_kodu' => (string)($talepVeri['talep_kodu'] ?? $talepId),
            'mutfak_id' => $mutfakId,
            'mutfak_adi' => $cozulenMutfakAdi,
            'mutfak_tipi' => (string)($mutfakVeri['tip'] ?? ($govde['mutfak_tipi'] ?? 'ev_mutfagi')),
            'mutfak_telefon' => (string)($mutfakVeri['telefon'] ?? ($mutfakVeri['iletisim_telefon'] ?? '')),
            'mutfak_ilce' => (string)($mutfakVeri['ilce'] ?? ''),
            'mutfak_mahalle' => (string)($mutfakVeri['mahalle'] ?? ''),
            'mutfak_adres' => (string)($mutfakVeri['adres'] ?? ''),
            'alinan_miktar' => $alinanMiktar,
            'ustlenilen_miktar' => $alinanMiktar,
            'birim_fiyat' => $birimFiyat,
            'toplam_hakedis' => $toplamHakedis,
            'brut_hakedis' => $toplamHakedis,
            'komisyon_orani' => $komisyonOrani,
            'komisyon_tutari' => $komisyonTutari,
            'net_hakedis' => $netHakedis,
            'olcu_birimi' => (string)($talepVeri['olcu_birimi'] ?? 'adet'),
            'standart_onaylandi_mi' => true,
            'durum' => ($yeniDurum === 'hedef_doldu' && $odemeOnayliMi) ? 'hazirlaniyor' : 'ustlenildi',
            'olusturma_tarihi' => date('c')
        ];
        tabloyaKaydet($pdo, 'toplu_siparis_paylari', $payId, $payVeri, $TABLO_SUTUNLARI);

        $pdo->commit();

        arkaPlandaBildirimCalistir([
            "durum" => "basarili",
            "pay_id" => $payId,
            "kalan_miktar" => $yeniKalan,
            "talep_durum" => $yeniDurum,
            "odeme_onayli_mi" => $odemeOnayliMi
        ], function () use ($pdo, $TABLO_SUTUNLARI, $talepVeri, $talepId, $payId, $cozulenMutfakAdi, $alinanMiktar, $yeniKalan, $yeniDurum, $odemeOnayliMi) {
            $kod = (string)($talepVeri['talep_kodu'] ?? '');
            $birim = (string)($talepVeri['olcu_birimi'] ?? 'adet');
            $urun = (string)($talepVeri['urun_adi'] ?? 'Toplu Sipariş');
            $odemeNotu = $odemeOnayliMi ? '' : ' Ödeme onayı bekleniyor (onaysız hazırlığa başlanmaz).';
            $baslik = ($yeniDurum === 'hedef_doldu')
                ? "Toplu İhale %100 Doldu!"
                : "Toplu Sipariş Payı Alındı";
            $mesaj = "{$cozulenMutfakAdi}, #{$kod} ({$urun}) için {$alinanMiktar} {$birim} üstlendi. Kalan: {$yeniKalan} {$birim}.{$odemeNotu}";
            yoneticiBildirimFcmGonder($pdo, $baslik, $mesaj, ["talep_kodu" => $kod, "talep_id" => $talepId]);

            try {
                $patronBildirimId = "pb_pay_" . $payId;
                tabloyaKaydet($pdo, 'patron_bildirimleri', $patronBildirimId, [
                    'id' => $patronBildirimId,
                    'tur' => 'toplu_ihale',
                    'baslik' => $baslik,
                    'detay' => $mesaj,
                    'ilgili_kimlik' => $talepId,
                    'hedef_sekme' => 'toplu_siparisler',
                    'okundu_mu' => false,
                    'olusturma_tarihi' => date('c')
                ], $TABLO_SUTUNLARI);
            } catch (Exception $e) {}

            $musteriHedef = (string)($talepVeri['musteri_id'] ?? ($talepVeri['musteri_telefon'] ?? ''));
            if ($musteriHedef !== '') {
                $musteriMesaj = ($yeniDurum === 'hedef_doldu')
                    ? ($odemeOnayliMi
                        ? "#{$kod} ({$urun}) toplu siparişiniz %100 üstlenildi ve üretime alındı."
                        : "Kota doldu — ödeme onayı sonrası hazırlığa başlanacaktır (#{$kod} · {$urun}).")
                    : "#{$kod} ({$urun}) talebinizin {$alinanMiktar} {$birim} bölümü {$cozulenMutfakAdi} tarafından üstlenildi. Kalan: {$yeniKalan} {$birim}.";
                sistemBildirimiOlusturVeFcmAt($pdo, $TABLO_SUTUNLARI, [
                    'baslik' => ($yeniDurum === 'hedef_doldu') ? "Toplu Siparişiniz Tamamlandı (#{$kod})" : "Toplu Siparişinize Yeni Pay Alındı (#{$kod})",
                    'mesaj' => $musteriMesaj,
                    'tur' => 'toplu_ihale',
                    'oncelik' => ($yeniDurum === 'hedef_doldu' ? 'onemli' : 'normal'),
                    'hedef_rol' => 'musteri',
                    'hedef_id' => $musteriHedef,
                    'tiklama_eylemi' => 'toplu_siparis',
                ], $yeniDurum === 'hedef_doldu');
            }
        });
    }
