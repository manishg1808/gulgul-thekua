<?php
ini_set('display_errors','0');
ini_set('session.use_strict_mode','1');
ini_set('session.use_only_cookies','1');
$path=rtrim(str_replace('\\','/',dirname($_SERVER['SCRIPT_NAME'],2)),'/').'/';
// Isolate installations and ignore legacy cookies saved at multiple paths.
session_name('GULGULSID2'.substr(hash('sha256',$path),0,12));
$secure=(!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS']!=='off') ||
    (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
session_set_cookie_params(['path'=>$path,'secure'=>$secure,'httponly'=>true,'samesite'=>'Lax']);
session_start();
header('Cache-Control: private, no-store');
if(time()-($_SESSION['last']??time())>1800 || time()-($_SESSION['start']??time())>28800){
    $_SESSION=[];
    session_regenerate_id(true);
}
$_SESSION['start']??=time();
$_SESSION['last']=time();
$_SESSION['csrf']??=bin2hex(random_bytes(32));
function endSession(){
    $_SESSION=[];
    session_destroy();
    setcookie(session_name(),'', ['expires'=>1,'path'=>session_get_cookie_params()['path'],'httponly'=>true,'secure'=>session_get_cookie_params()['secure'],'samesite'=>'Lax']);
}
if(!$secure && !in_array($_SERVER['REMOTE_ADDR']??'',['127.0.0.1','::1'],true)){
    http_response_code(403);
    exit('HTTPS required');
}
