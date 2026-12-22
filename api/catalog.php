<?php
require __DIR__.'/config.php';
if(!isset($table))out([],404);
$product=$table==='products';
$m=$_SERVER['REQUEST_METHOD'];
if($m==='GET'){
    $all=isset($_GET['admin']) && empty($_GET['active']);
    if($all)auth(true);
    $sql=$product?'SELECT p.*,c.name category_name FROM products p JOIN categories c ON c.id=p.category_id WHERE 1':'SELECT p.* FROM categories p WHERE 1';
    if(!$all)$sql.=$product?" AND p.status!='Draft' AND c.status='Active'":" AND p.status='Active'";
    $params=[];
    foreach(['slug'=>'p.slug','category_id'=>'p.category_id','category'=>'c.slug'] as $key=>$col){
        if(isset($_GET[$key])&&($product||$key==='slug')){
            $sql.=" AND $col=?";
            $params[]=$_GET[$key];
        }
    }
    if(isset($_GET['search'])){
        $sql.=$product?' AND (p.name LIKE ? OR p.sku LIKE ?)':' AND p.name LIKE ?';
        $params[]='%'.$_GET['search'].'%';
        if($product)$params[]=$params[0+count($params)-1];
    }
    $q=$db->prepare($sql.' ORDER BY p.id DESC');
    $q->execute($params);
    $rows=$q->fetchAll();
    if($product){
        $images=$variants=[];
        foreach($db->query('SELECT * FROM product_images ORDER BY sort_order,id') as $r)$images[$r['product_id']][]=$r['image_url'];
        foreach($db->query('SELECT * FROM product_variants ORDER BY sort_order,id') as $r)$variants[$r['product_id']][]=$r;
        foreach($rows as &$r){
            $r['images']=$images[$r['id']]??[];
            $r['variants']=$variants[$r['id']]??[];
        }
    }
    out($rows);
}
auth(true);
$d=body();
$id=(int)($_GET['id']??$d['id']??0);
if(!in_array($m,['POST','PUT','DELETE']))out([],405);
if($m!=='POST'&&!$id)out(['error'=>'Missing ID'],422);
try{
    $db->beginTransaction();
    if($m!=='POST'){
        $q=$db->prepare("SELECT id FROM $table WHERE id=? FOR UPDATE");
        $q->execute([$id]);
        if(!$q->fetch())out(['error'=>'Record missing'],404);
    }
    if($m==='DELETE'){
        $db->prepare("DELETE FROM $table WHERE id=?")->execute([$id]);
    }elseif($product && $m==='PUT' && ($d['restock']??false)===true){
        $db->prepare("UPDATE products SET stock=stock+10,status=IF(status='Low stock','Published',status) WHERE id=?")->execute([$id]);
    }else{
        $fields=['name','slug','status','description','show_on_home','meta_title','meta_keywords'];
        $fields=array_merge($fields,$product?['category_id','sku','price','mrp','stock','rating','badge','short_desc','ingredients','shipping_info','meta_desc']:['icon','image_url']);
        if($m==='POST')$d['slug']=$d['slug']??slug($d['name']??'');
        $values=array_intersect_key($d,array_flip($fields));
        if(!$values)out(['error'=>'No valid fields supplied'],422);
        if(isset($values['show_on_home']))$values['show_on_home']=(int)$values['show_on_home'];
        $set=implode(',',array_map(fn($k)=>"$k=?",array_keys($values)));
        if($m==='POST'){
            $db->prepare("INSERT INTO $table SET $set")->execute(array_values($values));
            $id=$db->lastInsertId();
        }else $db->prepare("UPDATE $table SET $set WHERE id=?")->execute([...array_values($values),$id]);
        if($product && isset($d['images'])){
            $db->prepare('DELETE FROM product_images WHERE product_id=?')->execute([$id]);
            foreach($d['images'] as $i=>$url)$db->prepare('INSERT INTO product_images(product_id,image_url,sort_order) VALUES(?,?,?)')->execute([$id,$url,$i]);
        }
        if($product && isset($d['variants'])){
            $q=$db->prepare('SELECT id FROM product_variants WHERE product_id=? ORDER BY sort_order,id');
            $q->execute([$id]);
            $old=$q->fetchAll(PDO::FETCH_COLUMN);
            foreach($d['variants'] as $i=>$v){
                $args=[$id,$v['label'],$v['price'],$v['mrp'],$i];
                $set='product_id=?,label=?,price=?,mrp=?,sort_order=?';
                if(isset($old[$i]))$db->prepare("UPDATE product_variants SET $set WHERE id=?")->execute([...$args,$old[$i]]);
                else $db->prepare("INSERT INTO product_variants SET $set")->execute($args);
                unset($old[$i]);
            }
            foreach($old as $vid)$db->prepare('DELETE FROM product_variants WHERE id=?')->execute([$vid]);
        }
    }
    $db->commit();
    out(['ok'=>true,'id'=>(int)$id],$m==='POST'?201:200);
}catch(Throwable $e){
    if($db->inTransaction())$db->rollBack();
    out(['error'=>'Check required fields, duplicate slug/SKU or linked products'],422);
}
