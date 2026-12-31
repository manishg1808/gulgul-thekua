<?php
declare(strict_types=1);
require_once __DIR__.'/phonepe.php';

final class CheckoutError extends RuntimeException {
    public function __construct(string $message, public int $httpStatus = 422) { parent::__construct($message); }
}
function paymentQuery(PDO $db, string $sql, array $params = []): PDOStatement {
    $s = $db->prepare($sql); $s->execute($params); return $s;
}
function moneyPaise($value): int {
    if (!preg_match('/^\d{1,8}(?:\.\d{1,2})?$/', (string)$value)) throw new CheckoutError('Invalid price');
    [$whole,$fraction] = array_pad(explode('.', (string)$value), 2, '');
    return (int)$whole*100+(int)str_pad($fraction, 2, '0');
}
function moneyDecimal(int $paise): string { return intdiv($paise,100).'.'.str_pad((string)($paise%100),2,'0',STR_PAD_LEFT); }

function checkoutInput(array $d): array {
    $items = $d['items'] ?? null; $addr = $d['address'] ?? null;
    if (!is_array($items) || !$items || count($items)>100 || !is_array($addr)) throw new CheckoutError('Items and full delivery address required');
    $address = [];
    foreach (['name'=>120,'phone'=>30,'email'=>160,'house'=>255,'area'=>255,'landmark'=>255,'city'=>120,'state'=>80,'pincode'=>6,'altPhone'=>30,'addrType'=>10] as $key=>$max) {
        $value = $addr[$key] ?? '';
        if (!is_string($value) || mb_strlen($value)>$max) throw new CheckoutError('Invalid address field: '.$key);
        $address[$key] = trim($value);
    }
    foreach (['name','house','area','city','state'] as $key) if ($address[$key]==='') throw new CheckoutError('Complete your delivery address');
    $phone = preg_replace('/[\s()-]/', '', $address['phone']);
    if (!preg_match('/^(?:\+?91)?[6-9]\d{9}$/', $phone) || !preg_match('/^[1-9]\d{5}$/', $address['pincode']) || !filter_var($address['email'], FILTER_VALIDATE_EMAIL)) throw new CheckoutError('Enter a valid mobile number, email and pincode');
    $address['phone'] = substr($phone,-10);
    $normalized = [];
    foreach ($items as $item) {
        if (!is_array($item)) throw new CheckoutError('Invalid item');
        $slug = $item['slug'] ?? $item['id'] ?? '';
        $qty = filter_var($item['qty'] ?? 1, FILTER_VALIDATE_INT);
        $variant = $item['variant_id'] ?? null;
        if (!is_string($slug) || !preg_match('/^[a-z0-9-]{1,200}$/',$slug) || $qty===false || $qty<1 || $qty>20 || ($variant!==null && (filter_var($variant,FILTER_VALIDATE_INT)===false || (int)$variant<1))) throw new CheckoutError('Invalid item or quantity');
        $key = $slug.':'.($variant ?? '');
        $normalized[$key] ??= ['slug'=>$slug,'variant_id'=>$variant===null?null:(int)$variant,'qty'=>0];
        $normalized[$key]['qty'] += $qty;
        if ($normalized[$key]['qty']>20) throw new CheckoutError('Maximum quantity per item is 20');
    }
    ksort($normalized);
    $payment = $d['payment'] ?? 'COD'; $speed = $d['deliverySpeed'] ?? 'standard';
    $coupon = strtoupper(trim((string)($d['coupon'] ?? $d['coupon_code'] ?? '')));
    if (!in_array($payment,['COD','PhonePe'],true) || !in_array($speed,['standard','express'],true) || !in_array($coupon,['','GULGUL10','FIRST50'],true)) throw new CheckoutError('Invalid payment, delivery or coupon option');
    $note = $d['giftNote'] ?? '';
    if (!is_string($note) || mb_strlen($note)>255) throw new CheckoutError('Gift note must be at most 255 characters');
    return ['items'=>array_values($normalized),'address'=>$address,'payment'=>$payment,'deliverySpeed'=>$speed,
        'coupon'=>$coupon,'giftWrap'=>!empty($d['giftWrap']),'giftNote'=>$note,'buyNow'=>!empty($d['buyNow'])];
}

