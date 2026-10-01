<?php
$TABLE = "subject_grades";
$PK = "id";
$PK_TYPE = "string";
$ID_GEN = "string";
$REQUIRED = array("student_id","subject_id");
$INSERT_COLS = array("id","student_id","subject_id","score","completion","note","updated_by","date");
$UPDATE_COLS = array("student_id","subject_id","score","completion","note","updated_by","date");
require __DIR__ . '/_handler.php';
