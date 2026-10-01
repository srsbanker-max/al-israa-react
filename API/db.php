<?php
/**
 * MySQL (mysqli) connection — reads API/config.php
 */

if (!function_exists('israa_to_mysql_datetime')) {
    function israa_to_mysql_datetime($v) {
        if ($v === null || $v === '') {
            return date('Y-m-d H:i:s');
        }
        $s = trim((string)$v);
        if (preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/', $s)) {
            return $s;
        }
        $s = str_replace('T', ' ', $s);
        $s = preg_replace('/\.\d+/', '', $s);
        $s = preg_replace('/Z$/', '', $s);
        $s = preg_replace('/[+-]\d{2}:\d{2}$/', '', $s);
        $s = trim($s);
        $ts = strtotime($s);
        if ($ts === false) {
            return date('Y-m-d H:i:s');
        }
        return date('Y-m-d H:i:s', $ts);
    }
}

if (!function_exists('israa_normalize_registration_input')) {
    function israa_normalize_registration_input($input, $isCreate = false) {
        if (!is_array($input)) {
            $input = array();
        }
        if (array_key_exists('date', $input) || $isCreate) {
            $input['date'] = israa_to_mysql_datetime(isset($input['date']) ? $input['date'] : '');
        }
        if ($isCreate && (!isset($input['status']) || trim((string)$input['status']) === '')) {
            $input['status'] = 'pending';
        }
        if ($isCreate && !array_key_exists('active', $input)) {
            $input['active'] = 1;
        }
        return $input;
    }
}

if (!function_exists('israa_normalize_registration_row')) {
    function israa_normalize_registration_row($row) {
        if (!is_array($row)) {
            return $row;
        }
        $st = isset($row['status']) ? trim((string)$row['status']) : '';
        if ($st === 'done') {
            $row['status'] = 'approved';
        } elseif ($st === '' || $st === 'new' || $st === 'contacted') {
            $row['status'] = 'pending';
        }
        if (!array_key_exists('active', $row) || $row['active'] === null || $row['active'] === '') {
            $row['active'] = 1;
        }
        return $row;
    }
}

if (!function_exists('israa_ensure_deputies_profile')) {
    function israa_ensure_deputies_profile($conn) {
        if (!$conn) return;
        $map = array(
            'title' => "`title` VARCHAR(160) DEFAULT NULL",
            'gender' => "`gender` VARCHAR(16) DEFAULT 'male'",
            'city' => "`city` VARCHAR(128) DEFAULT NULL",
            'country' => "`country` VARCHAR(128) DEFAULT NULL",
            'notes' => "`notes` TEXT",
            'responsibilities' => "`responsibilities` TEXT",
            'created_at' => "`created_at` DATETIME DEFAULT NULL",
            'updated_at' => "`updated_at` DATETIME DEFAULT NULL",
        );
        foreach ($map as $col => $def) {
            $chk = @$conn->query("SHOW COLUMNS FROM `deputies` LIKE '" . $conn->real_escape_string($col) . "'");
            if ($chk && $chk->num_rows < 1) {
                @$conn->query("ALTER TABLE `deputies` ADD COLUMN " . $def);
            }
        }
    }
}

$cfgFile = __DIR__ . '/config.php';
$cfg = file_exists($cfgFile) ? (include $cfgFile) : array();
if (!is_array($cfg)) $cfg = array();

$db_host = isset($cfg['db_host']) ? $cfg['db_host'] : 'localhost';
$db_user = isset($cfg['db_user']) ? $cfg['db_user'] : 'root';
$db_pass = isset($cfg['db_pass']) ? $cfg['db_pass'] : '';
$db_name = isset($cfg['db_name']) ? $cfg['db_name'] : 'al_israa';
$db_port = isset($cfg['db_port']) ? (int)$cfg['db_port'] : 3306;

mysqli_report(MYSQLI_REPORT_OFF);
try {
    $conn = @new mysqli($db_host, $db_user, $db_pass, $db_name, $db_port);
} catch (Throwable $e) {
    $conn = null;
}

if ($conn && !$conn->connect_error) {
    $conn->set_charset('utf8mb4');
    require_once __DIR__ . '/migrate_account_active.php';
    require_once __DIR__ . '/migrate_schedule_week.php';
    require_once __DIR__ . '/migrate_longtext.php';
    require_once __DIR__ . '/migrate_student_no.php';
    @israa_ensure_registrations_active($conn);
    @israa_ensure_schedule_week_start($conn);
    @israa_ensure_longtext_columns($conn);
    if (function_exists('israa_ensure_registrations_status_varchar')) {
        @israa_ensure_registrations_status_varchar($conn);
    }
    @israa_ensure_deputies_profile($conn);
    @israa_ensure_student_no($conn);
}
