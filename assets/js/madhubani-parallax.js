(function () {
  'use strict';
  function init() {
    var art = document.querySelector('[data-madhubani-parallax]');
    if (!art || !window.gsap || !window.ScrollTrigger || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.gsap.fromTo(art, { y: 34 }, { y: -34, ease: 'none', scrollTrigger: { trigger: art.closest('.ttc-madhubani'), start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());
