<?php
$TABLE = "deputies";
$PK = "id";
$PK_TYPE = "string";
$ID_GEN = "string";
$REQUIRED = array("name");
$INSERT_COLS = array("id","name","email","username","password","phone","active","title","gender","city","country","notes","responsibilities","created_at","updated_at");
$UPDATE_COLS = array("name","email","username","password","phone","active","title","gender","city","country","notes","responsibilities","created_at","updated_at");
require __DIR__ . '/_handler.php';
