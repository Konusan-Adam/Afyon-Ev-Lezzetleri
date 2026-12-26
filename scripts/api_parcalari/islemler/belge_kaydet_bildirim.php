<?php
if (!defined('AFYON_API_GIRISI')) {
    http_response_code(403);
    exit();
}

        arkaPlandaBildirimCalistir(["durum" => "basarili", "id" => $belgeId], function () use ($pdo, $TABLO_SUTUNLARI, $koleksiyon, $belgeId, $yeniVeri, $oncekiDurum, $oncekiKuryeId, $mevcutSatir, $hazirlananPaylar) {
            if ($koleksiyon === 'siparisler' || $koleksiyon === 'sube_siparisleri') {
                $yeniDurum = (string)($yeniVeri['durum'] ?? '');
                $yeniKuryeId = (string)($yeniVeri['kurye_id'] ?? '');
                $siparisKodu = (string)($yeniVeri['siparis_kodu'] ?? $belgeId);
                $musteriHedef = (string)($yeniVeri['musteri_id'] ?? ($yeniVeri['musteri_telefon'] ?? ''));

                if ($yeniKuryeId !== '' && $yeniKuryeId !== $oncekiKuryeId) {
                    $kStmt = $pdo->prepare("SELECT fcm_token FROM `kullanicilar` WHERE id = ? LIMIT 1");
                    $kStmt->execute([$yeniKuryeId]);
                    $kToken = (string)$kStmt->fetchColumn();
                    if ($kToken !== '') {
                        fcmBildirimGonder($kToken, "Yeni Kurye Görevi!", "#{$siparisKodu} nolu teslimat size atandı.", ["siparis_id" => $belgeId]);
                    }
                    sistemBildirimiOlusturVeFcmAt($pdo, $TABLO_SUTUNLARI, [
                        'baslik' => 'Yeni Kurye Görevi',
                        'mesaj' => "#{$siparisKodu} nolu teslimat size atandı.",
                        'tur' => 'siparis',
                        'oncelik' => 'onemli',
                        'hedef_rol' => 'kurye',
                        'hedef_id' => $yeniKuryeId,
                        'tiklama_eylemi' => 'siparislerim',
                    ], false);
                } elseif (
                    in_array($yeniDurum, ['teslime_hazir', 'paketlendi'], true) &&
                    !in_array($oncekiDurum, ['teslime_hazir', 'paketlendi'], true) &&
                    $yeniKuryeId === ''
                ) {
                    $kuryelerStmt = $pdo->query("SELECT DISTINCT fcm_token FROM `kullanicilar` WHERE rol = 'kurye' AND fcm_token IS NOT NULL AND fcm_token != '' LIMIT 50");
                    while ($kSatir = $kuryelerStmt->fetch(PDO::FETCH_ASSOC)) {
                        fcmBildirimGonder($kSatir['fcm_token'], "Teslime Hazır Sipariş!", "#{$siparisKodu} paketi teslim alınmayı bekliyor.", ["siparis_id" => $belgeId]);
                    }
                }

                if ($yeniDurum !== '' && $yeniDurum !== $oncekiDurum) {
                    $durumEtiketleri = [
                        'hazirlaniyor' => 'hazırlanmaya başlandı',
                        'teslime_hazir' => 'teslime hazır',
                        'kuryede' => 'kuryeye teslim edildi, yola çıktı',
                        'yolda' => 'kuryeye teslim edildi, yola çıktı',
                        'teslim_edildi' => 'teslim edildi',
                        'iptal' => 'iptal edildi',
                    ];
                    if ($musteriHedef !== '' && isset($durumEtiketleri[$yeniDurum])) {
                        sistemBildirimiOlusturVeFcmAt($pdo, $TABLO_SUTUNLARI, [
                            'baslik' => "Sipariş Durumu: #{$siparisKodu}",
                            'mesaj' => "#{$siparisKodu} kodlu siparişiniz {$durumEtiketleri[$yeniDurum]}.",
                            'tur' => 'siparis',
                            'oncelik' => ($yeniDurum === 'iptal' ? 'onemli' : 'normal'),
                            'hedef_rol' => 'musteri',
                            'hedef_id' => $musteriHedef,
                            'tiklama_eylemi' => 'siparislerim',
                        ], in_array($yeniDurum, ['teslime_hazir', 'kuryede', 'yolda', 'teslim_edildi', 'iptal'], true));
                    }
                }

                if ($yeniDurum !== '' && $yeniDurum !== $oncekiDurum && in_array($yeniDurum, ['iptal', 'kuryede', 'yolda', 'teslim_edildi'], true)) {
                    yoneticiBildirimFcmGonder($pdo, "Sipariş Güncellendi", "#{$siparisKodu} durumu '{$yeniDurum}' oldu.", ["siparis_id" => $belgeId]);
                    if (in_array($yeniDurum, ['teslim_edildi', 'iptal'], true)) {
                        $musteriEposta = (string)($yeniVeri['musteri_eposta'] ?? ($yeniVeri['eposta'] ?? ''));
                        if (!epostaGecerliMi($musteriEposta)) {
                            $musteriEposta = kullaniciEpostaBul($pdo, (string)($yeniVeri['musteri_id'] ?? ''), (string)($yeniVeri['musteri_telefon'] ?? ''));
                        }
                        if (epostaGecerliMi($musteriEposta)) {
                            $sablon = sablonlaEpostaOlustur('siparis_ozeti', [
                                'siparis_kodu' => $siparisKodu,
                                'durum' => $yeniDurum,
                                'musteri_adi' => (string)($yeniVeri['musteri_adi'] ?? 'Değerli Müşterimiz'),
                                'mutfak_adi' => (string)($yeniVeri['mutfak_adi'] ?? ($yeniVeri['sube_adi'] ?? 'Afyon Ev Lezzetleri')),
                                'adres' => (string)($yeniVeri['teslimat_adresi_metni'] ?? ($yeniVeri['adres'] ?? 'Afyonkarahisar')),
                                'odeme_yontemi' => (string)($yeniVeri['odeme_yontemi'] ?? ''),
                                'tutar' => (float)($yeniVeri['toplam_tutar'] ?? ($yeniVeri['tutar'] ?? 0)),
                                'kalemler' => $yeniVeri['elemanlar'] ?? [],
                                'iptal_gerekcesi' => (string)($yeniVeri['iptal_gerekcesi'] ?? ''),
                            ]);
                            smtpEpostaGonder($pdo, $musteriEposta, $sablon['konu'], $sablon['html'], (string)($yeniVeri['musteri_adi'] ?? ''));
                        }
                    }
                }
            } elseif ($koleksiyon === 'toplu_siparis_talepleri' && empty($mevcutSatir)) {
                $kod = (string)($yeniVeri['talep_kodu'] ?? $belgeId);
                $urun = (string)($yeniVeri['urun_adi'] ?? 'Toplu Sipariş');
                $miktar = (int)($yeniVeri['toplam_miktar'] ?? 0);
                $birim = (string)($yeniVeri['olcu_birimi'] ?? 'adet');
                $mahalle = (string)($yeniVeri['teslimat_mahalle'] ?? 'Afyon');
                sistemBildirimiOlusturVeFcmAt($pdo, $TABLO_SUTUNLARI, [
                    'baslik' => "Yeni Toplu Sipariş İhalesi (#{$kod})",
                    'mesaj' => "{$mahalle} bölgesi için {$miktar} {$birim} {$urun} talebi açıldı. Pay üstlenmek için İhale Panosunu açın.",
                    'tur' => 'toplu_ihale',
                    'oncelik' => 'onemli',
                    'hedef_rol' => 'mutfak',
                    'tiklama_eylemi' => 'toplu_siparis',
                ], true);
            } elseif ($koleksiyon === 'toplu_siparis_talepleri' && !empty($hazirlananPaylar)) {
                $kod = (string)($yeniVeri['talep_kodu'] ?? $belgeId);
                $urun = (string)($yeniVeri['urun_adi'] ?? ($yeniVeri['baslik'] ?? 'Toplu Sipariş'));
                $gonderilenMutfaklar = [];
                foreach ($hazirlananPaylar as $hp) {
                    $mId = $hp['mutfak_id'];
                    if ($mId === '' || isset($gonderilenMutfaklar[$mId])) continue;
                    $gonderilenMutfaklar[$mId] = true;
                    sistemBildirimiOlusturVeFcmAt($pdo, $TABLO_SUTUNLARI, [
                        'baslik' => "Ödeme Onaylandı — Üretime Başlayın (#{$kod})",
                        'mesaj' => "#{$kod} ({$urun}) için {$hp['miktar']} {$hp['birim']} payınızın ödemesi onaylandı. Hazırlığa başlayabilirsiniz.",
                        'tur' => 'toplu_ihale',
                        'oncelik' => 'onemli',
                        'hedef_rol' => 'mutfak',
                        'hedef_id' => $mId,
                        'tiklama_eylemi' => 'toplu_siparis',
                    ], true);
                }
                $musteriHedef = (string)($yeniVeri['musteri_id'] ?? ($yeniVeri['musteri_telefon'] ?? ''));
                if ($musteriHedef !== '') {
                    sistemBildirimiOlusturVeFcmAt($pdo, $TABLO_SUTUNLARI, [
                        'baslik' => "Ödemeniz Onaylandı (#{$kod})",
                        'mesaj' => "#{$kod} ({$urun}) toplu siparişinizin ödemesi onaylandı ve mutfaklar hazırlığa başladı.",
                        'tur' => 'toplu_ihale',
                        'oncelik' => 'onemli',
                        'hedef_rol' => 'musteri',
                        'hedef_id' => $musteriHedef,
                        'tiklama_eylemi' => 'toplu_siparis',
                    ], true);
                }
            } elseif ($koleksiyon === 'degerlendirmeler' && empty($mevcutSatir)) {
                $yeniDegerlendirmeMi = (
                    isset($yeniVeri['lezzet_puani']) ||
                    isset($yeniVeri['kurye_puani']) ||
                    isset($yeniVeri['hijyen_puani']) ||
                    isset($yeniVeri['puan']) ||
                    isset($yeniVeri['siparis_id']) ||
                    isset($yeniVeri['siparis_kimligi']) ||
                    isset($yeniVeri['sube_id']) ||
                    isset($yeniVeri['yorum_metni']) ||
                    isset($yeniVeri['yorum'])
                );
                if ($yeniDegerlendirmeMi) {
                    yeniDegerlendirmeBildirimiGonder($pdo, $TABLO_SUTUNLARI, $belgeId, $yeniVeri);
                }
            } elseif ($koleksiyon === 'patron_bildirimleri' && empty($yeniVeri['okundu_mu'])) {
                $baslik = (string)($yeniVeri['baslik'] ?? 'Yeni Yönetim Bildirimi');
                $mesaj = (string)($yeniVeri['detay'] ?? ($yeniVeri['mesaj'] ?? 'Yönetim panelinde yeni bir olay kaydedildi.'));
                yoneticiBildirimFcmGonder($pdo, $baslik, $mesaj, ["bildirim_id" => $belgeId]);
            } else {
                disOlayPatronBildirimiKontrolEt($pdo, $TABLO_SUTUNLARI, $koleksiyon, $belgeId, $yeniVeri, $mevcutSatir);
            }
        });
