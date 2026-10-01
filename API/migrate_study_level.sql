-- مستوى الطالب الدراسي (اختياري: 1–4)
ALTER TABLE `registrations` ADD COLUMN IF NOT EXISTS `study_level` VARCHAR(8) DEFAULT NULL;
