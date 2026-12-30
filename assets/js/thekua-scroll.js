/* Scroll-controlled 3D Thekua -> Left-Side Openable Crunchy Jar -> Final Brass Dabba animation.
   Synchronized to user scroll via a single coordinated GSAP ScrollTrigger timeline. */
(function () {
  'use strict';

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    var story = document.querySelector('[data-story]');
    var originEl = document.querySelector('[data-thekua-origin]');
    var flyEl = document.querySelector('[data-fly-thekua]');
    var flyInner = document.querySelector('[data-fly-thekua-inner]');
    var flyShadow = document.querySelector('[data-fly-shadow]');
    var midDabbaEl = document.querySelector('[data-mid-dabba]');
    var midStripEl = document.querySelector('[data-mid-strip]');
    var midThekua = document.querySelector('[data-mid-thekua]');
    var midLid = document.querySelector('[data-mid-lid]');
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
      if (midLid) gsap.set(midLid, { x: 0, y: 0, rotation: 0 });
      if (midThekua) gsap.set(midThekua, { opacity: 0 });
      gsap.set(flyEl, { opacity: 0 });
      gsap.set(insideThekua, { opacity: 0 });
      return;
    }

    var heroPin = document.querySelector('[data-chapter="hero"] .ttc-chapter__pin');
    var catPin = document.querySelector('[data-cat-sec] .ttc-cat__pin');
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

    var tl = null;
    var m = {
      startX: 0, startY: 0, startW: 160, startH: 160,
      midX: 0, midY: 0, midScale: 0.75,
      endX: 0, endY: 0, endScale: 0.9,
      totalScroll: 2600
    };

    function measure() {
      var mobile = window.innerWidth <= 640;
      var or = heroPin ? rectInPin(originEl, heroPin) : originEl.getBoundingClientRect();

      m.startW = Math.max(84, or.width || 140);
      m.startH = Math.max(84, or.height || (m.startW * 675 / 661));
      m.startX = or.left + or.width / 2 - m.startW / 2;
      m.startY = or.top + or.height / 2 - m.startH / 2;

      if (midDabbaEl) {
        var mr = catPin ? rectInPin(midDabbaEl, catPin) : midDabbaEl.getBoundingClientRect();
        var midW = mr.width || 240;
        var midH = mr.height || (midW * 840 / 589);
        m.midScale = (midW * 0.58) / m.startW;
        m.midX = (mr.left + midW * 0.50) - m.startW / 2;
        m.midY = (mr.top + midH * 0.14) - m.startH / 2;
      } else {
        m.midX = m.startX * 0.5;
        m.midY = window.innerHeight * 0.36;
        m.midScale = 0.8;
      }

      if (mobile) {
        var dabbaRect = dropPin ? rectInPin(dabbaEl, dropPin) : dabbaEl.getBoundingClientRect();
        var dabbaW = dabbaRect.width || 240;
        var dabbaH = dabbaRect.height || (dabbaW * 924 / 951);
        var targetW = dabbaW * 0.62 * 0.82;
        m.endScale = targetW / m.startW;
        m.endX = (dabbaRect.left + dabbaW * 0.50) - m.startW / 2;
        m.endY = (dabbaRect.top + dabbaH * 0.22) - m.startH / 2;
        m.totalScroll = Math.max(Math.round(window.innerHeight * 3.8), dropEl.offsetTop + Math.round(dropEl.offsetHeight * 0.67));
      } else {
        var dr = dropPin ? rectInPin(dabbaEl, dropPin) : dabbaEl.getBoundingClientRect();
        var dabbaW = dr.width || 300;
        var dabbaH = dr.height || (dabbaW * 924 / 951);
        var targetW = dabbaW * 0.62 * 0.82;
        m.endScale = targetW / m.startW;
        m.endX = (dr.left + dabbaW * 0.50) - m.startW / 2;
        m.endY = (dr.top + dabbaH * 0.22) - m.startH / 2;
        m.totalScroll = Math.max(Math.round(window.innerHeight * 4.6), dropEl.offsetTop + Math.round(dropEl.offsetHeight * 0.67));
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
      var midLidOpenX = mobile ? -38 : -64;
      var midLidOpenY = mobile ? -62 : -92;
      var lidOpenX = mobile ? 115 : 210;
      var lidOpenY = mobile ? -95 : -150;

      var midState = window.ttcMidJarState = window.ttcMidJarState || {
        spinY: 0, lidOpen: 0, thekuaY: 1.45, thekuaOpacity: 0, thekuaRotZ: -0.18, thekuaScale: 1, squash: 1
      };
      var brassState = window.ttcBrassState = window.ttcBrassState || { opacity: 0, spinY: 0 };

      // Initial state: Pure plate in Hero, Crunchy Jar closed, Brass Dabba closed
      gsap.set(flyEl, { x: m.startX, y: m.startY, scale: 0.94, opacity: 0 });
      gsap.set(flyInner, { rotateX: 4, rotateY: -6, rotateZ: -4 });
      gsap.set(flyShadow, { opacity: 0.7, scale: 1 });
      if (midDabbaEl) gsap.set(midDabbaEl, { scale: 1 });
      if (midStripEl) gsap.set(midStripEl, { xPercent: 0 });
      if (midLid) gsap.set(midLid, { x: 0, y: 0, rotation: 0 });
      if (midThekua) gsap.set(midThekua, { y: -70, scale: 1.05, rotation: -10, opacity: 0 });
      gsap.set(midState, { spinY: 0, lidOpen: 0, thekuaY: 1.45, thekuaOpacity: 0, thekuaRotZ: -0.18, thekuaScale: 1, squash: 1 });
      gsap.set(brassState, { opacity: 0, spinY: 0 });
      gsap.set(insideThekua, { y: -70, scale: 1.04, rotation: -12, opacity: 0 });
      gsap.set(dabbaEl, { scaleX: 1, scaleY: 1, rotateY: 0 });
      gsap.set(lidEl, { x: 0, y: 0, rotation: 0, scale: 1, opacity: 0 });
      if (closedEl) gsap.set(closedEl, { opacity: 1 });

      tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: story,
          start: 'top top',
          end: function () { return '+=' + m.totalScroll; },
          // Lenis already smooths physical scroll input; keep ScrollTrigger catch-up
          // short so the flying object does not visibly lag behind the finger/wheel.
          // A longer catch-up gives the scroll driven object a soft, cinematic glide.
          scrub: 0.42,
          invalidateOnRefresh: true,
          onRefresh: measure
        }
      });

      // 0 - 4: At rest on Hero plate
      tl.to({}, { duration: 4 }, 0);

      // 4 - 19: Emerge from Hero plate -> fly toward Sticky Crunchy Jar while its yellow lid OPENS
      tl.to(flyEl, { opacity: 1, duration: 3.5, ease: 'power1.out' }, 4)
        .to(flyEl, {
          x: function () { return m.startX - (mobile ? 12 : 48); },
          y: function () { return m.startY - 34; },
          scale: 1.08,
          duration: 6,
          ease: 'power2.out'
        }, 5)
        .to(flyInner, {
          rotateX: 22,
          rotateY: -45,
          rotateZ: 28,
          duration: 6,
          ease: 'power2.out'
        }, 5)
        .to(flyEl, {
          x: function () { return m.midX; },
          y: function () { return m.midY; },
          scale: function () { return m.midScale; },
          duration: 9,
          ease: 'sine.inOut'
        }, 11)
        .to(flyInner, {
          rotateX: 14,
          rotateY: 180,
          rotateZ: 180,
          duration: 9,
          ease: 'sine.inOut'
        }, 11);

      // Yellow lid of Crunchy Jar opens up & tilts left (10 - 19)
      tl.to(midState, { lidOpen: 1, duration: 9, ease: 'power2.out' }, 10);
      if (midLid) {
        tl.to(midLid, {
          x: midLidOpenX,
          y: midLidOpenY,
          rotation: -28,
          duration: 9,
          ease: 'power2.out'
        }, 10);
      }

      // 19 - 27: Hand off to 3D Crunchy Jar -> drop INSIDE open jar & bounce!
      tl.to(flyEl, { opacity: 0, duration: 0.45, ease: 'none' }, 19.8)
        .set(midState, { thekuaOpacity: 1, thekuaY: 1.45, thekuaScale: 1, thekuaRotZ: -0.18 }, 20)
        .to(midState, { thekuaY: 0.45, thekuaScale: 0.92, thekuaRotZ: 0.08, duration: 4.5, ease: 'power2.in' }, 20)
        .to(midState, { thekuaY: 0.68, duration: 1.8, ease: 'sine.out' }, 24.5)
        .to(midState, { thekuaY: 0.52, thekuaScale: 0.9, thekuaRotZ: 0, duration: 1.7, ease: 'sine.inOut' }, 26.3)
        // Entire 3D bottle (body + lid + label) rolls 360deg smoothly around Y axis
        .to(midState, { spinY: Math.PI * 2, duration: 16, ease: 'sine.inOut' }, 22)
        .to(midState, { squash: 0.96, duration: 1.8, ease: 'power2.out' }, 24.5)
        .to(midState, { squash: 1, duration: 2.2, ease: 'elastic.out(1, 0.5)' }, 26.3);

      if (midThekua) {
        tl.to(midThekua, { opacity: 1, duration: 0.45, ease: 'none' }, 19.8)
          .to(midThekua, { y: 34, scale: 0.92, rotation: 4, duration: 4.5, ease: 'power2.in' }, 20)
          .to(midThekua, { y: 12, duration: 1.8, ease: 'sine.out' }, 24.5)
          .to(midThekua, { y: 26, scale: 0.9, rotation: 0, duration: 1.7, ease: 'sine.inOut' }, 26.3);
      }
      if (midStripEl) {
        tl.to(midStripEl, { xPercent: -75, duration: 16, ease: 'sine.inOut' }, 22);
      }
      if (midDabbaEl) {
        tl.to(midDabbaEl, { scale: 0.965, duration: 1.8, ease: 'power2.out' }, 24.5)
          .to(midDabbaEl, { scale: 1, duration: 2.2, ease: 'elastic.out(1, 0.5)' }, 26.3);
      }

      // 28 - 33: Calm beat so user clearly sees Thekua inside the open Crunchy Jar
      tl.to({}, { duration: 5 }, 28);

      // 33 - 40: Clearly rises back OUT of Crunchy Jar, hands off to flyEl, & yellow lid closes!
      tl.to(midState, { thekuaY: 1.55, thekuaScale: 1.08, thekuaRotZ: -0.25, duration: 6.5, ease: 'power2.out' }, 33)
        .to(midState, { thekuaOpacity: 0, duration: 0.45, ease: 'none' }, 39.5)
        .set(flyEl, { x: m.midX, y: m.midY - 40 }, 39.5)
        .to(flyEl, { opacity: 1, duration: 0.45, ease: 'none' }, 39.5)
        .to(midState, { lidOpen: 0, duration: 7, ease: 'power2.inOut' }, 39);

      if (midThekua) {
        tl.to(midThekua, { y: -92, scale: 1.08, rotation: -14, duration: 6.5, ease: 'power2.out' }, 33)
          .to(midThekua, { opacity: 0, duration: 0.45, ease: 'none' }, 39.5);
      }
      if (midLid) {
        tl.to(midLid, {
          x: 0,
          y: 0,
          rotation: 0,
          duration: 7,
          ease: 'power2.inOut'
        }, 39);
      }

      // Final Brass Dabba stays stationary (only lid opens/closes + subtle landing bounce)

      // 39.5 - 62: Fly from Crunchy Jar -> Final Brass Dabba while Brass lid opens
      tl.to(flyEl, {
        x: function () { return m.endX; },
        y: function () { return m.endY - (mobile ? 95 : 135); },
        scale: function () { return m.endScale * 1.05; },
        duration: 22.5,
        ease: 'sine.inOut'
      }, 39.5)
        .to(flyInner, {
          rotateX: 28,
          rotateY: 360,
          rotateZ: 342,
          duration: 22.5,
          ease: 'sine.inOut'
        }, 39.5)
        .to(flyShadow, { opacity: 0.25, scale: 0.7, duration: 22.5 }, 39.5);

      // Final Brass Dabba lid opens smoothly to the right side (45 - 59)
      tl.set(lidEl, { opacity: 1 }, 45);
      if (closedEl) {
        tl.to(closedEl, { opacity: 0, duration: 3, ease: 'none' }, 45);
      }
      tl.to(lidEl, {
        x: lidOpenX,
        y: lidOpenY,
        rotation: 28,
        scale: 0.96,
        duration: 14,
        ease: 'power2.out'
      }, 46);

      // 62 - 76: Drop INSIDE Final Brass Dabba (behind front rim) & bounce
      tl.to(flyEl, { opacity: 0, duration: 0.35, ease: 'none' }, 61.8)
        .to(insideThekua, { opacity: 1, duration: 0.35, ease: 'none' }, 61.8)
        .to(insideThekua, {
          y: 22,
          scale: 0.88,
          rotation: 4,
          duration: 8,
          ease: 'power2.in'
        }, 62)
        .to(insideThekua, { y: 2, duration: 3, ease: 'sine.out' }, 70)
        .to(insideThekua, { y: 18, scale: 0.86, rotation: 0, duration: 3, ease: 'sine.inOut' }, 73)
        .to(dabbaEl, { scaleY: 0.965, scaleX: 1.022, duration: 3, ease: 'power2.out' }, 70)
        .to(dabbaEl, { scaleY: 1, scaleX: 1, duration: 4, ease: 'elastic.out(1, 0.5)' }, 73)
        .to(flyShadow, { opacity: 0, duration: 2 }, 62);

      // 76 - 81: Short settle beat inside open Brass Dabba
      tl.to({}, { duration: 5 }, 76);

      // 76 - 88: Final Brass lid closes & seals into 9.jpg
      tl.to(lidEl, {
        x: 0,
        y: 0,
        rotation: 0,
        scale: 1,
        duration: 8.5,
        ease: 'power3.inOut'
      }, 76)
        .to(insideThekua, { opacity: 0, duration: 2, ease: 'none' }, 82);
      if (closedEl) {
        tl.to(closedEl, { opacity: 1, duration: 2.5, ease: 'power1.inOut' }, 84.5);
      }
      tl.to(lidEl, { opacity: 0, duration: 2, ease: 'none' }, 85.5)
        .to(dabbaEl, { scaleY: 0.985, scaleX: 1.01, duration: 1.5, ease: 'power1.out' }, 87)
        .to(dabbaEl, { scaleY: 1, scaleX: 1, duration: 1.5, ease: 'sine.out' }, 88.5);

      // 89 - 100: Keep closed Brass Dabba sealed cleanly (100% no empty open base!)
      tl.to({}, { duration: 11 }, 89);
    }

    buildTimeline();

    // About Gulgul Thekua (4.webp) expands smoothly from compact width to full 100% width on scroll
    var aboutExpand = document.querySelector('[data-about-expand]');
    if (aboutExpand) {
      gsap.fromTo(
        aboutExpand,
        { width: '78%', borderRadius: '26px' },
        {
          width: '100%',
          borderRadius: '0px',
          ease: 'none',
          scrollTrigger: {
            trigger: aboutExpand,
            start: 'top 88%',
            end: 'top 25%',
            scrub: 0.55
          }
        }
      );
    }

    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        buildTimeline();

        // About Gulgul Thekua (4.webp) expands smoothly from compact width to full 100% width on scroll
        var aboutExpand = document.querySelector('[data-about-expand]');
        if (aboutExpand) {
          gsap.fromTo(
            aboutExpand,
            { width: '78%', borderRadius: '26px' },
            {
              width: '100%',
              borderRadius: '0px',
              ease: 'none',
              scrollTrigger: {
                trigger: aboutExpand,
                start: 'top 88%',
                end: 'top 25%',
                scrub: 0.55
              }
            }
          );
        }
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
