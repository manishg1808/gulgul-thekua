<?php
require __DIR__.'/config.php';
if($_SERVER['REQUEST_METHOD']==='GET'){
    if(($_GET['action']??'me')!=='me')out([],405);
    out($_SESSION['user']??null);
}
if($_SERVER['REQUEST_METHOD']!=='POST')out([],405);
$d=body();
$action=$d['action']??'';
if($action==='logout'){
    endSession();
    out(['ok'=>true]);
}
if(!in_array($action,['login','register','password'],true))out([],400);
function reserveAttempt($db,$key,$max){
    $key=hash('sha256',$key);
    $db->prepare('INSERT INTO login_limits(bucket) VALUES(?) ON DUPLICATE KEY UPDATE
        attempts=IF(started_at<=NOW()-INTERVAL 15 MINUTE,1,attempts+1),
        started_at=IF(attempts=1,NOW(),started_at)')->execute([$key]);
    $q=$db->prepare('SELECT attempts FROM login_limits WHERE bucket=?');
    $q->execute([$key]);
    if($q->fetchColumn()>$max){
        header('Retry-After: 900');
        out(['error'=>'Too many attempts. Try again in 15 minutes.'],429);
    }
    return $key;
}
if(random_int(1,100)===1)$db->exec('DELETE FROM login_limits WHERE started_at<NOW()-INTERVAL 1 DAY LIMIT 500');
$ip=$_SERVER['REMOTE_ADDR'];
$password=$d['password']??'';
if(!is_string($password)||strlen($password)>72||str_contains($password,chr(0)))out(['error'=>'Invalid password'],422);
$ipKey=reserveAttempt($db,'ip:'.$ip,60);
if($action==='password'){
    $admin=auth(true);
    $new=$d['newPassword']??'';
    if(!is_string($new)||strlen($new)<14||strlen($new)>72||$new===$password)out(['error'=>'Choose a different password of 14–72 bytes.'],422);
    reserveAttempt($db,'change:'.$admin['id'],6);
    $q=$db->prepare('SELECT password_hash FROM users WHERE id=? AND role="admin"');
    $q->execute([$admin['id']]);
    if(!password_verify($password,$q->fetchColumn()))out(['error'=>'Incorrect current password'],401);
    $db->prepare('UPDATE users SET password_hash=? WHERE id=?')->execute([password_hash($new,PASSWORD_DEFAULT),$admin['id']]);
    endSession();
    out(['ok'=>true]);
}
$phone=phoneKey($d['phone']??'');
$email=trim($d['email']??'');
if($action==='register'){
    reserveAttempt($db,'register:'.$ip,10);
    $name=trim($d['name']??'');
    if(!$name||(!$phone&&!$email)||($email&&!filter_var($email,FILTER_VALIDATE_EMAIL))||($phone&&!preg_match('/^[0-9]{10}$/D',$phone)))out(['error'=>'Enter valid contact details'],422);
    if(strlen($password)<10)out(['error'=>'Use at least 10 characters for your password.'],422);
    checkPhone($phone);
    try{
        $db->prepare('INSERT INTO users(name,email,phone,password_hash) VALUES(?,?,?,?)')->execute([$name,$email?:null,$phone?:null,password_hash($password,PASSWORD_DEFAULT)]);
    }catch(PDOException $e){
        if($e->getCode()!=='23000')throw $e;
        out(['error'=>'Email or phone already registered'],409);
    }
    $q=$db->prepare('SELECT * FROM users WHERE id=?');
    $q->execute([$db->lastInsertId()]);
}else{
    $contact=trim($d['contact']??($email?:$phone));
    $q=$db->prepare("SELECT * FROM users WHERE email=? OR ".PHONE_SQL."=? OR (role='admin' AND name=?) LIMIT 1");
    $q->execute([$contact,phoneKey($contact)?:null,$contact]);
}
$u=$q->fetch();
$key=reserveAttempt($db,'login:'.($u['id']??strtolower($contact)),6);
if(!$u||!password_verify($password,$u['password_hash']))out(['error'=>'Invalid credentials'],401);
if($u['role']==='admin' && strlen($password)<14 && !in_array($ip,['127.0.0.1','::1'],true))
    out(['error'=>'Update the admin password locally before remote access.'],403);
$db->prepare('DELETE FROM login_limits WHERE bucket=?')->execute([$key]);
$db->prepare('UPDATE users SET last_login_at=NOW() WHERE id=?')->execute([$u['id']]);
$db->prepare('UPDATE login_limits SET attempts=GREATEST(0,attempts-1) WHERE bucket=?')->execute([$ipKey]);
session_regenerate_id(true);
$_SESSION=['start'=>time(),'csrf'=>bin2hex(random_bytes(32)),'version'=>hash('sha256',$u['password_hash'])];
unset($u['password_hash']);
$_SESSION['user']=$u;
out($u);
