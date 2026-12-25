let storeWrites=Promise.resolve();
const lists={gulgul_cart_v1:'cart',gulgul_wish_v1:'wishlist'};
window.saveStoreList=function(key,items){
  const body=JSON.stringify({items});
  localStorage.setItem(key,JSON.stringify(items));
  if(!lists[key]||!localStorage.getItem('listOwner'))return;
  storeWrites=storeWrites.then(async()=>{
    const r=await storeFetch('api/'+lists[key]+'.php',{method:'PUT',headers:{'Content-Type':'application/json'},body,keepalive:true});
    if(!r.ok)throw Error('Could not save '+lists[key]);
  }).catch(e=>{alert(e.message);location.reload()});
};
window.flushStore=()=>storeWrites;
async function syncLists(user){
  const previous=localStorage.getItem('listOwner');
  if(!user){
    if(previous)Object.keys(lists).forEach(k=>localStorage.removeItem(k));
    localStorage.removeItem('listOwner');
    return;
  }
  localStorage.setItem('listOwner',String(user.id));
  await Promise.all(Object.entries(lists).map(async ([key,path])=>{
    const r=await storeFetch('api/'+path+'.php');
    if(!r.ok)throw Error('Cannot load '+path);
    const rows=await r.json();
    rows.forEach(row=>{row.price=Number(row.price);row.mrp=Number(row.mrp)});
    const guest=previous?[]:JSON.parse(localStorage.getItem(key)||'[]');
    for(const item of guest)if(item.id&&!rows.some(x=>x.id===item.id))rows.push(item);
    if(guest.length)saveStoreList(key,rows);
    else localStorage.setItem(key,JSON.stringify(rows));
  }));
  await storeWrites;
}
/* Active Storefront UI: Cart Drawer, Wishlist Drawer, Quick View & Login/Profile Modal */
window.storeReady = (window.catalogRequest || storeFetch('api/bootstrap.php',{cache:'no-store'})).then(async response=>{
  if(!response?.ok) throw Error('Catalogue unavailable');
  const data=await response.json();
  localStorage.setItem('gulgul_user_v1',JSON.stringify(data.user));
  await syncLists(data.user);
  data.products.forEach(p=>Object.assign(p,{
    cat:p.category_name,category:p.category_name,img:p.images[0],image:p.images[0],
    short:p.short_desc,desc:p.description,shipping:p.shipping_info,metaTitle:p.meta_title,
    metaKeywords:p.meta_keywords,metaDesc:p.meta_desc,available:p.stock,sold:p.sold_count,
    pct:100*p.stock/Math.max(1,p.stock+p.sold_count),showOnHome:!!Number(p.show_on_home),
    reviews:0,variants:p.variants.length?p.variants:[{label:'Standard',price:p.price,mrp:p.mrp}]
  }));
  data.categories.forEach(c=>Object.assign(c,{image:c.image_url,desc:c.description,showOnHome:!!Number(c.show_on_home)}));
  return data;
}).catch(()=>{
  const notice=document.createElement('div');
  notice.setAttribute('role','alert');
  notice.style.cssText='position:fixed;bottom:1rem;left:50%;transform:translateX(-50%);z-index:99999;background:#432313;color:white;padding:12px 18px;border-radius:12px;width:max-content;max-width:94vw';
  notice.textContent='Could not load the store. ';
  const retry=document.createElement('button');
  retry.type='button';
  retry.textContent='Try again';
  retry.style.cssText='color:inherit;text-decoration:underline;cursor:pointer';
  retry.onclick=()=>location.reload();
  notice.append(retry);
  document.body.append(notice);
  return null;
});
(function () {
  'use strict';

  var CART_KEY = 'gulgul_cart_v1';
  var WISH_KEY = 'gulgul_wish_v1';
  var USER_KEY = 'gulgul_user_v1';
  var USERS_KEY = 'gulgul_users_v1';

  function load(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) { return fallback; }
  }
  function save(key, val) {
    try { saveStoreList(key,val); } catch (_) {}
  }

  function parsePrice(str) {
    var m = String(str || '').replace(/,/g, '').match(/(\d+)/);
    return m ? parseInt(m[1], 10) : 299;
  }

  function cardData(card) {
    var name = (card.querySelector('.ttc-msp__name') || {}).textContent || 'Gulgul Thekua';
    var img = (card.querySelector('.ttc-msp__media img') || {}).getAttribute ? card.querySelector('.ttc-msp__media img').getAttribute('src') : '';
    var priceEl = card.querySelector('.ttc-msp__price ins') || card.querySelector('.ttc-msp__price');
    var mrpEl = card.querySelector('.ttc-msp__price del');
    var price = parsePrice(priceEl ? priceEl.textContent : '299');
    var mrp = mrpEl ? parsePrice(mrpEl.textContent) : Math.round(price * 1.18);
    var qtyEl = card.querySelector('[data-qty-val]');
    var qty = qtyEl ? Math.max(1, parseInt(qtyEl.textContent, 10) || 1) : 1;
    return { id: card.dataset.slug, name: name.trim(), img: img, price: price, mrp: mrp, qty: qty };
  }

  async function init() {
    await window.storeReady;
    var cart = load(CART_KEY, []);
    var wish = load(WISH_KEY, []);
    var user = load(USER_KEY, null);
    var authTab = 'login';
    var authErr = '';

    // Build Drawer + Modal shell once
    var root = document.createElement('div');
    root.className = 'ttc-ui-root';
    root.innerHTML =
      cleanMarkup('<div class="ttc-ui-backdrop" data-ui-close hidden></div>' +
      '<aside class="ttc-drawer" data-drawer="cart" hidden aria-label="Shopping Cart">' +
        '<div class="ttc-drawer__head"><h3>Your Cart</h3><button type="button" class="ttc-ui-x" data-ui-close aria-label="Close">&times;</button></div>' +
        '<div class="ttc-drawer__body" data-cart-list></div>' +
        '<div class="ttc-drawer__foot">' +
          '<div class="ttc-drawer__row"><span>Subtotal</span><strong data-cart-total>&#8377;0</strong></div>' +
          '<button type="button" class="ttc-msp__btn ttc-drawer__cta" data-cart-checkout>PROCEED TO CHECKOUT</button>' +
        '</div>' +
      '</aside>' +
      '<aside class="ttc-drawer" data-drawer="wish" hidden aria-label="My Wishlist">' +
        '<div class="ttc-drawer__head"><h3>My Wishlist</h3><button type="button" class="ttc-ui-x" data-ui-close aria-label="Close">&times;</button></div>' +
        '<div class="ttc-drawer__body" data-wish-list></div>' +
      '</aside>' +
      '<div class="ttc-modal" data-modal="auth" hidden role="dialog" aria-modal="true" aria-label="Account Login">' +
        '<button type="button" class="ttc-ui-x ttc-modal__x" data-ui-close aria-label="Close">&times;</button>' +
        '<div data-auth-view></div>' +
      '</div>');
    document.body.appendChild(root);

    var backdrop = root.querySelector('.ttc-ui-backdrop');
    var cartDrawer = root.querySelector('[data-drawer="cart"]');
    var wishDrawer = root.querySelector('[data-drawer="wish"]');
    var authModal = root.querySelector('[data-modal="auth"]');
    var cartListEl = root.querySelector('[data-cart-list]');
    var cartTotalEl = root.querySelector('[data-cart-total]');
    var wishListEl = root.querySelector('[data-wish-list]');
    var authViewEl = root.querySelector('[data-auth-view]');

    function closeAll() {
      backdrop.hidden = true;
      cartDrawer.hidden = true;
      wishDrawer.hidden = true;
      authModal.hidden = true;
    }

    function openPanel(el) {
      closeAll();
      backdrop.hidden = false;
      el.hidden = false;
    }

    function syncCartBadge() {
      cart = load(CART_KEY, []);
      var totalQty = cart.reduce(function (s, it) { return s + (it.qty || 1); }, 0);
      document.querySelectorAll('.custom-cart-count').forEach(function (el) {
        el.textContent = String(totalQty);
        el.setAttribute('data-zero', totalQty === 0 ? 'true' : 'false');
      });
    }

    function syncWishBadges() {
      wish = load(WISH_KEY, []);
      var totalWish = wish.length;
      document.querySelectorAll('[data-wish-count]').forEach(function (el) {
        el.textContent = String(totalWish);
        el.setAttribute('data-zero', totalWish === 0 ? 'true' : 'false');
      });
      document.querySelectorAll('.ttc-msp__card').forEach(function (card) {
        var d = cardData(card);
        var active = wish.some(function (w) { return w.id === d.id; });
        card.querySelectorAll('[data-wish-btn]').forEach(function (btn) {
          btn.classList.toggle('is-wished', active);
          btn.innerHTML = cleanMarkup(active ? '&#9829;' : '&#9825;');
        });
      });
    }

    function renderCart() {
      cart = load(CART_KEY, []);
      var checkoutBtn = root.querySelector('[data-cart-checkout]');
      if (!cart.length) {
        cartListEl.innerHTML = '<p class="ttc-ui-empty">Your cart is empty. Add fresh homemade thekua jars!</p>';
        cartTotalEl.innerHTML = '&#8377;0';
        if (checkoutBtn) checkoutBtn.disabled = true;
        syncCartBadge();
        return;
      }
      if (checkoutBtn) checkoutBtn.disabled = false;
      var sum = 0;
      cartListEl.innerHTML = cleanMarkup(cart.map(function (it, idx) {
        sum += it.price * it.qty;
        return '<div class="ttc-ui-item">' +
          '<img src="' + it.img + '" alt="">' +
          '<div class="ttc-ui-item__info"><strong>' + it.name + '</strong><span>&#8377;' + it.price + ' &times; ' + it.qty + '</span>' +
          '<div class="ttc-ui-item__ctrls"><button type="button" data-c-dec="' + idx + '">-</button><span>' + it.qty + '</span><button type="button" data-c-inc="' + idx + '">+</button><button type="button" class="ttc-ui-rm" data-c-rm="' + idx + '">Remove</button></div></div>' +
        '</div>';
      }).join(''));
      cartTotalEl.innerHTML = cleanMarkup('&#8377;' + sum.toLocaleString('en-IN'));
      syncCartBadge();
    }

    function renderWish() {
      wish = load(WISH_KEY, []);
      if (!wish.length) {
        wishListEl.innerHTML = '<p class="ttc-ui-empty">No items in your wishlist yet. Tap &#9825; on any product!</p>';
        syncWishBadges();
        return;
      }
      wishListEl.innerHTML = cleanMarkup(wish.map(function (it, idx) {
        return '<div class="ttc-ui-item">' +
          '<img src="' + it.img + '" alt="">' +
          '<div class="ttc-ui-item__info"><strong>' + it.name + '</strong><span>&#8377;' + it.price + '</span>' +
          '<div class="ttc-ui-item__ctrls"><button type="button" class="ttc-ui-move" data-w-add="' + idx + '">Move to Cart</button><button type="button" class="ttc-ui-rm" data-w-rm="' + idx + '">Remove</button></div></div>' +
        '</div>';
      }).join(''));
      syncWishBadges();
    }

    function renderAuth() {
      cart = load(CART_KEY, []);
      wish = load(WISH_KEY, []);
      user = load(USER_KEY, null);
      if (user) {
        var initials = String(user.name || 'G').trim().split(/\s+/).map(function (w) { return w[0] || ''; }).join('').slice(0, 2).toUpperCase() || 'G';
        var cartQty = cart.reduce(function (s, it) { return s + (it.qty || 1); }, 0);
        authViewEl.innerHTML =
          cleanMarkup('<div class="ttc-auth__profile">' +
            '<div class="ttc-auth__avatar" aria-hidden="true">' + initials + '</div>' +
            '<div>' +
              '<span class="ttc-auth__tag">Verified Member</span>' +
              '<h3 class="ttc-auth__title">' + user.name + '</h3>' +
              '<p class="ttc-auth__sub" style="margin-bottom:0">' + (user.email || user.contact || '') + (user.phone ? ' &bull; ' + user.phone : '') + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="ttc-auth__stats">' +
            '<button type="button" class="ttc-auth__stat" data-open-wish><strong>' + wish.length + '</strong><span>Wishlist Items</span></button>' +
            '<button type="button" class="ttc-auth__stat" data-open-cart><strong>' + cartQty + '</strong><span>Cart Items</span></button>' +
          '</div>' +
          '<div class="ttc-auth__box"><p><strong>My Orders:</strong> Your next fresh homemade batch starts as soon as you place an order.</p></div>' +
          '<div class="ttc-auth__actions">' +
            '<a href="account.html" class="ttc-msp__btn" style="display:grid;place-items:center;text-decoration:none">MY ACCOUNT</a>' +
            '<button type="button" class="ttc-auth__logout" data-auth-logout>Sign Out</button>' +
          '</div>');
      } else {
        var isReg = authTab === 'register';
        authViewEl.innerHTML =
          cleanMarkup('<span class="ttc-auth__tag">Gulgul Thekua Account</span>' +
          '<h3 class="ttc-auth__title">' + (isReg ? 'Create Your Account' : 'Welcome Back') + '</h3>' +
          '<p class="ttc-auth__sub">' + (isReg ? 'Register once for faster checkout, saved addresses &amp; wishlist sync.' : 'Sign in to view your wishlist, saved cart &amp; fresh batch orders.') + '</p>' +
          '<div class="ttc-auth__tabs" role="tablist">' +
            '<button type="button" class="ttc-auth__tab' + (!isReg ? ' is-active' : '') + '" data-auth-tab="login">Sign In</button>' +
            '<button type="button" class="ttc-auth__tab' + (isReg ? ' is-active' : '') + '" data-auth-tab="register">Register</button>' +
          '</div>' +
          (authErr ? '<div class="ttc-auth__err" role="alert">' + authErr + '</div>' : '') +
          (isReg
            ? '<form class="ttc-auth__form" data-auth-form data-auth-mode="register">' +
                '<label>Full Name<input type="text" name="full_name" autocomplete="name" required placeholder="e.g. Manish Kumar"></label>' +
                '<div class="ttc-auth__row2">' +
                  '<label>Mobile Number<input type="tel" name="phone" required placeholder="+91 98765 43210"></label>' +
                  '<label>Email Address<input type="email" name="email" required placeholder="you@example.com"></label>' +
                '</div>' +
                '<label>Password<div class="ttc-auth__pw"><input type="password" name="password" required minlength="10" placeholder="At least 10 characters"><button type="button" data-pw-toggle aria-label="Show password">&#128065;</button></div></label>' +
                '<label>Confirm Password<div class="ttc-auth__pw"><input type="password" name="confirm" required minlength="10" placeholder="Re-enter password"><button type="button" data-pw-toggle aria-label="Show password">&#128065;</button></div></label>' +
                '<button type="submit" class="ttc-msp__btn">CREATE ACCOUNT &rarr;</button>' +
              '</form>' +
              '<p class="ttc-auth__switch">Already have an account? <button type="button" data-auth-tab="login">Sign In here</button></p>'
            : '<form class="ttc-auth__form" data-auth-form data-auth-mode="login">' +
                '<label>Email or Mobile Number<input type="text" name="contact" required placeholder="you@example.com or +91 98765 43210"></label>' +
                '<label>Password<div class="ttc-auth__pw"><input type="password" name="password" required placeholder="Enter your password"><button type="button" data-pw-toggle aria-label="Show password">&#128065;</button></div></label>' +
                '<button type="submit" class="ttc-msp__btn">SIGN IN &rarr;</button>' +
              '</form>' +
              '<p class="ttc-auth__switch">New to Gulgul Thekua? <button type="button" data-auth-tab="register">Register Free</button></p>'
          ));
      }
    }

    // Intercept Cart, Wishlist, and Account/Login triggers across the page
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-ui-close]')) {
        closeAll();
        return;
      }

      // Header or footer Cart trigger
      if (e.target.closest('.custom-cart-trigger')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        renderCart();
        openPanel(cartDrawer);
        return;
      }

      // Header Wishlist trigger or Footer "My Wishlist" link
      var wishLink = e.target.closest('[data-wish-trigger], a[href="#wishlist"]');
      if (wishLink) {
        e.preventDefault();
        e.stopImmediatePropagation();
        renderWish();
        openPanel(wishDrawer);
        return;
      }

      // Account / Login / Profile / Order History links
      var authLink = e.target.closest('a[href="#profile"], a[href="#orders"]');
      if (authLink || (user && e.target.closest('.ttc-hdr__tools a[href="account.html"]'))) {
        e.preventDefault();
        e.stopImmediatePropagation();
        renderAuth();
        openPanel(authModal);
        return;
      }

      // Product Card: ADD TO CART
      var addBtn = e.target.closest('[data-msp-add]');
      if (addBtn) {
        var card = addBtn.closest('.ttc-msp__card');
        if (!card) return;
        cart = load(CART_KEY, []);
        if(!card.dataset.slug)return;
        var item = cardData(card);
        var found = cart.find(function (c) { return c.id === item.id; });
        if (found) found.qty += item.qty;
        else cart.push(item);
        save(CART_KEY, cart);
        renderCart();
        openPanel(cartDrawer);
        return;
      }

      // Product Card: BUY NOW link/button -> direct checkout
      var buyBtn = e.target.closest('[data-msp-buy]');
      if (buyBtn) {
        var bCard = buyBtn.closest('.ttc-msp__card');
        if (bCard) {
          e.preventDefault();
          e.stopImmediatePropagation();
          var bItem = cardData(bCard);
          save('gulgul_buynow_v1', [bItem]);
          window.location.href = buyBtn.getAttribute('href') || 'checkout.html?mode=buynow';
          return;
        }
      }

      // Product Card: Wishlist heart toggle
      var wBtn = e.target.closest('[data-wish-btn]');
      if (wBtn) {
        var wCard = wBtn.closest('.ttc-msp__card');
        if (!wCard) return;
        wish = load(WISH_KEY, []);
        if(!wCard.dataset.slug)return;
        var wItem = cardData(wCard);
        var idx = wish.findIndex(function (w) { return w.id === wItem.id; });
        if (idx >= 0) wish.splice(idx, 1);
        else wish.push(wItem);
        save(WISH_KEY, wish);
        syncWishBadges();
        return;
      }

      // Product Card: Quick View or clicking image/title -> open dedicated Product Details page
      var qBtn = e.target.closest('[data-quick-btn]');
      var cardClick = !e.target.closest('button') && e.target.closest('.ttc-msp__media, .ttc-msp__name');
      if (qBtn || cardClick) {
        var qCard = (qBtn || cardClick).closest('.ttc-msp__card');
        if (!qCard) return;
        var qName = ((qCard.querySelector('.ttc-msp__name') || {}).textContent || '').toLowerCase();
        var slug = qCard.getAttribute('data-slug') || 'sooji-coconut-thekua';
        if (!qCard.getAttribute('data-slug')) {
          if (qName.indexOf('3 flavour') >= 0) slug = '3-flavour-combo-pack';
          else if (qName.indexOf('sample') >= 0) slug = 'gulgul-sample-pack-3';
          else if (qName.indexOf('2-flavour') >= 0) slug = 'traditional-2-flavour-combo';
          else if (qName.indexOf('wheat') >= 0 || qName.indexOf('jaggery') >= 0) slug = 'wheat-jaggery-thekua';
          else if (qName.indexOf('crunchy') >= 0) slug = 'crunchy-desi-ghee-thekua';
        }
        window.location.href = 'product.html?slug=' + slug;
        return;
      }

      // Cart controls
      var dec = e.target.closest('[data-c-dec]');
      var inc = e.target.closest('[data-c-inc]');
      var rm = e.target.closest('[data-c-rm]');
      if (dec) {
        cart = load(CART_KEY, []);
        var i1 = parseInt(dec.getAttribute('data-c-dec'), 10);
        if (cart[i1]) { cart[i1].qty = Math.max(1, cart[i1].qty - 1); save(CART_KEY, cart); renderCart(); }
      } else if (inc) {
        cart = load(CART_KEY, []);
        var i2 = parseInt(inc.getAttribute('data-c-inc'), 10);
        if (cart[i2]) { cart[i2].qty += 1; save(CART_KEY, cart); renderCart(); }
      } else if (rm) {
        cart = load(CART_KEY, []);
        var i3 = parseInt(rm.getAttribute('data-c-rm'), 10);
        cart.splice(i3, 1); save(CART_KEY, cart); renderCart();
      }

      // Wishlist drawer controls
      var wAdd = e.target.closest('[data-w-add]');
      var wRm = e.target.closest('[data-w-rm]');
      if (wAdd) {
        wish = load(WISH_KEY, []);
        cart = load(CART_KEY, []);
        var wi = parseInt(wAdd.getAttribute('data-w-add'), 10);
        if (wish[wi]) {
          var mv = wish[wi];
          var ex = cart.find(function (c) { return c.id === mv.id; });
          if (ex) ex.qty += 1; else cart.push({ id: mv.id, name: mv.name, img: mv.img, price: mv.price, qty: 1 });
          save(CART_KEY, cart); renderCart(); openPanel(cartDrawer);
        }
      } else if (wRm) {
        wish = load(WISH_KEY, []);
        var wi2 = parseInt(wRm.getAttribute('data-w-rm'), 10);
        wish.splice(wi2, 1); save(WISH_KEY, wish); renderWish();
      }

      // Checkout via full-page MNC checkout.html
      if (e.target.closest('[data-cart-checkout]') && cart.length) {
        flushStore().then(()=>location.href='checkout.html');
      }

      // Auth actions
      var tabBtn = e.target.closest('[data-auth-tab]');
      if (tabBtn) {
        authTab = tabBtn.getAttribute('data-auth-tab') || 'login';
        authErr = '';
        renderAuth();
        return;
      }
      var pwBtn = e.target.closest('[data-pw-toggle]');
      if (pwBtn) {
        var pwInp = pwBtn.parentElement && pwBtn.parentElement.querySelector('input');
        if (pwInp) pwInp.type = pwInp.type === 'password' ? 'text' : 'password';
        return;
      }
      if (e.target.closest('[data-open-wish]')) {
        renderWish();
        openPanel(wishDrawer);
      }
      if (e.target.closest('[data-open-cart]')) {
        renderCart();
        openPanel(cartDrawer);
      }
      if (e.target.closest('[data-auth-logout]')) {
        flushStore().then(()=>storeFetch('api/auth.php',{method:'POST',body:JSON.stringify({action:'logout'})})).then(r=>{if(r.ok)location.reload();else alert('Sign out failed')});
        user = null;
        authErr = '';
        save(USER_KEY, null);
        renderAuth();
      }
    }, true);

    root.addEventListener('submit', async function (e) {
      var form = e.target.closest('[data-auth-form]');
      if (!form) return;
      e.preventDefault();
      var fd = new FormData(form);
      var mode = form.getAttribute('data-auth-mode') || 'login';
      async function authenticate(payload) {
        var response = await storeFetch('api/auth.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        var result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Authentication failed');
        location.reload();
      }

      if (mode === 'register') {
        var name = String(fd.get('full_name') || '').trim();
        var phone = String(fd.get('phone') || '').trim();
        var email = String(fd.get('email') || '').trim().toLowerCase();
        var pw = String(fd.get('password') || '');
        var cf = String(fd.get('confirm') || '');
        if (pw !== cf) {
          authErr = 'Passwords do not match. Please re-enter.';
          renderAuth();
          return;
        }
        try { await authenticate({ action: 'register', name: name, phone: phone, email: email, password: pw }); }
        catch (error) { authErr = error.message; renderAuth(); }
        return;
      }

      // Login mode
      var contact = String(fd.get('contact') || '').trim().toLowerCase();
      var lpw = String(fd.get('password') || '');
      try { await authenticate({ action: 'login', contact: contact, password: lpw }); }
      catch (error) { authErr = error.message; renderAuth(); }
    });

    syncCartBadge();
    syncWishBadges();

    window.ttcSyncHeaderUser = function (activeUser) {
      var u = activeUser !== undefined ? activeUser : load(USER_KEY, null);
      document.querySelectorAll('.ttc-hdr__tools a[href="account.html"]').forEach(function (link) {
        if (u && u.name) {
          var first = String(u.name).trim().split(/\s+/)[0];
          var initCh = first.slice(0, 1).toUpperCase();
          link.classList.add('is-logged-in');
          link.setAttribute('aria-label', 'My Account (' + u.name + ')');
          link.innerHTML = cleanMarkup('<span class="ttc-hdr__uav">' + initCh + '</span><span class="ttc-hdr__uname">' + first + '</span>');
        } else {
          link.classList.remove('is-logged-in');
          link.setAttribute('aria-label', 'Account');
          link.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" /></svg>';
        }
      });
    };
    window.ttcSyncHeaderUser(user);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAll();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