function latestAttempt(PDO $db, int $id): ?array {
    return paymentQuery($db,'SELECT * FROM payment_transactions WHERE order_id=? ORDER BY attempt_no DESC LIMIT 1',[$id])->fetch() ?: null;
}
function createAttempt(PDO $db, array $order, array $env): array {
    $number = (int)paymentQuery($db,'SELECT COALESCE(MAX(attempt_no),0)+1 FROM payment_transactions WHERE order_id=?',[$order['id']])->fetchColumn();
    $merchant = $order['order_code'].'-'.$number.'-'.bin2hex(random_bytes(6));
    paymentQuery($db,'INSERT INTO payment_transactions(order_id,attempt_no,merchant_order_id,environment,amount_paise,expires_at) VALUES(?,?,?,?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 20 MINUTE))',
        [$order['id'],$number,$merchant,$env['PHONEPE_ENV'] ?? 'sandbox',moneyPaise($order['grand_total'])]);
    paymentQuery($db,"UPDATE orders SET payment_status='Pending',payment_expires_at=DATE_ADD(UTC_TIMESTAMP(),INTERVAL 20 MINUTE) WHERE id=?",[$order['id']]);
    return latestAttempt($db,(int)$order['id']);
}

function consumeCart(PDO $db, array $order): void {
    if (!$order['user_id'] || $order['buy_now']) return;
    $lines = paymentQuery($db,'SELECT product_id,variant_id,SUM(quantity) qty FROM order_items WHERE order_id=? GROUP BY product_id,variant_id',[$order['id']])->fetchAll();
    foreach ($lines as $line) {
        $rows = paymentQuery($db,'SELECT id,quantity FROM cart_items WHERE user_id=? AND product_id=? AND variant_id <=> ? ORDER BY id FOR UPDATE',[$order['user_id'],$line['product_id'],$line['variant_id']])->fetchAll();
        $remaining = (int)$line['qty'];
        foreach ($rows as $row) {
            $take = min($remaining,(int)$row['quantity']);
            if (!$take) break;
            if ($take === (int)$row['quantity']) paymentQuery($db,'DELETE FROM cart_items WHERE id=?',[$row['id']]);
            else paymentQuery($db,'UPDATE cart_items SET quantity=quantity-? WHERE id=?',[$take,$row['id']]);
            $remaining -= $take;
        }
    }
}

