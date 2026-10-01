<?php
/* ============================================================
   Server-side password check.
   POST { kind: registrations|supervisors|deputies, ids: [...], password }
     -> { matchedId, found: [...ids that exist], anyHasPassword }
     ids are candidates the client already matched by email/phone/name,
     in priority order; the first one whose password matches wins.
   POST { kind: admin, username, password } -> { ok }
   ============================================================ */

require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/secrets.php';

function respond($success, $data = null, $error = null, $code = 200) {
    http_response_code($code);
    echo json_encode(array('success' => (bool)$success, 'data' => $data, 'error' => $error), JSON_UNESCAPED_UNICODE);
    exit;
}

if (!isset($conn) || $conn->connect_error) respond(false, null, 'Database connection failed', 500);
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') respond(false, null, 'Method not allowed', 405);

$in = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($in)) $in = $_POST;
$kind = isset($in['kind']) ? (string)$in['kind'] : '';
$password = isset($in['password']) ? (string)$in['password'] : '';

function israa_password_matches($stored, $input) {
    $stored = (string)$stored;
    if ($stored === '' || $input === '') return false;
    if (strpos($stored, '$2y$') === 0 || strpos($stored, '$argon2') === 0) return password_verify($input, $stored);
    return hash_equals($stored, $input);
}

/* Slows down password guessing without hurting normal logins. */
function israa_fail_delay() { usleep(400000); }

if ($kind === 'admin') {
    $d = israa_settings_data($conn, 1);
    $user = trim((string)($d['adminUsername'] ?? '')) ?: '1';
    $stored = trim((string)($d['adminPassword'] ?? '')) ?: 'israa2026';
    $ok = trim((string)($in['username'] ?? '')) === $user && israa_password_matches($stored, $password);
    if (!$ok) israa_fail_delay();
    respond(true, array('ok' => $ok));
}

$tables = array('registrations' => 'registrations', 'supervisors' => 'supervisors', 'deputies' => 'deputies');
if (!isset($tables[$kind])) respond(false, null, 'Unknown kind', 400);

$ids = array();
foreach ((isset($in['ids']) && is_array($in['ids']) ? $in['ids'] : array()) as $v) {
    $v = trim((string)$v);
    if ($v !== '' && !in_array($v, $ids, true)) $ids[] = $v;
    if (count($ids) >= 25) break;
}
if (!count($ids)) respond(true, array('matchedId' => null, 'found' => array(), 'anyHasPassword' => false));

$sql = 'SELECT `id`, `password` FROM `' . $tables[$kind] . '` WHERE `id` IN (' . implode(',', array_fill(0, count($ids), '?')) . ')';
$stmt = $conn->prepare($sql);
if (!$stmt) respond(false, null, $conn->error, 500);
$bind = array(str_repeat('s', count($ids)));
foreach ($ids as $k => $v) $bind[] = &$ids[$k];
call_user_func_array(array($stmt, 'bind_param'), $bind);
$stmt->execute();
$res = $stmt->get_result();
$stored = array();
while ($res && ($row = $res->fetch_assoc())) $stored[(string)$row['id']] = (string)($row['password'] ?? '');
$stmt->close();

$matchedId = null;
$anyHas = false;
foreach ($ids as $id) {
    if (!array_key_exists($id, $stored)) continue;
    if (trim($stored[$id]) !== '') $anyHas = true;
    if ($matchedId === null && israa_password_matches($stored[$id], $password)) $matchedId = $id;
}
if ($matchedId === null) israa_fail_delay();

respond(true, array('matchedId' => $matchedId, 'found' => array_keys($stored), 'anyHasPassword' => $anyHas));
