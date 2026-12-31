<?php require __DIR__.'/config.php';
session_write_close();
require_once __DIR__.'/phonepe.php';
$cats=$db->query("SELECT * FROM categories WHERE status='Active' ORDER BY id")->fetchAll();
$products=$db->query("SELECT p.*,c.name category_name,c.slug catSlug FROM products p JOIN categories c ON c.id=p.category_id WHERE c.status='Active' AND p.status IN ('Published','Low stock') ORDER BY p.id DESC")->fetchAll();
$images=[];
foreach($db->query('SELECT product_id,image_url FROM product_images ORDER BY sort_order,id') as $image){
    $images[$image['product_id']][]=$image['image_url'];
}
$variants=[];
foreach($db->query('SELECT * FROM product_variants ORDER BY sort_order,id') as $v){
    $v['price']=(float)$v['price'];
    $v['mrp']=(float)$v['mrp'];
    $variants[$v['product_id']][]=$v;
}
foreach($products as &$p){
    $p['images']=$images[$p['id']]??[];
    $p['variants']=$variants[$p['id']]??[];
    $p['price']=(float)$p['price'];
    $p['mrp']=(float)$p['mrp'];
}
unset($p);
$settings=[]; foreach($db->query('SELECT setting_key,setting_value FROM store_settings') as $r)$settings[$r['setting_key']]=json_decode($r['setting_value'],true);
out(['payments'=>phonepeConfiguration($env),'categories'=>$cats,'products'=>$products,'settings'=>$settings,'user'=>(($_SESSION['user']['role']??'')==='customer'?$_SESSION['user']:null)]);
