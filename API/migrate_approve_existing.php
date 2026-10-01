<?php
/**
 * اعتماد السجلات القائمة كما لو مرّت بموافقة المشرف العام.
 * GET/POST ?k=israa-install-2026
 * POST JSON اختياري: { teachers: [], students: [] } لاستيراد سجلات ثم اعتمادها.
 */
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/db.php';

function out($ok, $data = null, $error = null, $code = 200) {
    http_response_code($code);
    echo json_encode(array('success' => (bool)$ok, 'data' => $data, 'error' => $error), JSON_UNESCAPED_UNICODE);
    exit;
}

$key = isset($_GET['k']) ? (string)$_GET['k'] : '';
$raw = file_get_contents('php://input');
$input = $raw ? json_decode($raw, true) : array();
if (!is_array($input)) $input = array();
if ($key === '' && isset($input['k'])) $key = (string)$input['k'];
if ($key !== 'israa-install-2026') {
    out(false, null, 'forbidden', 403);
}

if (!isset($conn) || $conn->connect_error) {
    out(false, null, isset($conn) ? $conn->connect_error : 'no db', 500);
}

function table_cols($conn, $table) {
    $cols = array();
    $res = @$conn->query('SHOW COLUMNS FROM `' . $conn->real_escape_string($table) . '`');
    if ($res) {
        while ($row = $res->fetch_assoc()) $cols[] = $row['Field'];
    }
    return $cols;
}

function ensure_col($conn, $table, $col, $ddl) {
    $cols = table_cols($conn, $table);
    if (in_array($col, $cols, true)) return false;
    @$conn->query('ALTER TABLE `' . $table . '` ADD COLUMN ' . $ddl);
    return true;
}

function upsert_row($conn, $table, $pk, $row) {
    if (!is_array($row) || empty($row[$pk])) return false;
    $cols = table_cols($conn, $table);
    $id = (string)$row[$pk];
    $chk = $conn->prepare('SELECT `' . $pk . '` FROM `' . $table . '` WHERE `' . $pk . '` = ? LIMIT 1');
    $chk->bind_param('s', $id);
    $chk->execute();
    $res = $chk->get_result();
    $exists = $res && $res->fetch_assoc();
    $chk->close();

    $data = array();
    foreach ($row as $k => $v) {
        if (!in_array($k, $cols, true)) continue;
        if (is_array($v)) $v = implode('|', array_filter($v));
        if (is_bool($v)) $v = $v ? 1 : 0;
        $data[$k] = $v;
    }
    if (!$data) return false;
    if ($exists) {
        $sets = array();
        $types = '';
        $vals = array();
        foreach ($data as $k => $v) {
            if ($k === $pk) continue;
            $sets[] = '`' . $k . '` = ?';
            $types .= 's';
            $vals[] = (string)$v;
        }
        if (!$sets) return true;
        $types .= 's';
        $vals[] = $id;
        $sql = 'UPDATE `' . $table . '` SET ' . implode(',', $sets) . ' WHERE `' . $pk . '` = ?';
        $st = $conn->prepare($sql);
        $bind = array($types);
        foreach ($vals as $i => $v) $bind[] = &$vals[$i];
        call_user_func_array(array($st, 'bind_param'), $bind);
        $ok = $st->execute();
        $st->close();
        return $ok;
    }
    $c = array();
    $p = array();
    $types = '';
    $vals = array();
    foreach ($data as $k => $v) {
        $c[] = '`' . $k . '`';
        $p[] = '?';
        $types .= 's';
        $vals[] = (string)$v;
    }
    $sql = 'INSERT INTO `' . $table . '` (' . implode(',', $c) . ') VALUES (' . implode(',', $p) . ')';
    $st = $conn->prepare($sql);
    $bind = array($types);
    foreach ($vals as $i => $v) $bind[] = &$vals[$i];
    call_user_func_array(array($st, 'bind_param'), $bind);
    $ok = $st->execute();
    $st->close();
    return $ok;
}

$added = array();
$added[] = ensure_col($conn, 'registrations', 'active', '`active` TINYINT(1) DEFAULT 1');
$added[] = ensure_col($conn, 'registrations', 'study_level', '`study_level` VARCHAR(8) DEFAULT NULL');
$added[] = ensure_col($conn, 'registrations', 'password', '`password` TEXT');
$added[] = ensure_col($conn, 'supervisors', 'status', "`status` VARCHAR(32) DEFAULT 'approved'");
$added[] = ensure_col($conn, 'supervisors', 'password', '`password` TEXT');
$added[] = ensure_col($conn, 'supervisors', 'role', '`role` TEXT');
$added[] = ensure_col($conn, 'supervisors', 'specialty', '`specialty` TEXT');
$added[] = ensure_col($conn, 'supervisors', 'rank', '`rank` TEXT');
$added[] = ensure_col($conn, 'supervisors', 'programs', '`programs` TEXT');

