const tokenURL=new URL('../../api/token.php',document.currentScript.src);
async function storeFetch(url,options={}){
  if(!options.method || options.method==='GET')return fetch(url,options);
  const target=new URL(url,document.baseURI);
  if(target.origin!==location.origin)throw Error('Invalid API origin');
  const response=await fetch(tokenURL,{cache:'no-store'});
  if(!response.ok)throw Error('Unable to verify session');
  const headers=new Headers(options.headers);
  headers.set('X-CSRF-Token',(await response.json()).token);
  return fetch(target,{...options,headers,redirect:'error'});
}
function cleanMarkup(html){
  return DOMPurify.sanitize(html,{
    USE_PROFILES:{html:true,svg:true},
    FORBID_TAGS:['style','iframe','object','embed','base','link','meta'],
    FORBID_ATTR:['srcdoc','formaction']
  });
}
