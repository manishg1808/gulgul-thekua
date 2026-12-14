/* Interactive quantity steppers, Add-to-Cart feedback & Sticky Horizontal Scroll for Most Selling Products */
(function () {
  'use strict';

  function init() {
    var grid = document.querySelector('[data-msp-grid]');
    if (!grid) return;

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
