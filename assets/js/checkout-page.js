/* Full-Page Flipkart/Amazon-Style E-Commerce Checkout */
(function () {
  'use strict';

  var CART_KEY = 'gulgul_cart_v1';
  var BUYNOW_KEY = 'gulgul_buynow_v1';
  var ADDR_KEY = 'gulgul_addr_v1';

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

  function init() {
    var root = document.querySelector('[data-checkout-root]');
    if (!root) return;

    var params = new URLSearchParams(window.location.search);
    var isBuyNow = params.get('mode') === 'buynow';
    var items = isBuyNow ? load(BUYNOW_KEY, []) : load(CART_KEY, []);
    if (!items.length) {
      items = load(CART_KEY, []);
    }
    if (!items.length) {
      items = [{
        id: 'sooji-coconut-thekua',
        name: 'Sooji Coconut Thekua with Desi Ghee (400g Jar)',
        img: 'assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 400GM - Jar/01.png',
        price: 449,
        mrp: 569,
        qty: 1
      }];
    }

    var savedAddr = load(ADDR_KEY, {
      name: '', phone: '', altPhone: '', email: '', pincode: '',
      house: '', area: '', landmark: '', city: '', state: 'Bihar', addrType: 'Home'
    });
    var deliverySpeed = 'standard';
    var giftWrap = false;
    var giftNote = '';
    var couponCode = '';
    var couponDiscount = 0;
    var payMethod = 'UPI';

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
      var cDisc = 0;
      if (couponCode === 'GULGUL10') cDisc = Math.round(subtotal * 0.10);
      else if (couponCode === 'FIRST50') cDisc = Math.min(50, subtotal);
      couponDiscount = cDisc;
      var grand = Math.max(0, subtotal - cDisc + shipFee);
      var savings = Math.max(0, (mrpTotal - subtotal) + cDisc);
      return { subtotal: subtotal, mrpTotal: mrpTotal, totalQty: totalQty, shipFee: shipFee, cDisc: cDisc, grand: grand, savings: savings };
    }

    function render() {
      var t = calcTotals();
      root.innerHTML =
        '<div class="ttc-co__steps" aria-label="Checkout progress">' +
          '<span class="is-done"><b>1</b> Cart</span><i></i>' +
          '<span class="is-active"><b>2</b> Delivery Address</span><i></i>' +
          '<span class="is-active"><b>3</b> Order Summary</span><i></i>' +
          '<span class="is-active"><b>4</b> Payment</span>' +
        '</div>' +

        '<form class="ttc-co__grid" data-co-fullform>' +
          '<div class="ttc-co__left">' +
            '<section class="ttc-co__card">' +
              '<div class="ttc-co__cardhead"><span class="ttc-co__stepnum">1</span><h2>Delivery Address</h2></div>' +
              '<div class="ttc-co__fields">' +
                '<label>Full Name (First &amp; Last name) *<input type="text" name="name" required value="' + (savedAddr.name || '') + '" placeholder="e.g. Manish Kumar"></label>' +
                '<label>10-Digit Mobile Number *<input type="tel" name="phone" required pattern="[0-9+\\s-]{10,15}" value="' + (savedAddr.phone || '') + '" placeholder="+91 98765 43210"></label>' +
                '<label>Email for Order Updates *<input type="email" name="email" required value="' + (savedAddr.email || '') + '" placeholder="you@example.com"></label>' +
                '<label>Pincode (6 digits) *<input type="text" name="pincode" required maxlength="6" value="' + (savedAddr.pincode || '') + '" placeholder="e.g. 800001"></label>' +
                '<label class="ttc-co__span2">Flat, House no., Building, Apartment *<input type="text" name="house" required value="' + (savedAddr.house || '') + '" placeholder="House / Flat No., Building Name"></label>' +
                '<label class="ttc-co__span2">Area, Street, Sector, Village *<input type="text" name="area" required value="' + (savedAddr.area || '') + '" placeholder="Street, Colony, Locality"></label>' +
                '<label>Landmark (Optional)<input type="text" name="landmark" value="' + (savedAddr.landmark || '') + '" placeholder="Near Temple / School / Chowk"></label>' +
                '<label>Alternate Phone (Optional)<input type="tel" name="altPhone" value="' + (savedAddr.altPhone || '') + '" placeholder="Optional backup number"></label>' +
                '<label>Town / City *<input type="text" name="city" required value="' + (savedAddr.city || '') + '" placeholder="e.g. Patna"></label>' +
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
              '<div class="ttc-co__cardhead"><span class="ttc-co__stepnum">2</span><h2>Delivery Speed &amp; Gifting</h2></div>' +
              '<div class="ttc-co__radiolist">' +
                '<label class="ttc-co__radio"><input type="radio" name="deliverySpeed" value="standard"' + (deliverySpeed === 'standard' ? ' checked' : '') + '><div><strong>Standard Free Delivery</strong><span>Dispatched fresh in 24 hrs · Arrives in 3–5 days</span></div><b>FREE</b></label>' +
                '<label class="ttc-co__radio"><input type="radio" name="deliverySpeed" value="express"' + (deliverySpeed === 'express' ? ' checked' : '') + '><div><strong>Express Air Dispatch</strong><span>Priority Mithila dispatch · Arrives in 1–2 days</span></div><b>&#8377;49</b></label>' +
              '</div>' +
              '<label class="ttc-co__gift"><input type="checkbox" data-gift-toggle' + (giftWrap ? ' checked' : '') + '> Add a free festive gift message card inside the box</label>' +
              '<input type="text" class="ttc-co__giftnote" data-gift-note placeholder="Write your personal gift message here..." value="' + giftNote + '"' + (giftWrap ? '' : ' hidden') + '>' +
            '</section>' +

            '<section class="ttc-co__card">' +
              '<div class="ttc-co__cardhead"><span class="ttc-co__stepnum">3</span><h2>Payment Method</h2></div>' +
              '<div class="ttc-co__radiolist">' +
                '<label class="ttc-co__radio"><input type="radio" name="payMethod" value="UPI"' + (payMethod === 'UPI' ? ' checked' : '') + '><div><strong>UPI (Google Pay / PhonePe / Paytm)</strong><span>Instant confirmation · Zero extra fee</span></div><b>FAST</b></label>' +
                '<label class="ttc-co__radio"><input type="radio" name="payMethod" value="Card"' + (payMethod === 'Card' ? ' checked' : '') + '><div><strong>Credit / Debit / ATM Card</strong><span>Visa, Mastercard, RuPay supported</span></div><b>SECURE</b></label>' +
                '<label class="ttc-co__radio"><input type="radio" name="payMethod" value="NetBanking"' + (payMethod === 'NetBanking' ? ' checked' : '') + '><div><strong>Net Banking</strong><span>SBI, HDFC, ICICI, Axis &amp; all major banks</span></div><b>BANK</b></label>' +
                '<label class="ttc-co__radio"><input type="radio" name="payMethod" value="COD"' + (payMethod === 'COD' ? ' checked' : '') + '><div><strong>Cash on Delivery (COD)</strong><span>Pay via Cash or UPI QR at your doorstep</span></div><b>COD</b></label>' +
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
              '<div class="ttc-co__coupon">' +
                '<input type="text" data-coupon-input placeholder="Promo code (try GULGUL10)" value="' + couponCode + '">' +
                '<button type="button" data-coupon-apply>APPLY</button>' +
              '</div>' +
              '<div class="ttc-co__breakdown">' +
                '<div><span>Price (' + t.totalQty + ' items)</span><span>&#8377;' + t.mrpTotal + '</span></div>' +
                '<div><span>Product Discount</span><span class="is-green">&minus;&#8377;' + Math.max(0, t.mrpTotal - t.subtotal) + '</span></div>' +
                (t.cDisc > 0 ? '<div><span>Coupon (' + couponCode + ')</span><span class="is-green">&minus;&#8377;' + t.cDisc + '</span></div>' : '') +
                '<div><span>Delivery Charges</span><span class="' + (t.shipFee === 0 ? 'is-green' : '') + '">' + (t.shipFee === 0 ? 'FREE' : '&#8377;' + t.shipFee) + '</span></div>' +
                '<div class="ttc-co__total"><strong>Total Amount</strong><strong>&#8377;' + t.grand + '</strong></div>' +
              '</div>' +
              '<div class="ttc-co__savings">You will save &#8377;' + t.savings + ' on this order!</div>' +
              '<button type="submit" class="ttc-msp__btn ttc-co__place">PLACE ORDER &mdash; &#8377;' + t.grand + '</button>' +
              '<p class="ttc-co__safe">&#128737; Safe &amp; Secure Payments · 100% Authentic Homemade Mithila Products</p>' +
            '</div>' +
          '</aside>' +
        '</form>';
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
      if (e.target.closest('[data-coupon-apply]')) {
        var inp = root.querySelector('[data-coupon-input]');
        couponCode = inp ? inp.value.trim().toUpperCase() : '';
        render();
        return;
      }
    });

    root.addEventListener('change', function (e) {
      if (e.target.name === 'deliverySpeed') {
        deliverySpeed = e.target.value;
        render();
      } else if (e.target.name === 'payMethod') {
        payMethod = e.target.value;
      } else if (e.target.hasAttribute('data-gift-toggle')) {
        giftWrap = e.target.checked;
        var noteEl = root.querySelector('[data-gift-note]');
        if (noteEl) noteEl.hidden = !giftWrap;
      }
    });

    root.addEventListener('input', function (e) {
      if (e.target.hasAttribute('data-gift-note')) giftNote = e.target.value;
    });

    root.addEventListener('submit', function (e) {
      var form = e.target.closest('[data-co-fullform]');
      if (!form) return;
      e.preventDefault();
      var fd = new FormData(form);
      var addr = {
        name: String(fd.get('name') || ''),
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
      save(ADDR_KEY, addr);
      if (!isBuyNow) save(CART_KEY, []);

      var t = calcTotals();
      var oid = 'GUL-' + Math.floor(100000 + Math.random() * 900000);
      var itemLines = items.map(function (it) { return it.name + ' x' + (it.qty || 1); }).join(', ');
      var orders = load('gulgul_orders_v1', []);
      var activeUser = load('gulgul_user_v1', null);
      orders.unshift({
        id: oid,
        customer: addr.name || (activeUser && activeUser.name) || 'Customer',
        phone: addr.phone || (activeUser && activeUser.phone) || '',
        email: addr.email || (activeUser && activeUser.email) || '',
        address: [addr.house, addr.area, addr.city, addr.state].filter(Boolean).join(', ') + (addr.pincode ? ' - ' + addr.pincode : ''),
        date: new Date().toLocaleDateString('en-IN'),
        items: itemLines,
        total: t.grand,
        payment: payMethod,
        status: 'Confirmed'
      });
      save('gulgul_orders_v1', orders.slice(0, 20));

      root.innerHTML =
        '<div class="ttc-co__success">' +
          '<span class="ttc-co__success-ico">&#10003;</span>' +
          '<h1>Order Placed Successfully!</h1>' +
          '<p class="ttc-co__oid">Order ID: <strong>' + oid + '</strong> &middot; Payment: <strong>' + payMethod + '</strong> &middot; Total: <strong>&#8377;' + t.grand + '</strong></p>' +
          '<div class="ttc-co__success-box">' +
            '<div><h4>Delivering To (' + addr.addrType + ')</h4><p>' + addr.name + ', ' + addr.house + ', ' + addr.area + (addr.landmark ? ', ' + addr.landmark : '') + ', ' + addr.city + ', ' + addr.state + ' - ' + addr.pincode + '<br>Phone: ' + addr.phone + '</p></div>' +
            '<div><h4>Items Ordered</h4><p>' + itemLines + '<br><em>Estimated Delivery: ' + (deliverySpeed === 'express' ? '1–2 Days (Express)' : '3–5 Days (Free Standard)') + '</em></p></div>' +
          '</div>' +
          '<div class="ttc-co__success-btns">' +
            '<a class="ttc-msp__btn" style="text-decoration:none;display:inline-flex;align-items:center;justify-content:center;padding:0 24px;" target="_blank" href="https://wa.me/916202329580?text=' + encodeURIComponent('New Order ' + oid + ' (' + payMethod + ' - Rs.' + t.grand + ')\nItems: ' + itemLines + '\nDeliver to: ' + addr.name + ', ' + addr.house + ', ' + addr.area + ', ' + addr.city + ' - ' + addr.pincode + ' (' + addr.phone + ')') + '">Confirm on WhatsApp &rarr;</a>' +
            '<a class="ttc-co__backbtn" href="index.html">Continue Shopping</a>' +
          '</div>' +
        '</div>';
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
