/* Interactive quantity steppers, Add-to-Cart feedback & Sticky Horizontal Scroll for Most Selling Products */
(function () {
  'use strict';

  function fixImgPath(src) {
    return String(src || '').replace(/^\.\.\//, '');
  }

  function syncAdminProducts(grid) {
    try {
      var saved = catalog;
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
            cleanMarkup('<div class="ttc-msp__media">' +
              '<span class="ttc-msp__badge">' + (p.badge || 'NEW') + '</span>' +
              '<img src="' + fixImgPath(p.image) + '" alt="' + p.name + '" loading="lazy" decoding="async">' +
              '<button type="button" class="ttc-msp__topwish" data-wish-btn title="Add to Wishlist" aria-label="Add to Wishlist">&#9825;</button>' +
            '</div>' +
            '<span class="ttc-msp__cat">' + (p.category || 'Atta Thekua') + '</span>' +
            '<h4 class="ttc-msp__name">' + p.name + '</h4>' +
            '<div class="ttc-msp__stars" aria-label="5 out of 5 stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>' +
            '<p class="ttc-msp__price">' + (p.mrp && p.mrp > p.price ? '<del>&#8377;' + p.mrp + '</del> ' : '') + '<ins>&#8377;' + (p.price || 299) + '</ins></p>' +
            '<div class="ttc-msp__stock"><div class="ttc-msp__stock-row"><span>Available: <b>' + (p.stock) + '</b></span><span>Sold: <b>' + p.sold + '</b></span></div><div class="ttc-msp__bar"><i style="width:60%"></i></div></div>' +
            '<div class="ttc-msp__actions"><div class="ttc-msp__qty"><button type="button" data-qty-dec aria-label="Decrease quantity">&minus;</button><span data-qty-val>1</span><button type="button" data-qty-inc aria-label="Increase quantity">+</button></div><button type="button" class="ttc-msp__btn" data-msp-add>ADD TO CART</button></div>' +
            '<a href="checkout.html?mode=buynow" class="ttc-msp__buy" data-msp-buy>BUY NOW &rarr;</a>');
          grid.appendChild(el);
        }
      });
    } catch (_) {}
  }

  function applyHomeSectionVisibility() {

    try {
      var saved = catalog;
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

  function syncAdminCategories(){
    for(const [gridSelector,cardSelector,title,description] of [
      ['.ttc-cat__grid','.ttc-cat__item','.ttc-cat__label','.ttc-cat__sub'],
      ['.ttc-trend__grid','.ttc-trend__card','.ttc-trend__name','.ttc-trend__desc']
    ]){
      const grid=document.querySelector(gridSelector);
      const template=grid?.querySelector(cardSelector);
      if(!template)continue;
      grid.replaceChildren(...catalog.categories.filter(c=>c.showOnHome).map(c=>{
        const card=template.cloneNode(true);
        card.href='shop.html?cat='+encodeURIComponent(c.slug);
        card.querySelector(title).textContent=c.name;
        card.querySelector(description).textContent=c.desc||'';
        const image=card.querySelector('img');
        image.src=c.image;
        image.alt=c.name;
        return card;
      }));
    }
  }

  function syncHandpickImages(){
    const section=document.getElementById('handpick-items');
    if(!section)return;

    const products=new Map(catalog.products.map(product=>[product.slug,product]));
    for(const card of section.querySelectorAll('[data-handpick-product]')){
      const product=products.get(card.dataset.handpickProduct);
      const image=card.querySelector('img');
      if(!product?.image){
        if(card.matches('.ttc-hp__item'))card.remove();
        else image.remove();
        continue;
      }
      image.alt=product.name;
      image.src=product.image;
    }
  }

  let catalog;
  async function init() {
    catalog=await window.storeReady;
    if(!catalog)return;
    const plate=document.querySelector('#about-gulgul .ttc-fm-about__plate');
    const aboutImage=catalog.settings?.aboutImage;
    if(plate && /^assets\/uploads\/[a-f0-9]{24}\.(jpg|png|webp)$/.test(aboutImage)){
      const original=plate.src;
      plate.addEventListener('error',()=>{plate.src=original},{once:true});
      plate.src=aboutImage;
    }
    applyHomeSectionVisibility();
    syncAdminCategories();
    syncHandpickImages();
    var grid = document.querySelector('[data-msp-grid]');
    if (!grid) return;

    grid.replaceChildren();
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
          btn.innerHTML = cleanMarkup(orig);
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
