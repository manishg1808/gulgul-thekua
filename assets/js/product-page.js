/* Product Details Page: Gallery, Variants, Savings Pill, Tabs, Related Products & Checkout Modal */
(function () {
  'use strict';

  var PRODUCTS = [
    {
      slug: 'sooji-coconut-thekua',
      name: 'Sooji Coconut Thekua with Desi Ghee',
      cat: 'Atta & Sooji Thekua',
      badge: 'UP TO 25% OFF',
      rating: '5.0',
      reviews: 28,
      stock: 28,
      images: [
        'assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 400GM - Jar/01.png',
        'assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 400GM - Jar/02.png',
        'assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 400GM - Jar/03.png'
      ],
      variants: [
        { label: '200g Pouch', price: 269, mrp: 349 },
        { label: '400g Jar', price: 449, mrp: 569 },
        { label: '800g Combo', price: 749, mrp: 999 }
      ],
      short: 'Crisp golden Mithila thekua slow-fried in pure cow desi ghee with roasted sooji, fresh coconut & organic gur.',
      desc: 'Hand-pressed in traditional carved sanjhi moulds by Mithila homemakers. Every batch is prepared fresh only after your order arrives, then sealed airtight in food-grade jars for a 90-day crisp shelf life.',
      ingredients: 'Semolina (Sooji), Whole Wheat Flour (Aata), Pure Cow Desi Ghee, Organic Jaggery (Gur), Grated Coconut (Khopra), Green Cardamom, Fennel Seeds (Saunf). Zero palm oil, zero artificial preservatives.',
      shipping: 'Prepared fresh within 24 hours of order. Free standard shipping across India (3–5 business days). Store in an airtight container away from direct sunlight.'
    },
    {
      slug: '3-flavour-combo-pack',
      name: '3 Flavour Combo Pack (400g each)',
      cat: 'Chhath Puja Special',
      badge: '-15% OFF',
      rating: '5.0',
      reviews: 27,
      stock: 7,
      images: [
        'assest/Combos Pack/Combos Pack/JAR 800GM.png',
        'assest/Combos Pack/Combos Pack/JAR 400GM.png',
        'assest/Crunchy Thekua Images/Crunchy Thekua Images/Crunchy Thekua Jar  - 400GM/01.png'
      ],
      variants: [
        { label: '3 × 400g Jars', price: 1099, mrp: 1299 },
        { label: '3 × 200g Pouches', price: 649, mrp: 799 }
      ],
      short: 'Our bestselling festive trio featuring Gur Thekua, Crunchy Desi Ghee Thekua, and Dry-Fruit Special.',
      desc: 'Ideal for family gatherings, Chhath Puja gifting, and everyday tea-time snacking. Each jar is sealed fresh after order.',
      ingredients: 'Whole Wheat Flour, Pure Desi Ghee, Organic Jaggery, Sugar, Khopra, Almonds, Cashews, Cardamom, Fennel Seeds.',
      shipping: 'Prepared fresh after order. Free shipping across India. 90-day shelf life.'
    },
    {
      slug: 'gulgul-sample-pack-3',
      name: 'Gulgul Thekua Sample Pack of 3',
      cat: 'Chhath Puja Special',
      badge: '-12% OFF',
      rating: '4.9',
      reviews: 19,
      stock: 22,
      images: [
        'assest/Crunchy Thekua Images/Crunchy Thekua Images/Crunchy Thekua Pouch 200Gm/01.png',
        'assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 200GM - Pouch/01.png',
        'assest/Combos Pack/Combos Pack/POUCH 200GM.png'
      ],
      variants: [
        { label: 'Pack of 3', price: 1499, mrp: 1699 },
        { label: 'Single 200g', price: 299, mrp: 349 }
      ],
      short: 'Three signature Mithila flavours in resealable travel-friendly packs for tea-time and road trips.',
      desc: 'Experience all three signature recipes in convenient zip-lock pouches that keep every bite crunchy for 90 days.',
      ingredients: 'Whole Wheat Flour, Semolina, Pure Desi Ghee, Jaggery, Coconut, Fennel & Cardamom.',
      shipping: 'Prepared fresh after order. Free shipping across India. 90-day shelf life.'
    },
    {
      slug: 'traditional-2-flavour-combo',
      name: 'Traditional Thekua 2-Flavour Combo',
      cat: 'Atta Thekua',
      badge: 'UP TO 22% OFF',
      rating: '5.0',
      reviews: 34,
      stock: 30,
      images: [
        'assest/Combos Pack/Combos Pack/JAR 400GM.png',
        'assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 400GM - Jar/01.png',
        'assest/Crunchy Thekua Images/Crunchy Thekua Images/Crunchy Thekua Jar  - 400GM/01.png'
      ],
      variants: [
        { label: '2 × 400g Jars', price: 499, mrp: 638 },
        { label: '2 × 200g Pouches', price: 329, mrp: 399 }
      ],
      short: 'Classic Gur Thekua paired with Extra-Crisp Crunchy Thekua in one value duo.',
      desc: 'Best of both worlds — rich organic jaggery sweetness and extra-crispy golden crunch made fresh in pure cow ghee.',
      ingredients: 'Chakki Whole Wheat, Organic Jaggery, Pure Desi Ghee, Coconut, Cardamom.',
      shipping: 'Prepared fresh after order. Free shipping across India. 90-day shelf life.'
    },
    {
      slug: 'wheat-jaggery-thekua',
      name: 'Wheat & Jaggery Thekua (Gur Pouch)',
      cat: 'Atta Thekua',
      badge: 'UP TO 25% OFF',
      rating: '4.9',
      reviews: 21,
      stock: 21,
      images: [
        'assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 200GM - Pouch/01.png',
        'assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 400GM - Jar/01.png'
      ],
      variants: [
        { label: '200g Pouch', price: 269, mrp: 329 },
        { label: '400g Jar', price: 479, mrp: 579 },
        { label: '800g Pack', price: 749, mrp: 949 }
      ],
      short: '100% refined-sugar-free traditional thekua sweetened solely with organic Bihar jaggery.',
      desc: 'Wholesome chakki whole wheat, organic gur, and grated khopra pressed in carved wooden moulds.',
      ingredients: 'Chakki Whole Wheat, Organic Jaggery, Pure Cow Ghee, Coconut, Fennel.',
      shipping: 'Prepared fresh after order. Free shipping across India. 90-day shelf life.'
    },
    {
      slug: 'crunchy-desi-ghee-thekua',
      name: 'Crunchy Desi Ghee Thekua (400g Jar)',
      cat: 'Signature Jar',
      badge: '-10% OFF',
      rating: '5.0',
      reviews: 44,
      stock: 18,
      images: [
        'assest/Crunchy Thekua Images/Crunchy Thekua Images/Crunchy Thekua Jar  - 400GM/01.png',
        'assest/Crunchy Thekua Images/Crunchy Thekua Images/Crunchy Thekua Jar  - 400GM/03.png',
        'assest/Crunchy Thekua Images/Crunchy Thekua Images/Crunchy Thekua Jar  - 400GM/04.png'
      ],
      variants: [
        { label: '400g Jar', price: 299, mrp: 349 },
        { label: '800g Twin', price: 569, mrp: 698 }
      ],
      short: 'Extra-crisp golden batch slow-fried in pure cow desi ghee and sealed airtight.',
      desc: 'Our crunchiest recipe crafted with roasted sooji, whole wheat, and aromatic fennel seeds.',
      ingredients: 'Wheat Flour (Aata), Semolina (Sooji), Jaggery, Cow Milk, Pure Desi Ghee, Fennel, Cardamom, Coconut.',
      shipping: 'Prepared fresh after order. Free shipping across India. 90-day shelf life.'
    }
  ];

  function getSlug() {
    var params = new URLSearchParams(window.location.search);
    return params.get('slug') || 'sooji-coconut-thekua';
  }

  function mergedProducts() {
    var list = PRODUCTS.slice();
    try {
      var saved = JSON.parse(localStorage.getItem('gulgul_admin_data_v1') || 'null');
      if (saved && Array.isArray(saved.products)) {
        saved.products.forEach(function (ap) {
          if (!ap.slug && !ap.name) return;
          var slug = ap.slug || String(ap.name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
          var imgs = (ap.images && ap.images.length ? ap.images : [ap.image]).map(function (u) { return String(u || '').replace(/^\.\.\//, ''); }).filter(Boolean);
          var vars = (ap.variants && ap.variants.length) ? ap.variants : [{ label: ap.weight || '400g Jar', price: Number(ap.price || 299), mrp: Number(ap.mrp || ap.price || 349) }];
          var converted = {
            slug: slug,
            name: ap.name,
            cat: ap.category || 'Atta Thekua',
            badge: ap.badge || 'FRESH',
            rating: ap.rating || '5.0',
            reviews: Number(ap.reviews || 18),
            stock: Number(ap.stock || 20),
            images: imgs.length ? imgs : ['assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 400GM - Jar/01.png'],
            variants: vars,
            short: ap.shortDesc || 'Authentic handmade Mithila thekua crafted fresh after every order.',
            desc: ap.desc || ap.shortDesc || 'Hand-pressed in traditional carved sanjhi moulds by Mithila homemakers.',
            ingredients: ap.ingredients || 'Whole Wheat Flour, Pure Cow Desi Ghee, Organic Jaggery, Coconut, Cardamom, Fennel.',
            shipping: ap.shipping || 'Prepared fresh within 24 hours. Free standard shipping across India.',
            metaTitle: ap.metaTitle || '',
            metaKeywords: ap.metaKeywords || '',
            metaDesc: ap.metaDesc || ''
          };
          var idx = list.findIndex(function (x) { return x.slug === slug; });
          if (idx >= 0) list[idx] = converted;
          else list.unshift(converted);
        });
      }
    } catch (_) {}
    return list;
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

  function init() {
    var root = document.querySelector('[data-pd-root]');
    if (!root) return;

    var allProds = mergedProducts();
    var slug = getSlug();
    var prod = allProds.find(function (p) { return p.slug === slug; }) || allProds[0];
    applySeoMeta(prod);

    var selVar = 0;
    var qty = 1;

    function render() {
      var v = prod.variants[selVar];
      var saveAmt = Math.max(0, v.mrp - v.price);
      var related = allProds.filter(function (p) { return p.slug !== prod.slug; }).slice(0, 4);

      root.innerHTML =
        '<nav class="ttc-pd__crumb" aria-label="Breadcrumb"><a href="index.html">Home</a> <span>/</span> <a href="index.html#shop">Shop</a> <span>/</span> <b>' + prod.name + '</b></nav>' +
        '<div class="ttc-pd__top">' +
          '<div class="ttc-pd__gallery">' +
            '<div class="ttc-pd__main"><span class="ttc-msp__badge">' + prod.badge + '</span><img data-pd-main src="' + prod.images[0] + '" alt="' + prod.name + '"></div>' +
            '<div class="ttc-pd__thumbs">' + prod.images.map(function (im, i) {
              return '<button type="button" class="ttc-pd__thumb ' + (i === 0 ? 'is-active' : '') + '" data-pd-thumb="' + im + '"><img src="' + im + '" alt=""></button>';
            }).join('') + '</div>' +
          '</div>' +
          '<div class="ttc-pd__info">' +
            '<span class="ttc-pd__cat">' + prod.cat + '</span>' +
            '<h1 class="ttc-pd__title">' + prod.name + '</h1>' +
            '<div class="ttc-pd__rate"><span class="ttc-pd__stars">&#9733;&#9733;&#9733;&#9733;&#9733;</span> <b>' + prod.rating + '</b> (' + prod.reviews + ' reviews) &middot; <span class="ttc-pd__instock">In Stock (' + prod.stock + ' left)</span></div>' +
            '<div class="ttc-pd__price"><ins data-pd-price>&#8377;' + v.price + '.00</ins> <del data-pd-mrp>&#8377;' + v.mrp + '.00</del> <span class="ttc-pd__save">Save &#8377;' + saveAmt + '</span></div>' +
            '<p class="ttc-pd__short">' + prod.short + '</p>' +
            '<div class="ttc-pd__variants"><span class="ttc-pd__lbl">Select Pack Size:</span><div class="ttc-pd__chips">' +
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
            '<ul class="ttc-pd__perks">' +
              '<li><span class="ttc-pd__perk-ic" aria-hidden="true">&#10003;</span><span>Made Fresh After Order</span></li>' +
              '<li><span class="ttc-pd__perk-ic" aria-hidden="true">&#10003;</span><span>100% Pure Cow Desi Ghee</span></li>' +
              '<li><span class="ttc-pd__perk-ic" aria-hidden="true">&#10003;</span><span>Zero Palm Oil &amp; Colours</span></li>' +
              '<li><span class="ttc-pd__perk-ic" aria-hidden="true">&#10003;</span><span>Free Shipping Across India</span></li>' +
            '</ul>' +
            '<div class="ttc-pd__tabs">' +
              '<div class="ttc-pd__tabbtns">' +
                '<button type="button" class="is-active" data-pd-tab="desc">Description</button>' +
                '<button type="button" data-pd-tab="ing">Ingredients</button>' +
                '<button type="button" data-pd-tab="ship">Shipping &amp; Shelf Life</button>' +
              '</div>' +
              '<div class="ttc-pd__tabbody" data-pd-tabbody>' + prod.desc + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<section class="ttc-pd__related" aria-labelledby="ttc-rel-title">' +
          '<div class="ttc-pd__relhead"><h2>Related Products</h2><a href="index.html#shop">View All Products &rarr;</a></div>' +
          '<div class="ttc-pd__relgrid">' + related.map(function (rp) {
            return '<a class="ttc-pd__relcard" href="product.html?slug=' + rp.slug + '">' +
              '<div class="ttc-pd__relimg"><span class="ttc-msp__badge">' + rp.badge + '</span><img src="' + rp.images[0] + '" alt="' + rp.name + '" loading="lazy"></div>' +
              '<span class="ttc-msp__cat">' + rp.cat + '</span>' +
              '<h4>' + rp.name + '</h4>' +
              '<div class="ttc-msp__stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>' +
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
        '</div>';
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
        var id = prod.slug + '-' + v.label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        var found = cart.find(function (c) { return c.id === id; });
        if (found) found.qty += qty;
        else cart.push({ id: id, name: prod.name + ' (' + v.label + ')', img: prod.images[0], price: v.price, qty: qty });
        try { localStorage.setItem('gulgul_cart_v1', JSON.stringify(cart)); } catch (_) {}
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
        var buyItem = [{ id: prod.slug, name: prod.name + ' (' + vBuy.label + ')', img: prod.images[0], price: vBuy.price, mrp: vBuy.mrp, qty: qty }];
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
        try { localStorage.setItem('gulgul_wish_v1', JSON.stringify(wish)); } catch (_) {}
        document.querySelectorAll('[data-wish-count]').forEach(function (el) {
          el.textContent = String(wish.length);
          el.setAttribute('data-zero', wish.length === 0 ? 'true' : 'false');
        });
        var wb = root.querySelector('[data-pd-wish]');
        if (wb) {
          wb.innerHTML = isWished ? '&#9829;' : '&#9825;';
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
      if (sumEl) sumEl.innerHTML = prod.name + ' (' + v.label + ') &times; ' + qty + ' = <strong>&#8377;' + (v.price * qty) + '</strong>';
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
          '<h3>Order Confirmed! (' + oid + ')</h3>' +
          '<p>Thank you, <strong>' + fd.get('name') + '</strong>! Your fresh batch of <strong>' + prod.name + ' (' + v.label + ') &times; ' + qty + '</strong> (&#8377;' + (v.price * qty) + ' via ' + fd.get('payment') + ') will be prepared and shipped to ' + fd.get('address') + ', ' + fd.get('city') + ' - ' + fd.get('pincode') + '.</p>' +
          '<a class="ttc-msp__btn" style="display:inline-flex;align-items:center;justify-content:center;text-decoration:none;width:auto;padding:0 20px;height:40px;" target="_blank" href="https://wa.me/916202329580?text=Order%20' + oid + '%20-%20' + encodeURIComponent(prod.name + ' (' + v.label + ') x' + qty + ' = Rs.' + (v.price * qty)) + '">Confirm on WhatsApp &rarr;</a>';
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
