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
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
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

  function init() {
    var root = document.querySelector('[data-account-root]');
    if (!root) return;

    var tab = 'login';
    var dashTab = 'overview';
    var errMsg = '';
    var okMsg = '';

    function render() {
      var user = load(USER_KEY, null);
      var cart = load(CART_KEY, []);
      var wish = load(WISH_KEY, []);
      var orders = load(ORDERS_KEY, []);
      var addr = load(ADDR_KEY, {});

      if (!user) {
        var isReg = tab === 'register';
        root.innerHTML =
          '<div class="ttc-acc__authwrap">' +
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
                    '<label>Full Name<input type="text" name="name" required placeholder="e.g. Manish Kumar"></label>' +
                    '<div class="ttc-auth__row2">' +
                      '<label>Mobile Number<input type="tel" name="phone" required placeholder="+91 98765 43210"></label>' +
                      '<label>Email Address<input type="email" name="email" required placeholder="you@example.com"></label>' +
                    '</div>' +
                    '<label>Password<div class="ttc-auth__pw"><input type="password" name="password" required minlength="4" placeholder="Create password"><button type="button" data-acc-pw aria-label="Show password"><i class="ri-eye-line" aria-hidden="true"></i></button></div></label>' +
                    '<label>Confirm Password<div class="ttc-auth__pw"><input type="password" name="confirm" required minlength="4" placeholder="Re-enter password"><button type="button" data-acc-pw aria-label="Show password"><i class="ri-eye-line" aria-hidden="true"></i></button></div></label>' +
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
          '</div>';
        syncBadges();
        return;
      }

      var initials = String(user.name || 'G').trim().split(/\s+/).map(function (w) { return w[0] || ''; }).join('').slice(0, 2).toUpperCase() || 'G';
      var cartQty = cart.reduce(function (s, it) { return s + (it.qty || 1); }, 0);
      var cartSum = cart.reduce(function (s, it) { return s + (it.price || 0) * (it.qty || 1); }, 0);
      var totalSpent = orders.reduce(function (s, o) { return s + Number(o.total || 0); }, 0);
      var hasAddr = !!(addr.house || addr.city || addr.pincode);
      var fullAddrText = hasAddr
        ? [addr.house, addr.area, addr.city, addr.state].filter(Boolean).join(', ') + (addr.pincode ? ' - ' + addr.pincode : '')
        : 'No delivery address saved yet.';

      var bodyHtml = '';
      if (dashTab === 'overview') {
        bodyHtml =
          '<div class="ttc-ud-sec">' +
            '<div class="ttc-ud-sechead"><h3>Account Overview</h3><button type="button" class="ttc-ud-link" data-dash-tab="profile"><i class="ri-pencil-line"></i> Edit Details</button></div>' +
            '<div class="ttc-ud-infogrid">' +
              '<div class="ttc-ud-infobox"><span><i class="ri-user-3-line"></i> Member Name</span><strong>' + user.name + '</strong><small>Verified Gulgul Customer</small></div>' +
              '<div class="ttc-ud-infobox"><span><i class="ri-mail-line"></i> Email Address</span><strong>' + (user.email || addr.email || 'Not added') + '</strong><small>Order updates &amp; receipts</small></div>' +
              '<div class="ttc-ud-infobox"><span><i class="ri-phone-line"></i> Mobile Number</span><strong>' + (user.phone || addr.phone || 'Not added') + '</strong><small>Delivery coordination</small></div>' +
              '<div class="ttc-ud-infobox"><span><i class="ri-map-pin-line"></i> Saved Address</span><strong>' + (addr.city || 'Setup Required') + '</strong><small>' + fullAddrText + '</small></div>' +
            '</div>' +
          '</div>' +
          '<div class="ttc-ud-sec">' +
            '<div class="ttc-ud-sechead"><h3>Recent Orders (' + orders.length + ')</h3>' + (orders.length ? '<button type="button" class="ttc-ud-link" data-dash-tab="orders">View All &rarr;</button>' : '') + '</div>' +
            (!orders.length
              ? '<div class="ttc-acc__empty"><i class="ri-shopping-bag-3-line ttc-ud-emptyic"></i><h4>No orders placed yet</h4><p>Order your first fresh homemade batch from Mithila kitchen!</p><a href="shop.html" class="ttc-msp__btn" style="display:inline-flex;align-items:center;padding:0 22px;text-decoration:none">Explore Fresh Store &rarr;</a></div>'
              : '<div class="ttc-acc__orders">' + orders.slice(0, 3).map(orderRowHtml).join('') + '</div>') +
          '</div>';
      } else if (dashTab === 'orders') {
        bodyHtml =
          '<div class="ttc-ud-sec">' +
            '<div class="ttc-ud-sechead"><h3>My Orders History (' + orders.length + ')</h3><a href="shop.html" class="ttc-ud-link">Order More &rarr;</a></div>' +
            (!orders.length
              ? '<div class="ttc-acc__empty"><i class="ri-shopping-bag-3-line ttc-ud-emptyic"></i><h4>No orders yet</h4><p>Your placed orders and live delivery status will appear here.</p><a href="shop.html" class="ttc-msp__btn" style="display:inline-flex;align-items:center;padding:0 22px;text-decoration:none">Browse Shop &rarr;</a></div>'
              : '<div class="ttc-acc__orders">' + orders.map(orderRowHtml).join('') + '</div>') +
          '</div>';
      } else if (dashTab === 'profile') {
        bodyHtml =
          '<div class="ttc-ud-sec">' +
            '<div class="ttc-ud-sechead"><h3>Edit Profile &amp; Saved Delivery Address</h3></div>' +
            (okMsg ? '<div class="ttc-acc__ok"><i class="ri-checkbox-circle-line"></i> ' + okMsg + '</div>' : '') +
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
            '<div class="ttc-ud-sechead"><h3>My Saved Wishlist (' + wish.length + ')</h3><a href="shop.html" class="ttc-ud-link">Add More &rarr;</a></div>' +
            (!wish.length
              ? '<div class="ttc-acc__empty"><i class="ri-heart-line ttc-ud-emptyic"></i><h4>Your wishlist is empty</h4><p>Tap the heart icon on any thekua pack to save it here.</p><a href="shop.html" class="ttc-msp__btn" style="display:inline-flex;align-items:center;padding:0 22px;text-decoration:none">Explore Products &rarr;</a></div>'
              : '<div class="ttc-acc__wishgrid">' + wish.map(function (w, idx) {
                  return '<div class="ttc-acc__wishitem">' +
                    '<img src="' + w.img + '" alt="">' +
                    '<div class="ttc-acc__wishmeta"><strong>' + w.name + '</strong><span>&#8377;' + w.price + '</span>' +
                      '<div class="ttc-acc__wishbtns"><button type="button" data-acc-wadd="' + idx + '"><i class="ri-shopping-cart-line"></i> Move to Cart</button><button type="button" class="is-rm" data-acc-wrm="' + idx + '"><i class="ri-delete-bin-line"></i> Remove</button></div>' +
                    '</div>' +
                  '</div>';
                }).join('') + '</div>') +
          '</div>';
      } else if (dashTab === 'cart') {
        bodyHtml =
          '<div class="ttc-ud-sec">' +
            '<div class="ttc-ud-sechead"><h3>My Shopping Cart (' + cartQty + ' items)</h3>' + (cart.length ? '<a href="checkout.html" class="ttc-ud-link">Proceed to Checkout &rarr;</a>' : '') + '</div>' +
            (!cart.length
              ? '<div class="ttc-acc__empty"><i class="ri-shopping-cart-2-line ttc-ud-emptyic"></i><h4>Your cart is empty</h4><p>Add fresh homemade thekua jars or combo packs to checkout.</p><a href="shop.html" class="ttc-msp__btn" style="display:inline-flex;align-items:center;padding:0 22px;text-decoration:none">Shop Fresh Jars &rarr;</a></div>'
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
        '<div class="ttc-acc__dash">' +
          '<section class="ttc-ud-banner">' +
            '<div class="ttc-ud-user">' +
              '<div class="ttc-ud-avatar">' + initials + '<span></span></div>' +
              '<div>' +
                '<span class="ttc-acc__badge" style="margin-bottom:6px"><i class="ri-shield-check-line"></i> Verified Member</span>' +
                '<h1>Namaste, ' + user.name + '!</h1>' +
                '<p>' + (user.email || user.contact || '') + (user.phone ? ' &bull; ' + user.phone : '') + '</p>' +
              '</div>' +
            '</div>' +
            '<div class="ttc-ud-banner-actions">' +
              '<a href="shop.html" class="ttc-ud-shopbtn"><i class="ri-store-2-line"></i> Shop Fresh</a>' +
              '<button type="button" class="ttc-ud-logout" data-acc-logout><i class="ri-logout-box-r-line"></i> Sign Out</button>' +
            '</div>' +
          '</section>' +
          '<div class="ttc-acc__kpis">' +
            '<button type="button" class="ttc-acc__kpi' + (dashTab === 'overview' ? ' is-active' : '') + '" data-dash-tab="overview"><strong><i class="ri-dashboard-line"></i> Overview</strong><span>Account Summary</span></button>' +
            '<button type="button" class="ttc-acc__kpi' + (dashTab === 'orders' ? ' is-active' : '') + '" data-dash-tab="orders"><strong>' + orders.length + ' (' + moneyStr(totalSpent) + ')</strong><span>My Orders</span></button>' +
            '<button type="button" class="ttc-acc__kpi' + (dashTab === 'wishlist' ? ' is-active' : '') + '" data-dash-tab="wishlist"><strong>' + wish.length + ' Saved</strong><span>My Wishlist</span></button>' +
            '<button type="button" class="ttc-acc__kpi' + (dashTab === 'cart' ? ' is-active' : '') + '" data-dash-tab="cart"><strong>' + cartQty + ' (' + moneyStr(cartSum) + ')</strong><span>My Cart</span></button>' +
          '</div>' +
          '<div class="ttc-ud-layout">' +
            '<aside class="ttc-ud-side">' +
              '<nav class="ttc-ud-nav" aria-label="Customer Dashboard">' +
                '<button type="button" class="' + (dashTab === 'overview' ? 'is-active' : '') + '" data-dash-tab="overview"><i class="ri-dashboard-line"></i> Account Overview</button>' +
                '<button type="button" class="' + (dashTab === 'orders' ? 'is-active' : '') + '" data-dash-tab="orders"><i class="ri-shopping-bag-3-line"></i> My Orders <em>' + orders.length + '</em></button>' +
                '<button type="button" class="' + (dashTab === 'profile' ? 'is-active' : '') + '" data-dash-tab="profile"><i class="ri-user-settings-line"></i> Profile &amp; Address</button>' +
                '<button type="button" class="' + (dashTab === 'wishlist' ? 'is-active' : '') + '" data-dash-tab="wishlist"><i class="ri-heart-line"></i> My Wishlist <em>' + wish.length + '</em></button>' +
                '<button type="button" class="' + (dashTab === 'cart' ? 'is-active' : '') + '" data-dash-tab="cart"><i class="ri-shopping-cart-2-line"></i> My Cart <em>' + cartQty + '</em></button>' +
              '</nav>' +
              '<div class="ttc-ud-addr">' +
                '<span><i class="ri-map-pin-2-line"></i> Default Delivery Address</span>' +
                '<p>' + fullAddrText + '</p>' +
                '<button type="button" data-dash-tab="profile">' + (hasAddr ? 'Update Address' : '+ Add Address') + '</button>' +
              '</div>' +
            '</aside>' +
            '<div class="ttc-acc__panel">' + bodyHtml + '</div>' +
          '</div>' +
        '</div>';
      syncBadges();
    }

    function moneyStr(n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); }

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

    root.addEventListener('submit', function (e) {
      var authForm = e.target.closest('[data-acc-form]');
      if (authForm) {
        e.preventDefault();
        var fd = new FormData(authForm);
        var mode = authForm.getAttribute('data-acc-form');
        var users = load(USERS_KEY, []);

        if (mode === 'register') {
          var name = String(fd.get('name') || '').trim();
          var phone = String(fd.get('phone') || '').trim();
          var email = String(fd.get('email') || '').trim().toLowerCase();
          var pw = String(fd.get('password') || '');
          var cf = String(fd.get('confirm') || '');
          if (pw !== cf) { errMsg = 'Passwords do not match.'; render(); return; }
          if (users.some(function (u) { return (email && u.email === email) || (phone && u.phone === phone); })) {
            errMsg = 'Account already exists with this email or mobile. Please Sign In.';
            render();
            return;
          }
          var nu = { name: name, phone: phone, email: email, contact: email || phone, password: pw, lastLogin: new Date().toLocaleString('en-IN') };
          users.push(nu);
          save(USERS_KEY, users);
          save(USER_KEY, { name: nu.name, phone: nu.phone, email: nu.email, contact: nu.contact, lastLogin: nu.lastLogin });
          errMsg = '';
          render();
          return;
        }

        var contact = String(fd.get('contact') || '').trim().toLowerCase();
        var lpw = String(fd.get('password') || '');
        var match = users.find(function (u) {
          return (u.email && u.email.toLowerCase() === contact) || (u.phone && u.phone.toLowerCase() === contact);
        });
        if (!match) { errMsg = 'Account not found. Please Register first.'; render(); return; }
        if (match.password !== lpw) { errMsg = 'Incorrect password. Please try again.'; render(); return; }
        match.lastLogin = new Date().toLocaleString('en-IN');
        save(USERS_KEY, users);
        save(USER_KEY, { name: match.name, phone: match.phone, email: match.email, contact: match.contact, lastLogin: match.lastLogin });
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
        save(USER_KEY, u);
        var a = load(ADDR_KEY, {});
        a.name = u.name;
        a.phone = u.phone;
        a.email = u.email;
        a.pincode = String(pfd.get('pincode') || '').trim();
        a.house = String(pfd.get('house') || '').trim();
        a.area = String(pfd.get('area') || '').trim();
        a.city = String(pfd.get('city') || '').trim();
        a.state = String(pfd.get('state') || '').trim();
        save(ADDR_KEY, a);
        var allU = load(USERS_KEY, []);
        allU = allU.map(function (item) {
          if ((u.email && item.email === u.email) || (u.phone && item.phone === u.phone)) {
            return Object.assign(item, { name: u.name, phone: u.phone, email: u.email, address: [a.house, a.area, a.city, a.state, a.pincode].filter(Boolean).join(', ') });
          }
          return item;
        });
        save(USERS_KEY, allU);
        okMsg = 'Profile & delivery address saved cleanly!';
        render();
      }
    });

    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
