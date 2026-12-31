<?php
require __DIR__.'/http.php';
require __DIR__.'/database.php';
require_once __DIR__.'/payment-service.php';
if ($_SERVER['REQUEST_METHOD']!=='POST') out(['error'=>'Method not allowed'],405);
if (!validPhonepeWebhook($env,$_SERVER['HTTP_AUTHORIZATION']??$_SERVER['REDIRECT_HTTP_AUTHORIZATION']??'')) out(['error'=>'Unauthorized'],401);
$raw=file_get_contents('php://input',false,null,0,131073);
if (strlen($raw)>131072) out(['error'=>'Payload too large'],413);
$event=json_decode($raw,true);
if (!is_array($event) || !is_array($event['payload']??null)) out(['error'=>'Invalid event'],400);
$type=$event['event']??''; $p=$event['payload'];
if (!in_array($type,['checkout.order.completed','checkout.order.failed'],true)) out(['ok'=>true,'ignored'=>true]);
$merchant=$p['merchantOrderId']??'';
if (!is_string($merchant) || strlen($merchant)>63) out(['error'=>'Invalid event'],400);
$a=paymentQuery($db,'SELECT * FROM payment_transactions WHERE merchant_order_id=?',[$merchant])->fetch();
if (!$a) out(['error'=>'Unknown payment'],404);
if ($a['environment']!==($env['PHONEPE_ENV']??'sandbox')) out(['error'=>'Environment mismatch'],409);
$key=hash('sha256',$type.'|'.$merchant.'|'.($p['orderId']??'').'|'.($p['state']??'').'|'.($p['amount']??''));
paymentQuery($db,'INSERT INTO payment_webhook_events(event_key,payment_transaction_id,event_type,provider_order_id) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE event_key=event_key',[$key,$a['id'],$type,substr((string)($p['orderId']??''),0,100)]);
$record=paymentQuery($db,'SELECT * FROM payment_webhook_events WHERE event_key=?',[$key])->fetch();
if ($record['processing_status']==='Processed') out(['ok'=>true]);
try {
    reconcilePayment($db,(int)$a['id'],$p);
    paymentQuery($db,"UPDATE payment_webhook_events SET processing_status='Processed',processed_at=UTC_TIMESTAMP(),error_code=NULL WHERE id=?",[$record['id']]);
    out(['ok'=>true]);
} catch(Throwable $e) {
    paymentQuery($db,"UPDATE payment_webhook_events SET processing_status='Error',error_code='PROCESSING_FAILED' WHERE id=?",[$record['id']]);
    throw $e;
}