function createCheckout(PDO $db, array $env, array $input, ?int $userId, string $owner): array {
    $d = checkoutInput($input);
    $request = $input['requestId'] ?? '';
    $token = $input['accessToken'] ?? '';
    if (!is_string($request) || !preg_match('/^[a-zA-Z0-9-]{16,100}$/',$request) || !is_string($token) || !preg_match('/^[a-f0-9]{64}$/',$token)) throw new CheckoutError('Invalid checkout request. Refresh and retry.');
    $key = hash('sha256',$owner.':'.$request);
    $fingerprint = hash('sha256',json_encode($d,JSON_THROW_ON_ERROR));
    $db->beginTransaction();
    try {
        paymentQuery($db,'INSERT INTO checkout_requests(request_key,owner_ref,payload_hash) VALUES(?,?,?) ON DUPLICATE KEY UPDATE request_key=request_key',[$key,$owner,$fingerprint]);
        $prior = paymentQuery($db,'SELECT * FROM checkout_requests WHERE request_key=? FOR UPDATE',[$key])->fetch();
        if (!hash_equals($prior['payload_hash'] ?? '',$fingerprint)) throw new CheckoutError('This checkout request has changed. Start a new checkout.',409);
        if ($prior['order_id']) {
            $order = paymentQuery($db,'SELECT * FROM orders WHERE id=?',[$prior['order_id']])->fetch();
            if (!hash_equals($order['payment_access_hash'] ?? '',hash('sha256',$token))) throw new CheckoutError('Checkout token mismatch',403);
            $db->commit(); return ['id'=>(int)$order['id'],'new'=>false];
        }
        if ($d['payment']==='PhonePe' && !phonepeConfiguration($env)['enabled']) throw new CheckoutError('PhonePe is not available. Choose Cash on Delivery.',503);
        $lines=[]; $subtotal=0;
        foreach ($d['items'] as $item) {
            $p=paymentQuery($db,"SELECT * FROM products WHERE slug=? AND status IN ('Published','Low stock') AND category_id IN (SELECT id FROM categories WHERE status='Active') FOR UPDATE",[$item['slug']])->fetch();
            if (!$p || (int)$p['stock']<$item['qty']) throw new CheckoutError('Product unavailable or insufficient stock: '.$item['slug']);
            $v=null;
            if ($item['variant_id']!==null) {
                $v=paymentQuery($db,'SELECT * FROM product_variants WHERE id=? AND product_id=?',[$item['variant_id'],$p['id']])->fetch();
                if (!$v) throw new CheckoutError('Variant unavailable');
            }
            $price=moneyPaise(($v ?: $p)['price']); $mrp=moneyPaise(($v ?: $p)['mrp']);
            $subtotal+=$price*$item['qty'];
            paymentQuery($db,'UPDATE products SET stock=stock-? WHERE id=?',[$item['qty'],$p['id']]);
            $lines[]=[$p,$v,$item['qty'],$price,$mrp];
        }
        $shipping=$d['deliverySpeed']==='express'?4900:0;
        $discount=match($d['coupon']) {'GULGUL10'=>intdiv($subtotal+5,10),'FIRST50'=>min(5000,$subtotal),default=>0};
        $grand=$subtotal+$shipping-$discount;
        if ($grand<($d['payment']==='PhonePe'?100:0) || $grand>9999999999) throw new CheckoutError('Order amount is outside the supported range');
        $a=$d['address']; $code='GUL-'.strtoupper(bin2hex(random_bytes(5)));
        $online=$d['payment']==='PhonePe';
        $address=implode(', ',array_filter([$a['house'],$a['area'],$a['landmark'],$a['city'],$a['state'],$a['pincode']]));
        paymentQuery($db,'INSERT INTO orders(order_code,user_id,customer_name,customer_phone,customer_email,shipping_address,subtotal,discount_amount,shipping_fee,grand_total,coupon_code,payment_method,delivery_speed,gift_wrap,gift_note,status,payment_status,inventory_status,payment_access_hash,buy_now) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
            [$code,$userId,$a['name'],$a['phone'],$a['email'],$address,moneyDecimal($subtotal),moneyDecimal($discount),moneyDecimal($shipping),moneyDecimal($grand),$d['coupon'],$d['payment'],$d['deliverySpeed'],(int)$d['giftWrap'],$d['giftNote'],$online?'Pending':'Confirmed',$online?'Pending':'Unpaid',$online?'Reserved':'Committed',hash('sha256',$token),(int)$d['buyNow']]);
        $id=(int)$db->lastInsertId();
        foreach ($lines as [$p,$v,$qty,$price,$mrp]) {
            paymentQuery($db,'INSERT INTO order_items(order_id,product_id,variant_id,product_name,variant_label,unit_price,unit_mrp,quantity,line_total) VALUES(?,?,?,?,?,?,?,?,?)',[$id,$p['id'],$v['id']??null,$p['name'],$v['label']??'',moneyDecimal($price),moneyDecimal($mrp),$qty,moneyDecimal($price*$qty)]);
            if (!$online) paymentQuery($db,'UPDATE products SET sold_count=sold_count+? WHERE id=?',[$qty,$p['id']]);
        }
        paymentQuery($db,'UPDATE checkout_requests SET order_id=? WHERE request_key=?',[$id,$key]);
        $order=paymentQuery($db,'SELECT * FROM orders WHERE id=?',[$id])->fetch();
        if ($online) createAttempt($db,$order,$env); else consumeCart($db,$order);
        $db->commit(); return ['id'=>$id,'new'=>true];
    } catch (Throwable $e) { if($db->inTransaction())$db->rollBack(); throw $e; }
}

