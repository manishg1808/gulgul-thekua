/* Dedicated Sign In / Register & Rich Logged-In User Account Dashboard */
(function () {
  'use strict';

  var USER_KEY = 'gulgul_user_v1';
  var USERS_KEY = 'gulgul_users_v1';
  var CART_KEY = 'gulgul_cart_v1';
  var WISH_KEY = 'gulgul_wish_v1';
  var ADDR_KEY = 'gulgul_addr_v1';
  var ORDERS_KEY = 'gulgul_orders_v1';

  function load(k, fallback) {
    try {
      var r = localStorage.getItem(k);
      return r ? JSON.parse(r) : fallback;
    } catch (_) { return fallback; }
  }
  function save(k, v) {
    try { saveStoreList(k,v); } catch (_) {}
  }
  async function accountAuth(payload) {
    var response = await storeFetch('api/auth.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    var result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Sign in failed');
    return result;
  }

  function syncBadges() {
    var cart = load(CART_KEY, []);
    var wish = load(WISH_KEY, []);
    var user = load(USER_KEY, null);
    var cq = cart.reduce(function (s, it) { return s + (it.qty || 1); }, 0);
    document.querySelectorAll('.custom-cart-count').forEach(function (el) {
      el.textContent = String(cq);
      el.setAttribute('data-zero', cq === 0 ? 'true' : 'false');
    });
    document.querySelectorAll('[data-wish-count]').forEach(function (el) {
      el.textContent = String(wish.length);
      el.setAttribute('data-zero', wish.length === 0 ? 'true' : 'false');
    });
    if (window.ttcSyncHeaderUser) window.ttcSyncHeaderUser(user);
  }

  async function init() {
    var root = document.querySelector('[data-account-root]');
    if (!root) return;

    const session=await window.storeReady;
    if(!session)return;
    let orders=[],address={};
    if(session.user){
      const [rows,profile]=await Promise.all(['orders','account'].map(k=>storeFetch('api/'+k+'.php').then(r=>r.json())));
      orders=rows.map(o=>({...o,dbId:o.id,id:o.order_code,total:Number(o.grand_total),date:o.created_at,payment:o.payment_method,customer:o.customer_name.replace(/[<>&"]/g,''),phone:o.customer_phone,email:o.customer_email,address:o.shipping_address}));
      address=profile.addresses[0]||{};
    }
    var tab = 'login';
    var dashTab = 'overview';
    var errMsg = '';
    var okMsg = '';

    function render() {
      var user = load(USER_KEY, null);
      var cart = load(CART_KEY, []);
      var wish = load(WISH_KEY, []);
      var addr = address;

      if (!user) {
        var isReg = tab === 'register';
        root.innerHTML =
          cleanMarkup('<div class="ttc-acc__authwrap">' +
            '<div class="ttc-acc__brand">' +
              '<span class="ttc-acc__badge">Gulgul Thekua Family</span>' +
              '<h1>Pure Mithila Taste,<br><em>Delivered Fresh.</em></h1>' +
              '<p>Create your account or sign in to view your dashboard, track fresh batches, and manage your saved delivery address &amp; wishlist.</p>' +
              '<ul class="ttc-acc__perks">' +
                '<li><span>&#10003;</span> Track your fresh batch orders live</li>' +
                '<li><span>&#10003;</span> Save delivery address for 1-click checkout</li>' +
                '<li><span>&#10003;</span> Sync your Wishlist &amp; Cart across all pages</li>' +
              '</ul>' +
            '</div>' +
            '<div class="ttc-acc__card">' +
              '<div class="ttc-auth__tabs" role="tablist">' +
                '<button type="button" class="ttc-auth__tab' + (!isReg ? ' is-active' : '') + '" data-acc-tab="login">Sign In</button>' +
                '<button type="button" class="ttc-auth__tab' + (isReg ? ' is-active' : '') + '" data-acc-tab="register">Register</button>' +
              '</div>' +
              '<h2 class="ttc-acc__cardtitle">' + (isReg ? 'Create Account' : 'Sign In to Your Account') + '</h2>' +
              (errMsg ? '<div class="ttc-auth__err" role="alert">' + errMsg + '</div>' : '') +
              (isReg
                ? '<form class="ttc-auth__form" data-acc-form="register">' +
                    '<label>Full Name<input type="text" name="full_name" autocomplete="name" required placeholder="e.g. Manish Kumar"></label>' +
                    '<div class="ttc-auth__row2">' +
                      '<label>Mobile Number<input type="tel" name="phone" required placeholder="+91 98765 43210"></label>' +
                      '<label>Email Address<input type="email" name="email" required placeholder="you@example.com"></label>' +
                    '</div>' +
                    '<label>Password<div class="ttc-auth__pw"><input type="password" name="password" required minlength="10" placeholder="At least 10 characters"><button type="button" data-acc-pw aria-label="Show password"><i class="ri-eye-line" aria-hidden="true"></i></button></div></label>' +
                    '<label>Confirm Password<div class="ttc-auth__pw"><input type="password" name="confirm" required minlength="10" placeholder="Re-enter password"><button type="button" data-acc-pw aria-label="Show password"><i class="ri-eye-line" aria-hidden="true"></i></button></div></label>' +
                    '<button type="submit" class="ttc-msp__btn">REGISTER &amp; CONTINUE &rarr;</button>' +
                  '</form>' +
                  '<p class="ttc-auth__switch">Already registered? <button type="button" data-acc-tab="login">Sign In</button></p>'
                : '<form class="ttc-auth__form" data-acc-form="login">' +
                    '<label>Email or Mobile Number<input type="text" name="contact" required placeholder="you@example.com or +91 98765 43210"></label>' +
                    '<label>Password<div class="ttc-auth__pw"><input type="password" name="password" required placeholder="Enter password"><button type="button" data-acc-pw aria-label="Show password"><i class="ri-eye-line" aria-hidden="true"></i></button></div></label>' +
                    '<button type="submit" class="ttc-msp__btn">SIGN IN &rarr;</button>' +
                  '</form>' +
                  '<p class="ttc-auth__switch">New here? <button type="button" data-acc-tab="register">Create an Account</button></p>'
              ) +
            '</div>' +
          '</div>');
        syncBadges();
        return;
      }

      var cartQty = cart.reduce(function (s, it) { return s + (it.qty || 1); }, 0);
      var cartSum = cart.reduce(function (s, it) { return s + (it.price || 0) * (it.qty || 1); }, 0);
      var hasAddr = !!(addr.house || addr.city || addr.pincode);
      var fullAddrText = hasAddr
        ? [addr.house, addr.area, addr.city, addr.state].filter(Boolean).join(', ') + (addr.pincode ? ' - ' + addr.pincode : '')
        : 'No delivery address saved yet.';

      var bodyHtml = '';
      if (dashTab === 'overview') {
        bodyHtml =
          '<div class="ttc-ud-sec">' +
            '<div class="ttc-ud-sechead"><h3>Contact details</h3><button type="button" class="ttc-ud-link" data-dash-tab="profile">Edit details</button></div>' +
            '<dl class="account-details">' +
              '<dt>Email</dt><dd>' + (user.email || 'Not added') + '</dd>' +
              '<dt>Mobile</dt><dd>' + (user.phone || 'Not added') + '</dd>' +
              '<dt>Delivery address</dt><dd>' + fullAddrText + '</dd>' +
            '</dl>' +
          '</div>' +
          '<div class="ttc-ud-sec">' +
            '<div class="ttc-ud-sechead"><h3>Recent Orders (' + orders.length + ')</h3>' + (orders.length ? '<button type="button" class="ttc-ud-link" data-dash-tab="orders">View All &rarr;</button>' : '') + '</div>' +
            (!orders.length
              ? '<div class="ttc-acc__empty"><h4>No orders placed yet</h4><a class="ttc-ud-link" href="shop.html">Browse shop</a></div>'
              : '<div class="ttc-acc__orders">' + orders.slice(0, 3).map(orderRowHtml).join('') + '</div>') +
          '</div>';
      } else if (dashTab === 'orders') {
        bodyHtml =
          '<div class="ttc-ud-sec">' +
            '<div class="ttc-ud-sechead"><h3>Orders (' + orders.length + ')</h3><a href="shop.html" class="ttc-ud-link">Order More &rarr;</a></div>' +
            (!orders.length
              ? '<div class="ttc-acc__empty"><h4>No orders yet</h4><a class="ttc-ud-link" href="shop.html">Browse shop</a></div>'
              : '<div class="ttc-acc__orders">' + orders.map(orderRowHtml).join('') + '</div>') +
          '</div>';
      } else if (dashTab === 'profile') {
        bodyHtml =
          '<div class="ttc-ud-sec">' +
            '<div class="ttc-ud-sechead"><h3>Profile &amp; address</h3></div>' +
            (okMsg ? '<div class="ttc-acc__ok">' + okMsg + '</div>' : '') +
            '<form class="ttc-acc__profileform" data-acc-profile>' +
              '<div class="ttc-acc__grid2">' +
                '<label>Full Name *<input type="text" name="name" required value="' + (user.name || '') + '"></label>' +
                '<label>Mobile Number<input type="tel" name="phone" value="' + (user.phone || addr.phone || '') + '" placeholder="+91 98765 43210"></label>' +
                '<label>Email Address<input type="email" name="email" value="' + (user.email || addr.email || '') + '" placeholder="you@example.com"></label>' +
                '<label>Pincode<input type="text" name="pincode" maxlength="6" value="' + (addr.pincode || '') + '" placeholder="e.g. 800001"></label>' +
                '<label class="is-full">House / Flat No., Building &amp; Street<input type="text" name="house" value="' + (addr.house || '') + '" placeholder="House No., Street, Colony"></label>' +
                '<label>Area / Locality<input type="text" name="area" value="' + (addr.area || '') + '" placeholder="e.g. Kankarbagh"></label>' +
                '<label>City<input type="text" name="city" value="' + (addr.city || '') + '" placeholder="e.g. Patna"></label>' +
                '<label>State<input type="text" name="state" value="' + (addr.state || 'Bihar') + '" placeholder="e.g. Bihar"></label>' +
              '</div>' +
              '<button type="submit" class="ttc-msp__btn" style="max-width:250px">SAVE PROFILE &amp; ADDRESS</button>' +
            '</form>' +
          '</div>';
      } else if (dashTab === 'wishlist') {
        bodyHtml =
          '<div class="ttc-ud-sec">' +
            '<div class="ttc-ud-sechead"><h3>Wishlist (' + wish.length + ')</h3><a href="shop.html" class="ttc-ud-link">Add More &rarr;</a></div>' +
            (!wish.length
              ? '<div class="ttc-acc__empty"><h4>Your wishlist is empty</h4><a class="ttc-ud-link" href="shop.html">Browse shop</a></div>'
              : '<div class="ttc-acc__wishgrid">' + wish.map(function (w, idx) {
                  return '<div class="ttc-acc__wishitem">' +
                    '<img src="' + w.img + '" alt="">' +
                    '<div class="ttc-acc__wishmeta"><strong>' + w.name + '</strong><span>&#8377;' + w.price + '</span>' +
                      '<div class="ttc-acc__wishbtns"><button type="button" data-acc-wadd="' + idx + '">Move to Cart</button><button type="button" class="is-rm" data-acc-wrm="' + idx + '">Remove</button></div>' +
                    '</div>' +
                  '</div>';
                }).join('') + '</div>') +
          '</div>';
      } else if (dashTab === 'cart') {
        bodyHtml =
          '<div class="ttc-ud-sec">' +
            '<div class="ttc-ud-sechead"><h3>Cart (' + cartQty + ')</h3></div>' +
            (!cart.length
              ? '<div class="ttc-acc__empty"><h4>Your cart is empty</h4><a class="ttc-ud-link" href="shop.html">Browse shop</a></div>'
              : '<div class="ttc-acc__wishgrid">' + cart.map(function (c, idx) {
                  return '<div class="ttc-acc__wishitem">' +
                    '<img src="' + c.img + '" alt="">' +
                    '<div class="ttc-acc__wishmeta"><strong>' + c.name + '</strong><span>&#8377;' + c.price + ' &times; ' + c.qty + ' = &#8377;' + (c.price * c.qty) + '</span>' +
                      '<div class="ttc-acc__wishbtns"><button type="button" data-acc-cdec="' + idx + '">-</button><b>' + c.qty + '</b><button type="button" data-acc-cinc="' + idx + '">+</button><button type="button" class="is-rm" data-acc-crm="' + idx + '">Remove</button></div>' +
                    '</div>' +
                  '</div>';
                }).join('') + '</div>' +
                '<div class="ttc-ud-cartfoot"><span>Subtotal: <strong>&#8377;' + cartSum.toLocaleString('en-IN') + '</strong></span><a href="checkout.html" class="ttc-msp__btn" style="padding:0 24px;display:inline-flex;align-items:center;text-decoration:none">PROCEED TO CHECKOUT &rarr;</a></div>') +
          '</div>';
      }

      root.innerHTML =
        cleanMarkup('<div class="ttc-acc__dash">' +
          '<div class="account-heading"><h1>' + user.name + '</h1><button type="button" class="ttc-ud-link" data-acc-logout>Sign out</button></div>' +
          '<nav class="account-tabs" aria-label="My account">' +
            Object.entries({overview:'Overview',orders:'Orders',profile:'Profile &amp; address',wishlist:'Wishlist',cart:'Cart'}).map(function(entry){
              return '<button type="button" data-dash-tab="' + entry[0] + '"' + (dashTab === entry[0] ? ' aria-current="page"' : '') + '>' + entry[1] + '</button>';
            }).join('') +
          '</nav>' +
          '<div>' +
            '<div class="ttc-acc__panel">' + bodyHtml + '</div>' +
          '</div>' +
        '</div>');
      syncBadges();
    }


    function orderRowHtml(o) {
      var stCls = String(o.status || 'Confirmed').toLowerCase().replace(/\s+/g, '-');
      return '<div class="ttc-acc__order">' +
        '<div><strong>' + o.id + '</strong><span>' + o.date + ' &bull; ' + (o.payment || 'Online') + '</span><p>' + o.items + '</p></div>' +
        '<div class="ttc-acc__order-r"><span class="ttc-acc__status is-' + stCls + '">' + (o.status || 'Confirmed') + '</span><strong>&#8377;' + Number(o.total || 0).toLocaleString('en-IN') + '</strong></div>' +
      '</div>';
    }

    root.addEventListener('click', function (e) {
      var t = e.target.closest('[data-acc-tab]');
      if (t) { tab = t.getAttribute('data-acc-tab'); errMsg = ''; render(); return; }

      var dt = e.target.closest('[data-dash-tab]');
      if (dt) { dashTab = dt.getAttribute('data-dash-tab'); okMsg = ''; render(); return; }

      var pw = e.target.closest('[data-acc-pw]');
      if (pw) {
        var inp = pw.parentElement && pw.parentElement.querySelector('input');
        var ic = pw.querySelector('i');
        if (inp) {
          var show = inp.type === 'password';
          inp.type = show ? 'text' : 'password';
          if (ic) ic.className = show ? 'ri-eye-off-line' : 'ri-eye-line';
        }
        return;
      }

      if (e.target.closest('[data-acc-logout]')) {
        flushStore().then(()=>accountAuth({action:'logout'})).then(()=>location.reload()).catch(()=>alert('Sign out failed'));
        save(USER_KEY, null);
        okMsg = '';
        errMsg = '';
        render();
        return;
      }

      var wAdd = e.target.closest('[data-acc-wadd]');
      if (wAdd) {
        var idx = parseInt(wAdd.getAttribute('data-acc-wadd'), 10);
        var wish = load(WISH_KEY, []);
        var cart = load(CART_KEY, []);
        if (wish[idx]) {
          var item = wish[idx];
          var ex = cart.find(function (c) { return c.id === item.id; });
          if (ex) ex.qty += 1; else cart.push({ id: item.id, name: item.name, img: item.img, price: item.price, qty: 1 });
          save(CART_KEY, cart);
          render();
        }
        return;
      }

      var wRm = e.target.closest('[data-acc-wrm]');
      if (wRm) {
        var idx2 = parseInt(wRm.getAttribute('data-acc-wrm'), 10);
        var wish2 = load(WISH_KEY, []);
        wish2.splice(idx2, 1);
        save(WISH_KEY, wish2);
        render();
        return;
      }

      var cDec = e.target.closest('[data-acc-cdec]');
      var cInc = e.target.closest('[data-acc-cinc]');
      var cRm = e.target.closest('[data-acc-crm]');
      if (cDec || cInc || cRm) {
        var cList = load(CART_KEY, []);
        if (cDec) { var i1 = parseInt(cDec.getAttribute('data-acc-cdec'), 10); if (cList[i1]) cList[i1].qty = Math.max(1, cList[i1].qty - 1); }
        if (cInc) { var i2 = parseInt(cInc.getAttribute('data-acc-cinc'), 10); if (cList[i2]) cList[i2].qty += 1; }
        if (cRm) { var i3 = parseInt(cRm.getAttribute('data-acc-crm'), 10); cList.splice(i3, 1); }
        save(CART_KEY, cList);
        render();
      }
    });

    root.addEventListener('submit', async function (e) {
      var authForm = e.target.closest('[data-acc-form]');
      if (authForm) {
        e.preventDefault();
        var fd = new FormData(authForm);
        var mode = authForm.getAttribute('data-acc-form');

        if (mode === 'register') {
          var name = String(fd.get('full_name') || '').trim();
          var phone = String(fd.get('phone') || '').trim();
          var email = String(fd.get('email') || '').trim().toLowerCase();
          var pw = String(fd.get('password') || '');
          var cf = String(fd.get('confirm') || '');
          if (pw !== cf) { errMsg = 'Passwords do not match.'; render(); return; }
          try { await accountAuth({ action: 'register', name: name, phone: phone, email: email, password: pw }); location.reload(); return; }
          catch (error) { errMsg = error.message; render(); return; }
          errMsg = '';
          render();
          return;
        }

        var contact = String(fd.get('contact') || '').trim().toLowerCase();
        var lpw = String(fd.get('password') || '');
        try { await accountAuth({ action: 'login', contact: contact, password: lpw }); location.reload(); return; }
        catch (error) { errMsg = error.message; render(); return; }
        errMsg = '';
        render();
        return;
      }

      var pForm = e.target.closest('[data-acc-profile]');
      if (pForm) {
        e.preventDefault();
        var pfd = new FormData(pForm);
        var u = load(USER_KEY, {});
        u.name = String(pfd.get('name') || u.name).trim();
        u.phone = String(pfd.get('phone') || '').trim();
        u.email = String(pfd.get('email') || '').trim();
        var a = {...address};
        a.name = u.name;
        a.phone = u.phone;
        a.email = u.email;
        a.pincode = String(pfd.get('pincode') || '').trim();
        a.house = String(pfd.get('house') || '').trim();
        a.area = String(pfd.get('area') || '').trim();
        a.city = String(pfd.get('city') || '').trim();
        a.state = String(pfd.get('state') || '').trim();
        try {
          var profileResponse = await storeFetch('api/account.php', { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: u.name, phone: u.phone, email: u.email, address: a }) });
          var profileResult = await profileResponse.json();
          if (!profileResponse.ok) throw new Error(profileResult.error || 'Save failed');
          save(USER_KEY, profileResult.user); address=a;
        } catch (error) { errMsg = error.message; render(); return; }

        okMsg = 'Profile and address saved.';
        render();
      }
    });

    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
