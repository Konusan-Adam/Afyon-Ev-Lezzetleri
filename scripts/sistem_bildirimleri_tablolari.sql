-- Afyon Ev Lezzetleri - Merkezi Sistem Bildirimleri ve Mesaj Ağı Tabloları
-- Mevcut veritabanına zarar vermeden güvenli şekilde kurulur.

CREATE TABLE IF NOT EXISTS `sistem_bildirimleri` (
  `id` VARCHAR(200) NOT NULL,
  `baslik` VARCHAR(255) NOT NULL,
  `mesaj` TEXT NOT NULL,
  `tur` VARCHAR(48) NOT NULL DEFAULT 'sistem',
  `oncelik` VARCHAR(24) NOT NULL DEFAULT 'normal',
  `hedef_rol` VARCHAR(48) NOT NULL DEFAULT 'tumu',
  `hedef_id` VARCHAR(200) DEFAULT NULL,
  `gonderen_rol` VARCHAR(48) DEFAULT 'admin',
  `gonderen_adi` VARCHAR(160) DEFAULT 'Afyon Ev Lezzetleri',
  `tiklama_eylemi` VARCHAR(120) DEFAULT NULL,
  `hedef_url` VARCHAR(500) DEFAULT NULL,
  `fcm_gonderildi_mi` TINYINT(1) NOT NULL DEFAULT 0,
  `aktif_mi` TINYINT(1) NOT NULL DEFAULT 1,
  `bitis_tarihi` VARCHAR(64) DEFAULT NULL,
  `olusturma_tarihi` VARCHAR(64) DEFAULT NULL,
  `ek_veri` LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `guncellenme_tarihi` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_sb_hedef_rol` (`hedef_rol`),
  KEY `idx_sb_hedef_id` (`hedef_id`),
  KEY `idx_sb_tur` (`tur`),
  KEY `idx_sb_aktif` (`aktif_mi`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sistem_bildirim_okumalari` (
  `id` VARCHAR(200) NOT NULL,
  `bildirim_id` VARCHAR(200) NOT NULL,
  `kullanici_id` VARCHAR(200) NOT NULL,
  `okunma_tarihi` VARCHAR(64) DEFAULT NULL,
  `ek_veri` LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `guncellenme_tarihi` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_sbo_bildirim_id` (`bildirim_id`),
  KEY `idx_sbo_kullanici_id` (`kullanici_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
