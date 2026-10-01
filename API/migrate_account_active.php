<?php
/**
 * ترحيل: عمود active في registrations (تفعيل/تجميد حساب الطالب)
 * يُستدعى تلقائياً من db.php عند نجاح الاتصال.
 * تشغيل يدوي: php migrate_account_active.php  أو افتحه من المتصفح مرة واحدة.
 */
if (!function_exists('israa_ensure_registrations_active')) {
    function israa_ensure_registrations_active($conn) {
        if (!$conn || !empty($conn->connect_error)) {
            return array('ok' => false, 'error' => 'no connection');
        }

        static $done = false;
        if ($done) return array('ok' => true, 'skipped' => true);
        $done = true;

        $dbRes = @$conn->query('SELECT DATABASE() AS db');
        $dbRow = $dbRes ? $dbRes->fetch_assoc() : null;
        $dbName = $dbRow && !empty($dbRow['db']) ? $dbRow['db'] : '';
        if ($dbName === '') {
            return array('ok' => false, 'error' => 'no database selected');
        }

        $tbl = @$conn->query("SHOW TABLES LIKE 'registrations'");
        if (!$tbl || $tbl->num_rows === 0) {
            return array('ok' => true, 'note' => 'registrations table missing — skip');
        }

        $col = $conn->prepare(
            'SELECT COUNT(*) AS c FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?'
        );
        if (!$col) {
            return array('ok' => false, 'error' => $conn->error);
        }
        $table = 'registrations';
        $column = 'active';
        $col->bind_param('sss', $dbName, $table, $column);
        $col->execute();
        $res = $col->get_result();
        $row = $res ? $res->fetch_assoc() : null;
        $col->close();

        if ($row && (int)$row['c'] > 0) {
            return array('ok' => true, 'exists' => true);
        }

        if (!$conn->query('ALTER TABLE `registrations` ADD COLUMN `active` TINYINT(1) DEFAULT 1')) {
            return array('ok' => false, 'error' => $conn->error);
        }

        @$conn->query('UPDATE `registrations` SET `active` = 1 WHERE `active` IS NULL');

        return array('ok' => true, 'added' => true);
    }
}

if (!function_exists('israa_ensure_registrations_status_varchar')) {
    function israa_ensure_registrations_status_varchar($conn) {
        if (!$conn || !empty($conn->connect_error)) {
            return array('ok' => false);
        }
        static $done = false;
        if ($done) return array('ok' => true, 'skipped' => true);
        $done = true;
        @$conn->query("ALTER TABLE `registrations` MODIFY `status` VARCHAR(32) NOT NULL DEFAULT 'pending'");
        @$conn->query("UPDATE `registrations` SET `status` = 'pending' WHERE `status` IS NULL OR `status` = '' OR `status` IN ('new','contacted')");
        @$conn->query("UPDATE `registrations` SET `status` = 'approved' WHERE `status` IN ('done')");
        return array('ok' => true);
    }
}

// تشغيل مباشر فقط (ليس عند التضمين من db.php)
$isDirect = (PHP_SAPI === 'cli' && isset($argv[0]) && @realpath($argv[0]) === @realpath(__FILE__))
    || (isset($_SERVER['SCRIPT_FILENAME']) && @realpath($_SERVER['SCRIPT_FILENAME']) === @realpath(__FILE__));

if ($isDirect) {
    if (PHP_SAPI !== 'cli') {
        header('Content-Type: application/json; charset=utf-8');
    }
    require_once __DIR__ . '/db.php';
    if (!isset($conn) || !empty($conn->connect_error)) {
        $err = isset($conn) && $conn->connect_error ? $conn->connect_error : 'Database connection failed';
        if (PHP_SAPI !== 'cli') http_response_code(500);
        echo json_encode(array('success' => false, 'error' => $err), JSON_UNESCAPED_UNICODE);
        exit(1);
    }
    $result = israa_ensure_registrations_active($conn);
    echo json_encode(array(
        'success' => !empty($result['ok']),
        'data' => $result,
    ), JSON_UNESCAPED_UNICODE) . (PHP_SAPI === 'cli' ? "\n" : '');
    exit(!empty($result['ok']) ? 0 : 1);
}
