/* Dedicated Shop & Categories Catalog Page */
(function () {
  'use strict';

  var PRODUCTS = [
    {
      slug: '3-flavour-combo-pack',
      name: '3 Flavour Combo Pack (400g each)',
      cat: 'Chhath Puja Special',
      catSlug: 'chhath-puja',
      badge: '-15%',
      img: 'assest/Combos Pack/Combos Pack/JAR 800GM.png',
      price: 1099,
      mrp: 1299,
      rating: 5.0,
      available: 7,
      sold: 27,
      pct: 79
    },
    {
      slug: 'gulgul-sample-pack-3',
      name: 'Gulgul Thekua Sample Pack of 3',
      cat: 'Chhath Puja Special',
      catSlug: 'chhath-puja',
      badge: '-12%',
      img: 'assest/Crunchy Thekua Images/Crunchy Thekua Images/Crunchy Thekua Pouch 200Gm/01.png',
      price: 1499,
      mrp: 1699,
      rating: 5.0,
      available: 22,
      sold: 12,
      pct: 35
    },
    {
      slug: 'sooji-coconut-thekua',
      name: 'Sooji Coconut Thekua with Desi Ghee',
      cat: 'Atta Thekua',
      catSlug: 'atta-thekua',
      badge: 'UP TO 25%',
      img: 'assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 400GM - Jar/01.png',
      price: 269,
      mrp: 359,
      priceLabel: '₹269 – ₹749',
      rating: 4.9,
      available: 28,
      sold: 36,
      pct: 56
    },
    {
      slug: 'traditional-2-flavour-combo',
      name: 'Traditional Thekua 2-Flavour Combo',
      cat: 'Combo Pack',
      catSlug: 'combo-pack',
      badge: 'UP TO 22%',
      img: 'assest/Combos Pack/Combos Pack/JAR 400GM.png',
      price: 499,
      mrp: 638,
      rating: 5.0,
      available: 30,
      sold: 34,
      pct: 53
    },
    {
      slug: 'wheat-jaggery-thekua',
      name: 'Wheat & Jaggery Thekua (Gur Pouch)',
      cat: 'Atta Thekua',
      catSlug: 'atta-thekua',
      badge: 'UP TO 25%',
      img: 'assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 200GM - Pouch/01.png',
      price: 269,
      mrp: 359,
      priceLabel: '₹269 – ₹749',
      rating: 4.9,
      available: 21,
      sold: 19,
      pct: 48
    },
    {
      slug: 'crunchy-desi-ghee-thekua',
      name: 'Crunchy Desi Ghee Thekua (400g Jar)',
      cat: 'Signature Jar',
      catSlug: 'signature-jar',
      badge: '-10%',
      img: 'assest/Crunchy Thekua Images/Crunchy Thekua Images/Crunchy Thekua Jar  - 400GM/01.png',
      price: 299,
      mrp: 349,
      rating: 4.9,
      available: 18,
      sold: 44,
      pct: 71
    },
    {
      slug: 'traditional-2-flavour-combo',
      name: 'Travel Duo Pouch Combo (2×200g)',
      cat: 'Combo Pack',
      catSlug: 'combo-pack',
      badge: '-18%',
      img: 'assest/Combos Pack/Combos Pack/POUCH 200GM.png',
      price: 329,
      mrp: 399,
      rating: 4.9,
      available: 15,
      sold: 31,
      pct: 67
    },
    {
      slug: 'wheat-jaggery-thekua',
      name: 'Pure Organic Jaggery Family Jar',
      cat: 'Signature Jar',
      catSlug: 'signature-jar',
      badge: 'NEW',
      img: 'assest/Gur Thekua Images/Gur Thekua Images/Gur Thekua - 400GM - Jar/02.png',
      price: 279,
      mrp: 329,
      rating: 5.0,
      available: 12,
      sold: 38,
      pct: 76
    }
  ];

  var CATEGORIES = [
    { slug: 'all', label: 'All Products' },
    { slug: 'atta-thekua', label: 'Atta Thekua' },
    { slug: 'chhath-puja', label: 'Chhath Puja Special' },
    { slug: 'signature-jar', label: 'Signature Jars' },
    { slug: 'combo-pack', label: 'Combo Packs' }
  ];

  function mergeAdminCatalog() {
    try {
      var saved = JSON.parse(localStorage.getItem('gulgul_admin_data_v1') || 'null');
      if (!saved || !Array.isArray(saved.products)) return;
      saved.products.forEach(function (ap) {
        if (!ap.name || ap.status === 'Draft') return;
        var pn = ap.name.trim().toLowerCase();
        var exists = PRODUCTS.some(function (x) { return x.name.trim().toLowerCase() === pn || x.slug === ap.slug; });
        if (!exists) {
          var cs = String(ap.category || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
          PRODUCTS.unshift({
            slug: ap.slug || pn.replace(/[^a-z0-9]+/g, '-'),
            name: ap.name,
            cat: ap.category || 'Atta Thekua',
            catSlug: cs || 'atta-thekua',
            badge: ap.badge || 'NEW',
            img: String(ap.image || '').replace(/^\.\.\//, ''),
            price: Number(ap.price || 299),
            mrp: Number(ap.mrp || ap.price || 349),
            rating: Number(ap.rating || 5.0),
            available: Number(ap.stock || 20),
            sold: 10,
            pct: 40
          });
        }
      });
    } catch (_) {}
  }

  function init() {
    var root = document.querySelector('[data-shop-root]');
    if (!root) return;

    mergeAdminCatalog();

    var params = new URLSearchParams(window.location.search);
    var activeCat = params.get('cat') || 'all';
    if (!CATEGORIES.some(function (c) { return c.slug === activeCat; })) activeCat = 'all';
    var searchQ = (params.get('q') || '').trim().toLowerCase();
    var sortBy = 'featured';

    root.innerHTML =
      '<div class="ttc-shop__head">' +
        '<div>' +
          '<nav class="ttc-pd__crumbs"><a href="index.html">Home</a> <span>/</span> <span>Shop</span></nav>' +
          '<h1 class="ttc-shop__title" data-shop-title>Fresh Handmade Thekua Store</h1>' +
          '<p class="ttc-shop__sub" data-shop-count></p>' +
        '</div>' +
        '<div class="ttc-shop__controls">' +
          '<input type="search" class="ttc-shop__search" data-shop-search placeholder="Search thekua, combo, jar...">' +
          '<select class="ttc-shop__sort" data-shop-sort aria-label="Sort products">' +
            '<option value="featured">Sort: Featured</option>' +
            '<option value="price-asc">Price: Low to High</option>' +
            '<option value="price-desc">Price: High to Low</option>' +
            '<option value="rating">Top Rated</option>' +
          '</select>' +
        '</div>' +
      '</div>' +
      '<div class="ttc-shop__cats" data-shop-cats>' +
        CATEGORIES.map(function (c) {
          return '<button type="button" class="ttc-shop__cat' + (c.slug === activeCat ? ' is-active' : '') + '" data-cat="' + c.slug + '">' + c.label + '</button>';
        }).join('') +
      '</div>' +
      '<div class="ttc-shop__grid" data-shop-grid></div>';

    var gridEl = root.querySelector('[data-shop-grid]');
    var countEl = root.querySelector('[data-shop-count]');
    var titleEl = root.querySelector('[data-shop-title]');

    function syncWishHearts() {
      var wish = [];
      try { wish = JSON.parse(localStorage.getItem('gulgul_wish_v1') || '[]'); } catch (_) {}
      gridEl.querySelectorAll('.ttc-msp__card').forEach(function (card) {
        var name = (card.querySelector('.ttc-msp__name') || {}).textContent || '';
        var id = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
        var active = wish.some(function (w) { return w.id === id; });
        card.querySelectorAll('[data-wish-btn]').forEach(function (btn) {
          btn.classList.toggle('is-wished', active);
          btn.innerHTML = active ? '&#9829;' : '&#9825;';
        });
      });
    }

    function renderGrid() {
      var catObj = CATEGORIES.find(function (c) { return c.slug === activeCat; }) || CATEGORIES[0];
      titleEl.textContent = activeCat === 'all' ? 'Fresh Handmade Thekua Store' : catObj.label;

      var list = PRODUCTS.filter(function (p) {
        var matchCat = activeCat === 'all' || p.catSlug === activeCat;
        var matchQ = !searchQ || p.name.toLowerCase().indexOf(searchQ) >= 0 || p.cat.toLowerCase().indexOf(searchQ) >= 0;
        return matchCat && matchQ;
      });

      if (sortBy === 'price-asc') list.sort(function (a, b) { return a.price - b.price; });
      else if (sortBy === 'price-desc') list.sort(function (a, b) { return b.price - a.price; });
      else if (sortBy === 'rating') list.sort(function (a, b) { return b.rating - a.rating; });

      countEl.textContent = 'Showing ' + list.length + ' authentic Mithila product' + (list.length === 1 ? '' : 's');

      if (!list.length) {
        gridEl.innerHTML = '<div class="ttc-shop__empty"><h3>No products matched your filter</h3><p>Try another category or clear your search.</p></div>';
        return;
      }

      gridEl.innerHTML = list.map(function (p) {
        var priceHtml = p.priceLabel
          ? '<ins>' + p.priceLabel + '</ins>'
          : '<del>&#8377;' + p.mrp.toLocaleString('en-IN') + '</del> <ins>&#8377;' + p.price.toLocaleString('en-IN') + '</ins>';
        return '<article class="ttc-msp__card" data-slug="' + p.slug + '">' +
          '<div class="ttc-msp__media">' +
            '<span class="ttc-msp__badge">' + p.badge + '</span>' +
            '<img src="' + p.img + '" alt="' + p.name + '" loading="lazy">' +
            '<button type="button" class="ttc-msp__topwish" data-wish-btn title="Add to Wishlist" aria-label="Add to Wishlist">&#9825;</button>' +
          '</div>' +
          '<span class="ttc-msp__cat">' + p.cat + '</span>' +
          '<h4 class="ttc-msp__name">' + p.name + '</h4>' +
          '<div class="ttc-msp__stars" aria-label="' + p.rating + ' out of 5 stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>' +
          '<p class="ttc-msp__price">' + priceHtml + '</p>' +
          '<div class="ttc-msp__stock">' +
            '<div class="ttc-msp__stock-row"><span>Available: <b>' + p.available + '</b></span><span>Sold: <b>' + p.sold + '</b></span></div>' +
            '<div class="ttc-msp__bar"><i style="width:' + p.pct + '%"></i></div>' +
          '</div>' +
          '<div class="ttc-msp__actions">' +
            '<div class="ttc-msp__qty">' +
              '<button type="button" data-qty-dec aria-label="Decrease quantity">&minus;</button>' +
              '<span data-qty-val>1</span>' +
              '<button type="button" data-qty-inc aria-label="Increase quantity">+</button>' +
            '</div>' +
            '<button type="button" class="ttc-msp__btn" data-msp-add>ADD TO CART</button>' +
          '</div>' +
          '<a href="checkout.html?mode=buynow" class="ttc-msp__buy" data-msp-buy>BUY NOW &rarr;</a>' +
        '</article>';
      }).join('');

      syncWishHearts();
    }

    root.addEventListener('click', function (e) {
      var catBtn = e.target.closest('[data-cat]');
      if (catBtn) {
        activeCat = catBtn.getAttribute('data-cat');
        root.querySelectorAll('[data-cat]').forEach(function (b) { b.classList.toggle('is-active', b === catBtn); });
        try {
          var nextUrl = activeCat === 'all' ? 'shop.html' : 'shop.html?cat=' + encodeURIComponent(activeCat);
          window.history.replaceState(null, '', nextUrl);
        } catch (_) {}
        renderGrid();
        return;
      }

      var qBtn = e.target.closest('[data-qty-dec], [data-qty-inc]');
      if (qBtn) {
        var card = qBtn.closest('.ttc-msp__card');
        var valEl = card && card.querySelector('[data-qty-val]');
        if (!valEl) return;
        var cur = parseInt(valEl.textContent, 10) || 1;
        if (qBtn.hasAttribute('data-qty-dec') && cur > 1) valEl.textContent = String(cur - 1);
        if (qBtn.hasAttribute('data-qty-inc') && cur < 20) valEl.textContent = String(cur + 1);
      }
    });

    var shopSearch = root.querySelector('[data-shop-search]');
    shopSearch.value = searchQ;
    var searchDebounce = 0, searchFrame = 0, queuedSearch = '';
    function throttleSearchRender() {
      if (searchFrame) return;
      searchFrame = requestAnimationFrame(function () {
        searchFrame = 0;
        searchQ = queuedSearch;
        renderGrid();
      });
    }
    shopSearch.addEventListener('input', function (e) {
      queuedSearch = e.target.value.trim().toLowerCase();
      window.clearTimeout(searchDebounce);
      searchDebounce = window.setTimeout(throttleSearchRender, 220);
    });

    root.querySelector('[data-shop-sort]').addEventListener('change', function (e) {
      sortBy = e.target.value;
      renderGrid();
    });

    renderGrid();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
