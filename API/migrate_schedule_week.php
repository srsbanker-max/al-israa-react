<?php
/**
 * ترحيل: week_start في schedule (ربط الموعد بأسبوع المقرأة)
 */
if (!function_exists('israa_ensure_schedule_week_start')) {
    function israa_ensure_schedule_week_start($conn) {
        if (!$conn || !empty($conn->connect_error)) {
            return array('ok' => false, 'error' => 'no connection');
        }
        static $done = false;
        if ($done) return array('ok' => true, 'skipped' => true);
        $done = true;

        $dbRes = @$conn->query('SELECT DATABASE() AS db');
        $dbRow = $dbRes ? $dbRes->fetch_assoc() : null;
        $dbName = $dbRow && !empty($dbRow['db']) ? $dbRow['db'] : '';
        if ($dbName === '') return array('ok' => false, 'error' => 'no database selected');

        $tbl = @$conn->query("SHOW TABLES LIKE 'schedule'");
        if (!$tbl || $tbl->num_rows === 0) {
            return array('ok' => true, 'note' => 'schedule table missing — skip');
        }

        $col = $conn->prepare(
            'SELECT COUNT(*) AS c FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?'
        );
        if (!$col) return array('ok' => false, 'error' => $conn->error);
        $table = 'schedule';
        $column = 'week_start';
        $col->bind_param('sss', $dbName, $table, $column);
        $col->execute();
        $res = $col->get_result();
        $row = $res ? $res->fetch_assoc() : null;
        $col->close();
        if ($row && (int)$row['c'] > 0) return array('ok' => true, 'exists' => true);

        if (!$conn->query('ALTER TABLE `schedule` ADD COLUMN `week_start` VARCHAR(16) DEFAULT NULL')) {
            return array('ok' => false, 'error' => $conn->error);
        }
        return array('ok' => true, 'added' => true);
    }
}
