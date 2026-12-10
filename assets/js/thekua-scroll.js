/* Scroll-controlled 3D Thekua -> Traditional Brass Dabba animation.
   Synchronized to user scroll via a single coordinated GSAP ScrollTrigger timeline. */
(function () {
  'use strict';

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    var story = document.querySelector('[data-story]');
    var heroRight = document.querySelector('.ttc-hero__right');
    var originEl = document.querySelector('[data-thekua-origin]');
    var flyEl = document.querySelector('[data-fly-thekua]');
    var flyInner = document.querySelector('[data-fly-thekua-inner]');
    var flyShadow = document.querySelector('[data-fly-shadow]');
    var dropEl = document.querySelector('[data-chapter="drop"]');
    var dabbaEl = document.querySelector('[data-dabba]');
    var slotEl = document.querySelector('[data-dabba-slot]');
    var insideThekua = document.querySelector('[data-dabba-thekua]');
    var lidEl = document.querySelector('[data-dabba-lid]');
    var closedEl = document.querySelector('[data-dabba-closed]');

    if (!story || !originEl || !flyEl || !flyInner || !dropEl || !dabbaEl || !slotEl || !insideThekua || !lidEl) return;

    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      gsap.set(lidEl, { x: 0, y: 0, rotation: 0, opacity: 0 });
      if (closedEl) gsap.set(closedEl, { opacity: 1 });
      gsap.set(flyEl, { opacity: 0 });
      gsap.set(insideThekua, { opacity: 0 });
      return;
    }

    var tl = null;
    var m = { startX: 0, startY: 0, startW: 160, startH: 125, endX: 0, endY: 0, endScale: 0.9 };

    var heroPin = document.querySelector('[data-chapter="hero"] .ttc-chapter__pin');
    var dropPin = dropEl.querySelector('.ttc-chapter__pin');

    function rectInPin(el, pin) {
      var x = 0, y = 0, cur = el;
      while (cur && cur !== pin) {
        x += cur.offsetLeft;
        y += cur.offsetTop;
        cur = cur.offsetParent;
      }
      var pinLeft = pin ? pin.getBoundingClientRect().left : 0;
      return { left: pinLeft + x, top: y, width: el.offsetWidth, height: el.offsetHeight };
    }

    function measure() {
      var mobile = window.innerWidth <= 640;
      var or = heroPin ? rectInPin(originEl, heroPin) : originEl.getBoundingClientRect();

      m.startW = Math.max(84, or.width || 140);
      m.startH = Math.max(84, or.height || (m.startW * 675 / 661));
      m.startX = or.left + or.width / 2 - m.startW / 2;
      m.startY = or.top + or.height / 2 - m.startH / 2;

      if (mobile) {
        var dabbaRect = dabbaEl.getBoundingClientRect();
        var dabbaW = dabbaRect.width || 240;
        var dabbaH = dabbaRect.height || (dabbaW * 924 / 951);
        var targetW = dabbaW * 0.62 * 0.82;
        m.endScale = targetW / m.startW;
        m.endX = (dabbaRect.left + dabbaW * 0.50) - m.startW / 2;
        // On unpinned mobile, dabba sits around ~48% of viewport when scrolled to 62% of timeline
        m.endY = (window.innerHeight * 0.44) - m.startH / 2;
      } else {
        var dr = dropPin ? rectInPin(dabbaEl, dropPin) : dabbaEl.getBoundingClientRect();
        var dabbaW = dr.width || 300;
        var dabbaH = dr.height || (dabbaW * 924 / 951);
        var targetW = dabbaW * 0.62 * 0.82;
        m.endScale = targetW / m.startW;
        m.endX = (dr.left + dabbaW * 0.50) - m.startW / 2;
        m.endY = (dr.top + dabbaH * 0.22) - m.startH / 2;
      }

      flyEl.style.width = m.startW + 'px';
      flyEl.style.height = m.startH + 'px';
    }

    function buildTimeline() {
      if (tl) {
        if (tl.scrollTrigger) tl.scrollTrigger.kill();
        tl.kill();
      }
      measure();

      var mobile = window.innerWidth <= 640;
      var lidOpenX = mobile ? 115 : 210;
      var lidOpenY = mobile ? -95 : -150;

      // Set initial rest state (Scene 1: 0-14%): Pure plate in Hero, Dabba starts CLOSED
      gsap.set(flyEl, { x: m.startX, y: m.startY, scale: 0.94, opacity: 0 });
      gsap.set(flyInner, { rotateX: 4, rotateY: -6, rotateZ: -4 });
      gsap.set(flyShadow, { opacity: 0.7, scale: 1 });
      gsap.set(insideThekua, { y: -70, scale: 1.04, rotation: -12, opacity: 0 });
      gsap.set(dabbaEl, { scaleX: 1, scaleY: 1 });
      gsap.set(lidEl, { x: 0, y: 0, rotation: 0, scale: 1, opacity: 0 });
      if (closedEl) gsap.set(closedEl, { opacity: 1 });

      // Total timeline duration = 100 units (1 unit = 1% scroll progress)
      tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: story,
          start: 'top top',
          end: function () { return '+=' + Math.round(window.innerHeight * (window.innerWidth <= 640 ? 1.45 : 3.35)); },
          scrub: 0.65,
          invalidateOnRefresh: true,
          onRefresh: measure
        }
      });

      // Scene 1 (0 - 4): Pure plate at rest in hero right-side
      tl.to({}, { duration: 4 }, 0);

      // Scene 2 (4 - 30): Matching thekua lifts & emerges directly out of the front-right of the plate while plate is still visible
      tl.to(flyEl, { opacity: 1, duration: 5, ease: 'power1.out' }, 4)
        .to(flyEl, {
          x: function () { return m.startX - (mobile ? 12 : 48); },
          y: function () { return m.startY - 36; },
          scale: 1.1,
          duration: 24,
          ease: 'power2.out'
        }, 6)
        .to(flyInner, {
          rotateX: 24,
          rotateY: -45,
          rotateZ: 28,
          duration: 24,
          ease: 'power2.out'
        }, 6);

      // Scene 3 (30 - 65): Realistic falling + Dabba LID OPENS as Thekua approaches
      var midX = function () { return (m.startX + m.endX) * 0.5 + (mobile ? 28 : 65); };
      var midY = function () { return m.startY + (m.endY - m.startY) * 0.48; };
      var approachY = function () { return m.endY - (mobile ? 95 : 135); };

      tl.to(flyEl, {
          x: midX,
          y: midY,
          scale: 1.04,
          duration: 17,
          ease: 'sine.inOut'
        }, 30)
        .to(flyEl, {
          x: function () { return m.endX; },
          y: approachY,
          scale: function () { return m.endScale * 1.05; },
          duration: 15,
          ease: 'power1.in'
        }, 47)
        .to(flyInner, {
          rotateX: 46,
          rotateY: 190,
          rotateZ: 195,
          duration: 17,
          ease: 'sine.inOut'
        }, 30)
        .to(flyInner, {
          rotateX: 28,
          rotateY: 360,
          rotateZ: 342,
          duration: 15,
          ease: 'power1.out'
        }, 47)
        .to(flyShadow, { opacity: 0.25, scale: 0.7, duration: 32 }, 30);

      // Lid opens smoothly and moves properly aside to the right (35% -> 56%) as the Thekua arrives
      tl.set(lidEl, { opacity: 1 }, 35);
      if (closedEl) {
        tl.to(closedEl, { opacity: 0, duration: 3, ease: 'none' }, 35);
      }
      tl.to(lidEl, {
          x: lidOpenX,
          y: lidOpenY,
          rotation: 28,
          scale: 0.96,
          duration: 20,
          ease: 'power2.out'
        }, 36);

      // Scene 4 (60 - 76): Hand off to insideThekua (z-18, behind dabba__front z-25), drop INSIDE & bounce
      tl.set(flyEl, { opacity: 0 }, 62)
        .set(insideThekua, { opacity: 1 }, 62)
        .to(insideThekua, {
          y: 22,
          scale: 0.88,
          rotation: 4,
          duration: 8,
          ease: 'power2.in'
        }, 62)
        // Subtle bounce inside the brass bowl
        .to(insideThekua, {
          y: 2,
          duration: 3,
          ease: 'sine.out'
        }, 70)
        .to(insideThekua, {
          y: 18,
          scale: 0.86,
          rotation: 0,
          duration: 3,
          ease: 'sine.inOut'
        }, 73)
        // Subtle dabba impact response
        .to(dabbaEl, { scaleY: 0.965, scaleX: 1.022, duration: 3, ease: 'power2.out' }, 70)
        .to(dabbaEl, { scaleY: 1, scaleX: 1, duration: 4, ease: 'elastic.out(1, 0.5)' }, 73)
        .to(flyShadow, { opacity: 0, duration: 2 }, 62);

      // Scene 4b (76 - 81): Short beat while settled inside the open container
      tl.to({}, { duration: 5 }, 76);

      // Scene 5 (81 - 98): As soon as Thekua is inside, engraved brass lid swings back & closes cleanly into 9.jpg
      tl.to(lidEl, {
          x: 0,
          y: 0,
          rotation: 0,
          scale: 1,
          duration: 12,
          ease: 'power3.inOut'
        }, 81)
        .to(insideThekua, { opacity: 0, duration: 2.5, ease: 'none' }, 89);
      if (closedEl) {
        tl.to(closedEl, { opacity: 1, duration: 3, ease: 'power1.inOut' }, 93);
      }
      tl.to(lidEl, { opacity: 0, duration: 2, ease: 'none' }, 94.5)
        // Subtle final settle on lid close
        .to(dabbaEl, { scaleY: 0.985, scaleX: 1.01, duration: 1.5, ease: 'power1.out' }, 96.5)
        .to(dabbaEl, { scaleY: 1, scaleX: 1, duration: 2, ease: 'sine.out' }, 98);
    }

    buildTimeline();

    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        buildTimeline();
        ScrollTrigger.refresh();
      }, 180);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
