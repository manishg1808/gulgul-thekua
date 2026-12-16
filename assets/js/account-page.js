/* Dedicated Sign In / Register & Simple User Account Dashboard */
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
    var cq = cart.reduce(function (s, it) { return s + (it.qty || 1); }, 0);
    document.querySelectorAll('.custom-cart-count').forEach(function (el) {
      el.textContent = String(cq);
      el.setAttribute('data-zero', cq === 0 ? 'true' : 'false');
    });
    document.querySelectorAll('[data-wish-count]').forEach(function (el) {
      el.textContent = String(wish.length);
      el.setAttribute('data-zero', wish.length === 0 ? 'true' : 'false');
    });
  }

  function init() {
    var root = document.querySelector('[data-account-root]');
    if (!root) return;

    var tab = 'login';
    var dashTab = 'orders';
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
              '<p>Create your account or sign in to manage your saved address, track fresh batches, and reorder your favourite jars in one click.</p>' +
              '<ul class="ttc-acc__perks">' +
                '<li><span>&#10003;</span> Track your fresh batch orders</li>' +
                '<li><span>&#10003;</span> Save delivery address for fast checkout</li>' +
                '<li><span>&#10003;</span> Sync your Wishlist &amp; Cart across pages</li>' +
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
        return;
      }

      var initials = String(user.name || 'G').trim().split(/\s+/).map(function (w) { return w[0] || ''; }).join('').slice(0, 2).toUpperCase() || 'G';
      var cartQty = cart.reduce(function (s, it) { return s + (it.qty || 1); }, 0);

      var bodyHtml = '';
      if (dashTab === 'orders') {
        bodyHtml = !orders.length
          ? '<div class="ttc-acc__empty"><h3>No orders placed yet</h3><p>Order your first fresh batch of homemade Mithila thekua!</p><a href="shop.html" class="ttc-msp__btn" style="display:inline-flex;align-items:center;padding:0 22px;text-decoration:none">Browse Shop &rarr;</a></div>'
          : '<div class="ttc-acc__orders">' + orders.map(function (o) {
              return '<div class="ttc-acc__order">' +
                '<div><strong>' + o.id + '</strong><span>' + o.date + ' &bull; ' + o.payment + '</span><p>' + o.items + '</p></div>' +
                '<div class="ttc-acc__order-r"><span class="ttc-acc__status">' + o.status + '</span><strong>&#8377;' + o.total + '</strong></div>' +
              '</div>';
            }).join('') + '</div>';
      } else if (dashTab === 'profile') {
        bodyHtml =
          (okMsg ? '<div class="ttc-acc__ok">' + okMsg + '</div>' : '') +
          '<form class="ttc-acc__profileform" data-acc-profile>' +
            '<div class="ttc-acc__grid2">' +
              '<label>Full Name<input type="text" name="name" required value="' + (user.name || '') + '"></label>' +
              '<label>Mobile Number<input type="tel" name="phone" value="' + (user.phone || addr.phone || '') + '"></label>' +
              '<label>Email Address<input type="email" name="email" value="' + (user.email || addr.email || '') + '"></label>' +
              '<label>Pincode<input type="text" name="pincode" maxlength="6" value="' + (addr.pincode || '') + '" placeholder="e.g. 800001"></label>' +
              '<label class="is-full">Delivery Address<input type="text" name="house" value="' + (addr.house || '') + '" placeholder="House / Flat, Street / Area"></label>' +
              '<label>City<input type="text" name="city" value="' + (addr.city || '') + '" placeholder="e.g. Patna"></label>' +
              '<label>State<input type="text" name="state" value="' + (addr.state || '') + '" placeholder="e.g. Bihar"></label>' +
            '</div>' +
            '<button type="submit" class="ttc-msp__btn" style="max-width:220px">SAVE PROFILE &amp; ADDRESS</button>' +
          '</form>';
      } else if (dashTab === 'wishlist') {
        bodyHtml = !wish.length
          ? '<div class="ttc-acc__empty"><h3>Your wishlist is empty</h3><p>Tap the heart icon on any thekua pack to save it here.</p><a href="shop.html" class="ttc-msp__btn" style="display:inline-flex;align-items:center;padding:0 22px;text-decoration:none">Explore Products &rarr;</a></div>'
          : '<div class="ttc-acc__wishgrid">' + wish.map(function (w, idx) {
              return '<div class="ttc-acc__wishitem">' +
                '<img src="' + w.img + '" alt="">' +
                '<div class="ttc-acc__wishmeta"><strong>' + w.name + '</strong><span>&#8377;' + w.price + '</span>' +
                  '<div class="ttc-acc__wishbtns"><button type="button" data-acc-wadd="' + idx + '">Move to Cart</button><button type="button" class="is-rm" data-acc-wrm="' + idx + '">Remove</button></div>' +
                '</div>' +
              '</div>';
            }).join('') + '</div>';
      }

      root.innerHTML =
        '<div class="ttc-acc__dash">' +
          '<div class="ttc-acc__top">' +
            '<div class="ttc-auth__profile" style="margin:0">' +
              '<div class="ttc-auth__avatar">' + initials + '</div>' +
              '<div>' +
                '<span class="ttc-auth__tag">Verified Member</span>' +
                '<h1 class="ttc-acc__uname">Welcome, ' + user.name + '</h1>' +
                '<p class="ttc-auth__sub" style="margin:0">' + (user.email || user.contact || '') + (user.phone ? ' &bull; ' + user.phone : '') + '</p>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="ttc-auth__logout" data-acc-logout>Sign Out</button>' +
          '</div>' +
          '<div class="ttc-acc__kpis">' +
            '<button type="button" class="ttc-acc__kpi' + (dashTab === 'orders' ? ' is-active' : '') + '" data-dash-tab="orders"><strong>' + orders.length + '</strong><span>My Orders</span></button>' +
            '<button type="button" class="ttc-acc__kpi' + (dashTab === 'wishlist' ? ' is-active' : '') + '" data-dash-tab="wishlist"><strong>' + wish.length + '</strong><span>My Wishlist</span></button>' +
            '<button type="button" class="ttc-acc__kpi' + (dashTab === 'profile' ? ' is-active' : '') + '" data-dash-tab="profile"><strong>' + (addr.city ? addr.city : 'Setup') + '</strong><span>Profile &amp; Address</span></button>' +
            '<a href="checkout.html" class="ttc-acc__kpi" style="text-decoration:none"><strong>' + cartQty + '</strong><span>Cart &rarr; Checkout</span></a>' +
          '</div>' +
          '<div class="ttc-acc__panel">' + bodyHtml + '</div>' +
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
          syncBadges();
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
        syncBadges();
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
          var nu = { name: name, phone: phone, email: email, contact: email || phone, password: pw };
          users.push(nu);
          save(USERS_KEY, users);
          save(USER_KEY, { name: nu.name, phone: nu.phone, email: nu.email, contact: nu.contact });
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
        save(USER_KEY, { name: match.name, phone: match.phone, email: match.email, contact: match.contact });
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
        a.city = String(pfd.get('city') || '').trim();
        a.state = String(pfd.get('state') || '').trim();
        save(ADDR_KEY, a);
        okMsg = 'Profile & delivery address saved!';
        render();
      }
    });

    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