function authorizePayment(PDO $db, int $id, ?int $userId, string $token): array {
    $o=paymentQuery($db,'SELECT * FROM orders WHERE id=?',[$id])->fetch();
    $owned=$o && $userId!==null && (int)$o['user_id']===$userId;
    $tokenOk=$o && preg_match('/^[a-f0-9]{64}$/',$token) && hash_equals($o['payment_access_hash']??'',hash('sha256',$token));
    if (!$owned && !$tokenOk) throw new CheckoutError('Order not found',404);
    return $o;
}

function releaseInventory(PDO $db, array $order): void {
    if ($order['inventory_status']==='Released') return;
    $lines=paymentQuery($db,'SELECT product_id,SUM(quantity) qty FROM order_items WHERE order_id=? GROUP BY product_id ORDER BY product_id',[$order['id']])->fetchAll();
    foreach ($lines as $line) paymentQuery($db,'UPDATE products SET stock=stock+?,sold_count=GREATEST(0,sold_count-?) WHERE id=?',[$line['qty'],$order['inventory_status']==='Committed'?$line['qty']:0,$line['product_id']]);
    paymentQuery($db,"UPDATE orders SET inventory_status='Released' WHERE id=?",[$order['id']]);
}

// Caller supplies only an authenticated provider response, never browser state.
function reconcilePayment(PDO $db, int $attemptId, array $provider): void {
    $a=paymentQuery($db,'SELECT * FROM payment_transactions WHERE id=?',[$attemptId])->fetch();
    if (!$a) throw new CheckoutError('Payment not found',404);
    $db->beginTransaction();
    try {
        $o=paymentQuery($db,'SELECT * FROM orders WHERE id=? FOR UPDATE',[$a['order_id']])->fetch();
        $a=paymentQuery($db,'SELECT * FROM payment_transactions WHERE id=? FOR UPDATE',[$attemptId])->fetch();
        $state=$provider['state']??'';
        $valid=isset($provider['orderId'],$provider['amount']) && is_string($provider['orderId']) && strlen($provider['orderId'])<=100 && $provider['orderId']!=='' &&
            ctype_digit((string)$provider['amount']) && (int)$provider['amount']===(int)$a['amount_paise'] &&
            (!$a['gateway_order_id'] || $a['gateway_order_id']===$provider['orderId']) &&
            (!isset($provider['merchantOrderId']) || $provider['merchantOrderId']===$a['merchant_order_id']) &&
            (!isset($provider['currency']) || $provider['currency']==='INR');
        if (!in_array($state,['COMPLETED','FAILED','PENDING'],true)) $valid=false;
        $tx=null;
        foreach (($provider['paymentDetails']??[]) as $detail) {
            if (($detail['state']??'')==='COMPLETED' && is_string($detail['transactionId']??null) && strlen($detail['transactionId'])<=100) { $tx=$detail['transactionId']; break; }
        }
        if ($state==='COMPLETED' && !$tx) $valid=false;
        if ($valid) {
            $collision=paymentQuery($db,'SELECT id FROM payment_transactions WHERE id<>? AND (gateway_order_id=? OR gateway_transaction_id=?) LIMIT 1',[$attemptId,$provider['orderId'],$tx])->fetch();
            if ($collision) $valid=false;
        }
        if (!$valid) {
            if ($a['status']!=='Completed') paymentQuery($db,"UPDATE payment_transactions SET status='ReviewRequired',error_code='VERIFICATION_MISMATCH',error_message='Provider response needs manual review',last_checked_at=UTC_TIMESTAMP() WHERE id=?",[$attemptId]);
            paymentQuery($db,"UPDATE orders SET payment_status='ReviewRequired' WHERE id=?",[$o['id']]);
            $db->commit(); return;
        }
        paymentQuery($db,'UPDATE payment_transactions SET gateway_order_id=?,last_checked_at=UTC_TIMESTAMP() WHERE id=?',[$provider['orderId'],$attemptId]);
        // Terminal success/review must never be downgraded by stale events.
        if (in_array($a['status'],['Completed','ReviewRequired'],true)) { $db->commit(); return; }
        $latest=latestAttempt($db,(int)$o['id']);
        $current=(int)$latest['id']===$attemptId;
        if ($state==='COMPLETED') {
            $review=!$current || $o['inventory_status']!=='Reserved' || $o['status']==='Cancelled' || $o['payment_status']==='ReviewRequired' || in_array($a['status'],['Failed','Expired'],true);
            paymentQuery($db,"UPDATE payment_transactions SET status=?,gateway_transaction_id=?,checkout_url=NULL,error_code=NULL,error_message=NULL WHERE id=?",[$review?'ReviewRequired':'Completed',$tx,$attemptId]);
            if ($review) paymentQuery($db,"UPDATE orders SET payment_status='ReviewRequired' WHERE id=?",[$o['id']]);
            else {
                foreach(paymentQuery($db,'SELECT product_id,SUM(quantity) qty FROM order_items WHERE order_id=? GROUP BY product_id ORDER BY product_id',[$o['id']]) as $line) paymentQuery($db,'UPDATE products SET sold_count=sold_count+? WHERE id=?',[$line['qty'],$line['product_id']]);
                paymentQuery($db,"UPDATE orders SET payment_status='Paid',paid_at=UTC_TIMESTAMP(),status='Confirmed',inventory_status='Committed' WHERE id=?",[$o['id']]);
                consumeCart($db,$o);
            }
        } elseif ($state==='FAILED' && !in_array($a['status'],['Failed','Expired'],true)) {
            $error=preg_replace('/[^A-Z0-9_]/','',strtoupper((string)($provider['errorCode']??'PAYMENT_FAILED')));
            $terminal=str_contains($error,'EXPIRED') || str_contains($error,'TIMED_OUT') ? 'Expired':'Failed';
            paymentQuery($db,'UPDATE payment_transactions SET status=?,checkout_url=NULL,error_code=?,error_message=? WHERE id=?',[$terminal,substr($error,0,100),'Payment did not complete. You may retry.',$attemptId]);
            if ($current && !in_array($o['payment_status'],['Paid','ReviewRequired'],true)) {
                releaseInventory($db,$o);
                paymentQuery($db,'UPDATE orders SET payment_status=? WHERE id=?',[$terminal,$o['id']]);
            }
        } elseif ($state==='PENDING' && $a['status']==='Created') paymentQuery($db,"UPDATE payment_transactions SET status='Pending' WHERE id=?",[$attemptId]);
        $db->commit();
    } catch (Throwable $e) { if($db->inTransaction())$db->rollBack(); throw $e; }
}

