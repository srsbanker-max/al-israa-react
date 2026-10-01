<?php
/**
 * توسيع أعمدة النصوص لتتسع JSON وروابط الرفع (بدون صور data-URL الضخمة).
 */
if (!function_exists('israa_ensure_longtext_columns')) {
    function israa_ensure_longtext_columns($conn) {
        if (!$conn || !empty($conn->connect_error)) {
            return array('ok' => false, 'error' => 'no connection');
        }
        static $done = false;
        if ($done) return array('ok' => true, 'skipped' => true);
        $done = true;

        $alters = array(
            'ALTER TABLE `media` MODIFY `body` MEDIUMTEXT',
            'ALTER TABLE `media` MODIFY `url` TEXT',
            'ALTER TABLE `library` MODIFY `body` MEDIUMTEXT',
            'ALTER TABLE `library` MODIFY `url` TEXT',
            'ALTER TABLE `honors` MODIFY `image` TEXT',
            'ALTER TABLE `honors` MODIFY `body` MEDIUMTEXT',
            'ALTER TABLE `blog` MODIFY `image` TEXT',
            'ALTER TABLE `blog` MODIFY `body` MEDIUMTEXT',
            'ALTER TABLE `certificates` MODIFY `data` MEDIUMTEXT',
            'ALTER TABLE `app_settings` MODIFY `data` MEDIUMTEXT',
            'ALTER TABLE `json_store` MODIFY `payload` LONGTEXT',
        );
        foreach ($alters as $sql) {
            @$conn->query($sql);
        }
        return array('ok' => true);
    }
}
