<?php
require __DIR__.'/config.php';
require_once __DIR__.'/payment-service.php';
auth(true);
if ($_SERVER['REQUEST_METHOD']!=='POST') out(['error'=>'Method not allowed'],405);
$d=body(); $id=(int)($d['id']??0);
$a=paymentQuery($db,'SELECT * FROM payment_transactions WHERE id=?',[$id])->fetch();
if (!$a) out(['error'=>'Payment not found'],404);
session_write_close();
$ok=refreshPayment($db,new PhonePeGateway($env),$id);
out(['ok'=>$ok,'order'=>paymentSummary($db,(int)$a['order_id'])]);