function refreshPayment(PDO $db, PaymentGateway $gateway, int $attemptId): bool {
    // Created means no caller has claimed initiation, so no request was sent to PhonePe.
    // Recover a process crash between committing checkout and claiming initiation.
    $candidate=paymentQuery($db,"SELECT order_id FROM payment_transactions WHERE id=? AND status='Created' AND created_at<DATE_SUB(UTC_TIMESTAMP(),INTERVAL 5 MINUTE)",[$attemptId])->fetch();
    if ($candidate) {
        $db->beginTransaction();
        try {
            $order=paymentQuery($db,'SELECT * FROM orders WHERE id=? FOR UPDATE',[$candidate['order_id']])->fetch();
            $attempt=paymentQuery($db,'SELECT * FROM payment_transactions WHERE id=? FOR UPDATE',[$attemptId])->fetch();
            if ($attempt['status']==='Created') {
                paymentQuery($db,"UPDATE payment_transactions SET status='Failed',error_code='INITIALIZATION_NOT_STARTED',error_message='Payment was not started. You may retry.',last_checked_at=UTC_TIMESTAMP() WHERE id=?",[$attemptId]);
                releaseInventory($db,$order);
                paymentQuery($db,"UPDATE orders SET payment_status='Failed' WHERE id=?",[$order['id']]);
                $db->commit(); return true;
            }
            $db->commit();
        } catch(Throwable $e) {if($db->inTransaction())$db->rollBack();throw $e;}
    }
    // Short claim prevents a page/webhook/worker from hammering the provider concurrently.
    $claim=paymentQuery($db,'UPDATE payment_transactions SET last_checked_at=UTC_TIMESTAMP() WHERE id=? AND (last_checked_at IS NULL OR last_checked_at < DATE_SUB(UTC_TIMESTAMP(),INTERVAL 10 SECOND))',[$attemptId]);
    if (!$claim->rowCount()) return true;
    $a=paymentQuery($db,'SELECT * FROM payment_transactions WHERE id=?',[$attemptId])->fetch();
    try { reconcilePayment($db,$attemptId,$gateway->status($a)); return true; }
    catch (GatewayUnavailable $e) {
        paymentQuery($db,"UPDATE payment_transactions SET error_code='PROVIDER_UNAVAILABLE',error_message='Status verification is delayed; do not pay again yet.' WHERE id=? AND status IN ('Created','Pending')",[$attemptId]);
        return false;
    }
}

