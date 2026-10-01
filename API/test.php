<?php
require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/db.php';
header('Content-Type: application/json; charset=utf-8');

if (!isset($conn) || $conn->connect_error) {
    echo json_encode(array(
        'success' => false,
        'error' => isset($conn) ? $conn->connect_error : 'No connection',
        'hint' => 'شغّل install.php أولاً وعدّل config.php'
    ), JSON_UNESCAPED_UNICODE);
    exit;
}

$tables = array();
$res = $conn->query('SHOW TABLES');
if ($res) {
    while ($row = $res->fetch_array()) $tables[] = $row[0];
}

echo json_encode(array(
    'success' => true,
    'message' => 'Database OK',
    'tables' => $tables,
    'table_count' => count($tables)
), JSON_UNESCAPED_UNICODE);
