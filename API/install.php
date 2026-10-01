<?php
/**
 * مثبت قاعدة بيانات مقرأة الإسراء — شغّله مرة واحدة بعد الرفع
 * ثم احذف الملف أو غيّر INSTALL_SECRET
 */
header('Content-Type: text/html; charset=utf-8');

$INSTALL_SECRET = 'israa-install-2026';
$doneFile = __DIR__ . '/.installed';

$msg = '';
$ok = false;

if (file_exists($doneFile) && !isset($_GET['force'])) {
    echo '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>مثبت</title></head><body style="font-family:Tahoma;padding:2rem;background:#0f172a;color:#e2e8f0">';
    echo '<h2>تم التثبيت مسبقاً</h2><p>احذف ملف <code>API/install.php</code> للأمان.</p>';
    echo '<p><a style="color:#22c55e" href="test.php">اختبار الاتصال</a></p></body></html>';
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $secret = isset($_POST['secret']) ? trim($_POST['secret']) : '';
    if ($secret !== $INSTALL_SECRET) {
        $msg = 'رمز التثبيت غير صحيح.';
    } else {
        $host = trim($_POST['db_host'] ?? 'localhost');
        $user = trim($_POST['db_user'] ?? '');
        $pass = (string)($_POST['db_pass'] ?? '');
        $name = trim($_POST['db_name'] ?? '');
        $port = (int)($_POST['db_port'] ?? 3306);

        if ($user === '' || $name === '') {
            $msg = 'أدخل اسم المستخدم واسم قاعدة البيانات.';
        } else {
            $mysqli = @new mysqli($host, $user, $pass, $name, $port);
            if ($mysqli->connect_error) {
                $msg = 'فشل الاتصال: ' . $mysqli->connect_error;
            } else {
                $mysqli->set_charset('utf8mb4');
                $sql = file_get_contents(__DIR__ . '/schema_mysql.sql');
                // strip CREATE DATABASE / USE for cPanel (DB already exists)
                $sql = preg_replace('/CREATE DATABASE.*?;/is', '', $sql);
                $sql = preg_replace('/USE\s+`?[\w]+`?\s*;/i', '', $sql);
                $okAll = $mysqli->multi_query($sql);
                if ($okAll) {
                    while ($mysqli->more_results() && $mysqli->next_result()) { /* flush */ }
                }
                if ($mysqli->errno) {
                    $msg = 'خطأ SQL: ' . $mysqli->error;
                } else {
                    $cfg = "<?php\nreturn array(\n"
                        . "    'db_host' => " . var_export($host, true) . ",\n"
                        . "    'db_user' => " . var_export($user, true) . ",\n"
                        . "    'db_pass' => " . var_export($pass, true) . ",\n"
                        . "    'db_name' => " . var_export($name, true) . ",\n"
                        . "    'db_port' => " . (int)$port . ",\n"
                        . ");\n";
                    if (file_put_contents(__DIR__ . '/config.php', $cfg) === false) {
                        $msg = 'الجداول أُنشئت لكن تعذّر حفظ config.php — عدّله يدوياً.';
                    } else {
                        file_put_contents($doneFile, date('c'));
                        $ok = true;
                        $msg = 'تم إنشاء الجداول وحفظ الإعدادات بنجاح.';
                    }
                }
                $mysqli->close();
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>تثبيت قاعدة بيانات مقرأة الإسراء</title>
  <style>
    body{font-family:Tahoma,Arial,sans-serif;background:#0f172a;color:#e2e8f0;margin:0;padding:2rem}
    .card{max-width:520px;margin:0 auto;background:#1e293b;border-radius:12px;padding:1.5rem;box-shadow:0 10px 40px rgba(0,0,0,.35)}
    h1{color:#22c55e;font-size:1.25rem;margin:0 0 1rem}
    label{display:block;margin:.75rem 0 .25rem;font-size:.9rem;color:#94a3b8}
    input{width:100%;box-sizing:border-box;padding:.65rem .75rem;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#fff}
    button{margin-top:1.25rem;width:100%;padding:.8rem;border:0;border-radius:8px;background:#22c55e;color:#052e16;font-weight:bold;cursor:pointer}
    .msg{margin:1rem 0;padding:.75rem;border-radius:8px;background:<?php echo $ok?'#14532d':'#7f1d1d'; ?>}
    .hint{font-size:.85rem;color:#94a3b8;line-height:1.6}
    code{background:#0f172a;padding:0 .3rem;border-radius:4px}
  </style>
</head>
<body>
  <div class="card">
    <h1>تثبيت قاعدة بيانات مقرأة الإسراء</h1>
    <p class="hint">1) من cPanel أنشئ قاعدة MySQL ومستخدم بصلاحيات كاملة عليها.<br>
    2) أدخل البيانات أدناه.<br>
    3) بعد النجاح احذف <code>API/install.php</code>.</p>
    <?php if ($msg): ?><div class="msg"><?php echo htmlspecialchars($msg, ENT_QUOTES, 'UTF-8'); ?></div><?php endif; ?>
    <?php if (!$ok): ?>
    <form method="post">
      <label>رمز التثبيت</label>
      <input name="secret" value="israa-install-2026" required />
      <label>Host</label>
      <input name="db_host" value="localhost" required />
      <label>اسم قاعدة البيانات</label>
      <input name="db_name" placeholder="palai_israa" required />
      <label>اسم المستخدم</label>
      <input name="db_user" placeholder="palai_israa" required />
      <label>كلمة المرور</label>
      <input name="db_pass" type="password" required />
      <label>Port</label>
      <input name="db_port" value="3306" />
      <button type="submit">إنشاء الجداول وحفظ الإعدادات</button>
    </form>
    <?php else: ?>
      <p><a style="color:#22c55e" href="test.php">اختبار الاتصال →</a></p>
      <p class="hint">كلمة مرور لوحة الإدارة الافتراضية: <code>israa2026</code></p>
    <?php endif; ?>
  </div>
</body>
</html>