function startPayment(PDO $db, PaymentGateway $gateway, array $env, int $id, string $accessToken): void {
    $a=latestAttempt($db,$id);
    if (!$a || $a['status']!=='Created') return;
    // Only one caller may initiate; an ambiguous timeout is reconciled, never re-created.
    if (!paymentQuery($db,"UPDATE payment_transactions SET status='Pending' WHERE id=? AND status='Created'",[$a['id']])->rowCount()) return;
    $return=rtrim($env['APP_URL'],'/').'/thank-you.html#payment='.$id.'&token='.$accessToken;
    try {
        $result=$gateway->create($a,$return);
        if (empty($result['orderId']) || strlen($result['orderId'])>100 || !validPhonepeCheckoutUrl($result['redirectUrl']??'') || !is_numeric($result['expireAt']??null)) throw new GatewayUnavailable('Invalid provider checkout response.');
        $expires=gmdate('Y-m-d H:i:s',(int)($result['expireAt']/1000));
        paymentQuery($db,"UPDATE payment_transactions SET gateway_order_id=COALESCE(gateway_order_id,?),checkout_url=?,expires_at=? WHERE id=? AND status='Pending'",[$result['orderId'],$result['redirectUrl'],$expires,$a['id']]);
        paymentQuery($db,'UPDATE orders SET payment_expires_at=? WHERE id=?',[$expires,$id]);
    } catch (GatewayUnavailable $e) {
        paymentQuery($db,"UPDATE payment_transactions SET error_code='INITIALIZATION_UNCERTAIN',error_message='Payment initialization could not be confirmed. Check status before retrying.' WHERE id=? AND status='Pending'",[$a['id']]);
    }
}

