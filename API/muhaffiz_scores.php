<?php
require_once __DIR__ . '/db.php';
if (isset($conn) && !$conn->connect_error) {
    $conn->query("CREATE TABLE IF NOT EXISTS `muhaffiz_scores` (
      `id` VARCHAR(64) NOT NULL PRIMARY KEY,
      `student_id` TEXT,
      `student_name` TEXT,
      `student_email` TEXT,
      `date` TEXT,
      `surah` DECIMAL(10,2) DEFAULT 0,
      `surah_name` TEXT,
      `from_ayah` DECIMAL(10,2) DEFAULT 0,
      `to_ayah` DECIMAL(10,2) DEFAULT 0,
      `correct` DECIMAL(10,2) DEFAULT 0,
      `mistakes` DECIMAL(10,2) DEFAULT 0,
      `attempts` DECIMAL(10,2) DEFAULT 0,
      `ayahs_done` DECIMAL(10,2) DEFAULT 0,
      `ayahs_total` DECIMAL(10,2) DEFAULT 0,
      `score` DECIMAL(10,2) DEFAULT 0,
      `reciter` TEXT,
      `method` TEXT,
      `strictness` TEXT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}

$TABLE = "muhaffiz_scores";
$PK = "id";
$PK_TYPE = "string";
$ID_GEN = "string";
$REQUIRED = array("student_id");
$INSERT_COLS = array(
    "id","student_id","student_name","student_email","date","surah","surah_name",
    "from_ayah","to_ayah","correct","mistakes","attempts","ayahs_done","ayahs_total",
    "score","reciter","method","strictness"
);
$UPDATE_COLS = array(
    "student_id","student_name","student_email","date","surah","surah_name",
    "from_ayah","to_ayah","correct","mistakes","attempts","ayahs_done","ayahs_total",
    "score","reciter","method","strictness"
);
require __DIR__ . '/_handler.php';
