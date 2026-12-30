async function adminRequest(path,method='GET',data){
  const options={method};
  if(data instanceof FormData)options.body=data;
  else if(data){options.headers={'Content-Type':'application/json'};options.body=JSON.stringify(data)}
  const response=await storeFetch('../api/'+path,options);
  if(response.status===401)location.href='login.php';
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'Request failed');
  return result;
}
const adminImage=url=>url&&/^(assets|assest)\//.test(url)?'../'+url:url;
const storeImage=url=>String(url||'').replace(/^\.\.\//,'');
async function loadCatalog(){
  const [products,categories,settings]=await Promise.all(['products.php?admin=1','categories.php?admin=1','settings.php'].map(path=>adminRequest(path)));
  for(const p of [...products,...categories]){
    Object.assign(p,{showOnHome:!!Number(p.show_on_home),desc:p.description,metaTitle:p.meta_title,metaKeywords:p.meta_keywords});
    if(p.images){
      p.images=p.images.map(adminImage);
      Object.assign(p,{category:p.category_name,image:p.images[0],price:Number(p.price),mrp:Number(p.mrp),stock:Number(p.stock),shortDesc:p.short_desc,shipping:p.shipping_info,metaDesc:p.meta_desc});
    }else p.image=adminImage(p.image_url);
  }
  return {products,categories,settings};
}
function saveProduct(p,categories,id){
  const category=categories.find(c=>c.name===p.category);
  return adminRequest('products.php'+(id?'?id='+id:''),id?'PUT':'POST',{
    ...p,category_id:category?.id,show_on_home:p.showOnHome,description:p.desc,short_desc:p.shortDesc,
    shipping_info:p.shipping,meta_title:p.metaTitle,meta_keywords:p.metaKeywords,meta_desc:p.metaDesc,
    images:p.images.map(storeImage)
  });
}
let uploading=0;
async function uploadImage(file,cb){
  const body=new FormData();
  body.append('file',file);
  uploading++;
  try{cb(adminImage((await adminRequest('upload.php','POST',body)).url))}
  catch(e){alert(e.message)}
  finally{uploading--}
}
document.addEventListener('submit',e=>{
  if(uploading){e.preventDefault();e.stopImmediatePropagation();alert('Please wait for the image upload.')}
},true);
