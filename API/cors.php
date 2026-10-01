<?php
/**
 * CORS headers for XAMPP / localhost (any port).
 * Include this file as the FIRST line of every endpoint.
 */

$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
$allowExact = $origin !== '' && preg_match(
    '#^https?://(localhost|127\.0\.0\.1)(:\d+)?$#i',
    $origin
);
$allowLan = $origin !== '' && preg_match(
    '#^https?://(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})(:\d+)?$#i',
    $origin
);
$allowDevHost = $origin !== '' && preg_match(
    '#^https?://[\w.-]+\.(test|local|trycloudflare\.com)(:\d+)?$#i',
    $origin
);
if ($allowExact || $allowLan || $allowDevHost) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
} else {
    header('Access-Control-Allow-Origin: *');
}

header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept, X-Requested-With');
header('Access-Control-Max-Age: 86400');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}
