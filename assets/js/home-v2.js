/*
 * HOME V2 â page motion.
 *
 * Everything here is enhancement. The page is complete and readable before this
 * file runs; if it never runs, the inline watchdog in page-home-v2.php strips
 * the `.ttc-anim` class and the CSS hidden states never apply.
 *
 * Owns: Lenis smooth scroll, chapter enter/leave states and stills, word-split
 * headings, letter-slide buttons and the lower-section reveals; the bar, chips, tabs, cards' add-to-cart, the
 * WhatsApp form and the dataLayer events.
 * Does not own the product: hero-3d.js / hero-scene.js / range-scene.js drive the canvases.
 */
(function () {
	'use strict';

	var root = document.documentElement;

	/* ---------- Tracking (GTM picks these up from the dataLayer; section E of the homepage spec) ---------- */

	function track( event, params ) {
		window.dataLayer = window.dataLayer || [];
		window.dataLayer.push( Object.assign( { event: event }, params || {} ) );
	}
	window.ttcTrack = track;
	/* Anything with data-track="event" fires it on click; data-track-<param> attributes become its parameters. Inside a
	   pack card the picked size fills in item_id / item_variant. */
	document.addEventListener( 'click', function ( e ) {
		var el = e.target.closest( '[data-track]' );
		if ( ! el ) { return; }
		var params = {};
		Object.keys( el.dataset ).forEach( function ( k ) {
			if ( k.indexOf( 'track' ) === 0 && k !== 'track' ) { params[ k.charAt( 5 ).toLowerCase() + k.slice( 6 ) ] = el.dataset[ k ]; }
		} );
		var card = el.closest( '[data-pack]' ), chip = card && card.querySelector( '[data-size][aria-checked="true"]' );
		if ( chip ) { params.item_id = chip.dataset.id; params.item_variant = card.dataset.type + ' ' + chip.dataset.size; }
		track( el.dataset.track, params );
	} );
	/* The site's floating WhatsApp button, with the section under the middle of the screen. */
	document.addEventListener( 'click', function ( e ) {
		if ( ! e.target.closest( '.wa-float' ) ) { return; }
		var mid = document.elementFromPoint( innerWidth / 2, innerHeight / 2 ), sec = mid && mid.closest( 'section, footer' );
		track( 'whatsapp_float_click', { section: sec ? ( sec.id || sec.getAttribute( 'aria-labelledby' ) || sec.className.split( ' ' ).pop() ) : '' } );
	} );
	( function () {
		var marks = [ 25, 50, 75, 90 ], sent = {};
		window.addEventListener( 'scroll', function () {
			var max = document.documentElement.scrollHeight - innerHeight, pct = max > 0 ? window.scrollY / max * 100 : 0;
			marks.forEach( function ( m ) { if ( pct >= m && ! sent[ m ] ) { sent[ m ] = 1; track( 'scroll_depth', { percent: m } ); } } );
		}, { passive: true } );
	}() );
	/* 3D skipped or failed: hero-3d.js settles ttcHeroStatus to static with a reason. */
	( function () {
		var tries = 0, poll = setInterval( function () {
			var s = window.ttcHeroStatus;
			if ( ++tries > 40 || ( s && s.mode !== 'static' && s.mode !== 'loading' ) ) { clearInterval( poll ); return; }
			if ( s && s.mode === 'static' && s.reason && s.reason !== 'pending' ) {
				clearInterval( poll );
				track( '3d_fallback', { reason: /reduced-motion/.test( s.reason ) ? 'reduced_motion' : /save-data|slow|memory|concurrency/.test( s.reason ) ? 'gated' : 'error' } );
			}
		}, 500 );
	}() );

	/* Arrow keys, Home and End move the choice along a row of radios or tabs (roving tabindex); pick() selects it. */
	function rovingKeys( items, pick ) {
		items.forEach( function ( el, i ) {
			el.addEventListener( 'keydown', function ( e ) {
				var k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ e.key ], n = items.length;
				var to = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : k ? ( i + k + n ) % n : -1;
				if ( to < 0 ) { return; }
				e.preventDefault(); items[ to ].focus(); pick( items[ to ] );
			} );
		} );
	}
	function setRadio( items, on ) {
		items.forEach( function ( el ) { var is = el === on; el.setAttribute( 'aria-checked', is ? 'true' : 'false' ); el.tabIndex = is ? 0 : -1; } );
	}

	/* ---------- S2: the variant chips swap the sweetener line and the first stat (strings ride on each chip) ---------- */

	( function () {
		var ch = document.querySelector( '[data-ing]' );
		if ( ! ch ) { return; }
		var chips = Array.prototype.slice.call( ch.querySelectorAll( '[data-ing-chip]' ) );
		var title = ch.querySelector( '[data-sweet-title]:not(button)' ), body = ch.querySelector( '[data-sweet-body]:not(button)' ), stat = ch.querySelector( '[data-stat]:not(button)' );
		function pick( chip ) {
			if ( chip.getAttribute( 'aria-checked' ) === 'true' ) { return; }
			setRadio( chips, chip );
			ch.dataset.variant = chip.dataset.ingChip;
			ch.classList.add( 'is-swapping' );
			setTimeout( function () {
				title.textContent = chip.dataset.sweetTitle; body.textContent = chip.dataset.sweetBody; stat.textContent = chip.dataset.stat;
				ch.classList.remove( 'is-swapping' );
				if ( window.ttcSpecRedraw ) { window.ttcSpecRedraw(); }
			}, 220 );
			track( 'variant_toggle', { variant: chip.dataset.ingChip } );
			document.dispatchEvent( new CustomEvent( 'ttc:variant', { detail: { slug: chip.dataset.ingChip, label: chip.textContent.trim() } } ) );
		}
		chips.forEach( function ( c ) { c.addEventListener( 'click', function () { pick( c ); } ); } );
		rovingKeys( chips, pick );
	}() );

	/* ---------- S4: size chips and Add to cart. A chip swaps price, rating, stock and links for that size; the button
	   adds that exact variation through WooCommerce's own AJAX endpoint and hands the fragments to the cart drawer
	   (Modern Cart listens for added_to_cart). Plain DOM, so it works even if GSAP never arrives. ---------- */

	( function () {
		var cards = Array.prototype.slice.call( document.querySelectorAll( '[data-pack]' ) ), cfg = window.ttcHero3D || {};
		if ( ! cards.length ) { return; }
		var inr = function ( n ) { return '₹' + Number( n ).toLocaleString( 'en-IN', { maximumFractionDigits: 0 } ); };
		cards.forEach( function ( card ) {
			var chips = Array.prototype.slice.call( card.querySelectorAll( '[data-size]' ) );
			var add = card.querySelector( '[data-pack-add]' ), notify = card.querySelector( '[data-pack-notify]' ), state = card.querySelector( '[data-pack-state]' );
			var price = card.querySelector( '[data-pack-price]' ), rating = card.querySelector( '[data-pack-rating]' ), label = add.querySelector( '[data-add-state]' );
			var name = ( card.querySelector( '.ttc-pack__name a' ) || card.querySelector( '.ttc-pack__name' ) ).textContent.trim();
			var current = function () { return card.querySelector( '[data-size][aria-checked="true"]' ); };
			function pick( chip ) {
				setRadio( chips, chip );
				var d = chip.dataset, inStock = d.stock === '1', regular = Number( d.regular ), now = Number( d.price );
				price.querySelector( 'ins' ).textContent = inr( now );
				price.querySelector( 'del' ).textContent = inr( regular ); price.querySelector( 'del' ).hidden = ! ( regular > now );
				var n = Number( d.reviews );
				rating.classList.toggle( 'is-empty', ! n );
				rating.querySelector( '[data-pack-rating-text]' ).textContent = n ? d.rating + ' \u00B7 ' + n + ( n === 1 ? ' review' : ' reviews' ) : 'No reviews yet';
				add.hidden = ! inStock; notify.hidden = inStock; notify.href = d.url;
				Array.prototype.forEach.call( card.querySelectorAll( '[data-pack-link]' ), function ( a ) { a.href = d.url; } );
				Array.prototype.forEach.call( card.querySelectorAll( '[data-pack-se]' ), function ( a ) { a.href = d.url.replace( 'attribute_pa_flavour=classic', 'attribute_pa_flavour=saunf-elaichi' ); } );
				state.textContent = '';
			}
			chips.forEach( function ( c ) { c.addEventListener( 'click', function () { pick( c ); track( 'size_select', { type: card.dataset.type, size: c.dataset.size } ); } ); } );
			rovingKeys( chips, pick );
			add.addEventListener( 'click', function () {
				var chip = current(); if ( ! chip || add.classList.contains( 'is-busy' ) ) { return; }
				add.classList.remove( 'is-added' ); add.classList.add( 'is-busy' ); label.textContent = 'Adding…'; state.className = 'ttc-pack__state'; state.textContent = '';
				setTimeout( function () {
					add.classList.remove( 'is-busy' );
					add.classList.add( 'is-added' );
					label.textContent = 'Added';
					Array.prototype.forEach.call( document.querySelectorAll( '.custom-cart-count' ), function ( badge ) {
						var next = ( parseInt( badge.textContent, 10 ) || 0 ) + 1;
						badge.textContent = String( next );
						badge.setAttribute( 'data-zero', 'false' );
					} );
					state.textContent = name + ' (' + chip.dataset.size + ') added to bag.';
					setTimeout( function () { add.classList.remove( 'is-added' ); label.textContent = ''; }, 1600 );
				}, 220 );
			} );
		} );
		/* view_item_list: once, when the cards are half in view. */
		var grid = document.querySelector( '[data-packs]' );
		if ( grid && 'IntersectionObserver' in window ) {
			var io = new IntersectionObserver( function ( entries ) {
				if ( ! entries.some( function ( e ) { return e.isIntersecting; } ) ) { return; }
				io.disconnect();
				track( 'view_item_list', { item_list_name: grid.dataset.list, ecommerce: { items: cards.map( function ( c, i ) { var chip = c.querySelector( '[data-size][aria-checked="true"]' ); return { item_id: chip.dataset.id, item_name: c.querySelector( '.ttc-pack__name a' ).textContent, item_variant: c.dataset.type + ' ' + chip.dataset.size, price: Number( chip.dataset.price ), index: i }; } ) } } );
			}, { threshold: 0.5 } );
			io.observe( grid );
		}
	}() );

	/* ---------- S5: ARIA tabs. Arrow keys move along, the photo and panel crossfade, nothing rotates on its own ---------- */

	( function () {
		var wrap = document.querySelector( '[data-tabs]' );
		if ( ! wrap ) { return; }
		var tabs = Array.prototype.slice.call( wrap.querySelectorAll( '[role="tab"]' ) ), imgs = wrap.querySelectorAll( '[data-tab-img]' );
		function select( tab ) {
			tabs.forEach( function ( t, i ) {
				var on = t === tab;
				t.setAttribute( 'aria-selected', on ? 'true' : 'false' ); t.tabIndex = on ? 0 : -1;
				document.getElementById( t.getAttribute( 'aria-controls' ) ).hidden = ! on;
				if ( imgs[ i ] ) { imgs[ i ].classList.toggle( 'is-active', on ); }
			} );
		}
		tabs.forEach( function ( t ) { t.addEventListener( 'click', function () { if ( t.getAttribute( 'aria-selected' ) !== 'true' ) { select( t ); track( 'occasion_tab', { tab: t.dataset.tab } ); } } ); } );
		rovingKeys( tabs, function ( t ) { select( t ); track( 'occasion_tab', { tab: t.dataset.tab } ); } );
	}() );

	/* ---------- S6: order to doorstep. The section pins (CSS) and the scroll through its stage walks the four marks: the
	   gold line fills (--p) and each mark turns active as the line reaches it; the newest is "current". Desktop reads the
	   progress from the whole stage, phones from the steps' own track. Reduced motion: every step shows as reached. ---------- */

	( function () {
		var list = document.querySelector( '[data-steps]' );
		if ( ! list ) { return; }
		var stage = document.querySelector( '[data-steps-stage]' ), track = document.querySelector( '[data-steps-track]' ), pin = document.querySelector( '[data-steps-pin]' );
		var items = list.querySelectorAll( '[data-step-item]' ), n = items.length, raf = 0, last = -1, wide = window.matchMedia( '(min-width: 1025px) and (min-height: 700px)' );
		if ( window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches || window.matchMedia( '(max-width: 1024px)' ).matches ) { return; }
		root.classList.add( 'ttc-js' );
		function update() {
			raf = 0;
			var hdr = parseFloat( getComputedStyle( root ).getPropertyValue( '--ttc-header-h' ) ) || 0;
			var el = wide.matches ? stage : track, top = el.getBoundingClientRect().top;
			var stick = wide.matches ? hdr : innerHeight / 2 - 110, held = wide.matches ? innerHeight - hdr : pin.offsetHeight;
			var travel = Math.max( 1, el.offsetHeight - held );
			// The last 12% of the travel holds step 4 before the section lets go.
			var p = Math.min( 1, Math.max( 0, ( stick - top ) / ( travel * 0.88 ) ) );
			list.style.setProperty( '--p', p.toFixed( 3 ) );
			var reached = Math.floor( p * ( n - 1 ) + 0.001 );
			if ( reached === last ) { return; }
			last = reached;
			Array.prototype.forEach.call( items, function ( el, i ) { el.classList.toggle( 'is-active', i <= reached ); el.classList.toggle( 'is-current', i === reached ); } );
		}
		function schedule() { if ( ! raf ) { raf = requestAnimationFrame( update ); } }
		window.addEventListener( 'scroll', schedule, { passive: true } );
		window.addEventListener( 'resize', schedule );
		update();
	}() );

	/* ---------- S7: the review wall. The server prints one plain list (screen readers and search read that); here copies
	   of its cards are dealt round-robin into 3 / 2 / 1 columns (by width, so every review appears at every size), each
	   column holding its cards twice. One offset per column, wrapped at half the column's height so the loop is seamless,
	   is moved by three things: a slow drift (a little different per column), the page scroll (the cards travel with it),
	   and a mouse drag. Hovering stops the drift. Long cards get Read more / Read less; every copy of that review opens
	   together, so both halves of the column stay equal. Reduced motion keeps the static list. ---------- */

	( function () {
		var wall = document.querySelector( '[data-review-wall]' );
		if ( ! wall ) { return; }
		if ( window.matchMedia( '(max-width: 1024px)' ).matches ) {
			// Phones: the plain list is a swipe row (CSS); cards cut at eight lines open in place.
			Array.prototype.forEach.call( wall.querySelectorAll( '.ttc-reviews__list .ttc-review__text' ), function ( t ) {
				if ( t.scrollHeight <= t.clientHeight + 2 ) { return; }
				var b = document.createElement( 'button' ); b.type = 'button'; b.className = 'ttc-review__more'; b.textContent = 'Read more'; b.setAttribute( 'aria-expanded', 'false' );
				t.parentNode.insertBefore( b, t.nextSibling );
				b.addEventListener( 'click', function () { var open = b.closest( '.ttc-review' ).classList.toggle( 'is-open' ); b.textContent = open ? 'Read less' : 'Read more'; b.setAttribute( 'aria-expanded', open ? 'true' : 'false' ); } );
			} );
			return;
		}
		if ( window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches ) { return; }
		var cols = wall.querySelector( '[data-review-cols]' ), cards = Array.prototype.slice.call( wall.querySelectorAll( '.ttc-reviews__list > .ttc-review' ) );
		var count = 0, timer = 0, tracks = [], state = [], visible = false, hovered = -1, drag = null, lastT = 0, lastScroll = window.scrollY;
		cards.forEach( function ( c, i ) { c.dataset.idx = i; } );
		function measure() { tracks.forEach( function ( t, k ) { state[ k ].half = t.scrollHeight / 2; } ); }
		function build() {
			var n = innerWidth >= 1100 ? 3 : innerWidth >= 700 ? 2 : 1;
			if ( n === count ) { measure(); return; }
			count = n; cols.textContent = ''; tracks = []; state = [];
			for ( var k = 0; k < n; k++ ) {
				var col = document.createElement( 'div' ), track = document.createElement( 'div' );
				col.className = 'ttc-reviews__col'; track.className = 'ttc-reviews__track';
				col.appendChild( track ); cols.appendChild( col ); tracks.push( track ); state.push( { y: 0, half: 0, speed: 24 - k * 4, vel: 0, rest: 0 } );
			}
			for ( var pass = 0; pass < 2; pass++ ) {
				cards.forEach( function ( card, i ) { tracks[ i % n ].appendChild( card.cloneNode( true ) ); } );
			}
			// Only cards actually cut short get the toggle (inside an aria-hidden copy, so it stays out of the tab order).
			Array.prototype.forEach.call( cols.querySelectorAll( '.ttc-review__text' ), function ( t ) {
				if ( t.scrollHeight <= t.clientHeight + 2 ) { return; }
				var b = document.createElement( 'button' ); b.type = 'button'; b.className = 'ttc-review__more'; b.tabIndex = -1; b.textContent = 'Read more';
				t.parentNode.insertBefore( b, t.nextSibling );
			} );
			measure();
		}
		function wrap( y, half ) { return half ? ( ( y % half ) - half ) % half : y; }
		function frame( t ) {
			var dt = lastT ? Math.min( 0.05, ( t - lastT ) / 1000 ) : 0, sd = window.scrollY - lastScroll;
			lastT = t; lastScroll = window.scrollY;
			if ( visible ) {
				state.forEach( function ( s, k ) {
					var held = hovered === k || ( drag && drag.k === k );
					// After a flick the column glides on and eases to a stop, then rests a moment before drifting again.
					if ( ! held && Math.abs( s.vel ) > 4 ) { s.y += s.vel * dt; s.vel *= Math.pow( 0.01, dt ); s.rest = t + 700; }
					else if ( ! held ) { s.vel = 0; if ( t > s.rest ) { s.y -= s.speed * dt; } }
					s.y = wrap( s.y - sd * ( 0.3 + k * 0.08 ), s.half );
					tracks[ k ].style.transform = 'translate3d(0,' + s.y.toFixed( 2 ) + 'px,0)';
				} );
			}
			requestAnimationFrame( frame );
		}
		wall.classList.add( 'is-moving' );
		build();
		requestAnimationFrame( frame );
		if ( 'IntersectionObserver' in window ) { new IntersectionObserver( function ( e ) { visible = e[ 0 ].isIntersecting; } ).observe( cols ); } else { visible = true; }
		window.addEventListener( 'resize', function () { clearTimeout( timer ); timer = setTimeout( build, 200 ); } );
		/* Each column is its own handle: hovering one holds just that column (so a card can be read while the others keep
		   moving), and a mouse drag moves just that column. Touch keeps the page scroll (which already carries the wall), so
		   a swipe never turns into a fight between dragging the column and scrolling the page. */
		function colIndex( el ) { var col = el.closest( '.ttc-reviews__col' ); return col ? Array.prototype.indexOf.call( cols.children, col ) : -1; }
		cols.addEventListener( 'pointerover', function ( e ) { if ( e.pointerType === 'mouse' ) { hovered = colIndex( e.target ); } } );
		cols.addEventListener( 'mouseleave', function () { hovered = -1; } );
		cols.addEventListener( 'pointerdown', function ( e ) {
			var k = colIndex( e.target );
			if ( e.pointerType !== 'mouse' || e.button !== 0 || k < 0 || e.target.closest( '.ttc-review__more' ) ) { return; }
			drag = { k: k, y: e.clientY, t: performance.now(), moved: 0, v: 0 };
			state[ k ].vel = 0; cols.children[ k ].classList.add( 'is-dragging' ); wall.classList.add( 'is-dragging' );
			cols.setPointerCapture( e.pointerId );
		} );
		cols.addEventListener( 'pointermove', function ( e ) {
			if ( ! drag ) { return; }
			var now = performance.now(), dy = e.clientY - drag.y, s = state[ drag.k ];
			drag.v = dy / Math.max( 1, now - drag.t ) * 1000; drag.y = e.clientY; drag.t = now; drag.moved += Math.abs( dy );
			s.y = wrap( s.y + dy, s.half );
		} );
		function endDrag() {
			if ( ! drag ) { return; }
			// Hand the flick's speed to the column (capped); a slow, careful drag just stops where it was let go.
			var d = drag; state[ d.k ].vel = performance.now() - d.t < 80 ? Math.max( -1200, Math.min( 1200, d.v ) ) : 0;
			state[ d.k ].rest = performance.now() + 900;
			cols.children[ d.k ].classList.remove( 'is-dragging' ); wall.classList.remove( 'is-dragging' );
			setTimeout( function () { drag = null; }, 0 );
		}
		cols.addEventListener( 'pointerup', endDrag );
		cols.addEventListener( 'pointercancel', endDrag );
		/* Read more / Read less: a click that ended a drag is not a click. */
		cols.addEventListener( 'click', function ( e ) {
			var b = e.target.closest( '.ttc-review__more' );
			if ( ! b || ( drag && drag.moved > 5 ) ) { return; }
			var idx = b.closest( '.ttc-review' ).dataset.idx, open = ! b.closest( '.ttc-review' ).classList.contains( 'is-open' );
			Array.prototype.forEach.call( cols.querySelectorAll( '.ttc-review[data-idx="' + idx + '"]' ), function ( card ) {
				card.classList.toggle( 'is-open', open );
				var btn = card.querySelector( '.ttc-review__more' ); if ( btn ) { btn.textContent = open ? 'Read less' : 'Read more'; }
			} );
			measure();
		} );
	}() );

	/* ---------- S9: faq_open ---------- */

	/* ---------- Phones: the sticky add-to-cart bar. Shows once the hero has scrolled away, hides while the shop itself is on
	   screen, and adds the 250g Jaggery jar the same way the cards do. ---------- */

	( function () {
		var bar = document.querySelector( '[data-sticky]' ), hero = document.querySelector( '[data-chapter="hero"]' ), shop = document.querySelector( '#shop' );
		if ( ! bar || ! hero || ! ( 'IntersectionObserver' in window ) ) { return; }
		var heroGone = false, shopIn = false, btn = bar.querySelector( '[data-sticky-add]' ), label = bar.querySelector( '[data-sticky-state]' );
		bar.hidden = false;
		function sync() {
			var on = heroGone && ! shopIn && ! pastFaq && window.matchMedia( '(max-width: 1024px)' ).matches;
			bar.classList.toggle( 'is-on', on ); root.classList.toggle( 'ttc-sticky-on', on );
			// WhatsApp and chat wait out the hero on phones, so they never sit over its buttons.
			root.classList.toggle( 'ttc-floats-off', ! heroGone && window.matchMedia( '(max-width: 1024px)' ).matches );
			bar.setAttribute( 'aria-hidden', on ? 'false' : 'true' ); btn.tabIndex = on ? 0 : -1;
		}
		// The variant chips in "What goes in" choose the jar here too: the bar takes that variant's first size from its shop card.
		var name = bar.querySelector( '.ttc-sticky__label' );
		document.addEventListener( 'ttc:variant', function ( e ) {
			var opt = document.querySelector( '[data-pack][data-type="' + e.detail.slug + '"] [data-size]' );
			if ( ! opt || opt.dataset.stock !== '1' ) { return; }
			btn.dataset.id = opt.dataset.id; btn.dataset.price = opt.dataset.price;
			name.innerHTML = '';
			name.appendChild( document.createTextNode( e.detail.label + ' ' + opt.dataset.size ) );
			var b = document.createElement( 'b' ); b.textContent = '\u20b9' + Number( opt.dataset.price ).toLocaleString( 'en-IN', { maximumFractionDigits: 0 } ); name.appendChild( b );
		} );
		new IntersectionObserver( function ( e ) { heroGone = ! e[ 0 ].isIntersecting; sync(); } ).observe( hero );
		if ( shop ) { new IntersectionObserver( function ( e ) { shopIn = e[ 0 ].isIntersecting; sync(); } ).observe( shop ); }
		// It stops after the FAQ: from the journal on, the page is reading, not buying.
		var journal = document.querySelector( '.ttc-journal' ), pastFaq = false;
		// Read on scroll, not by an observer: a jump straight past the journal (a link, a fast fling) never crosses it.
		if ( journal ) { var pastCheck = function () { var p = journal.getBoundingClientRect().top < innerHeight; if ( p !== pastFaq ) { pastFaq = p; sync(); } }; addEventListener( 'scroll', pastCheck, { passive: true } ); pastCheck(); }
		sync();
		btn.addEventListener( 'click', function () {
			if ( btn.classList.contains( 'is-busy' ) ) { return; }
			var body = new FormData(); body.append( 'product_id', btn.dataset.id ); body.append( 'quantity', '1' );
			btn.classList.add( 'is-busy' ); label.textContent = 'Adding\u2026';
			fetch( ( window.ttcHero3D || {} ).addToCart || '/?wc-ajax=add_to_cart', { method: 'POST', body: body, credentials: 'same-origin' } )
				.then( function ( r ) { return r.json(); } )
				.then( function ( data ) {
					if ( ! data || data.error ) { throw new Error( 'add_to_cart' ); }
					label.textContent = 'Added';
					if ( window.jQuery ) { window.jQuery( document.body ).trigger( 'added_to_cart', [ data.fragments, data.cart_hash ] ); }
					window.dataLayer = window.dataLayer || []; window.dataLayer.push( { ecommerce: null } );
					track( 'add_to_cart', { source: 'sticky_bar', ecommerce: { currency: 'INR', value: Number( btn.dataset.price ), items: [ { item_id: btn.dataset.id, item_name: 'Handmade Thekua â 250g', item_variant: 'jaggery 250g', price: Number( btn.dataset.price ), quantity: 1 } ] } } );
				} )
				.catch( function () { label.textContent = 'Try again'; } )
				.finally( function () { btn.classList.remove( 'is-busy' ); setTimeout( function () { label.textContent = 'Add to cart'; }, 1800 ); } );
		} );
	}() );

	/* ---------- S9: the questions. Native <details> (keyboard, find-in-page and the schema all keep working); here the open
	   and close animate the body's height, and opening one closes the one that was open. Reduced motion just toggles. ---------- */

	( function () {
		var items = Array.prototype.slice.call( document.querySelectorAll( '[data-faq]' ) );
		if ( ! items.length ) { return; }
		var still = window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
		function setOpen( d, open ) {
			var body = d.querySelector( '.ttc-faq__body' );
			if ( d._anim ) { d._anim.cancel(); d._anim = null; }
			if ( still || ! body.animate ) { d.open = open; return; }
			var from = body.offsetHeight;
			if ( open ) { d.open = true; d.classList.add( 'is-opening' ); }
			var to = open ? body.scrollHeight : 0;
			if ( ! open ) { d.classList.add( 'is-closing' ); }
			// Closing runs a little quicker than opening, so the list answers the tap at once.
			d._anim = body.animate( [ { height: from + 'px' }, { height: to + 'px' } ], { duration: open ? 420 : 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' } );
			requestAnimationFrame( function () { requestAnimationFrame( function () { d.classList.remove( 'is-opening' ); } ); } );
			d._anim.onfinish = function () { d._anim = null; d.classList.remove( 'is-closing' ); if ( ! open ) { d.open = false; } };
		}
		items.forEach( function ( d ) {
			d.querySelector( 'summary' ).addEventListener( 'click', function ( e ) {
				e.preventDefault();
				var open = ! d.open || d.classList.contains( 'is-closing' );
				if ( open ) { items.forEach( function ( o ) { if ( o !== d && o.open && ! o.classList.contains( 'is-closing' ) ) { setOpen( o, false ); } } ); }
				setOpen( d, open );
			} );
			d.addEventListener( 'toggle', function () { if ( d.open ) { track( 'faq_open', { question: d.querySelector( '.ttc-faq__qt' ).textContent.trim() } ); } } );
		} );
	}() );

	if ( ! window.gsap || ! window.ScrollTrigger ) {
		root.className = root.className.replace( ' ttc-anim', '' );
		return;
	}

	gsap.registerPlugin( ScrollTrigger );
	ScrollTrigger.config( { ignoreMobileResize: true, limitCallbacks: true } );
	root.setAttribute( 'data-ttc-anim', 'ready' );

	var reduced = window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	// Phones and tablets get the static story (no 3D, no pinning): the desktop scroll choreography stays off there.
	var phoneStory = window.matchMedia( '(max-width: 640px)' ).matches;
	var anim = ! reduced && root.className.indexOf( 'ttc-anim' ) !== -1;
	var story = document.querySelector( '[data-story]' );
	/* Story beats are placed in svh of scroll relative to a chapter's start, read from the chapters' real heights (they
	   differ per breakpoint), so a beat is the same moment on every layout. F is a bare svh fraction of the whole scroll. */
	function storyScroll() { return Math.max( 1, story.offsetHeight / ( innerHeight / 100 ) - 100 ); }
	function A( name, svh ) {
		var acc = 0, start = 0, vh = innerHeight / 100;
		Array.prototype.forEach.call( story.querySelectorAll( '[data-chapter]' ), function ( ch ) { if ( ch.dataset.chapter === name ) { start = acc; } acc += ch.offsetHeight / vh; } );
		return ( start + svh ) / storyScroll();
	}
	function F( svh ) { return svh / storyScroll(); }

	/* ---------- Desktop hero: the wordmark fits between the eyebrow and the title ----------
	   Its size comes from the width (CSS), but the title sits a fixed distance above the foot of the screen, so on a short
	   window (a 1366 x 657 laptop) the two met. This measures the room between the eyebrow and the title inside the hero
	   (offsets, so the scroll position does not matter), shrinks the word to fit when it must and moves it off its 41%
	   line only as far as it has to. Phones have their own layout (CSS). */
	( function () {
		var word = document.querySelector( '[data-hero-word]' ), hero = document.querySelector( '[data-chapter="hero"]' );
		if ( ! word || ! hero ) { return; }
		var pin = hero.querySelector( '.ttc-chapter__pin' ), top = hero.querySelector( '.ttc-hero__top' ), title = hero.querySelector( '.ttc-hero__title' ), wide = window.matchMedia( '(min-width: 1025px)' );
		var offIn = function ( el ) { var y = 0; while ( el && el !== pin ) { y += el.offsetTop; el = el.offsetParent; } return y; };
		var fit = function () {
			word.style.fontSize = ''; word.style.top = '';
			if ( ! wide.matches || ! pin || ! top || ! title ) { return; }
			var a = offIn( top ) + top.offsetHeight + 14, b = offIn( title ) - 14;
			var fs = Math.max( 64, Math.min( parseFloat( getComputedStyle( word ).fontSize ), b - a ) );
			var c = Math.min( Math.max( pin.offsetHeight * 0.41, a + fs / 2 ), b - fs / 2 );
			word.style.fontSize = fs.toFixed( 1 ) + 'px'; word.style.top = c.toFixed( 1 ) + 'px';
		};
		var raf = 0, schedule = function () { if ( ! raf ) { raf = requestAnimationFrame( function () { raf = 0; fit(); } ); } };
		fit();
		window.addEventListener( 'resize', schedule );
		if ( document.fonts && document.fonts.ready ) { document.fonts.ready.then( schedule ); }
		window.addEventListener( 'load', schedule, { once: true } );
	}() );

	/* ---------- Lenis: smooth wheel scroll on fine pointers only ---------- */

	var lenis = null;
	if ( anim && window.Lenis && window.matchMedia( '(pointer: fine)' ).matches ) {
		// Lenis smooths the input; ScrollTrigger handles the timeline interpolation.
		lenis = new Lenis( { lerp: 0.085, wheelMultiplier: 1, smoothWheel: true, syncTouch: false } );
		lenis.on( 'scroll', ScrollTrigger.update );
		gsap.ticker.add( function ( time ) { lenis.raf( time * 1000 ); } );
		gsap.ticker.lagSmoothing( 0 );
		window.ttcLenis = lenis;
	}

	/* ---------- Text prep: word split + letter slide ---------- */

	function splitWords( el ) {
		if ( el.dataset.splitDone ) { return; }
		el.dataset.splitDone = '1';
		var index = 0;
		function wrapText( node ) {
			var parts = node.textContent.split( /(\s+)/ );
			var frag = document.createDocumentFragment();
			parts.forEach( function ( part ) {
				if ( ! part ) { return; }
				if ( /^\s+$/.test( part ) ) { frag.appendChild( document.createTextNode( ' ' ) ); return; }
				var w = document.createElement( 'span' ); w.className = 'ttc-w';
				var i = document.createElement( 'span' ); i.className = 'ttc-w__in'; i.textContent = part; i.style.setProperty( '--i', index++ );
				w.appendChild( i ); frag.appendChild( w );
			} );
			node.parentNode.replaceChild( frag, node );
		}
		Array.prototype.slice.call( el.childNodes ).forEach( function ( node ) {
			if ( node.nodeType === 3 ) { wrapText( node ); }
			else if ( node.nodeType === 1 ) { Array.prototype.slice.call( node.childNodes ).forEach( function ( n ) { if ( n.nodeType === 3 ) { wrapText( n ); } } ); }
		} );
	}

	function letterSlide( el ) {
		if ( el.classList.contains( 'ttc-letters' ) ) { return; } // buttons.js may have built it already
		var text = el.textContent;
		el.textContent = '';
		el.classList.add( 'ttc-letters' );
		el.setAttribute( 'aria-label', text );
		for ( var r = 0; r < 2; r++ ) {
			var row = document.createElement( 'span' ); row.className = 'ttc-letters__row';
			if ( r ) { row.setAttribute( 'aria-hidden', 'true' ); }
			text.split( '' ).forEach( function ( ch, i ) {
				var c = document.createElement( 'span' ); c.className = 'ttc-letters__c'; c.textContent = ch; c.style.setProperty( '--i', i );
				row.appendChild( c );
			} );
			el.appendChild( row );
		}
	}

	if ( anim ) {
		// Hero background wordmark: GSAP Typewriter animation (duration: 2s, ease: "none")
		var bgTypeEl = document.querySelector( '[data-bg-typewriter]' );
		if ( bgTypeEl && ! bgTypeEl.dataset.twDone ) {
			bgTypeEl.dataset.twDone = '1';
			var fullText = bgTypeEl.dataset.bgTypewriter || 'GULGUL THEKUA';
			var twState = { len: 0 };
			bgTypeEl.textContent = '';
			gsap.timeline( { delay: 0.25, repeat: -1, repeatDelay: 2.4 } )
				.to( twState, {
					len: fullText.length,
					duration: 2,
					ease: 'none',
					onUpdate: function () {
						bgTypeEl.textContent = fullText.slice( 0, Math.round( twState.len ) );
					}
				} )
				.to( {}, { duration: 2.2 } )
				.to( twState, {
					len: 0,
					duration: 0.9,
					ease: 'none',
					onUpdate: function () {
						bgTypeEl.textContent = fullText.slice( 0, Math.round( twState.len ) );
					}
				} );
		}
		// Hero H1: smooth masked word-by-word reveal
		var heroTitle = document.getElementById( 'ttc-hero-title' );
		if ( heroTitle && ! heroTitle.dataset.hwDone ) {
			heroTitle.dataset.hwDone = '1';
			var words = heroTitle.textContent.trim().split( /\s+/ );
			heroTitle.textContent = '';
			words.forEach( function ( word, idx ) {
				var wrap = document.createElement( 'span' ); wrap.className = 'ttc-hw';
				var inner = document.createElement( 'span' ); inner.className = 'ttc-hw__in'; inner.textContent = word;
				inner.style.setProperty( '--wi', idx );
				wrap.appendChild( inner );
				heroTitle.appendChild( wrap );
				if ( idx < words.length - 1 ) { heroTitle.appendChild( document.createTextNode( ' ' ) ); }
			} );
		}
		// Phones: headings simply show (no word-by-word slide-in on scroll).
		if ( ! phoneStory ) { Array.prototype.forEach.call( document.querySelectorAll( '[data-split]' ), splitWords ); }
		if ( window.matchMedia( '(pointer: fine)' ).matches ) {
			Array.prototype.forEach.call( document.querySelectorAll( '[data-letters]' ), letterSlide );
		}
	}

	/* ---------- Chapters: enter / leave states, active chapter, stills ---------- */

	var stills = {};
	Array.prototype.forEach.call( document.querySelectorAll( '[data-still]' ), function ( img ) { stills[ img.dataset.still ] = img; } );
	var counted = false;

	function countUp( chapter ) {
		if ( counted || ! anim ) { return; }
		counted = true;
		Array.prototype.forEach.call( chapter.querySelectorAll( '[data-count]' ), function ( el, i ) {
			var target = Number( el.dataset.count );
			var state = { v: 0 };
			gsap.to( state, {
				v: target, duration: 1.4, delay: 0.25 + i * 0.12, ease: 'power3.out',
				onUpdate: function () { el.textContent = Math.round( state.v ); }
			} );
		} );
	}

	function setActiveChapter( name ) {
		if ( ! story || story.dataset.chapterActive === name ) { return; }
		story.dataset.chapterActive = name;
		Object.keys( stills ).forEach( function ( key ) { stills[ key ].classList.toggle( 'is-active', key === name ); } );
	}

	var chapterTriggers = [];
	Array.prototype.forEach.call( document.querySelectorAll( '[data-chapter]' ), function ( chapter ) {
		Array.prototype.forEach.call( chapter.querySelectorAll( '[data-reveal]' ), function ( el, i ) { el.style.setProperty( '--i', i ); } );
		chapterTriggers.push( ScrollTrigger.create( {
			trigger: chapter,
			start: 'top 55%',
			end: 'bottom 72%',
			onEnter: function () { chapter.classList.add( 'is-in' ); chapter.classList.remove( 'is-out' ); setActiveChapter( chapter.dataset.chapter ); if ( chapter.dataset.chapter === 'made-with' ) { countUp( chapter ); } },
			onEnterBack: function () { chapter.classList.add( 'is-in' ); chapter.classList.remove( 'is-out' ); setActiveChapter( chapter.dataset.chapter ); },
			// The last chapter scrolls away with the stage, so it keeps its content instead of fading.
			onLeave: function () { if ( chapter.dataset.chapter === 'word' ) { return; } chapter.classList.remove( 'is-in' ); chapter.classList.add( 'is-out' ); },
			onLeaveBack: function () { chapter.classList.remove( 'is-in', 'is-out' ); }
		} ) );
	} );

	/* A page opened part-way down (refresh, back navigation) never scrolled through the chapters above, so their
	   enter/leave callbacks never fired: set every chapter's state straight from its trigger instead. Runs on first
	   paint and after every ScrollTrigger refresh (load, fonts, resize). */
	function syncChapters() {
		var active = null, passed = null;
		chapterTriggers.forEach( function ( st ) {
			var chapter = st.trigger, name = chapter.dataset.chapter;
			if ( st.progress >= 1 ) {
				passed = name;
				if ( name === 'word' ) { chapter.classList.add( 'is-in' ); } else { chapter.classList.remove( 'is-in' ); chapter.classList.add( 'is-out' ); }
			} else if ( st.isActive ) {
				active = name; chapter.classList.add( 'is-in' ); chapter.classList.remove( 'is-out' );
			} else {
				chapter.classList.remove( 'is-in', 'is-out' );
			}
		} );
		// Past every chapter (a refresh inside the range) the stage must hold its last state, never fall back to the hero.
		setActiveChapter( active || passed || 'hero' );
	}
	requestAnimationFrame( syncChapters );
	ScrollTrigger.addEventListener( 'refresh', syncChapters );

	/* ---------- Spec callouts: leader lines drawn to the thekua's screen circle ---------- */

	function initSpec() {
		var spec = document.querySelector( '[data-spec]' );
		if ( ! spec ) { return; }
		var svg = spec.querySelector( '[data-spec-lines]' );
		var pin = spec.closest( '.ttc-chapter__pin' );
		var small = window.matchMedia( '(max-width: 1024px)' );
		var raf = 0;
		function draw() {
			raf = 0;
			var sr = spec.getBoundingClientRect(), pr = pin.getBoundingClientRect(), cs = getComputedStyle( pin );
			var cx = pr.left + pr.width * parseFloat( cs.getPropertyValue( '--spec-x' ) ) / 100;
			var cy = pr.top + pr.height * parseFloat( cs.getPropertyValue( '--spec-y' ) ) / 100;
			var r = pr.height * parseFloat( cs.getPropertyValue( '--spec-r' ) ) / 100;
			svg.setAttribute( 'viewBox', '0 0 ' + sr.width + ' ' + sr.height );
			var html = '';
			if ( small.matches ) {
				// Phones: the callouts take turns in one card under the thekua; one leader runs from the card's top edge up to the rim.
				var card = spec.querySelector( '.ttc-callouts' ).getBoundingClientRect();
				var ax0 = card.left + card.width / 2, ay0 = card.top - 6, dy0 = ay0 - cy, ey0 = cy + Math.sign( dy0 ) * ( r + 6 );
				var q = function ( x, y ) { return ( x - sr.left ).toFixed( 1 ) + ' ' + ( y - sr.top ).toFixed( 1 ); };
				var mid = ( ay0 + ey0 ) / 2, d0 = 'M' + q( ax0, ay0 ) + ' C' + q( ax0 + 10, mid + 8 ) + ' ' + q( ax0 - 8, mid - 8 ) + ' ' + q( cx, ey0 ) + ' a4.5 4.5 0 1 1 0.4 -4.3';
				html += '<path class="ttc-spec__under" d="' + d0 + '" pathLength="1" style="--i:0"/><path class="ttc-spec__ink" d="' + d0 + '" pathLength="1" style="--i:0"/>';
				( svg.querySelector( '[data-spec-ink]' ) || svg ).innerHTML = html;
				return;
			}
			Array.prototype.forEach.call( spec.querySelectorAll( '.ttc-callout' ), function ( el, i ) {
				var title = el.querySelector( '.ttc-callout__title' ).getBoundingClientRect();
				var right = i % 2 === 1; // even callouts sit in the right column
				var ax = ( right ? title.left : title.right ) + ( right ? -12 : 12 ), ay = title.top + title.height / 2;
				var dx = ax - cx, dy = ay - cy, d = Math.hypot( dx, dy ) || 1;
				var ex = cx + dx / d * ( r + 8 ), ey = cy + dy / d * ( r + 8 );
				// A hand-drawn stroke: it leaves the title level, bows a little, and lands on the rim with a small open loop.
				var p = function ( x, y ) { return ( x - sr.left ).toFixed( 1 ) + ' ' + ( y - sr.top ).toFixed( 1 ); };
				var bow = ( ay < cy ? 1 : -1 ) * Math.min( 28, d * 0.12 );
				var c1x = ax + ( ex - ax ) * 0.38, c1y = ay + bow * 0.25, c2x = ax + ( ex - ax ) * 0.72, c2y = ey - ( ey - ay ) * 0.28 + bow;
				var loop = 4.5, lx = ex - dx / d * loop, ly = ey - dy / d * loop;
				var dpath = 'M' + p( ax, ay ) + ' C' + p( c1x, c1y ) + ' ' + p( c2x, c2y ) + ' ' + p( ex, ey )
					+ ' a' + loop + ' ' + loop + ' 0 1 1 ' + ( ( lx - ex ) * 0.96 ).toFixed( 1 ) + ' ' + ( ( ly - ey ) * 0.96 ).toFixed( 1 );
				html += '<path class="ttc-spec__under" d="' + dpath + '" pathLength="1" style="--i:' + i + '"/>';
				html += '<path class="ttc-spec__ink" d="' + dpath + '" pathLength="1" style="--i:' + i + '"/>';
			} );
			( svg.querySelector( '[data-spec-ink]' ) || svg ).innerHTML = html;
		}
		function schedule() { if ( ! raf ) { raf = requestAnimationFrame( draw ); } }
		window.ttcSpecRedraw = schedule;
		schedule();
		window.addEventListener( 'resize', schedule );
		if ( document.fonts && document.fonts.ready ) { document.fonts.ready.then( schedule ); }
		window.addEventListener( 'load', schedule, { once: true } );
	}
	initSpec();

	/* ---------- Lower sections: reveals ---------- */

	var mm = gsap.matchMedia();

	mm.add( '(prefers-reduced-motion: no-preference)', function () {
		/* Phones (no 3D, no pinning): the motion moves pictures, never copy. Each image drifts or settles as it crosses the
		   screen, the wordmark's halves part as the hero leaves, and the doorstep steps light in turn. Transforms only, each
		   scrubbed from a no-op start so nothing moves before the reader scrolls. Nothing here hides anything, so it runs even when
		   the page arrived too late for the ttc-anim reveals (slow networks drop that class after 2.5s). */
		if ( phoneStory ) {
			var scrub = function ( els, from, to, st ) {
				Array.prototype.forEach.call( els, function ( el ) {
					gsap.fromTo( el, from, Object.assign( { ease: 'none', scrollTrigger: Object.assign( { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.5 }, st ) }, to ) );
				} );
			};
			var $ = function ( sel ) { return document.querySelectorAll( sel ); };
			var heroSt = { trigger: '[data-chapter="hero"]', start: 'top top', end: 'bottom top' };
			var halves = $( '[data-hero-word] .ttc-hero__word-part' );
			/* The hero leaves one piece at a time, top to bottom: each line lifts a little and fades as it nears the header,
			   so the eyebrow goes first, then the wordmark, the title, the lede, the buttons and the trust line. The rise-in
			   animation keeps hold of their transform, so the lift is the separate translate property (--hy, CSS). */
			Array.prototype.forEach.call( $( '[data-chapter="hero"] [data-reveal], [data-hero-word]' ), function ( el ) {
				gsap.fromTo( el, { opacity: 1, '--hy': '0px' }, { opacity: 0, '--hy': '-28px', ease: 'power1.in', immediateRender: false,
					// From where it crosses 42% of the screen to where it reaches the header; a line already above that at the
					// top of the page (eyebrow, wordmark) starts at the first scroll and gets at least 140px to go.
					scrollTrigger: { trigger: el, invalidateOnRefresh: true,
						start: function () { return Math.max( 0, el.getBoundingClientRect().top + scrollY - innerHeight * 0.42 ); },
						end: function () { var a = Math.max( 0, el.getBoundingClientRect().top + scrollY - innerHeight * 0.42 ); return Math.max( a + 140, el.getBoundingClientRect().top + scrollY - innerHeight * 0.13 ); },
						scrub: 0.4 } } );
			} );
			scrub( [ halves[ 0 ] ].filter( Boolean ), { xPercent: 0 }, { xPercent: -14 }, heroSt );
			scrub( [ halves[ 1 ] ].filter( Boolean ), { xPercent: 0 }, { xPercent: 14 }, heroSt );
			/* What goes in: the variant chips, the thekua and one ingredient at a time hold under the header (CSS sticky) while the
			   track scrolls by; each quarter of it brings the next ingredient. The marks under the card follow, and a tap scrolls to
			   that one. The chips move into the panel (phones only) so a variant can be changed while the ingredients play. Runs
			   before the thekua's flight below, which measures where the panel's thekua ends up. */
			var ing = document.querySelector( '[data-ing]' ), ingTrack = ing && ing.querySelector( '[data-ing-track]' );
			if ( ingTrack ) {
				var ingCalls = ing.querySelectorAll( '[data-callout]' ), ingSteps = ing.querySelector( '[data-ing-steps]' ), ingBtns = ingSteps.querySelectorAll( '[data-ing-step]' ), ingCur = -1;
				var ingPin = ingTrack.firstElementChild, ingChips = ing.querySelector( '.ttc-ing__chips' );
				if ( ingChips ) { ingPin.insertBefore( ingChips, ingPin.firstChild ); }
				var ingSet = function ( i ) {
					if ( i === ingCur ) { return; }
					ingCur = i;
					Array.prototype.forEach.call( ingCalls, function ( c, k ) { c.classList.toggle( 'is-on', k === i ); c.classList.toggle( 'is-past', k < i ); } );
					Array.prototype.forEach.call( ingBtns, function ( b, k ) { b.classList.toggle( 'is-on', k === i ); b.classList.toggle( 'is-done', k < i ); if ( k === i ) { b.setAttribute( 'aria-current', 'step' ); } else { b.removeAttribute( 'aria-current' ); } } );
				};
				ing.classList.add( 'is-seq' ); ingSteps.hidden = false; ingSet( 0 );
				// The stats join the panel under the marks when the whole panel still clears the sticky bar (about 76px) below the
				// header (72px); on a short screen they stay after it and the shorter panel is centred between the two. Checked
				// again before every ScrollTrigger refresh (fonts, images, resize), since the panel measures taller in the fallback font.
				var ingStats = ing.querySelector( '.ttc-stats-wrap' );
				var ingFit = function () {
					if ( ! ingStats ) { return; }
					ingPin.appendChild( ingStats ); ing.style.removeProperty( '--ing-top' );
					if ( 72 + ingPin.offsetHeight + 76 > innerHeight ) {
						ingTrack.parentNode.insertBefore( ingStats, ingTrack.nextSibling );
						ing.style.setProperty( '--ing-top', Math.round( 72 + Math.max( 0, ( innerHeight - 148 - ingPin.offsetHeight ) / 2 ) ) + 'px' );
					}
				};
				ingFit();
				ScrollTrigger.addEventListener( 'refreshInit', ingFit );
				var ingSt = ScrollTrigger.create( {
					trigger: ingTrack, start: function () { return 'top ' + parseFloat( getComputedStyle( ingPin ).top ) + 'px'; }, end: function () { return 'bottom ' + ( parseFloat( getComputedStyle( ingPin ).top ) + ingPin.offsetHeight ) + 'px'; },
					onUpdate: function ( st ) { ingSet( Math.min( ingCalls.length - 1, Math.floor( st.progress * ingCalls.length ) ) ); },
					// While the panel holds, WhatsApp and chat step out (they would sit over the card and the marks).
					onToggle: function ( st ) { root.classList.toggle( 'ttc-floats-quiet', st.isActive ); },
					onRefresh: function ( st ) { ingSet( Math.min( ingCalls.length - 1, Math.floor( st.progress * ingCalls.length ) ) ); }
				} );
				Array.prototype.forEach.call( ingBtns, function ( b, k ) {
					b.addEventListener( 'click', function () { window.scrollTo( { top: ingSt.start + ( ingSt.end - ingSt.start ) * ( k + 0.5 ) / ingCalls.length, behavior: 'smooth' } ); } );
				} );
			}

			/* The hero's thekua is carried down to the ingredients chapter and lands exactly on that chapter's own still, which
			   then takes over (same picture, place and size, so the swap does not show). The flight has three beats, all scrubbed:
			   it first rides up a little with the hero (sine.inOut lags the scroll), then glides down the screen with a gentle
			   sway, not a spin (a flat photo turning round reads as a sticker), and slows into its place, growing mostly at the
			   end. scrub: true, not smoothed, so the landing and the swap fall on the same frame. */
			var kFly = document.querySelector( '[data-hero-thekua]' ), kLand = document.querySelector( '.ttc-ing__still' ), kStory = document.querySelector( '[data-story]' );
			if ( kFly && kLand && kStory && kFly.offsetWidth ) {
				var kImg = kFly.querySelector( 'img' );
				var kBox = function ( el ) { var x = 0, y = 0, e = el; while ( e ) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x: x + el.offsetWidth / 2, y: y + el.offsetHeight / 2, h: el.offsetHeight }; };
				var kFrom, kTo, kMeasure = function () { kFrom = kBox( kFly ); kTo = kBox( kLand ); };
				var kLanded = function ( st ) { kStory.classList.toggle( 'is-k-landed', st.progress > 0.995 ); };
				kMeasure();
				root.classList.add( 'ttc-k-fly' );
				gsap.timeline( { scrollTrigger: { trigger: kStory, start: 0, end: function () { kMeasure(); return kTo.y - kFrom.y; }, scrub: true, invalidateOnRefresh: true, onUpdate: kLanded, onRefresh: kLanded } } )
					.fromTo( kImg, { x: 0, y: 0 }, { x: function () { return kTo.x - kFrom.x; }, y: function () { return kTo.y - kFrom.y; }, ease: 'sine.inOut', duration: 1 }, 0 )
					.fromTo( kImg, { scale: 1 }, { scale: function () { return kTo.h / kFrom.h; }, ease: 'power2.in', duration: 1 }, 0 )
					.fromTo( kImg, { rotate: 0 }, { rotate: -14, ease: 'sine.inOut', duration: 0.32 }, 0 )
					.to( kImg, { rotate: 9, ease: 'sine.inOut', duration: 0.3 }, 0.32 )
					.to( kImg, { rotate: -3, ease: 'sine.inOut', duration: 0.22 }, 0.62 )
					.to( kImg, { rotate: 0, ease: 'sine.out', duration: 0.16 }, 0.84 );
			}
			// (The card jars do not drift: they are centred by a CSS translate, which a tween would take over and fix in pixels.)
			scrub( $( '.ttc-pack__art' ), { yPercent: -10 }, { yPercent: 10 } );
			scrub( $( '.ttc-meetha__img, .ttc-texture__media img' ), { yPercent: -5, scale: 1.14 }, { yPercent: 5, scale: 1.14 } );
			scrub( $( '.ttc-makers__media img, .ttc-post--lead .ttc-post__media img' ), { scale: 1.16 }, { scale: 1 }, { end: 'center 55%' } );
			/* The jar: a 360 of the 3D model, turned by the scroll and by a sideways drag; each of the four steps is inked in at
			   the reading line. */
			var dropJar = document.querySelector( '[data-drop-jar]' ), dropFacts = document.querySelector( '.ttc-drop__facts' );
			if ( dropJar && dropJar.dataset.spin ) {
				/* The 360 is drawn on a canvas from frames decoded up front (no image swap, so no decode flicker). Each frame is
				   drawn whole (blending two renders doubles the label), and the shown frame eases toward where the scroll or the
				   finger has put it rather than jumping there, so it steps through every frame in between. Until the frames are
				   in, the jar is the one still (frame 0). */
				var jarFlying = false, spinImg = dropJar.querySelector( 'img' ), spinN = Number( dropJar.dataset.frames ) || 48, spinUrls = [], spinScroll = 0, spinDrag = 0;
				var spinFrames = null, spinCur = 0, spinRaf = 0, spinDpr = Math.min( window.devicePixelRatio || 1, 3 );
				for ( var f = 0; f < spinN; f++ ) { spinUrls.push( dropJar.dataset.spin + ( f < 10 ? '0' : '' ) + f + '.webp' ); }
				var spinCanvas = document.createElement( 'canvas' );
				spinCanvas.className = 'ttc-drop__spincanvas'; spinCanvas.setAttribute( 'aria-hidden', 'true' );
				spinImg.parentNode.insertBefore( spinCanvas, spinImg.nextSibling );
				var spinLive = null;
				var spinPaint = function ( c, fr, w, h ) {
					var W = Math.round( w * spinDpr ), H = Math.round( h * spinDpr );
					if ( c.width !== W || c.height !== H ) { c.width = W; c.height = H; }
					var x = c.getContext( '2d' );
					x.clearRect( 0, 0, W, H ); x.globalAlpha = 1; x.imageSmoothingQuality = 'high';
					// The live model turns to any angle (frame f of the renders is -0.35 + f turns of 2pi/N); the frames step.
					if ( spinLive ) { spinLive.render( -0.35 + fr * Math.PI * 2 / spinN ); x.drawImage( spinLive.canvas, 0, 0, W, H ); return; }
					var i = Math.round( fr );
					x.drawImage( spinFrames[ ( ( i % spinN ) + spinN ) % spinN ], 0, 0, W, H );
				};
				var spinTick = function () {
					spinRaf = 0;
					var target = spinScroll + spinDrag;
					spinCur += ( target - spinCur ) * ( jarFlying ? 1 : 0.24 );
					if ( Math.abs( target - spinCur ) < 0.004 ) { spinCur = target; }
					spinPaint( spinCanvas, spinCur, spinImg.offsetWidth, spinImg.offsetHeight );
					if ( spinCur !== target ) { spinRaf = requestAnimationFrame( spinTick ); }
				};
				var spinShow = function () {
					if ( spinFrames ) { if ( ! spinRaf ) { spinRaf = requestAnimationFrame( spinTick ); } return; }
					spinCur = spinScroll + spinDrag; // before the frames: the still stays, the turn is kept for when they arrive
				};
				/* Once the jar is within a screen and a half: the live 3D model (jar-live.js) on phones that can carry it, else
				   the 48 renders. Live needs WebGL2, no data saver, no 2G, and a phone with some memory and cores; if anything in
				   it fails, the renders load instead. */
				var spinReady = function ( live ) {
					spinCur = spinScroll + spinDrag;
					dropJar.classList.add( 'is-spin', 'is-canvas' );
					var hint = dropJar.querySelector( '.ttc-drop__spinhint' );
					if ( live ) { dropJar.classList.add( 'is-live3d' ); hint.lastChild.nodeValue = '3D \u00b7 Drag to turn'; }
					hint.hidden = false;
					spinShow();
				};
				var spinLoadFrames = function () {
					Promise.all( spinUrls.map( function ( u ) { var im = new Image(); im.src = u; return im.decode().then( function () { return im; } ); } ) ).then( function ( ims ) {
						spinFrames = ims; spinReady( false );
					} ).catch( function () {} );
				};
				var cfg3d = window.ttcHero3D || {}, con = navigator.connection || {};
				var liveOk = !! cfg3d.jarLive && !! window.WebGL2RenderingContext && ! con.saveData && ! /2g/.test( con.effectiveType || '' ) && ( navigator.deviceMemory || 4 ) >= 3 && ( navigator.hardwareConcurrency || 4 ) >= 4;
				new IntersectionObserver( function ( e, io ) {
					if ( ! e[ 0 ].isIntersecting ) { return; }
					io.disconnect();
					if ( ! liveOk ) { spinLoadFrames(); return; }
					// The module downloads now; the model is set up (GLB parse, shader compile: one ~100ms task) at the first pause
					// in the scroll, so it never lands mid-swipe. Until then the jar is its still.
					var whenStill = function () { return new Promise( function ( res ) {
						var t = 0, go = function () { clearTimeout( t ); t = setTimeout( function () { removeEventListener( 'scroll', go ); ( window.requestIdleCallback || setTimeout )( res ); }, 220 ); };
						addEventListener( 'scroll', go, { passive: true } ); go();
					} ); };
					import( cfg3d.jarLive ).then( function ( m ) { return whenStill().then( function () { return m.mountJarLive( cfg3d ); } ); } ).then( function ( live ) {
						spinLive = live; spinFrames = true; spinReady( true );
					} ).catch( function ( err ) { if ( window.console ) { console.warn( 'jar 3D fell back to renders', err ); } spinLoadFrames(); } );
				}, { rootMargin: '150% 0px' } ).observe( dropJar );
				// The scroll turns it twice round while it crosses the screen, the label facing front mid-screen.
				ScrollTrigger.create( { trigger: dropJar, start: 'top bottom', end: 'bottom top', onUpdate: function ( st ) { if ( jarFlying ) { return; } spinScroll = ( st.progress - 0.5 ) * spinN * 2; spinShow(); } } );
				// A sideways drag turns it by hand (about 6px a frame); a vertical swipe is left to the page.
				var spinX = null, spinBase = 0;
				dropJar.addEventListener( 'pointerdown', function ( e ) { spinX = e.clientX; spinBase = spinDrag; } );
				dropJar.addEventListener( 'pointermove', function ( e ) {
					if ( spinX === null ) { return; }
					spinDrag = spinBase + ( spinX - e.clientX ) / 6; spinShow();
					if ( Math.abs( spinX - e.clientX ) > 8 ) { dropJar.classList.add( 'is-turned' ); }
				} );
				[ 'pointerup', 'pointercancel', 'pointerleave' ].forEach( function ( t ) { dropJar.addEventListener( t, function () { spinX = null; } ); } );
				/* The hand-over, as the desktop jar goes on to the range: from mid-screen the jar holds its place while the page
				   scrolls, swells as it goes (1.3 at half way), turns once more and lands on the first shop card's jar, which then
				   takes over. It flies as a canvas in a fixed layer of its own (the shop section would paint over it in place),
				   drawn at its flying size so it stays sharp, and each frame it is placed between where it set off and where the
				   card's jar is on screen right now, so the landing is exact whatever moved. Both pictures are the same render
				   framed differently: the jar fills 98.6% of a spin frame's height and 85% of the card picture's, about the same
				   centre. */
				var card1 = document.querySelector( '[data-pack="0"] .ttc-pack__still' );
				if ( card1 ) {
					var fly = document.createElement( 'canvas' );
					fly.className = 'ttc-jarfly'; fly.setAttribute( 'aria-hidden', 'true' );
					document.body.appendChild( fly );
					root.classList.add( 'ttc-jar-fly' );
					var ease = gsap.parseEase( 'sine.inOut' );
					var jarFly = function ( st ) {
						var p = st.progress;
						root.classList.toggle( 'is-jar-landed', p > 0.995 );
						jarFlying = p > 0 && p < 0.995 && !! spinFrames;
						root.classList.toggle( 'is-jar-flying', jarFlying );
						dropJar.classList.toggle( 'is-flying', p > 0 );
						if ( ! jarFlying ) { return; }
						spinScroll = p * spinN; spinDrag = 0; spinCur = spinScroll;
						var a = spinImg.getBoundingClientRect(), c = card1.getBoundingClientRect(), e = ease( p );
						var cx = ( a.left + a.width * 0.4966 ) + ( ( c.left + c.width * 0.4972 ) - ( a.left + a.width * 0.4966 ) ) * e;
						var cy = innerHeight / 2 + ( ( c.top + c.height * 0.5017 ) - innerHeight / 2 ) * e;
						var jh = ( spinImg.offsetHeight * 0.986 + ( c.height * 0.85 - spinImg.offsetHeight * 0.986 ) * e ) * ( 1 + 0.3 * Math.sin( Math.PI * p ) );
						var h = jh / 0.986, w = h * 600 / 786;
						fly.style.cssText = 'left:' + ( cx - w * 0.4966 ).toFixed( 1 ) + 'px;top:' + ( cy - h * 0.5018 ).toFixed( 1 ) + 'px;width:' + w.toFixed( 1 ) + 'px;height:' + h.toFixed( 1 ) + 'px';
						spinPaint( fly, spinCur, w, h );
					};
					ScrollTrigger.create( { trigger: dropJar, start: 'center center', endTrigger: card1.parentElement, end: 'center center', onUpdate: jarFly, onRefresh: jarFly } );
				}
			}
			if ( dropFacts ) {
				dropFacts.classList.add( 'is-live' );
				Array.prototype.forEach.call( dropFacts.children, function ( li ) { ScrollTrigger.create( { trigger: li, start: 'top 68%', end: 'max', toggleClass: 'is-active' } ); } );
			}

			/* The shop's promises: a ticker on phones. The tiles are dealt once more (hidden from screen readers) so the row
			   loops without a seam, and the whole row slides left at a steady 28px a second (a transform, not a scroll, so it is
			   smooth on every phone). A finger drags it either way and holds it; it glides on 2.5s after the hand lets go. Off
			   screen it stops. Reduced motion keeps the plain swipe row (CSS). */
			var trust = document.querySelector( '.ttc-trust' );
			if ( trust && trust.scrollWidth > trust.clientWidth + 4 ) {
				Array.prototype.slice.call( trust.children ).forEach( function ( it ) { var c = it.cloneNode( true ); c.setAttribute( 'aria-hidden', 'true' ); trust.appendChild( c ); } );
				trust.classList.add( 'is-marquee' ); trust.scrollLeft = 0;
				var tPos = 0, tLoop = 0, tLast = 0, tOn = false, tHold = 0, tX = null, tStart = 0;
				var tHalf = function () { return trust.children[ trust.children.length / 2 ].offsetLeft - trust.children[ 0 ].offsetLeft; };
				var tSet = function () { var h = tHalf(); tPos = ( ( tPos % h ) + h ) % h; trust.style.setProperty( '--tx', ( -tPos ).toFixed( 2 ) + 'px' ); };
				var tTick = function ( now ) {
					tLoop = 0;
					if ( ! tOn ) { return; }
					if ( ! tHold && tX === null && tLast ) { tPos += ( now - tLast ) * 0.028; tSet(); }
					tLast = now; tLoop = requestAnimationFrame( tTick );
				};
				var tRun = function () { if ( tOn && ! tLoop ) { tLast = 0; tLoop = requestAnimationFrame( tTick ); } };
				trust.addEventListener( 'pointerdown', function ( e ) { tX = e.clientX; tStart = tPos; clearTimeout( tHold ); tHold = 1; } );
				trust.addEventListener( 'pointermove', function ( e ) { if ( tX === null ) { return; } tPos = tStart - ( e.clientX - tX ); tSet(); } );
				[ 'pointerup', 'pointercancel', 'pointerleave' ].forEach( function ( t ) {
					trust.addEventListener( t, function () { if ( tX === null ) { return; } tX = null; tHold = setTimeout( function () { tHold = 0; }, 2500 ); } );
				} );
				new IntersectionObserver( function ( e ) { tOn = e[ 0 ].isIntersecting; tRun(); } ).observe( trust );
			}

			var steps = document.querySelector( '[data-steps]' );
			if ( steps ) {
				steps.classList.add( 'is-live' );
				Array.prototype.forEach.call( steps.querySelectorAll( '[data-step-item]' ), function ( li ) {
					ScrollTrigger.create( { trigger: li, start: 'top 62%', end: 'max', toggleClass: 'is-active' } );
				} );
			}
		}

		if ( ! anim ) { return; }

		/* The drop chapter: its copy appears one piece at a time, in place, scrubbed by the scroll so it keeps step with the
		   thekuas going into the jar (eyebrow, then the heading word by word, place, body, quote, then each fact with its icon). */
		var drop = document.querySelector( '[data-chapter="drop"]' );
		if ( drop && ! phoneStory ) {
			var title = drop.querySelector( '[data-step-words]' );
			if ( title ) { splitWords( title ); }
			var items = [];
			Array.prototype.forEach.call( drop.querySelectorAll( '[data-step], [data-step-words]' ), function ( el ) {
				if ( el.hasAttribute( 'data-step-words' ) ) { Array.prototype.push.apply( items, el.querySelectorAll( '.ttc-w__in' ) ); } else { items.push( el ); }
			} );
			var steps = gsap.timeline( { scrollTrigger: { trigger: drop, start: 'top 30%', end: 'top -45%', scrub: 0.4 } } );
			items.forEach( function ( el, i ) {
				var at = i * 0.55;
				steps.fromTo( el, { opacity: 0 }, { opacity: 1, duration: 1, ease: 'none' }, at );
				var strokes = el.querySelectorAll( '.ttc-drop__icon svg *' );
				if ( strokes.length ) { steps.fromTo( strokes, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.6, ease: 'none', stagger: 0.04 }, at ); }
			} );
		}

		/* The aripan is drawn the way it is painted, from the centre out, by the scroll once the jar is standing
		   (story progress .43-.51, brisk): strokes draw on, dots are placed. */
		var aripan = document.querySelector( '[data-aripan]' );
		if ( aripan && story && ! phoneStory ) {
			var art = gsap.timeline( { scrollTrigger: { trigger: story, start: 'top top', end: 'bottom bottom', scrub: 0.4 } } );
			// Positions below are story-progress fractions, so the timeline must span exactly 1 (ScrollTrigger scrubs its full duration).
			art.to( {}, { duration: 0.001 }, 0.999 );
			// One tween per band, not per stroke: each band's strokes share pathLength=1, so a single --draw / --pop custom
			// property on the group drives all of them (hundreds of strokes stay cheap under scrub).
			Array.prototype.forEach.call( aripan.querySelectorAll( '[data-aripan-step]' ), function ( group, i ) {
				var at = A( 'drop', -19 + i * 8.4 ), v = { draw: 1, pop: 0 };
				var apply = function () { group.style.setProperty( '--draw', v.draw ); group.style.setProperty( '--pop', v.pop ); };
				apply();
				art.to( v, { draw: 0, duration: F( 19.6 ), ease: 'none', onUpdate: apply }, at );
				art.to( v, { pop: 1, duration: F( 8.4 ), ease: 'back.out(2)', onUpdate: apply }, at + F( 8.4 ) );
			} );
		}

		/* The callout leaders wait for the thekua: hero-scene.js glides it into its chapter-2 place over hero 49-105svh, so the
		   lines start drawing only from that beat, and un-draw if the scroll goes back above it. */
		var madeForLines = document.querySelector( '[data-chapter="made-with"]' );
		if ( madeForLines ) {
			ScrollTrigger.create( {
				trigger: story, start: 'top top', end: 'bottom bottom',
				onUpdate: function ( self ) {
						var p = self.progress;
						madeForLines.classList.toggle( 'is-landed', p >= A( 'hero', 104 ) );
						// Phones: the heading shows once its chapter has pinned (before that it is still scrolling up through the thekua).
						madeForLines.classList.toggle( 'is-clear', p >= A( 'hero', 97 ) );
					}
			} );
		}

		/* The hero's exit, scrubbed with the scroll instead of a class flip: the eyebrow and copy lift away first, the
		   wordmark's halves part and rise as the thekua leaves, the cue goes at the first nudge. Wrappers are animated, not the
		   [data-reveal] items, so the entrance transitions and the exit never fight over one element. */
		var heroCh = document.querySelector( '[data-chapter="hero"]' );
		// Phones: the hero copy and wordmark stay put and scroll away with the page.
		if ( heroCh && ! phoneStory ) {
			var ht = gsap.timeline( { scrollTrigger: { trigger: heroCh, start: 'top top', end: 'bottom top', scrub: 0.4 } } );
			ht.to( heroCh.querySelector( '.ttc-hero__top' ), { opacity: 0, y: -24, duration: 0.1, ease: 'none' }, 0 )
				.to( heroCh.querySelector( '.ttc-hero__copy' ), { opacity: 0, y: -40, duration: 0.12, ease: 'none' }, 0 )
				.to( heroCh.querySelector( '.ttc-hero__visual' ), { opacity: 0, y: -18, scale: 0.94, duration: 0.16, ease: 'power1.in' }, 0.16 )
				.to( {}, { duration: 0.58 }, 0.42 );
		}

		/* Hero background stays completely still (no pointer glow movement). */

		/* A page opened part-way down: anything already above the reveal line is shown at once, not left hidden. */
		ScrollTrigger.addEventListener( 'refresh', function () {
			Array.prototype.forEach.call( document.querySelectorAll( '[data-anim]' ), function ( el ) {
				if ( el.dataset.animDone || el.getBoundingClientRect().top > innerHeight * 0.86 ) { return; }
				el.dataset.animDone = '1'; gsap.set( el, { opacity: 1, y: 0 } ); if ( el.hasAttribute( 'data-split' ) ) { el.classList.add( 'is-in' ); }
			} );
		} );

		/* The range ground: the ring motifs drift a little slower than the cards. */
		var rangeBg = document.querySelector( '[data-range-bg]' );
		if ( rangeBg ) {
			gsap.fromTo( rangeBg, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '[data-range-sec]', start: 'top bottom', end: 'bottom top', scrub: 0.6 } } );
		}

		ScrollTrigger.batch( '[data-anim]', {
			start: 'top 86%',
			once: true,
			onEnter: function ( batch ) {
				gsap.to( batch, { opacity: 1, y: 0, duration: 0.85, ease: 'power3.out', stagger: 0.08, overwrite: true } );
				batch.forEach( function ( el ) { if ( el.hasAttribute( 'data-split' ) ) { el.classList.add( 'is-in' ); } } );
			}
		} );

	} );

	/* Lift arrival veil immediately so hero typewriter & animations are visible right away. */
	var veil = document.querySelector( '[data-veil]' );
	if ( veil ) {
		root.className = root.className.replace( ' ttc-loading', '' );
		veil.remove();
	}

	/* ---------- Measurement correctness ---------- */

	if ( document.fonts && document.fonts.ready ) { document.fonts.ready.then( function () { ScrollTrigger.refresh(); } ); }
	window.addEventListener( 'load', function () { ScrollTrigger.refresh(); }, { once: true } );

	/* ---------- Local footer WhatsApp & Email form handlers ---------- */
	( function () {
		var waForm = document.querySelector( '[data-wa-form]' );
		if ( waForm ) {
			waForm.addEventListener( 'submit', function ( e ) {
				e.preventDefault();
				var input = waForm.querySelector( 'input[name="number"]' );
				var consent = waForm.querySelector( 'input[name="consent"]' );
				var note = waForm.querySelector( '[data-wa-note]' );
				var num = ( input ? input.value : '' ).replace( /\D/g, '' );
				if ( ! /^[6-9][0-9]{9}$/.test( num ) ) {
					note.textContent = 'Please enter a valid 10-digit Indian WhatsApp number.';
					note.className = 'ttc-foot__note is-err';
					return;
				}
				if ( consent && ! consent.checked ) {
					note.textContent = 'Please tick the consent box first.';
					note.className = 'ttc-foot__note is-err';
					return;
				}
				note.textContent = 'Saved! We will message +91 ' + num + ' when the next fresh batch is packed.';
				note.className = 'ttc-foot__note is-ok';
				waForm.reset();
			} );
		}
		var emForm = document.querySelector( '[data-foot-form]' );
		if ( emForm ) {
			emForm.addEventListener( 'submit', function ( e ) {
				e.preventDefault();
				var input = emForm.querySelector( 'input[type="email"]' );
				var note = emForm.querySelector( '[data-foot-note]' );
				var val = ( input ? input.value : '' ).trim();
				if ( ! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( val ) ) {
					note.textContent = 'Please enter a valid email address.';
					note.className = 'ttc-foot__note is-err';
					return;
				}
				note.textContent = 'Thank you! ' + val + ' is subscribed for fresh batch updates.';
				note.className = 'ttc-foot__note is-ok';
				emForm.reset();
			} );
		}
	}() );
}());
