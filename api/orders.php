<?php require __DIR__.'/config.php';
$method=$_SERVER['REQUEST_METHOD'];
if($method==='GET'){
    $u=auth();
    $admin=$u['role']==='admin' && isset($_GET['admin']);
    $s=$db->prepare("SELECT o.*,(SELECT GROUP_CONCAT(CONCAT(product_name,' ',variant_label,' x',quantity) SEPARATOR ', ') FROM order_items WHERE order_id=o.id) items FROM orders o ".($admin?'':'WHERE user_id=?')." ORDER BY o.id DESC");
    $s->execute($admin?[]:[$u['id']]);
    out($s->fetchAll());
}
if($method==='PATCH'){$u=auth(true);$d=body();if(!in_array($d['status']??'',['Pending','Confirmed','Processing','Packed','Shipped','Delivered','Cancelled'],true))out(['error'=>'Invalid status'],422);$s=$db->prepare('UPDATE orders SET status=? WHERE id=?');$s->execute([$d['status'],(int)($d['id']??0)]);out(['ok'=>$s->rowCount()>0]);}
if($method!=='POST')out(['error'=>'Method not allowed'],405);
$d=body();$items=$d['items']??[];$addr=$d['address']??[];if(!$items||empty($addr['name'])||empty($addr['phone'])||empty($addr['house'])||empty($addr['city'])||empty($addr['pincode']))out(['error'=>'Items and full delivery address required'],422);
$payment=$d['payment']??'COD';if(!in_array($payment,['UPI','Card','NetBanking','COD','Cash'],true))out(['error'=>'Invalid payment'],422);
$speed=$d['deliverySpeed']??'standard';if(!in_array($speed,['standard','express'],true))out(['error'=>'Invalid delivery speed'],422);
$coupon=strtoupper(trim($d['coupon']??$d['coupon_code']??''));
if(!in_array($coupon,['','GULGUL10','FIRST50'],true))out(['error'=>'Invalid coupon'],422);
$request=$d['requestId']??'';
if(!is_string($request))out(['error'=>'Invalid request ID'],422);
$owner=$_SESSION['user']['id']??($request!==''?session_id():'guest');
$key=hash('sha256',json_encode([$owner,$request!==''?$request:[$items,$addr,$speed,$payment,$coupon,$d['giftNote']??'']]));
try{
$db->beginTransaction();
$db->prepare('INSERT INTO checkout_requests(request_key) VALUES(?) ON DUPLICATE KEY UPDATE request_key=request_key')->execute([$key]);
$check=$db->prepare('SELECT o.id,o.order_code,o.grand_total total,TIMESTAMPDIFF(SECOND,r.created_at,NOW()) age FROM checkout_requests r JOIN orders o ON o.id=r.order_id WHERE r.request_key=? FOR UPDATE');
$check->execute([$key]);
if($prior=$check->fetch()){
    if($request!=='' || $prior['age']<30){
        $db->commit();
        unset($prior['age']);
        $prior['total']=(float)$prior['total'];
        out($prior);
    }
}
$lines=[];$subtotal=0;
foreach($items as $item){$slug=(string)($item['slug']??$item['id']??'');$s=$db->prepare("SELECT id,name,price,mrp,stock FROM products WHERE category_id IN (SELECT id FROM categories WHERE status='Active') AND slug=? AND status IN ('Published','Low stock') FOR UPDATE");$s->execute([$slug]);$p=$s->fetch();$qty=(int)($item['qty']??1);if(!$p||$qty<1||$qty>20||$p['stock']<$qty)throw new RuntimeException('Product unavailable or insufficient stock: '.$slug);$variant=null;if(!empty($item['variant_id'])){$s=$db->prepare('SELECT * FROM product_variants WHERE id=? AND product_id=?');$s->execute([(int)$item['variant_id'],$p['id']]);$variant=$s->fetch();if(!$variant)throw new RuntimeException('Invalid variant');}$price=(float)($variant['price']??$p['price']);$mrp=(float)($variant['mrp']??$p['mrp']);$subtotal+=$price*$qty;$lines[]=[$p,$variant,$qty,$price,$mrp];
$db->prepare('UPDATE products SET stock=stock-?,sold_count=sold_count+? WHERE id=?')->execute([$qty,$qty,$p['id']]);}
$shipping=$speed==='express'?49:0;$discount=match($coupon){'GULGUL10'=>round($subtotal*.1,2),'FIRST50'=>min(50,$subtotal),default=>0};
$grand=round($subtotal+$shipping-$discount,2);$code='GUL-'.strtoupper(bin2hex(random_bytes(5)));$address=implode(', ',array_filter([$addr['house'],$addr['area']??'',$addr['landmark']??'',$addr['city'],$addr['state']??'',$addr['pincode']]));$u=$_SESSION['user']??null;
$s=$db->prepare('INSERT INTO orders(order_code,user_id,customer_name,customer_phone,customer_email,shipping_address,subtotal,discount_amount,shipping_fee,grand_total,coupon_code,payment_method,delivery_speed,gift_wrap,gift_note,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');$s->execute([$code,$u['id']??null,$addr['name'],$addr['phone'],$addr['email']??'',$address,$subtotal,$discount,$shipping,$grand,$coupon,$payment,$speed,!empty($d['giftWrap'])?1:0,$d['giftNote']??'','Confirmed']);$orderId=$db->lastInsertId();
foreach($lines as [$p,$variant,$qty,$price,$mrp]){$s=$db->prepare('INSERT INTO order_items(order_id,product_id,variant_id,product_name,variant_label,unit_price,unit_mrp,quantity,line_total) VALUES(?,?,?,?,?,?,?,?,?)');$s->execute([$orderId,$p['id'],$variant['id']??null,$p['name'],$variant['label']??'',$price,$mrp,$qty,$price*$qty]);}
$db->prepare('UPDATE checkout_requests SET order_id=?,created_at=NOW() WHERE request_key=?')->execute([$orderId,$key]);
if($u && empty($d['buyNow']))$db->prepare('DELETE FROM cart_items WHERE user_id=?')->execute([$u['id']]);$db->commit();$result=['id'=>$orderId,'order_code'=>$code,'total'=>$grand];
out($result,201);
}catch(Throwable $e){if($db->inTransaction())$db->rollBack();out(['error'=>get_class($e)===RuntimeException::class?$e->getMessage():'Order could not be placed'],422);}
