<?php
/* ============================================================
   إحصاء الدول من أرقام هواتف التسجيلات — مجاميع فقط.
   يعيد أول 4 أرقام من الرقم الدولي وعددها (دون أسماء أو أرقام كاملة)،
   و"?" للأرقام المحلية أو غير المعروفة.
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

$res = $conn->query('SELECT `phone` FROM `registrations`');
if (!$res) {
    http_response_code(500);
    echo json_encode(array('success' => false, 'data' => null, 'error' => 'Query failed'));
    exit;
}

$ARABIC_DIGITS = array();
for ($i = 0; $i <= 9; $i++) {
    $ARABIC_DIGITS[json_decode('"\u066' . $i . '"')] = (string)$i;
    $ARABIC_DIGITS[json_decode('"\u06F' . $i . '"')] = (string)$i;
}

$prefixes = array();
$total = 0;
while ($row = $res->fetch_assoc()) {
    $total++;
    $raw = trim(strtr((string)$row['phone'], $ARABIC_DIGITS));
    $digits = preg_replace('/\D+/', '', $raw);
    if ($raw !== '' && $raw[0] === '+') {
        // دولي صريح
    } elseif (substr($digits, 0, 2) === '00') {
        $digits = substr($digits, 2);
    } elseif ($digits === '' || $digits[0] === '0' || strlen($digits) < 11) {
        $digits = '';
    }
    $key = $digits === '' ? '?' : substr($digits, 0, 4);
    $prefixes[$key] = (isset($prefixes[$key]) ? $prefixes[$key] : 0) + 1;
}

echo json_encode(array(
    'success' => true,
    'data' => array('prefixes' => $prefixes, 'total' => $total),
    'error' => null,
));
