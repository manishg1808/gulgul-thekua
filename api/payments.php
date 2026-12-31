<?php
require __DIR__.'/config.php';
require_once __DIR__.'/payment-service.php';
auth(true);
if ($_SERVER['REQUEST_METHOD']!=='GET') out(['error'=>'Method not allowed'],405);
$where=[]; $params=[];
if (!empty($_GET['status'])) { $where[]='t.status=?'; $params[]=(string)$_GET['status']; }
if (!empty($_GET['order_id'])) { $where[]='o.id=?'; $params[]=(int)$_GET['order_id']; }
if (!empty($_GET['q'])) {
    $where[]='(o.order_code LIKE ? OR t.gateway_transaction_id LIKE ? OR o.customer_name LIKE ? OR t.merchant_order_id LIKE ?)';
    for($i=0;$i<4;$i++) $params[]='%'.substr((string)$_GET['q'],0,100).'%';
}
foreach(['from'=>'>=','to'=>'<='] as $key=>$op) if(!empty($_GET[$key])) {
    $date=(string)$_GET[$key];
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/',$date)) out(['error'=>'Invalid date'],422);
    $where[]="t.created_at $op ?"; $params[]=$date.($key==='from'?' 00:00:00':' 23:59:59');
}
$clause=$where?' WHERE '.implode(' AND ',$where):'';
$page=max(1,(int)($_GET['page']??1)); $limit=20; $offset=($page-1)*$limit;
$total=(int)paymentQuery($db,'SELECT COUNT(*) FROM payment_transactions t JOIN orders o ON o.id=t.order_id'.$clause,$params)->fetchColumn();
$rows=paymentQuery($db,"SELECT t.id,t.order_id,t.attempt_no,t.merchant_order_id,t.gateway_order_id,t.gateway_transaction_id,t.environment,t.amount_paise,t.currency,t.status,t.expires_at,t.error_code,t.error_message,t.last_checked_at,t.created_at,t.updated_at,o.order_code,o.customer_name,o.payment_status,o.status order_status,o.paid_at FROM payment_transactions t JOIN orders o ON o.id=t.order_id $clause ORDER BY t.id DESC LIMIT $limit OFFSET $offset",$params)->fetchAll();
$stats=$db->query("SELECT COALESCE(SUM(CASE WHEN payment_method='PhonePe' AND payment_status='Paid' THEN grand_total ELSE 0 END),0) received,SUM(payment_method='PhonePe' AND payment_status='Pending') pending,SUM(payment_method='PhonePe' AND payment_status IN ('Failed','Expired')) failed,SUM(payment_status='ReviewRequired') review,SUM(payment_method='COD') cod FROM orders")->fetch();
out(['rows'=>$rows,'total'=>$total,'page'=>$page,'pages'=>(int)ceil($total/$limit),'summary'=>$stats,'gateway'=>phonepeConfiguration($env)]);
