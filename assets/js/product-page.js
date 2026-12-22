/* Product Details Page: Gallery, Variants, Tabs, Related Products & Checkout Modal */
(function () {
  'use strict';

  function getSlug() {
    var params = new URLSearchParams(window.location.search);
    return params.get('slug') || 'sooji-coconut-thekua';
  }

  function applySeoMeta(prod) {
    document.title = prod.metaTitle ? prod.metaTitle : (prod.name + ' — Gulgul Thekua');
    if (prod.metaKeywords) {
      var mk = document.querySelector('meta[name="keywords"]') || document.createElement('meta');
      mk.name = 'keywords';
      mk.content = prod.metaKeywords;
      document.head.appendChild(mk);
    }
    if (prod.metaDesc) {
      var md = document.querySelector('meta[name="description"]') || document.createElement('meta');
      md.name = 'description';
      md.content = prod.metaDesc;
      document.head.appendChild(md);
    }
  }

  async function init() {
    var root = document.querySelector('[data-pd-root]');
    if (!root) return;

    var allProds = (await window.storeReady)?.products || [];
    var slug = getSlug();
    var prod = allProds.find(function (p) { return p.slug === slug; });
    if(!prod){root.textContent='Product unavailable';return;}
    applySeoMeta(prod);

    var selVar = 0;
    var qty = 1;

    function render() {
      var v = prod.variants[selVar];
      var related = allProds.filter(function (p) { return p.slug !== prod.slug; }).slice(0, 4);

      root.innerHTML =
        cleanMarkup('<nav class="ttc-pd__crumb" aria-label="Breadcrumb"><a href="index.html">Home</a> <span>/</span> <a href="index.html#shop">Shop</a> <span>/</span> <b>' + prod.name + '</b></nav>' +
        '<div class="ttc-pd__top">' +
          '<div class="ttc-pd__gallery">' +
            '<div class="ttc-pd__main"><img data-pd-main src="' + prod.images[0] + '" alt="' + prod.name + '"></div>' +
            '<div class="ttc-pd__thumbs">' + prod.images.map(function (im, i) {
              return '<button type="button" class="ttc-pd__thumb ' + (i === 0 ? 'is-active' : '') + '" data-pd-thumb="' + im + '"><img src="' + im + '" alt=""></button>';
            }).join('') + '</div>' +
          '</div>' +
          '<div class="ttc-pd__info">' +
            '<span class="ttc-pd__cat">' + prod.cat + '</span>' +
            '<h1 class="ttc-pd__title">' + prod.name + '</h1>' +
            '<div class="ttc-pd__rate">' + (prod.stock > 0 ? prod.stock + ' in stock' : 'Out of stock') + '</div>' +
            '<div class="ttc-pd__price"><ins data-pd-price>&#8377;' + v.price + '</ins>' + (v.mrp > v.price ? ' <del data-pd-mrp>&#8377;' + v.mrp + '</del>' : '') + '</div>' +
            '<p class="ttc-pd__short">' + prod.short + '</p>' +
            '<div class="ttc-pd__variants"><span class="ttc-pd__lbl">Pack size</span><div class="ttc-pd__chips">' +
              prod.variants.map(function (vr, i) {
                return '<button type="button" class="ttc-pd__chip ' + (i === selVar ? 'is-active' : '') + '" data-pd-var="' + i + '">' + vr.label + '</button>';
              }).join('') +
            '</div></div>' +
            '<div class="ttc-pd__buyrow">' +
              '<div class="ttc-msp__qty"><button type="button" data-pd-dec>&minus;</button><span data-pd-qty>' + qty + '</span><button type="button" data-pd-inc>+</button></div>' +
              '<button type="button" class="ttc-msp__btn ttc-pd__add" data-pd-add>ADD TO CART</button>' +
              '<button type="button" class="ttc-pd__buy" data-pd-buy>BUY NOW</button>' +
              '<button type="button" class="ttc-pd__wish" data-pd-wish aria-label="Add to Wishlist">&#9825;</button>' +
            '</div>' +
            '<div class="ttc-pd__tabs">' +
              '<div class="ttc-pd__tabbtns">' +
                '<button type="button" class="is-active" data-pd-tab="desc">Description</button>' +
                '<button type="button" data-pd-tab="ing">Ingredients</button>' +
                '<button type="button" data-pd-tab="ship">Delivery &amp; storage</button>' +
              '</div>' +
              '<div class="ttc-pd__tabbody" data-pd-tabbody>' + prod.desc + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<section class="ttc-pd__related" aria-labelledby="ttc-rel-title">' +
          '<div class="ttc-pd__relhead"><h2>Related Products</h2><a href="index.html#shop">View All Products &rarr;</a></div>' +
          '<div class="ttc-pd__relgrid">' + related.map(function (rp) {
            return '<a class="ttc-pd__relcard" href="product.html?slug=' + rp.slug + '">' +
              '<div class="ttc-pd__relimg"><img src="' + rp.images[0] + '" alt="' + rp.name + '" loading="lazy"></div>' +
              '<span class="ttc-msp__cat">' + rp.cat + '</span>' +
              '<h4>' + rp.name + '</h4>' +
              '<p class="ttc-msp__price"><del>&#8377;' + rp.variants[0].mrp + '</del> <ins>&#8377;' + rp.variants[0].price + '</ins></p>' +
              '<span class="ttc-pd__relbtn">VIEW PRODUCT</span>' +
            '</a>';
          }).join('') + '</div>' +
        '</section>' +

        '<div class="ttc-co-backdrop" data-co-close hidden></div>' +
        '<div class="ttc-co-modal" data-co-modal hidden role="dialog" aria-modal="true" aria-labelledby="ttc-co-title">' +
          '<button type="button" class="ttc-ui-x ttc-modal__x" data-co-close aria-label="Close">&times;</button>' +
          '<span class="ttc-pd__cat">Express Checkout</span>' +
          '<h2 id="ttc-co-title">Complete Your Order</h2>' +
          '<p class="ttc-pd__co-sum" data-co-sum>' + prod.name + ' (' + v.label + ') &times; ' + qty + ' = <strong>&#8377;' + (v.price * qty) + '</strong></p>' +
          '<form class="ttc-pd__form" data-co-form>' +
            '<label>Full Name<input type="text" name="name" required placeholder="Your full name"></label>' +
            '<label>Mobile Number<input type="tel" name="phone" required placeholder="+91 98765 43210"></label>' +
            '<label>Email Address<input type="email" name="email" required placeholder="you@example.com"></label>' +
            '<label class="ttc-pd__full">Delivery Address<input type="text" name="address" required placeholder="House No., Street, Landmark"></label>' +
            '<label>City<input type="text" name="city" required placeholder="e.g. Patna"></label>' +
            '<label>Pincode<input type="text" name="pincode" required placeholder="e.g. 800001"></label>' +
            '<label class="ttc-pd__full">Payment Method<select name="payment"><option value="UPI / QR">UPI / GPay / PhonePe</option><option value="Cash on Delivery">Cash on Delivery (COD)</option><option value="Card">Debit / Credit Card</option></select></label>' +
            '<div class="ttc-pd__co-submit"><button type="submit" class="ttc-msp__btn">PLACE ORDER &mdash; &#8377;<span data-co-total>' + (v.price * qty) + '</span></button></div>' +
          '</form>' +
          '<div class="ttc-pd__confirm" data-co-confirm hidden></div>' +
        '</div>');
    }

    render();

    root.addEventListener('click', function (e) {
      var thumb = e.target.closest('[data-pd-thumb]');
      if (thumb) {
        var main = root.querySelector('[data-pd-main]');
        if (main) main.src = thumb.getAttribute('data-pd-thumb');
        root.querySelectorAll('[data-pd-thumb]').forEach(function (t) { t.classList.remove('is-active'); });
        thumb.classList.add('is-active');
        return;
      }

      var vr = e.target.closest('[data-pd-var]');
      if (vr) {
        selVar = parseInt(vr.getAttribute('data-pd-var'), 10) || 0;
        render();
        return;
      }

      if (e.target.closest('[data-pd-dec]')) {
        if (qty > 1) { qty--; updateSummary(); }
        return;
      }
      if (e.target.closest('[data-pd-inc]')) {
        if (qty < 20) { qty++; updateSummary(); }
        return;
      }

      var tab = e.target.closest('[data-pd-tab]');
      if (tab) {
        var key = tab.getAttribute('data-pd-tab');
        root.querySelectorAll('[data-pd-tab]').forEach(function (b) { b.classList.remove('is-active'); });
        tab.classList.add('is-active');
        var body = root.querySelector('[data-pd-tabbody]');
        if (body) body.textContent = key === 'ing' ? prod.ingredients : key === 'ship' ? prod.shipping : prod.desc;
        return;
      }

      if (e.target.closest('[data-pd-add]')) {
        var v = prod.variants[selVar];
        var cart = [];
        try { cart = JSON.parse(localStorage.getItem('gulgul_cart_v1') || '[]'); } catch (_) {}
        var id = selVar ? prod.slug + ':' + v.id : prod.slug;
        var found = cart.find(function (c) { return c.id === id; });
        if (found) found.qty += qty;
        else cart.push({ id: id, slug: prod.slug, variant_id:selVar?v.id:null, mrp:v.mrp, name: prod.name + ' (' + v.label + ')', img: prod.images[0], price: v.price, qty: qty });
        try { saveStoreList('gulgul_cart_v1',cart); } catch (_) {}
        var totalQ = cart.reduce(function (s, it) { return s + (it.qty || 1); }, 0);
        document.querySelectorAll('.custom-cart-count').forEach(function (el) {
          el.textContent = String(totalQ);
          el.setAttribute('data-zero', totalQ === 0 ? 'true' : 'false');
        });
        var btn = root.querySelector('[data-pd-add]');
        if (btn) { btn.textContent = 'ADDED (' + qty + ') \u2713'; setTimeout(function () { btn.textContent = 'ADD TO CART'; }, 1400); }
        return;
      }

      if (e.target.closest('[data-pd-buy]')) {
        var vBuy = prod.variants[selVar];
        var buyItem = [{ id: prod.slug, variant_id:vBuy.id, name: prod.name + ' (' + vBuy.label + ')', img: prod.images[0], price: vBuy.price, mrp: vBuy.mrp, qty: qty }];
        try { localStorage.setItem('gulgul_buynow_v1', JSON.stringify(buyItem)); } catch (_) {}
        window.location.href = 'checkout.html?mode=buynow';
        return;
      }

      if (e.target.closest('[data-co-close]')) {
        root.querySelector('.ttc-co-backdrop').hidden = true;
        root.querySelector('[data-co-modal]').hidden = true;
        return;
      }

      if (e.target.closest('[data-pd-wish]')) {
        var vW = prod.variants[selVar];
        var wish = [];
        try { wish = JSON.parse(localStorage.getItem('gulgul_wish_v1') || '[]'); } catch (_) {}
        var wIdx = wish.findIndex(function (w) { return w.id === prod.slug; });
        var isWished = false;
        if (wIdx >= 0) {
          wish.splice(wIdx, 1);
        } else {
          wish.push({ id: prod.slug, name: prod.name, img: prod.images[0], price: vW.price });
          isWished = true;
        }
        try { saveStoreList('gulgul_wish_v1',wish); } catch (_) {}
        document.querySelectorAll('[data-wish-count]').forEach(function (el) {
          el.textContent = String(wish.length);
          el.setAttribute('data-zero', wish.length === 0 ? 'true' : 'false');
        });
        var wb = root.querySelector('[data-pd-wish]');
        if (wb) {
          wb.innerHTML = cleanMarkup(isWished ? '&#9829;' : '&#9825;');
          wb.classList.toggle('is-wished', isWished);
        }
      }
    });

    function updateSummary() {
      var v = prod.variants[selVar];
      var qEl = root.querySelector('[data-pd-qty]');
      var sumEl = root.querySelector('[data-co-sum]');
      var totEl = root.querySelector('[data-co-total]');
      if (qEl) qEl.textContent = String(qty);
      if (sumEl) sumEl.innerHTML = cleanMarkup(prod.name + ' (' + v.label + ') &times; ' + qty + ' = <strong>&#8377;' + (v.price * qty) + '</strong>');
      if (totEl) totEl.textContent = String(v.price * qty);
    }

    root.addEventListener('submit', function (e) {
      var form = e.target.closest('[data-co-form]');
      if (!form) return;
      e.preventDefault();
      var fd = new FormData(form);
      var v = prod.variants[selVar];
      var oid = 'GUL-' + Math.floor(100000 + Math.random() * 900000);
      var conf = root.querySelector('[data-co-confirm]');
      form.hidden = true;
      if (conf) {
        conf.hidden = false;
        conf.innerHTML =
          cleanMarkup('<h3>Order Confirmed! (' + oid + ')</h3>' +
          '<p>Thank you, <strong>' + fd.get('name') + '</strong>! Your fresh batch of <strong>' + prod.name + ' (' + v.label + ') &times; ' + qty + '</strong> (&#8377;' + (v.price * qty) + ' via ' + fd.get('payment') + ') will be prepared and shipped to ' + fd.get('address') + ', ' + fd.get('city') + ' - ' + fd.get('pincode') + '.</p>' +
          '<a class="ttc-msp__btn" style="display:inline-flex;align-items:center;justify-content:center;text-decoration:none;width:auto;padding:0 20px;height:40px;" target="_blank" href="https://wa.me/916202329580?text=Order%20' + oid + '%20-%20' + encodeURIComponent(prod.name + ' (' + v.label + ') x' + qty + ' = Rs.' + (v.price * qty)) + '">Confirm on WhatsApp &rarr;</a>');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
