-- Afyon Ev Lezzetleri - Toplu Sipariş ve Parçalı Kota Tabloları
-- Mevcut veritabanına zarar vermeden güvenli şekilde kurulur.

CREATE TABLE IF NOT EXISTS `toplu_siparis_talepleri` (
  `id` VARCHAR(200) NOT NULL,
  `talep_kodu` VARCHAR(64) DEFAULT NULL,
  `musteri_id` VARCHAR(200) DEFAULT NULL,
  `musteri_adi` VARCHAR(255) DEFAULT NULL,
  `musteri_telefon` VARCHAR(32) DEFAULT NULL,
  `urun_id` VARCHAR(200) DEFAULT NULL,
  `urun_adi` VARCHAR(255) DEFAULT NULL,
  `kategori` VARCHAR(120) DEFAULT NULL,
  `olcu_birimi` ENUM('adet','kg','porsiyon') NOT NULL DEFAULT 'adet',
  `standart_aciklama` VARCHAR(500) DEFAULT NULL,
  `min_gramaj` INT DEFAULT 0,
  `toplam_miktar` INT NOT NULL DEFAULT 0,
  `kalan_miktar` INT NOT NULL DEFAULT 0,
  `ustlenilen_miktar` INT NOT NULL DEFAULT 0,
  `birim_fiyat` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `toplam_tutar` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `teslim_tarihi` VARCHAR(32) DEFAULT NULL,
  `teslim_saati` VARCHAR(64) DEFAULT NULL,
  `teslimat_mahalle` VARCHAR(160) DEFAULT NULL,
  `durum` VARCHAR(48) NOT NULL DEFAULT 'acik',
  `olusturma_tarihi` VARCHAR(64) DEFAULT NULL,
  `ek_veri` LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `guncellenme_tarihi` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_toplu_durum` (`durum`),
  KEY `idx_toplu_musteri_tel` (`musteri_telefon`),
  KEY `idx_toplu_musteri_id` (`musteri_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `toplu_siparis_paylari` (
  `id` VARCHAR(200) NOT NULL,
  `talep_id` VARCHAR(200) NOT NULL,
  `talep_kodu` VARCHAR(64) DEFAULT NULL,
  `mutfak_id` VARCHAR(200) NOT NULL,
  `mutfak_adi` VARCHAR(255) DEFAULT NULL,
  `alinan_miktar` INT NOT NULL DEFAULT 0,
  `birim_fiyat` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `toplam_hakedis` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `olcu_birimi` ENUM('adet','kg','porsiyon') NOT NULL DEFAULT 'adet',
  `standart_onaylandi_mi` TINYINT(1) NOT NULL DEFAULT 0,
  `durum` VARCHAR(48) NOT NULL DEFAULT 'ustlenildi',
  `olusturma_tarihi` VARCHAR(64) DEFAULT NULL,
  `ek_veri` LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `guncellenme_tarihi` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_pay_talep_id` (`talep_id`),
  KEY `idx_pay_mutfak_id` (`mutfak_id`),
  KEY `idx_pay_durum` (`durum`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
