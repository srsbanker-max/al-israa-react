<?php
/**
 * Generic JSON bag for home_content / permissions / etc.
 * Table: json_store (store_key PK, payload JSON)
 * Usage: GET ?key=home_content | POST body {key, payload} | DELETE ?key=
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

$method = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET';
$key = isset($_GET['key']) ? trim((string)$_GET['key']) : '';
$prefix = isset($_GET['prefix']) ? trim((string)$_GET['prefix']) : '';
$override = isset($_GET['_method']) ? strtoupper(trim((string)$_GET['_method'])) : '';

$input = array();
$raw = file_get_contents('php://input');
if ($raw) {
    $j = json_decode($raw, true);
    if (is_array($j)) $input = $j;
}
if ($key === '' && isset($input['key'])) $key = trim((string)$input['key']);

if ($method === 'GET') {
    if ($key === '') {
        if ($prefix !== '') {
            $like = $prefix . '%';
            $stmt = $conn->prepare('SELECT store_key, payload FROM json_store WHERE store_key LIKE ?');
            if (!$stmt) respond(false, null, $conn->error, 500);
            $stmt->bind_param('s', $like);
            $stmt->execute();
            $res = $stmt->get_result();
        } else {
            $res = $conn->query('SELECT store_key, payload FROM json_store');
            $stmt = null;
        }
        if (!$res) {
            if ($stmt) $stmt->close();
            respond(false, null, $conn->error, 500);
        }
        $rows = array();
        while ($r = $res->fetch_assoc()) {
            $p = $r['payload'];
            if (is_string($p)) {
                $decoded = json_decode($p, true);
                if ($decoded !== null) $p = $decoded;
            }
            $rows[] = array('id'=>$r['store_key'], 'key'=>$r['store_key'], 'payload'=>$p);
        }
        if ($stmt) $stmt->close();
        respond(true, $rows, null);
    }
    $stmt = $conn->prepare('SELECT store_key, payload FROM json_store WHERE store_key = ? LIMIT 1');
    $stmt->bind_param('s', $key);
    $stmt->execute();
    $res = $stmt->get_result();
    $row = $res ? $res->fetch_assoc() : null;
    $stmt->close();
    if (!$row) respond(true, array('id'=>$key,'key'=>$key,'payload'=>null), null);
    $p = $row['payload'];
    if (is_string($p)) {
        $decoded = json_decode($p, true);
        if ($decoded !== null) $p = $decoded;
    }
    respond(true, array('id'=>$row['store_key'],'key'=>$row['store_key'],'payload'=>$p), null);
}

if ($method === 'POST' && $override !== 'DELETE') {
    if ($key === '') respond(false, null, 'Missing key', 400);
    $payload = array_key_exists('payload', $input) ? $input['payload'] : $input;
    if (isset($payload['key'])) unset($payload['key']);
    $json = json_encode($payload, JSON_UNESCAPED_UNICODE);
    $stmt = $conn->prepare('INSERT INTO json_store (store_key, payload) VALUES (?, ?) ON DUPLICATE KEY UPDATE payload = VALUES(payload)');
    $stmt->bind_param('ss', $key, $json);
    if (!$stmt->execute()) {
        $err = $stmt->error; $stmt->close();
        respond(false, null, $err, 500);
    }
    $stmt->close();
    respond(true, array('id'=>$key,'key'=>$key,'payload'=>$payload), null);
}

if (($method === 'POST' && $override === 'DELETE') || $method === 'DELETE') {
    if ($key === '') respond(false, null, 'Missing key', 400);
    $stmt = $conn->prepare('DELETE FROM json_store WHERE store_key = ?');
    $stmt->bind_param('s', $key);
    $stmt->execute();
    $stmt->close();
    respond(true, array('deleted'=>true,'key'=>$key), null);
}

respond(false, null, 'Method not allowed', 405);
