import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(__dirname, "..", "API");

function entityFile(cfg) {
  const { table, pk, pkType, columns, required, idGen } = cfg;
  const insertCols = columns.slice();
  const updateCols = columns.filter((c) => c !== pk);

  return `<?php
/* ============================================================
   Entity: ${table}
   CRUD via GET / POST + _method=PUT|DELETE
   ============================================================ */

/* ---------- includes ---------- */
require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/db.php';

/* ---------- JSON response helper ---------- */
function respond($success, $data = null, $error = null, $code = 200) {
    http_response_code($code);
    echo json_encode(array(
        'success' => (bool)$success,
        'data' => $data,
        'error' => $error
    ), JSON_UNESCAPED_UNICODE);
    exit;
}

/* ---------- DB check ---------- */
if (!isset($conn) || $conn->connect_error) {
    respond(false, null, isset($conn) ? $conn->connect_error : 'Database connection failed', 500);
}

/* ---------- method detection ---------- */
$requestMethod = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET';
$id = isset($_GET['id']) ? trim((string)$_GET['id']) : '';
$methodOverride = '';
if (isset($_GET['_method'])) {
    $methodOverride = strtoupper(trim((string)$_GET['_method']));
} elseif (isset($_POST['_method'])) {
    $methodOverride = strtoupper(trim((string)$_POST['_method']));
}

$action = '';
if ($requestMethod === 'GET') {
    $action = ($id !== '') ? 'get' : 'list';
} elseif ($requestMethod === 'POST') {
    if ($methodOverride === 'PUT') {
        $action = 'update';
    } elseif ($methodOverride === 'DELETE') {
        $action = 'delete';
    } else {
        $action = 'create';
    }
} else {
    respond(false, null, 'Method not allowed', 405);
}

/* ---------- input parsing ---------- */
function read_input() {
    $data = array();
    if (!empty($_POST)) {
        foreach ($_POST as $k => $v) {
            if ($k === '_method') continue;
            $data[$k] = $v;
        }
    }
    $raw = file_get_contents('php://input');
    if ($raw) {
        $json = json_decode($raw, true);
        if (is_array($json)) {
            foreach ($json as $k => $v) {
                if ($k === '_method') continue;
                $data[$k] = $v;
            }
        } else {
            $parsed = array();
            parse_str($raw, $parsed);
            if (is_array($parsed)) {
                foreach ($parsed as $k => $v) {
                    if ($k === '_method') continue;
                    if (!array_key_exists($k, $data)) $data[$k] = $v;
                }
            }
        }
    }
    return $data;
}

$TABLE = ${JSON.stringify(table)};
$PK = ${JSON.stringify(pk)};
$PK_TYPE = ${JSON.stringify(pkType)};
$ID_GEN = ${JSON.stringify(idGen || "string")};
$REQUIRED = ${JSON.stringify(required)};
$INSERT_COLS = ${JSON.stringify(insertCols)};
$UPDATE_COLS = ${JSON.stringify(updateCols)};

function boolish($v) {
    if (is_bool($v)) return $v ? 1 : 0;
    $s = strtolower(trim((string)$v));
    if ($s === '1' || $s === 'true' || $s === 'yes') return 1;
    if ($s === '0' || $s === 'false' || $s === 'no' || $s === '') return 0;
    return (int)$v ? 1 : 0;
}

function gen_id($kind) {
    if ($kind === 'uuid') {
        $data = random_bytes(16);
        $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
        $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
        return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
    }
    return 'id_' . str_replace('.', '', uniqid('', true));
}

function bind_value($col, $val, $pk, $pkType) {
    if ($col === 'active' || $col === 'done') {
        return array('i', boolish($val));
    }
    if ($col === 'max_students' || $col === 'juz' || $col === 'score' || $col === 'max') {
        return array('d', ($val === '' || $val === null) ? 0.0 : (float)$val);
    }
    if ($col === $pk && $pkType === 'int') {
        return array('i', (int)$val);
    }
    if ($col === 'data' && is_array($val)) {
        return array('s', json_encode($val, JSON_UNESCAPED_UNICODE));
    }
    return array('s', (string)$val);
}

/* ---------- list handler ---------- */
if ($action === 'list') {
    $sql = 'SELECT * FROM \`' . $TABLE . '\`';
    $result = $conn->query($sql);
    if (!$result) {
        respond(false, null, $conn->error, 500);
    }
    $rows = array();
    while ($row = $result->fetch_assoc()) {
        $rows[] = $row;
    }
    respond(true, $rows, null);
}

/* ---------- get handler ---------- */
if ($action === 'get') {
    $sql = 'SELECT * FROM \`' . $TABLE . '\` WHERE \`' . $PK . '\` = ? LIMIT 1';
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        respond(false, null, $conn->error, 500);
    }
    $stmt->bind_param('s', $id);
    $stmt->execute();
    $res = $stmt->get_result();
    $row = $res ? $res->fetch_assoc() : null;
    $stmt->close();
    if (!$row) {
        respond(false, null, 'Record not found', 404);
    }
    respond(true, $row, null);
}

/* ---------- create handler ---------- */
if ($action === 'create') {
    $input = read_input();

    foreach ($REQUIRED as $field) {
        if ($field === $PK) continue;
        if (!isset($input[$field]) || trim((string)$input[$field]) === '') {
            respond(false, null, 'Missing required field: ' . $field, 400);
        }
    }

    if ($PK_TYPE === 'int') {
        if (!isset($input[$PK]) || $input[$PK] === '') {
            $input[$PK] = 1;
        }
    } else {
        if (!isset($input[$PK]) || trim((string)$input[$PK]) === '') {
            $input[$PK] = gen_id($ID_GEN);
        }
    }

    $cols = array();
    $placeholders = array();
    $types = '';
    $values = array();

    foreach ($INSERT_COLS as $col) {
        if (!array_key_exists($col, $input)) continue;
        $cols[] = '\`' . $col . '\`';
        $placeholders[] = '?';
        $bv = bind_value($col, $input[$col], $PK, $PK_TYPE);
        $types .= $bv[0];
        $values[] = $bv[1];
    }

    if (!count($cols)) {
        respond(false, null, 'No fields provided', 400);
    }

    $sql = 'INSERT INTO \`' . $TABLE . '\` (' . implode(', ', $cols) . ') VALUES (' . implode(', ', $placeholders) . ')';
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        respond(false, null, $conn->error, 500);
    }
    $bind = array($types);
    foreach ($values as $k => $v) {
        $bind[] = &$values[$k];
    }
    call_user_func_array(array($stmt, 'bind_param'), $bind);
    if (!$stmt->execute()) {
        $err = $stmt->error;
        $stmt->close();
        respond(false, null, $err, 500);
    }
    $newId = isset($input[$PK]) ? $input[$PK] : $conn->insert_id;
    $stmt->close();

    $sql2 = 'SELECT * FROM \`' . $TABLE . '\` WHERE \`' . $PK . '\` = ? LIMIT 1';
    $stmt2 = $conn->prepare($sql2);
    $idStr = (string)$newId;
    $stmt2->bind_param('s', $idStr);
    $stmt2->execute();
    $res2 = $stmt2->get_result();
    $row = $res2 ? $res2->fetch_assoc() : array($PK => $newId);
    $stmt2->close();
    respond(true, $row, null, 201);
}

/* ---------- update handler ---------- */
if ($action === 'update') {
    if ($id === '') {
        respond(false, null, 'Missing id for update', 400);
    }
    $input = read_input();

    foreach ($REQUIRED as $field) {
        if ($field === $PK) continue;
        if (array_key_exists($field, $input) && trim((string)$input[$field]) === '') {
            respond(false, null, 'Field cannot be empty: ' . $field, 400);
        }
    }

    $sets = array();
    $types = '';
    $values = array();

    foreach ($UPDATE_COLS as $col) {
        if (!array_key_exists($col, $input)) continue;
        $sets[] = '\`' . $col . '\` = ?';
        $bv = bind_value($col, $input[$col], $PK, $PK_TYPE);
        $types .= $bv[0];
        $values[] = $bv[1];
    }

    if (!count($sets)) {
        respond(false, null, 'No fields to update', 400);
    }

    $types .= 's';
    $values[] = $id;

    $sql = 'UPDATE \`' . $TABLE . '\` SET ' . implode(', ', $sets) . ' WHERE \`' . $PK . '\` = ?';
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        respond(false, null, $conn->error, 500);
    }
    $bind = array($types);
    foreach ($values as $k => $v) {
        $bind[] = &$values[$k];
    }
    call_user_func_array(array($stmt, 'bind_param'), $bind);
    if (!$stmt->execute()) {
        $err = $stmt->error;
        $stmt->close();
        respond(false, null, $err, 500);
    }
    $stmt->close();

    $sql2 = 'SELECT * FROM \`' . $TABLE . '\` WHERE \`' . $PK . '\` = ? LIMIT 1';
    $stmt2 = $conn->prepare($sql2);
    $stmt2->bind_param('s', $id);
    $stmt2->execute();
    $res2 = $stmt2->get_result();
    $row = $res2 ? $res2->fetch_assoc() : null;
    $stmt2->close();
    if (!$row) {
        respond(false, null, 'Record not found', 404);
    }
    respond(true, $row, null);
}

/* ---------- delete handler ---------- */
if ($action === 'delete') {
    if ($id === '') {
        respond(false, null, 'Missing id for delete', 400);
    }
    $sql = 'DELETE FROM \`' . $TABLE . '\` WHERE \`' . $PK . '\` = ?';
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        respond(false, null, $conn->error, 500);
    }
    $stmt->bind_param('s', $id);
    if (!$stmt->execute()) {
        $err = $stmt->error;
        $stmt->close();
        respond(false, null, $err, 500);
    }
    $affected = $stmt->affected_rows;
    $stmt->close();
    if ($affected < 1) {
        respond(false, null, 'Record not found', 404);
    }
    respond(true, array('deleted' => true, 'id' => $id), null);
}

respond(false, null, 'Unhandled action', 500);
`;
}

