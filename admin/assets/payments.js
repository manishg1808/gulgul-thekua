(function () {
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(Number(n)||0);
  const badge=status=>'<span class="payment-badge payment-badge--'+esc(String(status).toLowerCase())+'">'+esc(status==='Completed'?'Paid':status==='ReviewRequired'?'Needs review':status)+'</span>';
  let filters={q:'',status:'',from:'',to:'',page:1};
  let root=null, refreshOrders=null, generation=0;
  async function request(path,body) {
    const response=await storeFetch('../api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
    const data=await response.json();
    if(!response.ok) throw new Error(data.error||'Unable to load payments');
    return data;
  }
  const query=extra=>new URLSearchParams({...filters,...extra}).toString();
  function stats(data) {
    const s=data.summary;
    return '<div class="payment-stats">'+[['Online Payments Received',money(s.received)],['Pending Online Payments',s.pending||0],['Failed / Expired Payments',s.failed||0],['Payments Needing Review',s.review||0],['COD Orders',s.cod||0]].map(([name,value])=>'<article><span>'+esc(name)+'</span><strong>'+esc(value)+'</strong></article>').join('')+'</div>';
  }
  async function check(button,id) {
    button.disabled=true;
    try {
      const data=await request('payment-recheck.php',{id:Number(id)});
      if(!data.ok) throw new Error('Provider is unavailable. Payment state has been preserved.');
      await refreshOrders?.();
      if(root?.querySelector('[data-payment-list]')) await render();
      return true;
    } catch(error) {alert(error.message);return false;} finally {button.disabled=false;}
  }
  async function details(orderId) {
    const modal=document.querySelector('[data-modal-wrap]');
    modal.hidden=false;
    modal.innerHTML=cleanMarkup('<div class="admin-modal payment-detail"><div class="modal-head"><h3>Payment details</h3><button type="button" data-close-modal>Close</button></div><p role="status">Loading payment attempts…</p></div>');
    try {
      const result=await request('payments.php?'+new URLSearchParams({order_id:orderId,page:1}));
      let rows=result.rows;
      for(let page=2;page<=result.pages;page++) rows=rows.concat((await request('payments.php?'+new URLSearchParams({order_id:orderId,page}))).rows);
      if(modal.hidden) return;
      modal.innerHTML=cleanMarkup('<div class="admin-modal payment-detail"><div class="modal-head"><h3>Payment details — '+esc(rows[0]?.order_code||'Order')+'</h3><button type="button" class="modal-x" data-close-modal>&times;</button></div><div class="modal-body">'+(rows.length?rows.map(row=>'<section class="panel"><h4>PhonePe · Attempt '+row.attempt_no+' · '+badge(row.status)+'</h4><dl>'+[['Amount',money(Number(row.amount_paise)/100)],['Environment',row.environment],['Merchant order ID',row.merchant_order_id],['Gateway order ID',row.gateway_order_id||'Awaiting provider'],['Transaction ID',row.gateway_transaction_id||'—'],['Paid at (UTC)',row.paid_at||'—'],['Last checked (UTC)',row.last_checked_at||'Not checked'],['Error code',row.error_code||'—'],['Details',row.error_message||'—']].map(([label,value])=>'<dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd>').join('')+'</dl><button type="button" class="secondary-btn" data-detail-recheck="'+row.id+'">Check Status</button></section>').join(''):'<p>No online payment attempts. COD is payable on delivery.</p>')+'<p>Cancellation does not issue a refund. Process refunds in the PhonePe merchant dashboard.</p></div></div>');
      modal.querySelectorAll('[data-detail-recheck]').forEach(button=>button.addEventListener('click',async()=>{if(await check(button,button.dataset.detailRecheck)) await details(orderId);}));
    } catch(error) {
      const p=modal.querySelector('[role=status]'); if(p)p.textContent=error.message;
    }
  }
  async function exportCsv(button) {
    button.disabled=true;
    try {
      const first=await request('payments.php?'+query({page:1}));
      let rows=first.rows;
      for(let page=2;page<=first.pages;page++) rows=rows.concat((await request('payments.php?'+query({page}))).rows);
      const cells=[['Order ID','Customer','Attempt','Amount INR','Payment Status','Transaction ID','Environment','Created UTC']];
      rows.forEach(r=>cells.push([r.order_code,r.customer_name,r.attempt_no,Number(r.amount_paise)/100,r.status,r.gateway_transaction_id,r.environment,r.created_at]));
      const csv=cells.map(row=>row.map(v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\r\n');
      const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
      const a=document.createElement('a');a.href=url;a.download='gulgul-payments-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch(error) {alert(error.message);} finally {button.disabled=false;}
  }
  async function render() {
    const current=++generation;
    root.innerHTML='<section data-payment-list><p role="status">Loading payments…</p></section>';
    try {
      const data=await request('payments.php?'+query());
      if(current!==generation || !root.querySelector('[data-payment-list]')) return;
      const config=data.gateway;
      root.innerHTML=cleanMarkup('<section data-payment-list><div class="page-head"><div><h2>Payments</h2><p>PhonePe · '+esc(config.environment==='live'?'Live':'Sandbox')+' · '+(config.configured?'Configured':'Not configured')+' · '+(config.enabled?'Enabled':'Disabled')+'</p></div><button type="button" class="secondary-btn" data-pay-export>Export CSV</button></div>'+stats(data)+
        '<form class="payment-filters" data-pay-filters><label>Search<input name="q" type="search" placeholder="Order, customer or transaction" value="'+esc(filters.q)+'"></label><label>Status<select name="status"><option value="">All statuses</option>'+['Created','Pending','Completed','Failed','Expired','ReviewRequired'].map(s=>'<option value="'+s+'"'+(filters.status===s?' selected':'')+'>'+esc(s==='Completed'?'Paid':s==='ReviewRequired'?'Needs review':s)+'</option>').join('')+'</select></label><label>From (UTC)<input type="date" name="from" value="'+esc(filters.from)+'"></label><label>To (UTC)<input type="date" name="to" value="'+esc(filters.to)+'"></label><button class="primary" type="submit">Apply filters</button></form>'+
        '<section class="panel"><div class="table-wrap"><table><thead><tr><th>Order ID</th><th>Customer</th><th>Gateway / Attempt</th><th>Amount</th><th>Payment Status</th><th>Transaction ID</th><th>Date (UTC)</th><th>Actions</th></tr></thead><tbody>'+data.rows.map(r=>'<tr><td>'+esc(r.order_code)+'</td><td>'+esc(r.customer_name)+'</td><td>PhonePe / '+r.attempt_no+'<small>'+esc(r.environment)+'</small></td><td>'+money(Number(r.amount_paise)/100)+'</td><td>'+badge(r.status)+(r.status==='Pending'&&r.expires_at&&new Date(r.expires_at.replace(' ','T')+'Z')<new Date()?'<small>Awaiting provider verification</small>':'')+'</td><td>'+esc(r.gateway_transaction_id||'—')+'</td><td>'+esc(r.created_at)+'</td><td><button type="button" class="mini-btn" data-payment-details="'+r.order_id+'">View Details</button> <button type="button" class="mini-btn" data-pay-check="'+r.id+'">Check Status</button></td></tr>').join('')+'</tbody></table></div>'+(!data.rows.length?'<p class="empty-note">No online payment attempts found.</p>':'')+'</section><div class="payment-filters"><button type="button" class="secondary-btn" data-pay-prev'+(filters.page<=1?' disabled':'')+'>Previous</button><span>Page '+filters.page+' of '+Math.max(1,data.pages)+' · '+data.total+' attempts</span><button type="button" class="secondary-btn" data-pay-next'+(filters.page>=data.pages?' disabled':'')+'>Next</button></div></section>');
      root.querySelector('[data-pay-filters]').addEventListener('submit',e=>{e.preventDefault();filters={...Object.fromEntries(new FormData(e.target)),page:1};render();});
      root.querySelector('[data-pay-prev]').addEventListener('click',()=>{filters.page--;render();});
      root.querySelector('[data-pay-next]').addEventListener('click',()=>{filters.page++;render();});
      root.querySelector('[data-pay-export]').addEventListener('click',e=>exportCsv(e.currentTarget));
      root.querySelectorAll('[data-pay-check]').forEach(b=>b.addEventListener('click',()=>check(b,b.dataset.payCheck)));
    } catch(error) {
      if(current===generation && root.querySelector('[data-payment-list]')) {
        root.innerHTML=cleanMarkup('<section data-payment-list><p role="alert">'+esc(error.message)+'</p><button type="button" class="secondary-btn" data-pay-reload>Retry</button></section>');
        root.querySelector('[data-pay-reload]').addEventListener('click',render);
      }
    }
  }
  document.addEventListener('click',e=>{const b=e.target.closest('[data-payment-details]');if(b)details(b.dataset.paymentDetails);});
  window.AdminPayments={badge,show(element,refresh){root=element;refreshOrders=refresh;render();},async dashboard(element){
    try {const data=await request('payments.php?page=1');if(element.isConnected)element.innerHTML=cleanMarkup(stats(data));}catch(_){if(element.isConnected)element.textContent='Payment summary unavailable. Open Payments to retry.';}
  }};
})();
