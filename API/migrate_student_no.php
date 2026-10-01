<?php
/**
 * ترحيل: رقم الطالب (رقم القبول) — عمود student_no تسلسلي يبدأ من 1.
 * يُمنح عند قبول الطالب (status = approved) ولا يتغيّر ولا يُعاد استخدامه بعد ذلك.
 * يُستدعى تلقائياً من db.php، ومن registrations.php بعد الإضافة والتعديل.
 * تشغيل يدوي: php migrate_student_no.php  أو افتحه من المتصفح مرة واحدة.
 */
if (!function_exists('israa_assign_student_numbers')) {
    function israa_assign_student_numbers($conn) {
        if (!$conn || !empty($conn->connect_error)) return 0;
        $pending = @$conn->query(
            "SELECT `id` FROM `registrations`
             WHERE `student_no` IS NULL AND `status` IN ('approved','done')
             ORDER BY `date` ASC, `id` ASC"
        );
        if (!$pending || $pending->num_rows === 0) return 0;

        $lock = @$conn->query("SELECT GET_LOCK('israa_student_no', 5) AS l");
        $lockRow = $lock ? $lock->fetch_assoc() : null;
        if (!$lockRow || (int)$lockRow['l'] !== 1) return 0;

        $assigned = 0;
        $maxRes = @$conn->query('SELECT COALESCE(MAX(`student_no`), 0) AS m FROM `registrations`');
        $maxRow = $maxRes ? $maxRes->fetch_assoc() : null;
        $next = ($maxRow ? (int)$maxRow['m'] : 0) + 1;

        $stmt = $conn->prepare('UPDATE `registrations` SET `student_no` = ? WHERE `id` = ? AND `student_no` IS NULL');
        if ($stmt) {
            while ($row = $pending->fetch_assoc()) {
                $id = (string)$row['id'];
                $stmt->bind_param('is', $next, $id);
                if ($stmt->execute() && $stmt->affected_rows > 0) {
                    $next++;
                    $assigned++;
                }
            }
            $stmt->close();
        }
        @$conn->query("SELECT RELEASE_LOCK('israa_student_no')");
        return $assigned;
    }
}

if (!function_exists('israa_ensure_student_no')) {
    function israa_ensure_student_no($conn) {
        if (!$conn || !empty($conn->connect_error)) {
            return array('ok' => false, 'error' => 'no connection');
        }
        static $done = false;
        if ($done) return array('ok' => true, 'skipped' => true);
        $done = true;

        $tbl = @$conn->query("SHOW TABLES LIKE 'registrations'");
        if (!$tbl || $tbl->num_rows === 0) {
            return array('ok' => true, 'note' => 'registrations table missing — skip');
        }

        $col = @$conn->query("SHOW COLUMNS FROM `registrations` LIKE 'student_no'");
        $added = false;
        if (!$col || $col->num_rows === 0) {
            if (!$conn->query('ALTER TABLE `registrations` ADD COLUMN `student_no` INT NULL DEFAULT NULL')) {
                return array('ok' => false, 'error' => $conn->error);
            }
            @$conn->query('ALTER TABLE `registrations` ADD UNIQUE INDEX `uniq_student_no` (`student_no`)');
            $added = true;
        }

        $ag = @$conn->query("SHOW COLUMNS FROM `registrations` LIKE 'age_group'");
        if (!$ag || $ag->num_rows === 0) {
            @$conn->query("ALTER TABLE `registrations` ADD COLUMN `age_group` VARCHAR(8) NULL DEFAULT NULL");
        }

        $hTbl = @$conn->query("SHOW TABLES LIKE 'honors'");
        if ($hTbl && $hTbl->num_rows > 0) {
            $hCol = @$conn->query("SHOW COLUMNS FROM `honors` LIKE 'student_no'");
            if (!$hCol || $hCol->num_rows === 0) {
                @$conn->query("ALTER TABLE `honors` ADD COLUMN `student_no` VARCHAR(20) NOT NULL DEFAULT ''");
            }
            $hCol = @$conn->query("SHOW COLUMNS FROM `honors` LIKE 'student_id'");
            if (!$hCol || $hCol->num_rows === 0) {
                @$conn->query("ALTER TABLE `honors` ADD COLUMN `student_id` VARCHAR(64) NOT NULL DEFAULT ''");
            }
        }

        $assigned = israa_assign_student_numbers($conn);
        return array('ok' => true, 'added' => $added, 'assigned' => $assigned);
    }
}

$isDirect = (PHP_SAPI === 'cli' && isset($argv[0]) && @realpath($argv[0]) === @realpath(__FILE__))
    || (isset($_SERVER['SCRIPT_FILENAME']) && @realpath($_SERVER['SCRIPT_FILENAME']) === @realpath(__FILE__));

if ($isDirect) {
    if (PHP_SAPI !== 'cli') {
        header('Content-Type: application/json; charset=utf-8');
    }
    require_once __DIR__ . '/db.php';
    if (!isset($conn) || !empty($conn->connect_error)) {
        if (PHP_SAPI !== 'cli') http_response_code(500);
        echo json_encode(array('success' => false, 'error' => 'Database connection failed'), JSON_UNESCAPED_UNICODE);
        exit(1);
    }
    $result = israa_ensure_student_no($conn);
    echo json_encode(array('success' => !empty($result['ok']), 'data' => $result), JSON_UNESCAPED_UNICODE)
        . (PHP_SAPI === 'cli' ? "\n" : '');
    exit(!empty($result['ok']) ? 0 : 1);
}
