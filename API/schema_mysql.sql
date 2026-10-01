-- ============================================================
--  مقرأة الإسراء — MySQL schema for XAMPP (phpMyAdmin)
--  Adapted from supabase/schema.sql (same table/column names)
--  Create database first: CREATE DATABASE al_israa CHARACTER SET utf8mb4;
-- ============================================================

CREATE DATABASE IF NOT EXISTS `al_israa` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `al_israa`;

CREATE TABLE IF NOT EXISTS `profiles` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `role` VARCHAR(32) NOT NULL DEFAULT 'student',
  `name` TEXT,
  `gender` TEXT,
  `email` TEXT,
  `phone` TEXT,
  `program` TEXT,
  `supervisor` TEXT,
  `avatar_url` TEXT,
  `status` VARCHAR(32) DEFAULT 'new',
  `notes` TEXT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `registrations` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `date` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `name` TEXT,
  `gender` TEXT,
  `email` TEXT,
  `phone` TEXT,
  `program` TEXT,
  `study_level` VARCHAR(8) DEFAULT NULL,
  `age_group` VARCHAR(8) DEFAULT NULL,
  `notes` TEXT,
  `status` VARCHAR(32) DEFAULT 'pending',
  `supervisor` TEXT,
  `password` TEXT,
  `active` TINYINT(1) DEFAULT 1,
  `student_no` INT NULL DEFAULT NULL,
  UNIQUE KEY `uniq_student_no` (`student_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `supervisors` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` TEXT,
  `gender` TEXT,
  `phone` TEXT,
  `email` TEXT,
  `role` TEXT,
  `specialty` TEXT,
  `rank` TEXT,
  `programs` TEXT,
  `max_students` DECIMAL(10,2) DEFAULT NULL,
  `notes` TEXT,
  `active` TINYINT(1) DEFAULT 1,
  `status` VARCHAR(32) DEFAULT 'approved',
  `requested_role` TEXT,
  `user_id` TEXT,
  `password` TEXT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `management` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` TEXT,
  `role` TEXT,
  `phone` TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `schedule` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `day` TEXT,
  `time` TEXT,
  `type` VARCHAR(32) DEFAULT 'recite',
  `title` TEXT,
  `teacher` TEXT,
  `program` TEXT,
  `gender` TEXT,
  `week_start` VARCHAR(16) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `live_sessions` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `title` TEXT,
  `topic` TEXT,
  `teacher` TEXT,
  `link` TEXT,
  `time` TEXT,
  `gender` TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `progress` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `student_id` TEXT,
  `date` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `title` TEXT,
  `juz` DECIMAL(10,2) DEFAULT 0,
  `note` TEXT,
  `supervisor` TEXT,
  `score` DECIMAL(10,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `tasks` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `student_id` TEXT,
  `title` TEXT,
  `due` TEXT,
  `done` TINYINT(1) DEFAULT 0,
  `note` TEXT,
  `submission` TEXT,
  `submitted_at` TEXT,
  `score` DECIMAL(10,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `exams` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `student_id` TEXT,
  `title` TEXT,
  `date` TEXT,
  `score` DECIMAL(10,2) DEFAULT 0,
  `max` DECIMAL(10,2) DEFAULT 100,
  `note` TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `messages` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `student_id` TEXT,
  `from_who` TEXT,
  `text` TEXT,
  `date` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `honors` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` TEXT,
  `gender` TEXT,
  `title` TEXT,
  `program` TEXT,
  `teacher` TEXT,
  `date` TEXT,
  `body` TEXT,
  `image` TEXT,
  `student_no` VARCHAR(20) NOT NULL DEFAULT '',
  `student_id` VARCHAR(64) NOT NULL DEFAULT ''
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `blog` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `cat` TEXT,
  `title` TEXT,
  `author` TEXT,
  `date` TEXT,
  `image` TEXT,
  `body` TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `certificates` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `student_id` TEXT,
  `data` JSON,
  `issued_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `app_settings` (
  `id` INT NOT NULL PRIMARY KEY DEFAULT 1,
  `data` JSON
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `fees` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `student_id` TEXT,
  `title` TEXT,
  `amount` DECIMAL(12,2) DEFAULT 0,
  `status` VARCHAR(32) DEFAULT 'pending',
  `due_date` TEXT,
  `note` TEXT,
  `created_at` TEXT,
  `updated_at` TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `subjects` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `ar` TEXT,
  `en` TEXT,
  `icon` TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `muhaffiz_scores` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `student_id` TEXT,
  `student_name` TEXT,
  `student_email` TEXT,
  `date` TEXT,
  `surah` DECIMAL(10,2) DEFAULT 0,
  `surah_name` TEXT,
  `from_ayah` DECIMAL(10,2) DEFAULT 0,
  `to_ayah` DECIMAL(10,2) DEFAULT 0,
  `correct` DECIMAL(10,2) DEFAULT 0,
  `mistakes` DECIMAL(10,2) DEFAULT 0,
  `attempts` DECIMAL(10,2) DEFAULT 0,
  `ayahs_done` DECIMAL(10,2) DEFAULT 0,
  `ayahs_total` DECIMAL(10,2) DEFAULT 0,
  `score` DECIMAL(10,2) DEFAULT 0,
  `reciter` TEXT,
  `method` TEXT,
  `strictness` TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `subject_grades` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `student_id` TEXT,
  `subject_id` TEXT,
  `score` DECIMAL(10,2) DEFAULT NULL,
  `completion` DECIMAL(10,2) DEFAULT NULL,
  `note` TEXT,
  `updated_by` TEXT,
  `date` TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `media` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `title` TEXT,
  `type` TEXT,
  `url` TEXT,
  `thumb` TEXT,
  `cat` TEXT,
  `date` TEXT,
  `body` MEDIUMTEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `library` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `title` TEXT,
  `author` TEXT,
  `url` TEXT,
  `cat` TEXT,
  `cover` TEXT,
  `date` TEXT,
  `body` MEDIUMTEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `deputies` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `name` TEXT,
  `email` TEXT,
  `username` TEXT,
  `password` TEXT,
  `phone` TEXT,
  `active` TINYINT(1) DEFAULT 1,
  `title` VARCHAR(160) DEFAULT NULL,
  `gender` VARCHAR(16) DEFAULT 'male',
  `city` VARCHAR(128) DEFAULT NULL,
  `country` VARCHAR(128) DEFAULT NULL,
  `notes` TEXT,
  `responsibilities` TEXT,
  `created_at` DATETIME DEFAULT NULL,
  `updated_at` DATETIME DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `json_store` (
  `store_key` VARCHAR(128) NOT NULL PRIMARY KEY,
  `payload` JSON
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `app_settings` (`id`, `data`)
SELECT 1, JSON_OBJECT('adminPassword','israa2026','academyName','أكاديمية و مقرأة الإسراء العالمية','registrationOpen',true)
WHERE NOT EXISTS (SELECT 1 FROM `app_settings` WHERE `id` = 1);

-- ترقية قواعد موجودة مسبقًا
ALTER TABLE `registrations` ADD COLUMN IF NOT EXISTS `password` TEXT;
ALTER TABLE `registrations` ADD COLUMN IF NOT EXISTS `study_level` VARCHAR(8) DEFAULT NULL;
ALTER TABLE `registrations` ADD COLUMN IF NOT EXISTS `active` TINYINT(1) DEFAULT 1;
ALTER TABLE `supervisors` ADD COLUMN IF NOT EXISTS `password` TEXT;
ALTER TABLE `schedule` ADD COLUMN IF NOT EXISTS `week_start` VARCHAR(16) DEFAULT NULL;
ALTER TABLE `deputies` ADD COLUMN IF NOT EXISTS `title` VARCHAR(160) DEFAULT NULL;
ALTER TABLE `deputies` ADD COLUMN IF NOT EXISTS `gender` VARCHAR(16) DEFAULT 'male';
ALTER TABLE `deputies` ADD COLUMN IF NOT EXISTS `city` VARCHAR(128) DEFAULT NULL;
ALTER TABLE `deputies` ADD COLUMN IF NOT EXISTS `country` VARCHAR(128) DEFAULT NULL;
ALTER TABLE `deputies` ADD COLUMN IF NOT EXISTS `notes` TEXT;
ALTER TABLE `deputies` ADD COLUMN IF NOT EXISTS `responsibilities` TEXT;
ALTER TABLE `deputies` ADD COLUMN IF NOT EXISTS `created_at` DATETIME DEFAULT NULL;
ALTER TABLE `deputies` ADD COLUMN IF NOT EXISTS `updated_at` DATETIME DEFAULT NULL;
