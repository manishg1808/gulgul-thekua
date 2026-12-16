(function () {
  'use strict';
  function init() {
    var stage = document.querySelector('#signature-experience .signature-pin-stage');
    if (!stage || !window.gsap || !window.ScrollTrigger || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    window.gsap.registerPlugin(window.ScrollTrigger);
    var tl = window.gsap.timeline({scrollTrigger:{trigger:'#signature-experience',start:'top top',end:'+=180%',pin:true,pinSpacing:true,scrub:1.1,anticipatePin:1}});
    tl.to('.depth-grid',{scale:1.25,opacity:.65},0).to('.signature-emblem',{scale:1.24},0).to('.signature-light-sweep',{opacity:.95},.12).to('.sig-progress-fill',{scaleX:1},0).to('.sig-tl',{xPercent:12},0).to('.sig-tr',{xPercent:-14},0).to('.sig-bl',{xPercent:10},0).to('.sig-br',{xPercent:-10},0).to('.sig-phase-one',{y:-12,opacity:.25},.45).to('.sig-phase-two',{y:0,opacity:1},.5);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());
