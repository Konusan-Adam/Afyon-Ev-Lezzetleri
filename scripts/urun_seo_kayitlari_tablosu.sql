-- Afyon Ev Lezzetleri — Ürün Bazlı Dinamik SEO Kayıtları Tablosu
-- phpMyAdmin üzerinden tek seferde çalıştırılabilir.

CREATE TABLE IF NOT EXISTS `urun_seo_kayitlari` (
  `id` VARCHAR(191) NOT NULL,
  `urun_id` VARCHAR(191) NULL,
  `slug` VARCHAR(255) NULL,
  `seo_baslik` VARCHAR(255) NULL,
  `seo_aciklama` TEXT NULL,
  `og_baslik` VARCHAR(255) NULL,
  `og_aciklama` TEXT NULL,
  `og_gorsel` TEXT NULL,
  `kanonik_url` TEXT NULL,
  `anahtar_kelimeler` TEXT NULL,
  `sss_json` LONGTEXT NULL,
  `aktif_mi` TINYINT(1) NOT NULL DEFAULT 1,
  `ek_veri` LONGTEXT NULL,
  `guncellenme_tarihi` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_urun_seo_urun_id` (`urun_id`),
  INDEX `idx_urun_seo_slug` (`slug`),
  INDEX `idx_urun_seo_aktif` (`aktif_mi`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