$importedTeachers = 0;
$importedStudents = 0;
foreach ((isset($input['teachers']) && is_array($input['teachers'])) ? $input['teachers'] : array() as $t) {
    if (!is_array($t)) continue;
    if (empty($t['id'])) $t['id'] = 'sup' . str_replace('.', '', uniqid('', true));
    $t['status'] = 'approved';
    if (!isset($t['active'])) $t['active'] = 1;
    if (empty($t['role'])) $t['role'] = (!empty($t['gender']) && $t['gender'] === 'female') ? 'محفظة' : 'محفظ';
    if (empty($t['specialty'])) $t['specialty'] = 'حفظ القرآن الكريم';
    if (empty($t['rank'])) $t['rank'] = 'معلّم';
    if (empty($t['programs'])) $t['programs'] = 'حفظ القرآن الكريم';
    if (upsert_row($conn, 'supervisors', 'id', $t)) $importedTeachers++;
}
foreach ((isset($input['students']) && is_array($input['students'])) ? $input['students'] : array() as $s) {
    if (!is_array($s)) continue;
    if (empty($s['id'])) $s['id'] = 'r' . str_replace('.', '', uniqid('', true));
    $s['status'] = 'approved';
    if (!isset($s['active'])) $s['active'] = 1;
    if (upsert_row($conn, 'registrations', 'id', $s)) $importedStudents++;
}

@$conn->query("UPDATE `supervisors` SET `status` = 'approved' WHERE `status` IS NULL OR `status` = '' OR `status` IN ('pending','new')");
@$conn->query("UPDATE `supervisors` SET `active` = 1 WHERE `active` IS NULL OR `active` = 0");
@$conn->query("UPDATE `supervisors` SET `role` = 'محفظ' WHERE (`role` IS NULL OR `role` = '') AND (`gender` IS NULL OR `gender` <> 'female')");
@$conn->query("UPDATE `supervisors` SET `role` = 'محفظة' WHERE (`role` IS NULL OR `role` = '') AND `gender` = 'female'");
@$conn->query("UPDATE `supervisors` SET `specialty` = 'حفظ القرآن الكريم' WHERE `specialty` IS NULL OR `specialty` = ''");
@$conn->query("UPDATE `supervisors` SET `rank` = 'معلّم' WHERE `rank` IS NULL OR `rank` = ''");
@$conn->query("UPDATE `supervisors` SET `programs` = 'حفظ القرآن الكريم' WHERE `programs` IS NULL OR `programs` = ''");

@$conn->query("UPDATE `registrations` SET `status` = 'approved' WHERE `status` IS NULL OR `status` = '' OR `status` IN ('pending','new','contacted','done')");
@$conn->query("UPDATE `registrations` SET `active` = 1 WHERE `active` IS NULL");

$teacherName = '';
$tres = @$conn->query("SELECT `name` FROM `supervisors` WHERE `status` = 'approved' AND (`active` IS NULL OR `active` = 1) ORDER BY `name` ASC LIMIT 1");
if ($tres && ($trow = $tres->fetch_assoc()) && !empty($trow['name'])) {
    $teacherName = $trow['name'];
    $st = $conn->prepare("UPDATE `registrations` SET `supervisor` = ? WHERE (`supervisor` IS NULL OR `supervisor` = '') AND `status` = 'approved'");
    $st->bind_param('s', $teacherName);
    $st->execute();
    $st->close();
}

function count_by($conn, $table, $where = '1=1') {
    $res = @$conn->query('SELECT COUNT(*) AS c FROM `' . $table . '` WHERE ' . $where);
    $row = $res ? $res->fetch_assoc() : null;
    return $row ? (int)$row['c'] : 0;
}

$students = array();
$sr = @$conn->query('SELECT `id`,`name`,`email`,`status`,`supervisor`,`program` FROM `registrations`');
if ($sr) {
    while ($row = $sr->fetch_assoc()) $students[] = $row;
}
$teachers = array();
$tr = @$conn->query('SELECT `id`,`name`,`email`,`status`,`role`,`specialty`,`rank` FROM `supervisors`');
if ($tr) {
    while ($row = $tr->fetch_assoc()) $teachers[] = $row;
}

out(true, array(
    'students_total' => count_by($conn, 'registrations'),
    'students_approved' => count_by($conn, 'registrations', "`status` = 'approved'"),
    'teachers_total' => count_by($conn, 'supervisors'),
    'teachers_approved' => count_by($conn, 'supervisors', "`status` = 'approved'"),
    'imported_students' => $importedStudents,
    'imported_teachers' => $importedTeachers,
    'assigned_teacher' => $teacherName,
    'students' => $students,
    'teachers' => $teachers,
    'reg_cols' => table_cols($conn, 'registrations'),
    'sup_cols' => table_cols($conn, 'supervisors'),
), null);
