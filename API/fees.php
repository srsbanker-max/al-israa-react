<?php
$TABLE = "fees";
$PK = "id";
$PK_TYPE = "string";
$ID_GEN = "string";
$REQUIRED = array("student_id");
$INSERT_COLS = array("id","student_id","title","amount","status","due_date","note","created_at","updated_at");
$UPDATE_COLS = array("student_id","title","amount","status","due_date","note","updated_at");
require __DIR__ . '/_handler.php';
