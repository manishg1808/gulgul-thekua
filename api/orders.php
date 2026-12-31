<?php
require __DIR__.'/config.php';
require_once __DIR__.'/payment-service.php';
$method=$_SERVER['REQUEST_METHOD'];
if ($method==='GET') {
    $admin=isset($_GET['admin']); $u=auth($admin);
    // Explicit projection: never return the guest access-token hash.
    $s=$db->prepare("SELECT o.id,o.order_code,o.user_id,o.customer_name,o.customer_phone,o.customer_email,o.shipping_address,o.subtotal,o.discount_amount,o.shipping_fee,o.grand_total,o.coupon_code,o.payment_method,o.payment_status,o.paid_at,o.delivery_speed,o.gift_wrap,o.gift_note,o.status,o.is_manual,o.created_at,o.inventory_status,
        (SELECT gateway_transaction_id FROM payment_transactions WHERE order_id=o.id ORDER BY attempt_no DESC LIMIT 1) transaction_id,
        (SELECT GROUP_CONCAT(CONCAT(product_name,' ',variant_label,' x',quantity) SEPARATOR ', ') FROM order_items WHERE order_id=o.id) items
        FROM orders o ".($admin?'':'WHERE user_id=?')." ORDER BY o.id DESC");
    $s->execute($admin?[]:[$u['id']]); out($s->fetchAll());
}
try {
    if ($method==='PATCH') {
        auth(true); $d=body(); updateOrderStatus($db,(int)($d['id']??0),(string)($d['status']??'')); out(['ok'=>true]);
    }
    if ($method!=='POST') out(['error'=>'Method not allowed'],405);
    $d=body(); $userId=isset($_SESSION['user'])?(int)$_SESSION['user']['id']:null;
    $owner=$userId!==null?'user:'.$userId:'guest:'.hash('sha256',session_id());
    $result=createCheckout($db,$env,$d,$userId,$owner);
    session_write_close();
    if (($d['payment']??'COD')==='PhonePe') startPayment($db,new PhonePeGateway($env),$env,$result['id'],$d['accessToken']);
    out(paymentSummary($db,$result['id']),$result['new']?201:200);
} catch(CheckoutError $e) { out(['error'=>$e->getMessage()],$e->httpStatus); }
