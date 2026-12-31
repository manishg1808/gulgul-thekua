/* PhonePe/COD checkout persistence and server-verified receipts. */
(function () {
  'use strict';
  const key = 'gulgul_payment_checkout_v1';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const random = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2,'0')).join('');
  let memory = null;
  function read() { try { return JSON.parse(sessionStorage.getItem(key)) || memory; } catch (_) { return memory; } }
  function write(value) { memory = value; try { sessionStorage.setItem(key, JSON.stringify(value)); } catch (_) {} }
  function returnUrl(id, token) { return 'thank-you.html#payment=' + id + '&token=' + token; }
  function checkoutUrl(url) {
    try { const u = new URL(url); return u.protocol === 'https:' && /(^|\.)phonepe\.com$/i.test(u.hostname) && !u.username && !u.password && (!u.port || u.port === '443'); } catch (_) { return false; }
  }
  async function api(path, token, payload) {
    const options = { cache:'no-store', headers:{'X-Payment-Token':token} };
    if (payload) { options.method='POST'; options.headers['Content-Type']='application/json'; options.body=JSON.stringify(payload); }
    const response=await storeFetch('api/'+path, options);
    const data=await response.json();
    if (!response.ok) throw new Error(data.error || 'Payment information could not be loaded.');
    return data;
  }
  async function clearPurchased(context, order) {
    if (!context || context.id !== order.id || !context.payload) return;
    const marker='gulgul_cart_cleared_'+order.id;
    try { if(localStorage.getItem(marker)) return; } catch (_) {}
    const catalog=await window.storeReady;
    const buyNow=context.payload.buyNow;
    const cartKey=buyNow?'gulgul_buynow_v1':'gulgul_cart_v1';
    try {
      if (!buyNow && catalog?.user) {
        const response=await storeFetch('api/cart.php',{cache:'no-store'});
        if (!response.ok) return;
        const rows=await response.json();
        rows.forEach(r=>{r.price=Number(r.price);r.mrp=Number(r.mrp);});
        localStorage.setItem(cartKey,JSON.stringify(rows));
      } else {
        let cart=JSON.parse(localStorage.getItem(cartKey)||'[]');
        for(const purchased of context.payload.items) {
          let left=Number(purchased.qty)||1;
          cart=cart.map(item=>{
            if((item.slug||item.id)===(purchased.slug||purchased.id) && String(item.variant_id||'')===String(purchased.variant_id||'')) {
              const take=Math.min(left,Number(item.qty)||1); left-=take;
              return {...item,qty:(Number(item.qty)||1)-take};
            }
            return item;
          }).filter(item=>item.qty>0);
        }
        localStorage.setItem(cartKey,JSON.stringify(cart));
      }
      localStorage.setItem(marker,'1');
      if(!buyNow) {
        const qty=JSON.parse(localStorage.getItem(cartKey)||'[]').reduce((n,i)=>n+Number(i.qty||1),0);
        document.querySelectorAll('.custom-cart-count').forEach(el=>el.textContent=String(qty));
      }
    } catch (_) { /* Receipt remains available if browser storage is restricted. */ }
  }
  window.PaymentCheckout = {
    prepare(payload) {
      const fingerprint=JSON.stringify(payload);
      let context=read();
      if (!context || context.fingerprint!==fingerprint || context.finished) context={fingerprint,payload,requestId:random(),accessToken:random()};
      write(context);
      return {...payload,requestId:context.requestId,accessToken:context.accessToken};
    },
    accept(order, payload) {
      if (!order || !Number.isInteger(order.id) || !/^GUL-[A-F0-9]{10}$/.test(order.order_code) || !Number.isFinite(order.total)) throw new Error('Order confirmation could not be loaded. Retry the same checkout.');
      const context=read() || {payload,accessToken:payload.accessToken};
      context.id=order.id; write(context);
      if (order.payment_method==='PhonePe' && order.checkout_url && checkoutUrl(order.checkout_url)) location.assign(order.checkout_url);
      else location.assign(returnUrl(order.id,payload.accessToken));
    },
    pendingLink() {
      const context=read();
      return context?.id && !context.finished ? returnUrl(context.id,context.accessToken) : null;
    },
    async receipt(root) {
      const params=new URLSearchParams(location.hash.slice(1));
      const context=read();
      const id=Number(params.get('payment') || context?.id);
      const token=params.get('token') || context?.accessToken || '';
      if (!Number.isInteger(id) || id<1 || !/^[a-f0-9]{64}$/.test(token)) return;
      let attempts=0, timer=null, working=false;
      root.innerHTML='<section class="ttc-co__success"><h1>Checking your payment</h1><p role="status">Please wait while we verify your order.</p></section>';
      async function update() {
        if(working) return; working=true; clearTimeout(timer);
        try {
          const order=await api('payment-status.php?id='+id,token);
          const confirmed=order.payment_method==='COD' || order.payment_status==='Paid';
          const amount=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(order.total);
          const messages={Pending:'Payment confirmation is pending. Do not make another payment while we check.',Failed:'Payment failed. Your order has not been confirmed.',Expired:'Payment expired. You can retry if the items are still available.',ReviewRequired:'Your payment needs review. Please contact the store with your order ID.'};
          let title=confirmed?'Thank you! Your order is confirmed.':(order.payment_status==='ReviewRequired'?'Payment needs review':order.payment_status==='Pending'?'Checking your payment':'Payment not completed');
          if(order.status==='Cancelled') title='Your order was cancelled';
          const detail=confirmed?(order.payment_method==='COD'?'Pay on delivery':'Payment successful — PhonePe'):(messages[order.payment_status]||'Please check the order status.');
          root.innerHTML=cleanMarkup('<section class="ttc-co__success"><h1 tabindex="-1">'+esc(title)+'</h1><p class="ttc-co__oid">Order ID: <strong>'+esc(order.order_code)+'</strong></p><p role="status">'+esc(detail)+'</p><div class="ttc-co__success-box"><div><h4>'+esc(order.payment_method)+'</h4><p><strong>'+esc(amount)+'</strong> · '+esc(order.payment_status)+'</p></div>'+(confirmed&&order.status!=='Cancelled'?'<div><h4>Estimated delivery</h4><p>'+(order.express?'1–2 days (Express)':'3–5 days (Standard)')+'</p></div>':'')+'</div>'+
            (order.message?'<p>'+esc(order.message)+'</p>':'')+
            '<div class="ttc-co__success-btns">'+(!confirmed?'<button type="button" class="ttc-co__backbtn" data-payment-check>Check status</button>':'')+
            (order.can_retry?'<button type="button" class="ttc-co__backbtn" data-payment-retry>Retry payment</button>':'')+
            (order.checkout_url&&checkoutUrl(order.checkout_url)?'<a class="ttc-co__backbtn" href="'+esc(order.checkout_url)+'">Continue payment</a>':'')+
            '<a class="ttc-co__backbtn" href="shop.html">Continue shopping</a></div><p data-payment-error role="alert"></p></section>');
          if(confirmed) {
            await clearPurchased(context,order);
            if(context?.id===id) {context.finished=true;write(context);}
          } else if (order.payment_status==='Pending' && ++attempts<12) timer=setTimeout(update,10000);
          root.querySelector('[data-payment-check]')?.addEventListener('click',update);
          root.querySelector('[data-payment-retry]')?.addEventListener('click',async function(){
            this.disabled=true;
            try {
              const next=await api('payment-retry.php',token,{id});
              if(next.checkout_url && checkoutUrl(next.checkout_url)) location.assign(next.checkout_url);
              else await update();
            } catch(error) {root.querySelector('[data-payment-error]').textContent=error.message;this.disabled=false;}
          });
        } catch(error) {
          root.innerHTML=cleanMarkup('<section class="ttc-co__success"><h1>Unable to verify your order yet</h1><p role="alert">'+esc(error.message)+'</p><p>If money was deducted, check status before paying again.</p><button type="button" class="ttc-co__backbtn" data-payment-check>Check status</button></section>');
          root.querySelector('[data-payment-check]').addEventListener('click',update);
        } finally { working=false; }
      }
      await update();
      window.addEventListener('pagehide',()=>clearTimeout(timer),{once:true});
    }
  };
})();
