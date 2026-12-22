<?php
declare(strict_types=1); require __DIR__.'/session.php';
set_exception_handler(function(Throwable $error){
    error_log('Store API failure: '.get_class($error).' at '.basename($error->getFile()).':'.$error->getLine());
    out(['error'=>'Request could not be processed'],500);
});
if(!in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'],true)){
    if(!hash_equals($_SESSION['csrf'],$_SERVER['HTTP_X_CSRF_TOKEN']??''))out(['error'=>'Session expired. Refresh and retry.'],403);
}else if($_SERVER['REQUEST_METHOD']==='HEAD')out([],405);
header('Content-Type: application/json; charset=utf-8');
$envFile = dirname(__DIR__).'/.env';
if(!is_readable($envFile))out(['error'=>'Configuration unavailable'],503);
$env = is_readable($envFile) ? (parse_ini_file($envFile, false, INI_SCANNER_RAW) ?: []) : [];
$host = $env['DB_HOST'] ?? '127.0.0.1';
$name = $env['DB_NAME'] ?? 'thekuaa';
$user = $env['DB_USER'] ?? throw new RuntimeException();
$password = $env['DB_PASSWORD'] ?? '';
$db = new PDO("mysql:host=$host;dbname=$name;charset=utf8mb4",$user,$password,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
function body(): array { $input=json_decode(file_get_contents('php://input'),true);
    if(!is_array($input))out(['error'=>'Invalid JSON'],400);
    return $input; }
function out($v,int $code=200): never { http_response_code($code); echo json_encode($v,JSON_UNESCAPED_UNICODE); exit; }
function auth(bool $admin=false): array { if(empty($_SESSION['user'])) out(['error'=>'Unauthorized'],401); if($admin && $_SESSION['user']['role']!=='admin') out(['error'=>'Forbidden'],403); return $_SESSION['user']; }
function slug(string $s): string { return trim(preg_replace('/[^a-z0-9]+/i','-',strtolower($s)),'-'); }
const PHONE_SQL="REGEXP_REPLACE(REGEXP_REPLACE(phone,'[ ()-]',''), '^[+]?91([0-9]{10})$', '\\\\1')";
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
if(isset($_SESSION['user'])){
    $sessionUser=$db->prepare('SELECT role,password_hash FROM users WHERE id=?');
    $sessionUser->execute([$_SESSION['user']['id']]);
    $current=$sessionUser->fetch();
    if(!$current || $current['role']!==$_SESSION['user']['role'] ||
       !hash_equals(hash('sha256',$current['password_hash']),$_SESSION['version']??'')){
        endSession();
        out(['error'=>'Please sign in again'],401);
    }
}
        if(defined('ADMIN_PAGE')){
            header('Location: login.php');
            exit;
        }
