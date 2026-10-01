/* إضافة عمود الدرجة للجداول الحالية (مرة واحدة) */
ALTER TABLE `progress` ADD COLUMN IF NOT EXISTS `score` DECIMAL(10,2) DEFAULT NULL;
ALTER TABLE `tasks` ADD COLUMN IF NOT EXISTS `score` DECIMAL(10,2) DEFAULT NULL;
