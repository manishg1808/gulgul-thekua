/* Originkit-inspired 3D Ring Turntable Carousel for Our Leadership Team
   - Right side: 3D ring of alternating Founder & Co-Founder cards with idle drift,
     drag/flick physics, click-to-front, arrow-key nav, and 3D hover tilt + sheen.
   - Left side: Hovering (or bringing to front) any card animates that leader's story. */
(function () {
  'use strict';

  function init() {
    var sec = document.querySelector('[data-lead-sec]');
    var stage = document.querySelector('[data-lead-stage]');
    var track = document.querySelector('[data-lead-track]');
    var contentBox = document.querySelector('[data-lead-content]');
    if (!sec || !stage || !track || !contentBox) return;

    var LEADERS = [
      {
        id: 'vinay',
        role: 'Founder — Vinay Kumar',
        heading: 'Rooted in Bihar, Made with Love',
        p1: '<strong>Gulgulthekua</strong> was created to preserve and celebrate the authentic taste of traditional Bihari snacks. Each recipe reflects the warmth and purity of Bihar\u2019s food culture.',
        p2: 'Vinay\u2019s vision is to bring homemade flavors to people everywhere while maintaining trust, authenticity, and premium quality.',
        sig: '\u2014 Founder, Gulgulthekua Bihari Snacks'
      },
      {
        id: 'priyanka',
        role: 'Co-Founder — Priyanka Singh',
        heading: 'The Heart Behind the Flavours',
        p1: 'Priyanka brings emotional warmth and culinary creativity to Gulgulthekua, ensuring every snack tastes like home-made love.',
        p2: 'Her dedication to quality, hygiene, and authentic ingredients strengthens the brand\u2019s promise of traditional taste in every bite.',
        sig: '\u2014 Co-Founder, Gulgulthekua Bihari Snacks'
      }
    ];

    var SHOTS = [
      { leader: 0, image: 'assets/img/founder-vinay.jpg', pos: '50% 15%' },
      { leader: 1, image: 'assets/img/cofounder-priyanka.jpg', pos: '50% 12%' }
    ];

    var n = SHOTS.length;
    var CARD_W = 224, CARD_H = 304, SPREAD = 128, STAGE_W = 460, STAGE_H = 340;
    var DEPTH = 44, LEAN = 22, PULL = 135, TOSS = 150, MOST = 1, BASE = 780, SINK = 42;
    var ANGLE = [-3.2, 3.6];
    var PERIOD = [5.2, 6.4];
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
    function mix(a, b, t) { return a + (b - a) * t; }
    function out(t) { return 1 - Math.pow(1 - t, 5); }
    function wrapIndex(t) { return ((Math.round(t) % n) + n) % n; }

    var activeLeader = -1;
    var roleEl = contentBox.querySelector('[data-lead-role]');
    var headEl = contentBox.querySelector('[data-lead-heading]');
    var p1El = contentBox.querySelector('[data-lead-p1]');
    var p2El = contentBox.querySelector('[data-lead-p2]');
    var sigEl = contentBox.querySelector('[data-lead-sig]');
    var animEls = [roleEl, headEl, p1El, p2El, sigEl].filter(Boolean);

    function showLeader(idx, animate) {
      var lid = SHOTS[idx] ? SHOTS[idx].leader : 0;
      if (lid === activeLeader) return;
      activeLeader = lid;
      var data = LEADERS[lid];
      if (!data) return;

      if (roleEl) roleEl.textContent = data.role;
      if (headEl) headEl.textContent = data.heading;
      if (p1El) p1El.innerHTML = data.p1;
      if (p2El) p2El.textContent = data.p2;
      if (sigEl) sigEl.textContent = data.sig;

      if (animate && !still && window.gsap) {
        window.gsap.killTweensOf(animEls);
        window.gsap.fromTo(
          animEls,
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.62, stagger: 0.045, ease: 'power2.out', clearProps: 'transform' }
        );
      } else if (animate && !still) {
        contentBox.classList.remove('is-swap');
        void contentBox.offsetWidth;
        contentBox.classList.add('is-swap');
      }
    }

    var slots = [];
    var cards = [];
    var sheens = [];

    SHOTS.forEach(function (shot, i) {
      var slot = document.createElement('div');
      slot.className = 'car-slot';
      slot.dataset.front = i === 0 ? 'true' : 'false';

      var floater = document.createElement('div');
      floater.className = 'car-float';
      floater.style.animationDuration = PERIOD[i % PERIOD.length] + 's';

      var card = document.createElement('div');
      card.className = 'car-card';
      card.style.backgroundImage = 'url("' + shot.image + '")';
      card.style.backgroundPosition = shot.pos;

      var sheen = document.createElement('span');
      sheen.className = 'car-sheen';
      sheen.setAttribute('aria-hidden', 'true');

      card.appendChild(sheen);
      floater.appendChild(card);
      slot.appendChild(floater);
      track.appendChild(slot);

      slots.push(slot);
      cards.push(card);
      sheens.push(sheen);

      // Smooth hover-to-front + animated story on left
      var hoverTimer = 0;
      card.addEventListener('pointerenter', function () {
        if (held) return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(function () {
          showLeader(i, true);
          var at = Math.round(turn);
          if (wrapIndex(at) !== i) {
            var d = (((i - wrapIndex(at)) % n) + n) % n;
            if (d > n / 2) d -= n;
            glide(at + d);
          }
        }, 45);
      });
      card.addEventListener('pointerleave', function () {
        clearTimeout(hoverTimer);
        card.style.transform = '';
        sheen.style.backgroundImage = '';
      });
      card.addEventListener('pointermove', function (e) {
        if (held || still) return;
        var b = card.getBoundingClientRect();
        var sx = clamp(((e.clientX - b.left) / b.width) * 2 - 1, -1, 1);
        var sy = clamp(((e.clientY - b.top) / b.height) * 2 - 1, -1, 1);
        var deep = SINK / 100;
        var max = deep * 11;
        var rx = -sy * max;
        var ry = sx * max;
        var px = ((sx + 1) / 2) * 100;
        var py = ((sy + 1) / 2) * 100;
        card.style.transform = 'translateZ(' + (-8 * deep * fit).toFixed(2) + 'px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
        sheen.style.backgroundImage =
          'radial-gradient(44% 36% at ' + px.toFixed(1) + '% ' + py.toFixed(1) + '%, rgba(9,14,28,0.18) 0%, rgba(9,14,28,0) 100%),' +
          'radial-gradient(54% 44% at ' + (100 - px).toFixed(1) + '% ' + (100 - py).toFixed(1) + '%, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 100%)';
      });
    });

    var fit = 1;
    var turn = 0;
    var raf = 0;
    var drag = null;
    var held = false;
    var front = 0;

    function layoutSize() {
      var w = stage.clientWidth || 460;
      var h = stage.clientHeight || 340;
      fit = Math.max(0.45, Math.min(w / STAGE_W, h / STAGE_H));
      var cw = CARD_W * fit;
      var ch = CARD_H * fit;
      var corner = (20 * fit).toFixed(1) + 'px';
      var lift = ((15 / 100) * 16 * fit).toFixed(2) + 'px';
      var sway = ((15 / 100) * 1.4).toFixed(2) + 'deg';
      stage.style.setProperty('--car-sh', '0 ' + (12 * fit).toFixed(2) + 'px ' + (28 * fit).toFixed(2) + 'px ' + (-10 * fit).toFixed(2) + 'px rgba(25, 12, 6, 0.28)');

      slots.forEach(function (slot, i) {
        slot.style.width = cw.toFixed(1) + 'px';
        slot.style.height = ch.toFixed(1) + 'px';
        var fl = slot.firstChild;
        fl.style.perspective = (800 * fit).toFixed(1) + 'px';
        fl.style.setProperty('--lift', lift);
        fl.style.setProperty('--sway', sway);
        cards[i].style.borderRadius = corner;
        sheens[i].style.borderRadius = corner;
      });
    }

    function paint(byHand) {
      slots.forEach(function (el, i) {
        var th = (i - turn) * ((Math.PI * 2) / n);
        var f = (Math.cos(th) + 1) / 2;
        var side = (i === 0 ? -1 : 1) * (1 - f) * 108 * fit;
        var x = Math.sin(th) * SPREAD * fit + side;
        var y = -(1 - f) * LEAN * fit;
        var s = mix(1 - DEPTH / 200, 1, f);
        el.style.transform = 'translate(-50%, -50%) translate(' + x.toFixed(2) + 'px, ' + y.toFixed(2) + 'px) rotate(' + ANGLE[i % ANGLE.length] + 'deg) scale(' + s.toFixed(4) + ')';
        el.style.zIndex = String(Math.round(f * 100));
      });
      var fIdx = wrapIndex(turn);
      if (fIdx !== front) {
        front = fIdx;
        slots.forEach(function (el, i) { el.dataset.front = i === front ? 'true' : 'false'; });
        if (byHand) showLeader(front, true);
      }
    }

    function glide(to) {
      cancelAnimationFrame(raf);
      var from = turn;
      if (still || from === to) {
        turn = to;
        paint(true);
        return;
      }
      var t0 = performance.now();
      function tick(now) {
        var p = Math.min(1, (now - t0) / BASE);
        turn = mix(from, to, out(p));
        paint(true);
        if (p < 1) raf = requestAnimationFrame(tick);
      }
      raf = requestAnimationFrame(tick);
    }

    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      cancelAnimationFrame(raf);
      var slot = e.target && e.target.closest ? e.target.closest('.car-slot') : null;
      var hit = slot ? slots.indexOf(slot) : -1;
      drag = { x0: e.clientX, t0: turn, last: e.clientX, t: e.timeStamp, vx: 0, k: fit, far: 0, hit: hit };
      held = true;
      track.dataset.held = 'true';
      try { track.setPointerCapture(e.pointerId); } catch (_) {}
    });

    track.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = (e.clientX - drag.x0) / drag.k;
      drag.far = Math.max(drag.far, Math.abs(e.clientX - drag.x0));
      var dt = Math.max(1, e.timeStamp - drag.t);
      drag.vx = (drag.vx + (e.clientX - drag.last) / drag.k / dt) / 2;
      drag.last = e.clientX;
      drag.t = e.timeStamp;
      turn = drag.t0 - dx / PULL;
      paint(true);
    });

    function endDrag() {
      if (!drag) return;
      var g = drag;
      drag = null;
      held = false;
      track.dataset.held = 'false';
      if (g.far < 6) {
        var at = Math.round(turn);
        var d = g.hit < 0 ? 0 : (((g.hit - wrapIndex(at)) % n) + n) % n;
        if (d > n / 2) d -= n;
        glide(at + d);
        return;
      }
      var carry = clamp((-g.vx * TOSS) / PULL, -MOST, MOST);
      glide(Math.round(turn + carry));
    }

    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    track.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      glide(Math.round(turn) + d);
    });

    layoutSize();
    paint(false);
    showLeader(0, false);

    if ('ResizeObserver' in window) {
      new ResizeObserver(function () {
        layoutSize();
        paint(false);
      }).observe(stage);
    } else {
      window.addEventListener('resize', function () {
        layoutSize();
        paint(false);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
