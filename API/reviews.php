<?php
/**
 * Public visitor reviews. Stored in json_store key site_reviews.
 * GET  → list
 * POST → append {name, role, stars, text}  (honeypot: website)
 */
require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/db.php';

function respond($success, $data = null, $error = null, $code = 200) {
    http_response_code($code);
    echo json_encode(array('success'=>(bool)$success,'data'=>$data,'error'=>$error), JSON_UNESCAPED_UNICODE);
    exit;
}

if (!isset($conn) || $conn->connect_error) {
    respond(false, null, isset($conn) ? $conn->connect_error : 'Database connection failed', 500);
}

$key = 'site_reviews';

function reviews_load($conn, $key) {
    $stmt = $conn->prepare('SELECT payload FROM json_store WHERE store_key = ? LIMIT 1');
    if (!$stmt) return array();
    $stmt->bind_param('s', $key);
    $stmt->execute();
    $res = $stmt->get_result();
    $row = $res ? $res->fetch_assoc() : null;
    $stmt->close();
    if (!$row) return array();
    $p = $row['payload'];
    if (is_string($p)) {
        $decoded = json_decode($p, true);
        if (is_array($decoded)) {
            if (isset($decoded['items']) && is_array($decoded['items'])) return $decoded['items'];
            if (array_keys($decoded) === range(0, count($decoded) - 1)) return $decoded;
        }
    }
    return array();
}

function reviews_save($conn, $key, $list) {
    $json = json_encode($list, JSON_UNESCAPED_UNICODE);
    $stmt = $conn->prepare('INSERT INTO json_store (store_key, payload) VALUES (?, ?) ON DUPLICATE KEY UPDATE payload = VALUES(payload)');
    if (!$stmt) return false;
    $stmt->bind_param('ss', $key, $json);
    $ok = $stmt->execute();
    $stmt->close();
    return $ok;
}

function clean_str($v, $max) {
    $s = trim((string)$v);
    $s = preg_replace('/\s+/u', ' ', $s);
    $s = strip_tags($s);
    if (function_exists('mb_substr')) return mb_substr($s, 0, $max);
    return substr($s, 0, $max);
}

$method = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET';

if ($method === 'GET') {
    respond(true, reviews_load($conn, $key), null);
}

if ($method !== 'POST') {
    respond(false, null, 'Method not allowed', 405);
}

$raw = file_get_contents('php://input');
$input = array();
if ($raw) {
    $j = json_decode($raw, true);
    if (is_array($j)) $input = $j;
}

if (!empty($input['website'])) {
    respond(true, array('ok' => true), null);
}

$name = clean_str(isset($input['name']) ? $input['name'] : '', 80);
$role = clean_str(isset($input['role']) ? $input['role'] : '', 80);
$text = clean_str(isset($input['text']) ? $input['text'] : '', 1200);
$stars = isset($input['stars']) ? intval($input['stars']) : 5;
if ($stars < 1 || $stars > 5) $stars = 5;

function u_len($s) {
    return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : strlen($s);
}

if ($name === '' || u_len($name) < 2) respond(false, null, 'الاسم مطلوب', 400);
if ($text === '' || u_len($text) < 8) respond(false, null, 'نص الرأي قصير', 400);

$item = array(
    'id' => 'rv' . round(microtime(true) * 1000),
    'name' => $name,
    'role' => $role,
    'stars' => $stars,
    'text' => $text,
    'at' => gmdate('c'),
    'hidden' => false,
);

$list = reviews_load($conn, $key);
array_unshift($list, $item);
if (count($list) > 400) $list = array_slice($list, 0, 400);
if (!reviews_save($conn, $key, $list)) {
    respond(false, null, 'تعذّر الحفظ', 500);
}
respond(true, $item, null);
