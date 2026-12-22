document.querySelector('form').addEventListener('submit',async function(event){
  event.preventDefault();
  const data=Object.fromEntries(new FormData(this));
  const button=this.querySelector('button');
  try{
    if(data.confirm!==data.newPassword)throw Error('Passwords do not match.');
    button.disabled=true;
    const response=await storeFetch('../api/auth.php',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:'password',password:data.password,newPassword:data.newPassword})
    });
    if(!response.ok)throw Error((await response.json()).error);
    location.replace('login.php');
  }catch(error){
    this.querySelector('[role=alert]').textContent=error.message;
    button.disabled=false;
  }
});
