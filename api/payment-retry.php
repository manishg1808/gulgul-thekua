<?php
require __DIR__.'/config.php';
require_once __DIR__.'/payment-service.php';
if ($_SERVER['REQUEST_METHOD']!=='POST') out(['error'=>'Method not allowed'],405);
try {
    $d=body(); $id=(int)($d['id']??0); $token=$_SERVER['HTTP_X_PAYMENT_TOKEN']??'';
    authorizePayment($db,$id,isset($_SESSION['user'])?(int)$_SESSION['user']['id']:null,$token);
    if (!preg_match('/^[a-f0-9]{64}$/',$token)) throw new CheckoutError('Reopen your original payment page to retry',409);
    authorizePayment($db,$id,null,$token);
    session_write_close();
    retryPayment($db,$env,$id);
    startPayment($db,new PhonePeGateway($env),$env,$id,$token);
    out(paymentSummary($db,$id));
} catch(CheckoutError $e) { out(['error'=>$e->getMessage()],$e->httpStatus); }
