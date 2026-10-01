<?php
/**
 * رفع ملفات عامة للمركز الإعلامي / المكتبة / الصور.
 * يحفظ في /uploads/{kind}/ ويعيد رابطًا نسبيًا يُعرض لكل الزوار.
 */
require_once __DIR__ . '/cors.php';

function respond($success, $data = null, $error = null, $code = 200) {
    http_response_code($code);
    echo json_encode(array('success' => (bool)$success, 'data' => $data, 'error' => $error), JSON_UNESCAPED_UNICODE);
    exit;
}

if (!isset($_SERVER['REQUEST_METHOD']) || $_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(false, null, 'Method not allowed', 405);
}

$kind = isset($_POST['kind']) ? strtolower(trim((string)$_POST['kind'])) : 'media';
$kind = preg_replace('/[^a-z]/', '', $kind);
$allowedKinds = array('media' => 1, 'library' => 1, 'content' => 1, 'images' => 1, 'honors' => 1, 'blog' => 1);
if (!isset($allowedKinds[$kind])) $kind = 'media';

if (!isset($_FILES['file']) || !is_array($_FILES['file'])) {
    respond(false, null, 'لم يُرفع ملف', 400);
}

$err = isset($_FILES['file']['error']) ? (int)$_FILES['file']['error'] : UPLOAD_ERR_NO_FILE;
if ($err !== UPLOAD_ERR_OK) {
    $map = array(
        UPLOAD_ERR_INI_SIZE => 'الملف أكبر من الحد المسموح في الخادم',
        UPLOAD_ERR_FORM_SIZE => 'الملف أكبر من الحد المسموح',
        UPLOAD_ERR_PARTIAL => 'اكتمل الرفع جزئيًا فقط',
        UPLOAD_ERR_NO_FILE => 'لم يُختر ملف',
        UPLOAD_ERR_NO_TMP_DIR => 'مجلد مؤقت مفقود على الخادم',
        UPLOAD_ERR_CANT_WRITE => 'تعذّر الكتابة على الخادم',
    );
    respond(false, null, isset($map[$err]) ? $map[$err] : ('فشل الرفع (رمز ' . $err . ')'), 400);
}

$max = 25 * 1024 * 1024;
$size = isset($_FILES['file']['size']) ? (int)$_FILES['file']['size'] : 0;
if ($size <= 0 || $size > $max) {
    respond(false, null, 'حجم الملف غير مسموح (الحد 25MB) — استخدم Google Drive أو يوتيوب للملفات الأكبر', 400);
}

$orig = isset($_FILES['file']['name']) ? (string)$_FILES['file']['name'] : 'file';
$ext = strtolower(pathinfo($orig, PATHINFO_EXTENSION));
$allowed = array(
    'mp3' => 'audio/mpeg',
    'wav' => 'audio/wav',
    'ogg' => 'audio/ogg',
    'oga' => 'audio/ogg',
    'm4a' => 'audio/mp4',
    'aac' => 'audio/aac',
    'opus' => 'audio/opus',
    'mp4' => 'video/mp4',
    'm4v' => 'video/mp4',
    'webm' => 'video/webm',
    'ogv' => 'video/ogg',
    'mov' => 'video/quicktime',
    'pdf' => 'application/pdf',
    'jpg' => 'image/jpeg',
    'jpeg' => 'image/jpeg',
    'png' => 'image/png',
    'webp' => 'image/webp',
    'gif' => 'image/gif',
);
if (!isset($allowed[$ext])) {
    respond(false, null, 'نوع الملف غير مدعوم. المسموح: MP3, M4A, WAV, MP4, WebM, PDF, صور', 400);
}

$root = realpath(__DIR__ . '/..');
if ($root === false) $root = dirname(__DIR__);
$baseDir = $root . DIRECTORY_SEPARATOR . 'uploads';
$dir = $baseDir . DIRECTORY_SEPARATOR . $kind;
if (!is_dir($baseDir)) {
    @mkdir($baseDir, 0777, true);
    @chmod($baseDir, 0777);
}
if (!is_dir($baseDir)) {
    respond(false, null, 'تعذّر إنشاء مجلد الرفع', 500);
}
$ht = $baseDir . DIRECTORY_SEPARATOR . '.htaccess';
if (!is_file($ht)) {
    @file_put_contents($ht, "Options -Indexes\nAddType audio/mpeg .mp3\nAddType audio/mp4 .m4a\nAddType video/mp4 .mp4\nAddType video/webm .webm\n<IfModule mod_headers.c>\n  Header set Accept-Ranges bytes\n</IfModule>\n<FilesMatch \"\\.(?i:php[0-9]?|phtml|phar)$\">\n  Require all denied\n</FilesMatch>\n");
}
$idx = $baseDir . DIRECTORY_SEPARATOR . 'index.html';
if (!is_file($idx)) {
    @file_put_contents($idx, '');
}
if (!is_dir($dir)) {
    @mkdir($dir, 0777, true);
    @chmod($dir, 0777);
}
if (!is_dir($dir) || !is_writable($dir)) {
    respond(false, null, 'تعذّر إنشاء مجلد الرفع', 500);
}

try {
    $rand = bin2hex(random_bytes(8));
} catch (Exception $e) {
    $rand = uniqid('', true);
}
$safe = $rand . '_' . time() . '.' . $ext;
$dest = $dir . DIRECTORY_SEPARATOR . $safe;
$tmp = isset($_FILES['file']['tmp_name']) ? $_FILES['file']['tmp_name'] : '';
if ($tmp === '' || !is_uploaded_file($tmp) || !move_uploaded_file($tmp, $dest)) {
    respond(false, null, 'تعذّر حفظ الملف على الخادم', 500);
}

$url = '/uploads/' . $kind . '/' . $safe;
respond(true, array(
    'url' => $url,
    'name' => $orig,
    'kind' => $kind,
    'ext' => $ext,
    'size' => $size,
    'type' => $allowed[$ext],
), null, 201);
