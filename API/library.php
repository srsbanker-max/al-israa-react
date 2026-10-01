<?php
$TABLE = "library";
$PK = "id";
$PK_TYPE = "string";
$ID_GEN = "string";
$REQUIRED = array("title");
$INSERT_COLS = array("id","title","author","url","cat","cover","date","body");
$UPDATE_COLS = array("title","author","url","cat","cover","date","body");
require __DIR__ . '/_handler.php';
