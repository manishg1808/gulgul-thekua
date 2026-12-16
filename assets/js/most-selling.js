/* Interactive quantity steppers, Add-to-Cart feedback & Sticky Horizontal Scroll for Most Selling Products */
(function () {
  'use strict';

  function fixImgPath(src) {
    return String(src || '').replace(/^\.\.\//, '');
  }

  function syncAdminProducts(grid) {
    try {
      var saved = JSON.parse(localStorage.getItem('gulgul_admin_data_v1') || 'null');
      if (!saved || !Array.isArray(saved.products)) return;
      var cards = Array.prototype.slice.call(grid.querySelectorAll('.ttc-msp__card'));
      cards.forEach(function (card) {
        var cname = ((card.querySelector('.ttc-msp__name') || {}).textContent || '').trim().toLowerCase();
        var match = saved.products.find(function (p) {
          var pn = String(p.name || '').trim().toLowerCase();
          return pn === cname || cname.indexOf(pn) >= 0 || pn.indexOf(cname) >= 0;
        });
        if (match) {
          card.setAttribute('data-slug', match.slug || '');
          card.style.display = (match.showOnHome === false || match.status === 'Draft') ? 'none' : '';
        }
      });
      // Append newly added Admin products toggled showOnHome = true
      saved.products.forEach(function (p) {
        if (p.showOnHome === false || p.status === 'Draft') return;
        var pn = String(p.name || '').trim().toLowerCase();
        var exists = cards.some(function (card) {
          var cname = ((card.querySelector('.ttc-msp__name') || {}).textContent || '').trim().toLowerCase();
          return pn === cname || cname.indexOf(pn) >= 0 || pn.indexOf(cname) >= 0;
        });
        if (!exists && p.name) {
          var el = document.createElement('article');
          el.className = 'ttc-msp__card';
          if (p.slug) el.setAttribute('data-slug', p.slug);
          el.innerHTML =
            '<div class="ttc-msp__media">' +
              '<span class="ttc-msp__badge">' + (p.badge || 'NEW') + '</span>' +
              '<img src="' + fixImgPath(p.image) + '" alt="' + p.name + '" loading="lazy" decoding="async">' +
              '<button type="button" class="ttc-msp__topwish" data-wish-btn title="Add to Wishlist" aria-label="Add to Wishlist">&#9825;</button>' +
            '</div>' +
            '<span class="ttc-msp__cat">' + (p.category || 'Atta Thekua') + '</span>' +
            '<h4 class="ttc-msp__name">' + p.name + '</h4>' +
            '<div class="ttc-msp__stars" aria-label="5 out of 5 stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>' +
            '<p class="ttc-msp__price">' + (p.mrp && p.mrp > p.price ? '<del>&#8377;' + p.mrp + '</del> ' : '') + '<ins>&#8377;' + (p.price || 299) + '</ins></p>' +
            '<div class="ttc-msp__stock"><div class="ttc-msp__stock-row"><span>Available: <b>' + (p.stock || 15) + '</b></span><span>Sold: <b>12</b></span></div><div class="ttc-msp__bar"><i style="width:60%"></i></div></div>' +
            '<div class="ttc-msp__actions"><div class="ttc-msp__qty"><button type="button" data-qty-dec aria-label="Decrease quantity">&minus;</button><span data-qty-val>1</span><button type="button" data-qty-inc aria-label="Increase quantity">+</button></div><button type="button" class="ttc-msp__btn" data-msp-add>ADD TO CART</button></div>' +
            '<a href="checkout.html?mode=buynow" class="ttc-msp__buy" data-msp-buy>BUY NOW &rarr;</a>';
          grid.appendChild(el);
        }
      });
    } catch (_) {}
  }

  function applyHomeSectionVisibility() {
    if (!document.querySelector('[data-story]')) return;
    try {
      var saved = JSON.parse(localStorage.getItem('gulgul_admin_data_v1') || 'null');
      var hs = saved && saved.settings && saved.settings.homeSections;
      if (!hs) return;
      var map = {
        hero: '[data-chapter="hero"]',
        categories: '[data-cat-sec]',
        story: '[data-chapter="drop"]',
        trending: '#trending-categories',
        shop: '#shop',
        about: '#about-gulgul',
        handpick: '#handpick-items',
        madhubani: '.ttc-madhubani',
        leadership: '#leadership-team',
        cta: '#order-cta',
        footer: 'footer#contact'
      };
      Object.keys(map).forEach(function (k) {
        var el = document.querySelector(map[k]);
        if (el) el.style.display = (hs[k] === false) ? 'none' : '';
      });
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    } catch (_) {}
  }

  function syncAdminCategories() {
    var trendGrid = document.querySelector('#trending-categories .ttc-trend__grid');
    if (!trendGrid) return;
    try {
      var saved = JSON.parse(localStorage.getItem('gulgul_admin_data_v1') || 'null');
      if (!saved || !Array.isArray(saved.categories)) return;
      var cards = Array.prototype.slice.call(trendGrid.querySelectorAll('.ttc-trend__card'));
      cards.forEach(function (card) {
        var cname = ((card.querySelector('.ttc-trend__name') || {}).textContent || '').trim().toLowerCase();
        var match = saved.categories.find(function (c) {
          var cn = String(c.name || c).trim().toLowerCase();
          return cn === cname || cname.indexOf(cn) >= 0 || cn.indexOf(cname) >= 0;
        });
        if (match && typeof match === 'object') {
          card.style.display = (match.showOnHome === false || match.status === 'Draft') ? 'none' : '';
          var img = card.querySelector('.ttc-trend__media img');
          if (img && match.image) img.src = fixImgPath(match.image);
          var desc = card.querySelector('.ttc-trend__desc');
          if (desc && match.desc) desc.textContent = match.desc;
          if (match.slug) card.href = 'shop.html?cat=' + encodeURIComponent(match.slug);
        }
      });
    } catch (_) {}
  }

  function init() {
    applyHomeSectionVisibility();
    syncAdminCategories();
    var grid = document.querySelector('[data-msp-grid]');
    if (!grid) return;

    syncAdminProducts(grid);

    grid.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-qty-dec], [data-qty-inc], [data-msp-add]');
      if (!btn) return;

      var card = btn.closest('.ttc-msp__card');
      if (!card) return;
      var valEl = card.querySelector('[data-qty-val]');
      var cur = valEl ? parseInt(valEl.textContent, 10) || 1 : 1;

      if (btn.hasAttribute('data-qty-dec')) {
        if (cur > 1 && valEl) valEl.textContent = String(cur - 1);
      } else if (btn.hasAttribute('data-qty-inc')) {
        if (cur < 20 && valEl) valEl.textContent = String(cur + 1);
      } else if (btn.hasAttribute('data-msp-add')) {
        var orig = btn.innerHTML;
        btn.classList.add('is-added');
        btn.textContent = 'ADDED (' + cur + ') \u2713';
        setTimeout(function () {
          btn.classList.remove('is-added');
          btn.innerHTML = orig;
        }, 1500);
      }
    });

    // Sticky horizontal slide: 4 cards visible initially, next 4 slide in from right on scroll
    var stage = document.querySelector('[data-msp-stage]');
    var viewport = document.querySelector('[data-msp-viewport]');
    if (stage && viewport && window.gsap && window.ScrollTrigger && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      window.gsap.to(grid, {
        x: function () {
          if (window.innerWidth <= 960) return 0;
          var diff = grid.scrollWidth - grid.clientWidth;
          return diff > 0 ? -diff : 0;
        },
        ease: 'none',
        scrollTrigger: {
          trigger: stage,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.6,
          invalidateOnRefresh: true
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
