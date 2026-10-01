-- تفعيل/تجميد حساب الطالب
-- يُفضَّل تشغيل API/migrate_account_active.php (آمن مع MySQL القديم)
-- أو يدوياً إن لم يكن العمود موجوداً:

ALTER TABLE `registrations` ADD COLUMN `active` TINYINT(1) DEFAULT 1;
UPDATE `registrations` SET `active` = 1 WHERE `active` IS NULL;
