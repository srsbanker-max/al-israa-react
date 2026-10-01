<?php
/**
 * تفرّد البريد ورقم الهاتف عبر registrations / supervisors / deputies
 */

if (function_exists('israa_norm_email')) {
    return;
}

function israa_norm_email($email) {
    return strtolower(trim((string)$email));
}

function israa_norm_phone($phone) {
    $d = preg_replace('/\D+/', '', (string)$phone);
    if ($d === null || $d === '') return '';
    if (strpos($d, '966') === 0 && strlen($d) >= 12) $d = substr($d, 3);
    if (strpos($d, '972') === 0 && strlen($d) >= 12) $d = substr($d, 3);
    if (strpos($d, '970') === 0 && strlen($d) >= 12) $d = substr($d, 3);
    if (strpos($d, '0') === 0 && strlen($d) >= 9) $d = substr($d, 1);
    return $d;
}

function israa_phones_equal($a, $b) {
    $na = israa_norm_phone($a);
    $nb = israa_norm_phone($b);
    if ($na === '' || $nb === '') return false;
    if ($na === $nb) return true;
    $ta = substr($na, -9);
    $tb = substr($nb, -9);
    if (strlen($ta) >= 9 && strlen($tb) >= 9 && $ta === $tb) return true;
    $longer = strlen($na) >= strlen($nb) ? $na : $nb;
    $shorter = strlen($na) >= strlen($nb) ? $nb : $na;
    if (strlen($shorter) >= 9 && (strpos($longer, $shorter) === 0 || substr($longer, -strlen($shorter)) === $shorter)) {
        return true;
    }
    return false;
}

/**
 * @return string رسالة خطأ أو فارغة
 */
function israa_contact_conflict_error($conn, $email, $phone, $excludeId = '') {
    if (!$conn) return '';
    $wantEmail = israa_norm_email($email);
    $wantPhone = israa_norm_phone($phone);
    if ($wantEmail === '' && $wantPhone === '') return '';

    $tables = array(
        'registrations' => 'طالب',
        'supervisors' => 'معلّم',
        'deputies' => 'نائب مشرف',
    );

    foreach ($tables as $table => $label) {
        // تأكد أن الجدول موجود لتجنّب أخطاء التثبيت الجزئي
        $check = @$conn->query("SHOW TABLES LIKE '" . $conn->real_escape_string($table) . "'");
        if (!$check || $check->num_rows < 1) continue;

        $sql = "SELECT `id`, `name`, `email`, `phone` FROM `{$table}`";
        $res = $conn->query($sql);
        if (!$res) continue;
        while ($row = $res->fetch_assoc()) {
            if ($excludeId !== '' && (string)$row['id'] === (string)$excludeId) continue;
            if ($wantEmail !== '' && israa_norm_email($row['email']) === $wantEmail) {
                return "هذا البريد الإلكتروني مسجّل مسبقًا لـ{$label}. استخدم بريدًا مختلفًا.";
            }
            if ($wantPhone !== '' && israa_phones_equal($row['phone'], $wantPhone)) {
                return "رقم الهاتف مسجّل مسبقًا لـ{$label}. استخدم رقمًا مختلفًا.";
            }
        }
    }
    return '';
}

function israa_enforce_unique_contacts($conn, $input, $excludeId = '') {
    $email = isset($input['email']) ? $input['email'] : '';
    $phone = isset($input['phone']) ? $input['phone'] : '';
    // عند التحديث بدون إرسال الحقل: لا نتحقق من فارغ؛ عند الإرسال نتحقق
    if (!array_key_exists('email', $input) && !array_key_exists('phone', $input)) {
        return;
    }
    $err = israa_contact_conflict_error($conn, $email, $phone, $excludeId);
    if ($err !== '') {
        respond(false, null, $err, 409);
    }
}
