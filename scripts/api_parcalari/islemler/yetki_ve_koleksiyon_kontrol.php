<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

    if ($islem === 'fcm_token_kaydet' && $koleksiyon === '' && isset($govde['hedef_tablo'])) {
        $koleksiyon = (string)$govde['hedef_tablo'];
    }

    if ($islem === 'aktif_siparisler_getir' && $koleksiyon === '') {
        $koleksiyon = 'siparisler';
    }

    if (in_array($islem, ['smtp_ayarlari_getir', 'smtp_ayarlari_kaydet', 'smtp_test_gonder', 'eposta_gonder'], true) && $koleksiyon === '') {
        $koleksiyon = 'sistem_ayarlari';
    }

    if ($koleksiyon === 'kuryeler' && $KATI_GUVENLIK_MODU && !$yetkiliSunucuMu) {
        yanitVer(["durum" => "hata", "mesaj" => "Bu tabloya erisim icin yetki anahtari gereklidir"], 403);
    }

    if (in_array($koleksiyon, ['kuryeler', 'kurye_ayarlari'], true) && !fizikselTabloVarMi($pdo, $koleksiyon)) {
        if ($islem === 'belge_getir') {
            yanitVer(["durum" => "basarili", "veri" => null]);
        }
        if ($islem === 'koleksiyon_getir' || $islem === 'sorgula') {
            yanitVer(["durum" => "basarili", "veriler" => []]);
        }
        if (in_array($islem, ['belge_kaydet', 'belge_ekle', 'belge_sil'], true)) {
            yanitVer(["durum" => "basarili", "id" => $belgeId, "atlandi" => true]);
        }
    }

    if (!gecerliKoleksiyonMu($koleksiyon, $TABLO_SUTUNLARI)) {
        yanitVer(["durum" => "hata", "mesaj" => "Gecersiz veya tanimsiz tablo adi: " . $koleksiyon], 400);
    }

    if ($KATI_GUVENLIK_MODU && !$yetkiliSunucuMu) {
        hizSiniriKontrol($islem);

        if (in_array($koleksiyon, $HASSAS_KOLEKSIYONLAR, true)) {
            yanitVer(["durum" => "hata", "mesaj" => "Bu tabloya erisim icin yetki anahtari gereklidir"], 403);
        }

        $topluOkumaYasakli = ['kullanicilar', 'musteri_adresleri', 'misafir_kullanicilar', 'siparisler', 'sube_siparisleri', 'tamamlanan_siparisler', 'kacirilan_siparisler', 'toplu_siparis_talepleri', 'toplu_siparis_paylari', 'sistem_bildirim_okumalari'];
        if ($islem === 'koleksiyon_getir' && in_array($koleksiyon, $topluOkumaYasakli, true)) {
            yanitVer(["durum" => "hata", "mesaj" => "Toplu veri okuma yetkisi yok"], 403);
        }

        if ($islem === 'belge_sil' && in_array($koleksiyon, ['siparisler', 'sube_siparisleri', 'tamamlanan_siparisler', 'kacirilan_siparisler', 'toplu_siparis_talepleri', 'toplu_siparis_paylari', 'sistem_bildirimleri', 'urun_seo_kayitlari', 'degerlendirmeler'], true)) {
            yanitVer(["durum" => "hata", "mesaj" => "Bu tablodan silme islemi icin yetki anahtari gereklidir"], 403);
        }

        if (in_array($islem, ['toplu_siparis_pay_al', 'sistem_bildirimi_yayinla'], true)) {
            yanitVer(["durum" => "hata", "mesaj" => "Bu islem icin yetki anahtari gereklidir"], 403);
        }

        if ($islem === 'fcm_token_kaydet' || in_array($islem, ['smtp_ayarlari_getir', 'smtp_ayarlari_kaydet', 'smtp_test_gonder', 'eposta_gonder'], true)) {
            yanitVer(["durum" => "hata", "mesaj" => "Yetkisiz istek"], 403);
        }

        if ($islem === 'belge_kaydet' && in_array($koleksiyon, ['siparisler', 'sube_siparisleri'], true)) {
            $gelenVeri = isset($govde['veri']) && is_array($govde['veri']) ? $govde['veri'] : [];
            $korumaliAlanlar = ['toplam_tutar', 'urun_tutari', 'odeme_durumu', 'komisyon_tutari', 'net_hakedis', 'paytr_oid'];
            foreach ($korumaliAlanlar as $kAlan) {
                if (array_key_exists($kAlan, $gelenVeri)) {
                    yanitVer(["durum" => "hata", "mesaj" => "Finansal siparis alanlari disaridan degistirilemez"], 403);
                }
            }
        }

        if ($islem === 'siparis_olustur_atomik' && isset($govde['veri']) && is_array($govde['veri'])) {
            $gelenOdemeDurumu = $govde['veri']['odeme_durumu'] ?? ($govde['veri']['odemeDurumu'] ?? '');
            if ($gelenOdemeDurumu === 'odendi') {
                $oid = trim((string)($govde['veri']['paytr_oid'] ?? ($govde['veri']['paytrOid'] ?? '')));
                $paytrDogrulandi = false;
                if ($oid !== '') {
                    $pStmt = $pdo->prepare("SELECT durum, ek_veri FROM `paytr_oturumlari` WHERE id = ? LIMIT 1");
                    $pStmt->execute([$oid]);
                    $pSatir = $pStmt->fetch(PDO::FETCH_ASSOC);
                    if ($pSatir) {
                        $pVeri = satirCoz($pSatir);
                        $paytrDogrulandi = (($pVeri['durum'] ?? '') === 'odendi');
                    }
                }
                if (!$paytrDogrulandi) {
                    $govde['veri']['odeme_durumu'] = 'bekliyor';
                    $govde['veri']['odemeDurumu'] = 'bekliyor';
                }
            }
        }

        $yazmaIslemiMi = in_array($islem, ['belge_kaydet', 'belge_ekle', 'belge_sil', 'sube_stok_dus', 'sube_stok_iade', 'siparis_olustur_atomik'], true);
        if ($yazmaIslemiMi && !in_array($koleksiyon, $MUSTERI_YAZABILIR_KOLEKSIYONLAR, true)) {
            yanitVer(["durum" => "hata", "mesaj" => "Yetkisiz yazma istegi"], 403);
        }
    }
