<?php require __DIR__.'/config.php';
$cats=$db->query("SELECT * FROM categories WHERE status='Active' ORDER BY id")->fetchAll();
$products=$db->query("SELECT p.*,c.name category_name,c.slug catSlug FROM products p JOIN categories c ON c.id=p.category_id WHERE c.status='Active' AND p.status IN ('Published','Low stock') ORDER BY p.id DESC")->fetchAll();
$images=$db->query('SELECT product_id,image_url FROM product_images ORDER BY sort_order,id')->fetchAll();
foreach($products as &$product){$product['images']=array_values(array_column(array_filter($images,fn($image)=>(int)$image['product_id']===(int)$product['id']),'image_url'));}unset($product);
$variants=[];
foreach($db->query('SELECT * FROM product_variants ORDER BY sort_order,id') as $v){
    $v['price']=(float)$v['price'];
    $v['mrp']=(float)$v['mrp'];
    $variants[$v['product_id']][]=$v;
}
foreach($products as &$p){
    $p['variants']=$variants[$p['id']]??[];
    $p['price']=(float)$p['price'];
    $p['mrp']=(float)$p['mrp'];
}
unset($p);
$settings=[]; foreach($db->query('SELECT setting_key,setting_value FROM store_settings') as $r)$settings[$r['setting_key']]=json_decode($r['setting_value'],true);
out(['categories'=>$cats,'products'=>$products,'settings'=>$settings,'user'=>$_SESSION['user']??null]);
