<?php
$TABLE = "media";
$PK = "id";
$PK_TYPE = "string";
$ID_GEN = "string";
$REQUIRED = array("title");
$INSERT_COLS = array("id","title","type","url","thumb","cat","date","body");
$UPDATE_COLS = array("title","type","url","thumb","cat","date","body");
require __DIR__ . '/_handler.php';