function retryPayment(PDO $db, array $env, int $id): void {
    if (!phonepeConfiguration($env)['enabled']) throw new CheckoutError('PhonePe is currently unavailable',503);
    $db->beginTransaction();
    try {
        $o=paymentQuery($db,'SELECT * FROM orders WHERE id=? FOR UPDATE',[$id])->fetch();
        $a=latestAttempt($db,$id);
        if (!$o || $o['payment_method']!=='PhonePe' || $o['status']==='Cancelled' || !in_array($o['payment_status'],['Failed','Expired'],true) || !$a || !in_array($a['status'],['Failed','Expired'],true)) throw new CheckoutError('This payment cannot be retried. Check its current status.',409);
        if ($a['environment']!==($env['PHONEPE_ENV']??'sandbox')) throw new CheckoutError('Payment environment changed. Contact the store.',409);
        foreach(paymentQuery($db,'SELECT product_id,SUM(quantity) qty FROM order_items WHERE order_id=? GROUP BY product_id ORDER BY product_id',[$id])->fetchAll() as $line) {
            $p=paymentQuery($db,"SELECT p.id,p.stock FROM products p JOIN categories c ON c.id=p.category_id WHERE p.id=? AND p.status IN ('Published','Low stock') AND c.status='Active' FOR UPDATE",[$line['product_id']])->fetch();
            if (!$p || $p['stock']<$line['qty']) throw new CheckoutError('Insufficient stock to retry this order');
            paymentQuery($db,'UPDATE products SET stock=stock-? WHERE id=?',[$line['qty'],$p['id']]);
        }
        paymentQuery($db,"UPDATE orders SET inventory_status='Reserved' WHERE id=?",[$id]);
        createAttempt($db,$o,$env);
        $db->commit();
    } catch(Throwable $e) { if($db->inTransaction())$db->rollBack(); throw $e; }
}

function paymentSummary(PDO $db, int $id): array {
    $o=paymentQuery($db,'SELECT * FROM orders WHERE id=?',[$id])->fetch();
    $a=latestAttempt($db,$id);
    $canResume=$a && $a['status']==='Pending' && $a['checkout_url'] && strtotime($a['expires_at'].' UTC')>time() && $o['payment_status']==='Pending';
    return ['id'=>(int)$o['id'],'order_code'=>$o['order_code'],'total'=>(float)$o['grand_total'],
        'payment_method'=>$o['payment_method'],'payment_status'=>$o['payment_status'],'status'=>$o['status'],
        'express'=>$o['delivery_speed']==='express','paid_at'=>$o['paid_at'],
        'checkout_url'=>$canResume?$a['checkout_url']:null,'attempt_status'=>$a['status']??null,
        'can_retry'=>$o['status']!=='Cancelled' && in_array($o['payment_status'],['Failed','Expired'],true),
        'message'=>$o['payment_status']==='Pending'?($a['error_message']??'Payment confirmation is pending.'):null];
}

function updateOrderStatus(PDO $db, int $id, string $status): void {
    if (!in_array($status,['Pending','Confirmed','Processing','Packed','Shipped','Delivered','Cancelled'],true)) throw new CheckoutError('Invalid status');
    $db->beginTransaction();
    try {
        $o=paymentQuery($db,'SELECT * FROM orders WHERE id=? FOR UPDATE',[$id])->fetch();
        if (!$o) throw new CheckoutError('Order not found',404);
        if ($o['status']==='Cancelled' && $status!=='Cancelled') throw new CheckoutError('Cancelled orders cannot be reopened',409);
        if ($o['payment_method']==='PhonePe' && $o['payment_status']!=='Paid' && !in_array($status,['Pending','Cancelled'],true)) throw new CheckoutError('Verify payment before confirming or fulfilling this order',409);
        if ($status==='Cancelled' && $o['inventory_status']==='Reserved') throw new CheckoutError('Payment is unresolved. Check PhonePe status before cancelling.',409);
        if ($status==='Cancelled') releaseInventory($db,$o);
        paymentQuery($db,'UPDATE orders SET status=? WHERE id=?',[$status,$id]);
        $db->commit();
    } catch(Throwable $e) { if($db->inTransaction())$db->rollBack(); throw $e; }
}
