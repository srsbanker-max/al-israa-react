<?php
/* ============================================================
   إحصائيات المقرأة التلقائية — مجاميع فقط (بلا أسماء أو بيانات شخصية).
   students/men/women/children من الطلاب المقبولين،
   faces = مجموع الأجزاء المسمّعة × 20 وجهًا،
   khatims = طلاب بلغ مجموع أجزائهم 30، huffaz = طلاب لديهم إنجاز حفظ،
   weekly = طلاب سمّعوا خلال آخر 7 أيام، circles = حلقات «أوقات المقرأة»،
   teachers = المعلّمون المعتمدون المفعّلون.
   ============================================================ */
require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/db.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=300');

if (!isset($conn) || $conn->connect_error) {
    http_response_code(500);
    echo json_encode(array('success' => false, 'data' => null, 'error' => 'Database connection failed'));
    exit;
}

function stats_has_table($conn, $t) {
    $r = @$conn->query("SHOW TABLES LIKE '" . $conn->real_escape_string($t) . "'");
    return $r && $r->num_rows > 0;
}
function stats_has_col($conn, $t, $c) {
    $r = @$conn->query("SHOW COLUMNS FROM `" . $t . "` LIKE '" . $conn->real_escape_string($c) . "'");
    return $r && $r->num_rows > 0;
}
function stats_scalar($conn, $sql) {
    $r = @$conn->query($sql);
    if (!$r) return 0;
    $row = $r->fetch_row();
    return $row ? (float)$row[0] : 0;
}

$out = array(
    'students' => 0, 'men' => 0, 'women' => 0, 'children' => 0,
    'faces' => 0, 'circles' => 0, 'khatims' => 0, 'weekly' => 0, 'huffaz' => 0, 'teachers' => 0,
);

if (stats_has_table($conn, 'registrations')) {
    $approved = "`status` IN ('approved','done')";
    $child = stats_has_col($conn, 'registrations', 'age_group') ? "COALESCE(`age_group`, '') = 'child'" : '0';
    $out['students'] = (int)stats_scalar($conn, "SELECT COUNT(*) FROM `registrations` WHERE $approved");
    $out['children'] = (int)stats_scalar($conn, "SELECT COUNT(*) FROM `registrations` WHERE $approved AND $child");
    $out['men'] = (int)stats_scalar($conn, "SELECT COUNT(*) FROM `registrations` WHERE $approved AND `gender` = 'male' AND NOT ($child)");
    $out['women'] = (int)stats_scalar($conn, "SELECT COUNT(*) FROM `registrations` WHERE $approved AND `gender` = 'female' AND NOT ($child)");
}

if (stats_has_table($conn, 'progress')) {
    $out['faces'] = (int)round(stats_scalar($conn, 'SELECT COALESCE(SUM(`juz`), 0) FROM `progress`') * 20);
    $out['khatims'] = (int)stats_scalar($conn,
        'SELECT COUNT(*) FROM (SELECT `student_id` FROM `progress` GROUP BY `student_id` HAVING SUM(`juz`) >= 30) t');
    $out['huffaz'] = (int)stats_scalar($conn,
        'SELECT COUNT(*) FROM (SELECT `student_id` FROM `progress` GROUP BY `student_id` HAVING SUM(`juz`) > 0) t');
}

$weekly = array();
$since = date('Y-m-d H:i:s', time() - 7 * 86400);
if (stats_has_table($conn, 'progress')) {
    $stmt = $conn->prepare('SELECT DISTINCT `student_id` FROM `progress` WHERE `date` >= ?');
    if ($stmt) {
        $stmt->bind_param('s', $since);
        $stmt->execute();
        $res = $stmt->get_result();
        while ($res && ($row = $res->fetch_row())) {
            if ($row[0] !== '' && $row[0] !== null) $weekly[(string)$row[0]] = true;
        }
        $stmt->close();
    }
}
if (stats_has_table($conn, 'muhaffiz_scores')) {
    $sinceIso = substr(str_replace(' ', 'T', $since), 0, 10);
    $stmt = $conn->prepare('SELECT DISTINCT `student_id` FROM `muhaffiz_scores` WHERE `date` >= ?');
    if ($stmt) {
        $stmt->bind_param('s', $sinceIso);
        $stmt->execute();
        $res = $stmt->get_result();
        while ($res && ($row = $res->fetch_row())) {
            if ($row[0] !== '' && $row[0] !== null) $weekly[(string)$row[0]] = true;
        }
        $stmt->close();
    }
}
$out['weekly'] = count($weekly);

if (stats_has_table($conn, 'json_store')) {
    $r = @$conn->query("SELECT `payload` FROM `json_store` WHERE `store_key` = 'circles' LIMIT 1");
    $row = $r ? $r->fetch_assoc() : null;
    $p = $row ? json_decode((string)$row['payload'], true) : null;
    if (is_array($p)) {
        $items = isset($p['items']) && is_array($p['items']) ? $p['items'] : (array_keys($p) === range(0, count($p) - 1) ? $p : array());
        $out['circles'] = count($items);
    }
}
if ($out['circles'] === 0 && stats_has_table($conn, 'schedule')) {
    $out['circles'] = (int)stats_scalar($conn, "SELECT COUNT(DISTINCT `title`) FROM `schedule` WHERE `title` IS NOT NULL AND `title` <> ''");
}

if (stats_has_table($conn, 'supervisors')) {
    $out['teachers'] = (int)stats_scalar($conn,
        "SELECT COUNT(*) FROM `supervisors` WHERE (`status` IS NULL OR `status` = '' OR `status` = 'approved') AND (`active` IS NULL OR `active` = 1)");
}

echo json_encode(array('success' => true, 'data' => $out, 'error' => null));
