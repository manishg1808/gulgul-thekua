<?php
require __DIR__.'/../api/config.php';
header('Content-Type: text/html; charset=utf-8');
if (empty($_SESSION['admin_user']) || ($_SESSION['admin_user']['role'] ?? '') !== 'admin') {
    header('Location: login.php');
    exit;
}
header('Cache-Control: no-store, private');
define('ADMIN_PAGE',true);
