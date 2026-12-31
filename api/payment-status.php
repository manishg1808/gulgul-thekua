<?php
require __DIR__.'/config.php';
require_once __DIR__.'/payment-service.php';
if ($_SERVER['REQUEST_METHOD']!=='GET') out(['error'=>'Method not allowed'],405);
try {
    $id=(int)($_GET['id']??0);
    authorizePayment($db,$id,isset($_SESSION['user'])?(int)$_SESSION['user']['id']:null,$_SERVER['HTTP_X_PAYMENT_TOKEN']??'');
    session_write_close();
    $a=latestAttempt($db,$id); $available=true;
    if ($a && in_array($a['status'],['Created','Pending'],true)) $available=refreshPayment($db,new PhonePeGateway($env),(int)$a['id']);
    out(paymentSummary($db,$id)+['verification_available'=>$available]);
} catch(CheckoutError $e) { out(['error'=>$e->getMessage()],$e->httpStatus); }
