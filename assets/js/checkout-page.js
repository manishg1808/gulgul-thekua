/* Full-Page Flipkart/Amazon-Style E-Commerce Checkout */
(function () {
  'use strict';

  var CART_KEY = 'gulgul_cart_v1';
  var BUYNOW_KEY = 'gulgul_buynow_v1';
  var RECEIPT_KEY = 'gulgul_order_receipt';

  var STATES = [
    'Bihar', 'Delhi', 'Maharashtra', 'Uttar Pradesh', 'Karnataka', 'West Bengal',
    'Jharkhand', 'Gujarat', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Madhya Pradesh',
    'Punjab', 'Haryana', 'Odisha', 'Assam', 'Kerala', 'Uttarakhand'
  ];

  function load(k, fb) {
    try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (_) { return fb; }
  }
  function save(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
  }

  function renderReceipt(root, receipt) {
    if (!receipt || !/^GUL-[A-F0-9]{10}$/.test(receipt.code) || !Number.isFinite(receipt.total)) return;

    const amount = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(receipt.total);
    root.innerHTML = cleanMarkup('<section class="ttc-co__success" aria-labelledby="order-confirmed">' +
      '<span class="ttc-co__success-ico" aria-hidden="true">&#10003;</span>' +
      '<h1 id="order-confirmed">Thank you! Your order is confirmed.</h1>' +
      '<p class="ttc-co__oid">Order ID: <strong>' + receipt.code + '</strong></p>' +
      '<div class="ttc-co__success-box">' +
        '<div><h4>Pay on delivery</h4><p><strong>' + amount + '</strong> &middot; Cash on Delivery</p></div>' +
        '<div><h4>Estimated delivery</h4><p>' + (receipt.express ? '1&ndash;2 days (Express)' : '3&ndash;5 days (Standard)') + '</p></div>' +
      '</div>' +
      '<div class="ttc-co__success-btns"><a class="ttc-co__backbtn" href="shop.html">Continue Shopping</a></div>' +
    '</section>');
    root.querySelector('h1').setAttribute('tabindex', '-1');
    root.querySelector('h1').focus();
  }

  async function init() {
    const receiptRoot = document.querySelector('[data-order-receipt]');
    if (receiptRoot) {
      try { renderReceipt(receiptRoot, JSON.parse(sessionStorage.getItem(RECEIPT_KEY))); } catch (_) {}
      return;
    }

    var root = document.querySelector('[data-checkout-root]');
    if (!root) return;

    var params = new URLSearchParams(window.location.search);
    var isBuyNow = params.get('mode') === 'buynow';
    const catalog=await window.storeReady;
    var items = isBuyNow ? load(BUYNOW_KEY, []) : load(CART_KEY, []);
    if(!catalog)return;
    if(!items.length){root.innerHTML='<p>Your cart is empty. <a href="shop.html">Shop now</a></p>';return;}
    const key=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-');
    for(const item of items){
      const p=catalog.products.find(p=>p.slug===(item.slug||item.id)||key(p.name)===item.id||p.name===item.name||p.variants.some(v=>item.id===p.slug+'-'+key(v.label)));
      const v=p?.variants.find(v=>item.variant_id?v.id==item.variant_id:item.name===p.name+' ('+v.label+')');
      if(!p || (item.variant_id&&!v)){root.innerHTML='Item unavailable. Please remove it from your cart and <a href="shop.html">shop again</a>.';return;}
      Object.assign(item,{slug:p.slug,variant_id:v?.id,price:(v||p).price,mrp:(v||p).mrp,img:p.img});
    }
    let savedAddr={state:'Bihar',addrType:'Home'};
    if(catalog.user){
      const profile=await storeFetch('api/account.php').then(r=>r.json());
      const addr=profile.addresses?.[0]||{};
      Object.assign(savedAddr,profile.user,addr,{recipient_name:addr.recipient_name||profile.user.name,addrType:addr.addr_type,altPhone:addr.alt_phone});
    }
    var deliverySpeed = 'standard';
    var giftWrap = false;
    var giftNote = '';

    function calcTotals() {
      var subtotal = 0;
      var mrpTotal = 0;
      var totalQty = 0;
      items.forEach(function (it) {
        var q = it.qty || 1;
        var p = it.price || 299;
        var m = it.mrp || Math.round(p * 1.2);
        subtotal += p * q;
        mrpTotal += m * q;
        totalQty += q;
      });
      var shipFee = deliverySpeed === 'express' ? 49 : 0;
      var grand = subtotal + shipFee;
      var savings = Math.max(0,mrpTotal-subtotal);
      return { subtotal: subtotal, mrpTotal: mrpTotal, totalQty: totalQty, shipFee: shipFee, grand: grand, savings: savings };
    }

    const requestId=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
    let busy=false;
    function render() {
      const old=root.querySelector('form');
      if(old) Object.assign(savedAddr,Object.fromEntries(new FormData(old)));
      const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
      var t = calcTotals();
      root.innerHTML =
        cleanMarkup('<form class="ttc-co__grid" data-co-fullform>' +
          '<div class="ttc-co__left">' +
            '<section class="ttc-co__card">' +
              '<div class="ttc-co__cardhead"><span class="ttc-co__stepnum">1</span><h2>Delivery Address</h2></div>' +
              '<div class="ttc-co__fields">' +
                '<label>Full name *<input type="text" name="recipient_name" autocomplete="name" required value="' + escape(savedAddr.recipient_name) + '" placeholder="e.g. Manish Kumar"></label>' +
                '<label>10-Digit Mobile Number *<input type="tel" name="phone" required pattern="[0-9+\\s-]{10,15}" value="' + escape(savedAddr.phone) + '" placeholder="+91 98765 43210"></label>' +
                '<label>Email address *<input type="email" name="email" required value="' + escape(savedAddr.email) + '" placeholder="you@example.com"></label>' +
                '<label>Pincode (6 digits) *<input type="text" name="pincode" required maxlength="6" value="' + escape(savedAddr.pincode) + '" placeholder="e.g. 800001"></label>' +
                '<label class="ttc-co__span2">Flat, House no., Building, Apartment *<input type="text" name="house" required value="' + escape(savedAddr.house) + '" placeholder="House / Flat No., Building Name"></label>' +
                '<label class="ttc-co__span2">Area, Street, Sector, Village *<input type="text" name="area" required value="' + escape(savedAddr.area) + '" placeholder="Street, Colony, Locality"></label>' +
                '<label>Landmark (Optional)<input type="text" name="landmark" value="' + escape(savedAddr.landmark) + '" placeholder="Near Temple / School / Chowk"></label>' +
                '<label>Alternate Phone (Optional)<input type="tel" name="altPhone" value="' + escape(savedAddr.altPhone) + '" placeholder="Optional backup number"></label>' +
                '<label>Town / City *<input type="text" name="city" required value="' + escape(savedAddr.city) + '" placeholder="e.g. Patna"></label>' +
                '<label>State *<select name="state">' + STATES.map(function (st) {
                  return '<option value="' + st + '"' + (savedAddr.state === st ? ' selected' : '') + '>' + st + '</option>';
                }).join('') + '</select></label>' +
              '</div>' +
              '<div class="ttc-co__addrtype"><span>Address Type:</span>' +
                '<label class="ttc-co__chip"><input type="radio" name="addrType" value="Home"' + (savedAddr.addrType !== 'Work' ? ' checked' : '') + '> Home (All day delivery)</label>' +
                '<label class="ttc-co__chip"><input type="radio" name="addrType" value="Work"' + (savedAddr.addrType === 'Work' ? ' checked' : '') + '> Work (10 AM – 6 PM)</label>' +
              '</div>' +
            '</section>' +

            '<section class="ttc-co__card">' +
              '<div class="ttc-co__cardhead"><span class="ttc-co__stepnum">2</span><h2>Delivery options</h2></div>' +
              '<div class="ttc-co__radiolist">' +
                '<label class="ttc-co__radio"><input type="radio" name="deliverySpeed" value="standard"' + (deliverySpeed === 'standard' ? ' checked' : '') + '><div><strong>Standard delivery</strong><span>3–5 days</span></div><b>Free</b></label>' +
                '<label class="ttc-co__radio"><input type="radio" name="deliverySpeed" value="express"' + (deliverySpeed === 'express' ? ' checked' : '') + '><div><strong>Express delivery</strong><span>1–2 days</span></div><b>&#8377;49</b></label>' +
              '</div>' +
              '<label class="ttc-co__gift"><input type="checkbox" data-gift-toggle' + (giftWrap ? ' checked' : '') + '> Add a gift note</label>' +
              '<input type="text" class="ttc-co__giftnote" data-gift-note placeholder="Write your personal gift message here..." value="' + escape(giftNote) + '"' + (giftWrap ? '' : ' hidden') + '>' +
            '</section>' +

            '<section class="ttc-co__card">' +
              '<div class="ttc-co__cardhead"><span class="ttc-co__stepnum">3</span><h2>Payment Method</h2></div>' +
              '<div class="ttc-co__radiolist">' +
                '<div class="ttc-co__radio"><div><strong>Cash on Delivery (COD)</strong><span>Pay when your order arrives.</span></div></div>' +
              '</div>' +
            '</section>' +
          '</div>' +

          '<aside class="ttc-co__right">' +
            '<div class="ttc-co__summary">' +
              '<h3>Order Summary (' + t.totalQty + ' ' + (t.totalQty === 1 ? 'Item' : 'Items') + ')</h3>' +
              '<div class="ttc-co__items">' + items.map(function (it, idx) {
                return '<div class="ttc-co__item">' +
                  '<img src="' + it.img + '" alt="">' +
                  '<div class="ttc-co__iteminfo"><strong>' + it.name + '</strong><span>&#8377;' + it.price + '</span>' +
                  '<div class="ttc-co__itemqty"><button type="button" data-co-dec="' + idx + '">-</button><span>' + (it.qty || 1) + '</span><button type="button" data-co-inc="' + idx + '">+</button></div></div>' +
                '</div>';
              }).join('') + '</div>' +
              '<div class="ttc-co__breakdown">' +
                '<div><span>Price (' + t.totalQty + ' items)</span><span>&#8377;' + t.mrpTotal + '</span></div>' +
                '<div><span>Product Discount</span><span class="is-green">&minus;&#8377;' + Math.max(0, t.mrpTotal - t.subtotal) + '</span></div>' +
                '<div><span>Delivery Charges</span><span class="' + (t.shipFee === 0 ? 'is-green' : '') + '">' + (t.shipFee === 0 ? 'FREE' : '&#8377;' + t.shipFee) + '</span></div>' +
                '<div class="ttc-co__total"><strong>Total Amount</strong><strong>&#8377;' + t.grand + '</strong></div>' +
              '</div>' +
              '<div class="ttc-co__savings">You will save &#8377;' + t.savings + ' on this order!</div>' +
              '<button type="submit" class="ttc-msp__btn ttc-co__place">PLACE ORDER &mdash; &#8377;' + t.grand + '</button>' +
            '</div>' +
          '</aside>' +
        '</form>');
    }

    render();

    root.addEventListener('click', function (e) {
      var dec = e.target.closest('[data-co-dec]');
      var inc = e.target.closest('[data-co-inc]');
      if (dec) {
        var i1 = parseInt(dec.getAttribute('data-co-dec'), 10);
        if (items[i1] && items[i1].qty > 1) { items[i1].qty--; render(); }
        return;
      }
      if (inc) {
        var i2 = parseInt(inc.getAttribute('data-co-inc'), 10);
        if (items[i2] && items[i2].qty < 20) { items[i2].qty++; render(); }
        return;
      }

    });

    root.addEventListener('change', function (e) {
      if (e.target.name === 'deliverySpeed') {
        deliverySpeed = e.target.value;
        render();
      } else if (e.target.hasAttribute('data-gift-toggle')) {
        giftWrap = e.target.checked;
        var noteEl = root.querySelector('[data-gift-note]');
        if (noteEl) noteEl.hidden = !giftWrap;
      }
    });

    root.addEventListener('input', function (e) {
      if (e.target.hasAttribute('data-gift-note')) giftNote = e.target.value;
    });

    root.addEventListener('submit', async function (e) {
      var form = e.target.closest('[data-co-fullform]');
      if (!form) return;
      e.preventDefault();
      var fd = new FormData(form);
      var addr = {
        name: String(fd.get('recipient_name') || '').trim(),
        phone: String(fd.get('phone') || ''),
        altPhone: String(fd.get('altPhone') || ''),
        email: String(fd.get('email') || ''),
        pincode: String(fd.get('pincode') || ''),
        house: String(fd.get('house') || ''),
        area: String(fd.get('area') || ''),
        landmark: String(fd.get('landmark') || ''),
        city: String(fd.get('city') || ''),
        state: String(fd.get('state') || 'Bihar'),
        addrType: String(fd.get('addrType') || 'Home')
      };
      if(busy)return;
      busy=true;
      const submit=form.querySelector('[type=submit]');
      submit.disabled=true;
      var response, placed;
      try {
        response = await storeFetch('api/orders.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: items, address: addr, buyNow:isBuyNow, requestId, payment: 'COD', deliverySpeed: deliverySpeed, giftWrap: giftWrap, giftNote: giftNote }) });
        placed = await response.json();
        if (!response.ok) throw new Error(placed.error || 'Order failed');
        if (!placed || !/^GUL-[A-F0-9]{10}$/.test(placed.order_code) || !Number.isFinite(placed.total)) {
          throw new Error('Order confirmation could not be loaded. Please retry.');
        }
      } catch (error) { busy=false; submit.disabled=false; alert(error.message); return; }
      save(isBuyNow?BUYNOW_KEY:CART_KEY, []);
      if(!isBuyNow)document.querySelectorAll('.custom-cart-count').forEach(el=>el.textContent='0');

      const receipt = { code: placed.order_code, total: placed.total, express: deliverySpeed === 'express' };
      try {
        sessionStorage.setItem(RECEIPT_KEY, JSON.stringify(receipt));
        window.location.replace('thank-you.html');
      } catch (_) {
        renderReceipt(root, receipt);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