const entities = [
  {
    table: "profiles",
    pk: "id",
    pkType: "string",
    idGen: "uuid",
    required: ["role"],
    columns: ["id", "role", "name", "gender", "email", "phone", "program", "supervisor", "avatar_url", "status", "notes", "created_at"],
  },
  {
    table: "registrations",
    pk: "id",
    pkType: "string",
    idGen: "string",
    required: ["name"],
    columns: ["id", "date", "name", "gender", "email", "phone", "program", "notes", "status", "supervisor", "password"],
  },
  {
    table: "supervisors",
    pk: "id",
    pkType: "string",
    idGen: "string",
    required: ["name"],
    columns: ["id", "name", "gender", "phone", "email", "role", "specialty", "rank", "programs", "max_students", "notes", "active", "status", "requested_role", "user_id", "password", "created_at"],
  },
  {
    table: "management",
    pk: "id",
    pkType: "string",
    idGen: "string",
    required: ["name"],
    columns: ["id", "name", "role", "phone"],
  },
  {
    table: "schedule",
    pk: "id",
    pkType: "string",
    idGen: "string",
    required: ["day", "time"],
    columns: ["id", "day", "time", "type", "title", "teacher", "program", "gender"],
  },
  {
    table: "live_sessions",
    pk: "id",
    pkType: "string",
    idGen: "string",
    required: ["title"],
    columns: ["id", "title", "topic", "teacher", "link", "time", "gender"],
  },
  {
    table: "progress",
    pk: "id",
    pkType: "string",
    idGen: "string",
    required: ["student_id"],
    columns: ["id", "student_id", "date", "title", "juz", "note", "supervisor"],
  },
  {
    table: "tasks",
    pk: "id",
    pkType: "string",
    idGen: "string",
    required: ["student_id", "title"],
    columns: ["id", "student_id", "title", "due", "done", "note", "submission", "submitted_at"],
  },
  {
    table: "exams",
    pk: "id",
    pkType: "string",
    idGen: "string",
    required: ["student_id", "title"],
    columns: ["id", "student_id", "title", "date", "score", "max", "note"],
  },
  {
    table: "messages",
    pk: "id",
    pkType: "string",
    idGen: "string",
    required: ["student_id", "text"],
    columns: ["id", "student_id", "from_who", "text", "date"],
  },
  {
    table: "honors",
    pk: "id",
    pkType: "string",
    idGen: "string",
    required: ["name"],
    columns: ["id", "name", "gender", "title", "program", "teacher", "date", "body", "image"],
  },
  {
    table: "blog",
    pk: "id",
    pkType: "string",
    idGen: "string",
    required: ["title"],
    columns: ["id", "cat", "title", "author", "date", "image", "body"],
  },
  {
    table: "certificates",
    pk: "id",
    pkType: "string",
    idGen: "string",
    required: ["student_id"],
    columns: ["id", "student_id", "data", "issued_at"],
  },
  {
    table: "app_settings",
    pk: "id",
    pkType: "int",
    idGen: "int",
    required: [],
    columns: ["id", "data"],
  },
];

for (const e of entities) {
  fs.writeFileSync(path.join(dir, e.table + ".php"), entityFile(e), "utf8");
  console.log("wrote", e.table + ".php");
}
console.log("done", entities.length);
