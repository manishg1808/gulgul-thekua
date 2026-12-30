(function () {
  'use strict';
  function init() {
    var heading = document.querySelector('#ttc-hero-title');
    if (!heading || !window.gsap || heading.dataset.headingSplit) return;
    heading.dataset.headingSplit = 'true';
    var text = heading.textContent.replace(/\s+/g, ' ').trim();
    heading.textContent = '';
    Array.from(text).forEach(function (character) {
      if (character === ' ') {
        heading.appendChild(document.createTextNode(' '));
        return;
      }
      var span = document.createElement('span');
      span.className = 'ttc-heading-char';
      span.textContent = character;
      heading.appendChild(span);
    });
    var chars = heading.querySelectorAll('.ttc-heading-char');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.gsap.set(chars, { clearProps: 'all' });
      return;
    }
    window.gsap.from(chars, {
      y: -300,
      opacity: 0,
      stagger: 0.035,
      duration: 0.8,
      ease: 'bounce.out',
      delay: 0.2,
      clearProps: 'transform,opacity'
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());
