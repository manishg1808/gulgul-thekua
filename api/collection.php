<?php
require __DIR__.'/config.php';
if(!isset($table))out([],404);
$id=auth()['id'];
$cart=$table==='cart_items';
$method=$_SERVER['REQUEST_METHOD'];
if($method!=='GET'){
    if(!in_array($method,['PUT','POST','DELETE','PATCH']))out([],405);
    $d=body();
    $items=$d['items']??[$d];
    if(!is_array($items)||count($items)>200)out(['error'=>'Invalid list'],422);
    $db->beginTransaction();
    $db->prepare('SELECT id FROM users WHERE id=? FOR UPDATE')->execute([$id]);
    if($method==='PUT' && isset($d['items']))$db->prepare("DELETE FROM $table WHERE user_id=?")->execute([$id]);
    foreach($items as $item){
        $q=$db->prepare('SELECT id FROM products WHERE slug=? OR id=?');
        $q->execute([$item['slug']??$item['id']??'',(int)($item['product_id']??0)]);
        $pid=$q->fetchColumn();
        if(!$pid)out(['error'=>'Product unavailable'],422);
        $vid=$item['variant_id']??null;
        if($cart && $vid!==null){
            $q=$db->prepare('SELECT id FROM product_variants WHERE product_id=? AND id=?');
            $q->execute([$pid,$vid]);
            if(!$q->fetchColumn())out(['error'=>'Variant unavailable'],422);
        }
        $where='user_id=? AND product_id=?'.($cart?' AND variant_id <=> ?':'');
        $params=$cart?[$id,$pid,$vid]:[$id,$pid];
        $db->prepare("DELETE FROM $table WHERE $where")->execute($params);
        if($method==='DELETE')continue;
        if($cart){
            $qty=(int)($item['qty']??$item['quantity']??1);
            if($qty<1||$qty>20)out(['error'=>'Quantity must be 1–20'],422);
            $db->prepare('INSERT INTO cart_items(user_id,product_id,variant_id,quantity) VALUES(?,?,?,?)')->execute([...$params,$qty]);
        }else $db->prepare('INSERT INTO wishlist_items(user_id,product_id) VALUES(?,?)')->execute($params);
    }
    $db->commit();
}
$fields=$cart?"i.quantity qty,v.id variant_id,COALESCE(v.price,p.price) price,COALESCE(v.mrp,p.mrp) mrp,CONCAT(p.name,IFNULL(CONCAT(' (',v.label,')'),'')) name,CONCAT(p.slug,IFNULL(CONCAT(':',v.id),'')) id":"p.name,p.price,p.mrp,p.slug id";
$join=$cart?'LEFT JOIN product_variants v ON v.id=i.variant_id AND v.product_id=p.id':'';
$q=$db->prepare("SELECT $fields,p.slug,(SELECT image_url FROM product_images WHERE product_id=p.id ORDER BY sort_order,id LIMIT 1) img FROM $table i JOIN products p ON p.id=i.product_id $join WHERE i.user_id=? ORDER BY i.id");
$q->execute([$id]);
out($q->fetchAll());
