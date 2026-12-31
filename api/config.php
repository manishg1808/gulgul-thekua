<?php
declare(strict_types=1); require __DIR__.'/session.php';
require_once __DIR__.'/http.php';
if (!in_array($_SERVER['REQUEST_METHOD'], ['GET','HEAD'], true)) {
    if (!hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) out(['error'=>'Session expired. Refresh and retry.'],403);
} elseif ($_SERVER['REQUEST_METHOD']==='HEAD') out([],405);
require __DIR__.'/database.php';
function body(): array { $input=json_decode(file_get_contents('php://input'),true);
    if(!is_array($input))out(['error'=>'Invalid JSON'],400);
    return $input; }
function auth(bool $admin=false): array {
    $key=$admin?'admin_user':'user';
    if(empty($_SESSION[$key])) out(['error'=>'Unauthorized'],401);
    if($admin && $_SESSION[$key]['role']!=='admin') out(['error'=>'Forbidden'],403);
    return $_SESSION[$key];
}
function slug(string $s): string { return trim(preg_replace('/[^a-z0-9]+/i','-',strtolower($s)),'-'); }
const COMPACT_PHONE_SQL="REGEXP_REPLACE(phone,'[[:space:]()-]','')";
const PHONE_SQL="CASE WHEN ".COMPACT_PHONE_SQL." REGEXP '^[+]?91[0-9]{10}$'
    THEN RIGHT(".COMPACT_PHONE_SQL.",10) ELSE ".COMPACT_PHONE_SQL." END";
function phoneKey($value){
    return preg_replace('/^\\+?91(?=[0-9]{10}$)/','',preg_replace('/[\\s()-]/','',$value));
}
function checkPhone($phone,$except=0){
    global $db;
    if(!$phone)return;
    $q=$db->prepare('SELECT id FROM users WHERE '.PHONE_SQL.'=? AND id<>?');
    $q->execute([$phone,$except]);
    if($q->fetchColumn())out(['error'=>'Phone already registered'],409);
}
if(isset($_SESSION['user']) || isset($_SESSION['admin_user'])){
    $sessionKey=isset($_SESSION['admin_user'])?'admin_user':'user';
    $versionKey=$sessionKey==='admin_user'?'admin_version':'version';
    $sessionUser=$db->prepare('SELECT role,password_hash FROM users WHERE id=?');
    $sessionUser->execute([$_SESSION[$sessionKey]['id']]);
    $current=$sessionUser->fetch();
    if(!$current || $current['role']!==$_SESSION[$sessionKey]['role'] ||
       !hash_equals(hash('sha256',$current['password_hash']),$_SESSION[$versionKey]??'')){
        endSession();
        out(['error'=>'Please sign in again'],401);
    }
}
        if(defined('ADMIN_PAGE')){
            header('Location: login.php');
            exit;
        }
