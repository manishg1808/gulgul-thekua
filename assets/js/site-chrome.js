/*
 * SITE CHROME: the behaviour of the header and footer every page shares (markup: inc/custom/layout/site-chrome.php).
 * The announcement bar, the header's paper / hidden / open states and the phone menu, the cart button bridge to Modern
 * Cart, the WhatsApp and email sign-ups, the footer wordmark, and --ttc-header-h for anything sticky under the header.
 * Plain DOM, no libraries.
 */
(function () {
	'use strict';

	var root = document.documentElement;
	var track = window.ttcTrack || function ( event, params ) {
		window.dataLayer = window.dataLayer || [];
		window.dataLayer.push( Object.assign( { event: event }, params || {} ) );
	};

	/* The footer wordmark writes itself in each time it comes into view (CSS wipes each letter on with a stagger). */
	(function () {
		var word = document.querySelector( '[data-foot-word]' );
		if ( ! word || ! ( 'IntersectionObserver' in window ) ) { return; }
		new IntersectionObserver( function ( entries ) {
			entries.forEach( function ( e ) { word.classList.toggle( 'is-in', e.isIntersecting ); } );
		}, { threshold: 0.2 } ).observe( word );
	}());

	/* The header: paper once the story leaves the hero (or on any page position past it), hidden on a scroll down and back
	   on a scroll up, the About panel on a tap, the phone menu with the scroll locked behind it. */
	(function () {
		var hdr = document.querySelector( '[data-hdr]' );
		if ( ! hdr ) { return; }
		var burger = hdr.querySelector( '[data-hdr-burger]' ), panel = hdr.querySelector( '[data-hdr-panel]' ), lastY = window.scrollY, storyEl = document.querySelector( '[data-story]' );
		function paper() {
			var onHero = storyEl && storyEl.dataset.chapterActive === 'hero' && window.scrollY < innerHeight * 0.6;
			hdr.classList.toggle( 'is-paper', ! onHero );
		}
		function onScroll() {
			var y = window.scrollY, dy = y - lastY; lastY = y;
			if ( hdr.classList.contains( 'is-open' ) ) { return; }
			if ( dy > 6 && y > 140 ) { hdr.classList.add( 'is-hidden' ); }
			else if ( dy < -6 || y < 80 ) { hdr.classList.remove( 'is-hidden' ); }
			paper();
		}
		window.addEventListener( 'scroll', onScroll, { passive: true } );
		if ( storyEl ) { new MutationObserver( paper ).observe( storyEl, { attributes: true, attributeFilter: [ 'data-chapter-active' ] } ); }
		paper();
		/* About: a tap opens it (hover already does on fine pointers); outside click or Escape closes. */
		Array.prototype.forEach.call( hdr.querySelectorAll( '[data-hdr-sub]' ), function ( btn ) {
			btn.addEventListener( 'click', function () { var open = btn.getAttribute( 'aria-expanded' ) === 'true'; btn.setAttribute( 'aria-expanded', open ? 'false' : 'true' ); } );
		} );
		document.addEventListener( 'click', function ( e ) {
			if ( e.target.closest( '.ttc-hdr__item--sub' ) ) { return; }
			Array.prototype.forEach.call( hdr.querySelectorAll( '[data-hdr-sub][aria-expanded="true"]' ), function ( b ) { b.setAttribute( 'aria-expanded', 'false' ); } );
		} );
		/* Shop Sub-Navbar active category highlight */
		var shopSubnav = hdr.querySelector( '[data-shop-subnav]' );
		if ( shopSubnav && window.location.pathname.indexOf( 'shop.html' ) >= 0 ) {
			var curCat = new URLSearchParams( window.location.search ).get( 'cat' ) || 'all';
			Array.prototype.forEach.call( shopSubnav.querySelectorAll( '[data-sub-cat]' ), function ( a ) {
				a.classList.toggle( 'is-active', a.getAttribute( 'data-sub-cat' ) === curCat );
			} );
		}
		/* The phone menu. */
		function setMenu( open ) {
			if ( open ) {
				// The circle grows from the burger: the panel is shown closed first (at the burger, radius 0) and laid out, so
				// the browser has a start to animate from. Opening drops the header's slide, so the burger's y is taken without it.
				var br = burger.getBoundingClientRect(), ty = new DOMMatrix( getComputedStyle( hdr ).transform ).m42 || 0;
				var bx = br.left + br.width / 2, by = br.top + br.height / 2 - ty;
				panel.style.setProperty( '--bx', Math.round( bx ) + 'px' ); panel.style.setProperty( '--by', Math.round( by ) + 'px' );
				panel.style.setProperty( '--br', Math.ceil( Math.hypot( Math.max( bx, innerWidth - bx ), Math.max( by, innerHeight - by ) ) ) + 'px' );
				panel.hidden = false;
				void panel.offsetWidth;
			}
			hdr.classList.toggle( 'is-open', open ); hdr.classList.remove( 'is-hidden' );
			burger.setAttribute( 'aria-expanded', open ? 'true' : 'false' ); burger.setAttribute( 'aria-label', open ? 'Close menu' : 'Menu' );
			hdr.classList.toggle( 'is-closing', ! open );
			if ( ! open ) { setTimeout( function () { if ( ! hdr.classList.contains( 'is-open' ) ) { panel.hidden = true; hdr.classList.remove( 'is-closing' ); } }, 400 ); }
			root.classList.toggle( 'ttc-menu-open', open );
			if ( window.ttcLenis ) { open ? window.ttcLenis.stop() : window.ttcLenis.start(); }
			if ( ! open ) { burger.focus(); }
		}
		if ( burger && panel ) {
			burger.addEventListener( 'click', function () { setMenu( ! hdr.classList.contains( 'is-open' ) ); } );
			panel.addEventListener( 'click', function ( e ) { if ( e.target.closest( 'a' ) ) { setMenu( false ); } } );
			document.addEventListener( 'keydown', function ( e ) { if ( e.key === 'Escape' && hdr.classList.contains( 'is-open' ) ) { setMenu( false ); } } );
			window.matchMedia( '(min-width: 1025px)' ).addEventListener( 'change', function ( m ) { if ( m.matches ) { setMenu( false ); } } );
		}
	}());

	/* The cart button and count: the header's cart opens Modern Cart's drawer through the plugin's own floating launcher
	   (a delegated jQuery click on body, so a synthetic click works even while the launcher is hidden), and the badge
	   mirrors the plugin's count. This used to live in the Elementor header as an HTML widget. */
	(function () {
		var triggers = document.querySelectorAll( '.custom-cart-trigger' );
		if ( ! triggers.length ) { return; }
		function launcher() { return document.querySelector( '.moderncart-floating-cart-button' ); }
		function sync() {
			var src = document.querySelector( '.moderncart-floating-cart-count span' );
			if ( ! src ) { return; }
			var n = src.textContent.trim();
			Array.prototype.forEach.call( document.querySelectorAll( '.custom-cart-count' ), function ( el ) { el.textContent = n; el.setAttribute( 'data-zero', ( ! n || n === '0' ) ? 'true' : 'false' ); } );
		}
		document.addEventListener( 'click', function ( e ) {
			var t = e.target.closest( '.custom-cart-trigger' );
			if ( ! t ) { return; }
			e.preventDefault();
			var btn = launcher();
			if ( btn ) { btn.click(); return; }
			if ( window.ttcHero3D && window.ttcHero3D.cartUrl ) { window.location.href = window.ttcHero3D.cartUrl; }
		} );
		var tries = 0, wait = setInterval( function () {
			var src = document.querySelector( '.moderncart-floating-cart-count span' );
			if ( src ) { clearInterval( wait ); sync(); new MutationObserver( sync ).observe( src, { childList: true, characterData: true, subtree: true } ); }
			else if ( ++tries > 40 ) { clearInterval( wait ); }
		}, 250 );
		if ( window.jQuery ) { window.jQuery( document.body ).on( 'wc_fragments_refreshed added_to_cart removed_from_cart', sync ); }
	}());

	/* The footer newsletter: posts to the Elementor form that used to render here (post 2062 / 6869cb8), so whatever that
	   form is set to do still happens; the note under the field carries the reply. */
	(function () {
		var form = document.querySelector( '[data-foot-form]' );
		if ( ! form ) { return; }
		var note = form.querySelector( '[data-foot-note]' ), btn = form.querySelector( 'button[type="submit"]' ), email = form.querySelector( 'input[type="email"]' );
		var say = function ( text, cls ) { note.textContent = text; note.className = 'ttc-foot__note' + ( cls ? ' ' + cls : '' ); };
		form.addEventListener( 'submit', function ( e ) {
			e.preventDefault();
			if ( ! email.value || ! email.checkValidity() ) { say( 'Please enter a valid email address.', 'is-err' ); email.focus(); return; }
			btn.classList.add( 'is-busy' );
			// The form's action URL carries ?action=â¦; there is no field named "action" (it would shadow form.action, which
			// Razorpay's checkout risk script reads off every form).
			// Elementor Pro takes "action" only as a posted field; it is added here, not as a field in the form (a field named
			// "action" would shadow form.action, which Razorpay's checkout risk script reads off every form).
			var body = new FormData( form ); body.append( 'action', 'elementor_pro_forms_send_form' );
			fetch( form.getAttribute( 'action' ), { method: 'POST', body: body, credentials: 'same-origin' } )
				.then( function ( r ) { return r.json(); } )
				.then( function ( data ) {
					var msg = data && data.data && data.data.message;
					if ( data && ! data.success && data.data && data.data.errors && data.data.errors.email ) { msg = data.data.errors.email; }
					if ( data && data.success ) { say( msg || 'Thank you. You are signed up.', 'is-ok' ); form.reset(); if ( window.ttcTrack ) { window.ttcTrack( 'whatsapp_optin_submit', { source: 'homepage', channel: 'email' } ); } }
					else { say( msg || 'Something went wrong. Please try again.', 'is-err' ); }
				} )
				.catch( function () { say( 'Something went wrong. Please try again.', 'is-err' ); } )
				.finally( function () { btn.classList.remove( 'is-busy' ); } );
		} );
	}());

	/* ---------- S0: the announcement bar slides away with the first scroll and can be dismissed for 7 days ---------- */

	( function () {
		var hdr = document.querySelector( '[data-hdr]' ), bar = document.querySelector( '[data-bar]' );
		if ( ! hdr || ! bar ) { return; }
		function past() { hdr.classList.toggle( 'is-past-bar', window.scrollY > bar.offsetHeight ); }
		window.addEventListener( 'scroll', past, { passive: true } ); past();
		bar.querySelector( '[data-bar-close]' ).addEventListener( 'click', function () {
			try { window.localStorage.setItem( 'ttcBarOff3', String( Date.now() ) ); } catch ( e ) {}
			root.classList.add( 'ttc-bar-off' ); hdr.classList.remove( 'is-past-bar' );
		} );
	}() );

	/* ---------- S11: WhatsApp opt-in (stored with its consent server side), and the email form behind "Sign up here" ---------- */

	( function () {
		var form = document.querySelector( '[data-wa-form]' );
		if ( ! form ) { return; }
		var note = form.querySelector( '[data-wa-note]' ), btn = form.querySelector( 'button[type="submit"]' ), num = form.querySelector( 'input[name="number"]' ), box = form.querySelector( 'input[name="consent"]' );
		var say = function ( text, cls ) { note.textContent = text; note.className = 'ttc-foot__note' + ( cls ? ' ' + cls : '' ); };
		num.addEventListener( 'input', function () { num.value = num.value.replace( /\D/g, '' ).slice( 0, 10 ); } );
		form.addEventListener( 'submit', function ( e ) {
			e.preventDefault();
			if ( ! /^[6-9]\d{9}$/.test( num.value ) ) { say( 'That number does not look right. Please check it and try again.', 'is-err' ); num.focus(); return; }
			if ( ! box.checked ) { say( 'Please tick the box to agree to WhatsApp messages.', 'is-err' ); box.focus(); return; }
			btn.classList.add( 'is-busy' );
			fetch( form.getAttribute( 'action' ), { method: 'POST', body: new FormData( form ), credentials: 'same-origin' } )
				.then( function ( r ) { return r.json(); } )
				.then( function ( data ) {
					if ( data && data.success ) {
						say( ( data.data && data.data.message ) || 'Done. We will message you when the next batch is packed.', 'is-ok' ); form.reset();
						track( 'whatsapp_optin_submit', { source: 'homepage', channel: 'whatsapp' } );
						if ( window.fbq ) { window.fbq( 'track', 'Lead' ); }
					} else { say( ( data && data.data && data.data.message ) || 'Something went wrong. Please try again.', 'is-err' ); }
				} )
				.catch( function () { say( 'Something went wrong. Please try again.', 'is-err' ); } )
				.finally( function () { btn.classList.remove( 'is-busy' ); } );
		} );
		var toggle = document.querySelector( '[data-email-toggle]' ), email = document.querySelector( '[data-foot-form]' );
		if ( toggle && email ) {
			toggle.addEventListener( 'click', function () {
				var open = email.hidden; email.hidden = ! open; toggle.setAttribute( 'aria-expanded', open ? 'true' : 'false' );
				if ( open ) { email.querySelector( 'input[type="email"]' ).focus(); }
			} );
		}
	}() );

	/* The site header pins (Elementor); anything sticky below it needs its real height. */
	document.querySelectorAll('[data-gooey-search]').forEach(function (form) {
		var toggle = form.querySelector('[data-search-toggle]'), input = form.querySelector('[data-search-input]');
		function setOpen(open) { form.classList.toggle('is-open', open); toggle.setAttribute('aria-expanded', open ? 'true' : 'false'); toggle.setAttribute('aria-label', open ? 'Close search' : 'Open search'); if (open) window.setTimeout(function () { input.focus(); }, 180); }
		toggle.addEventListener('click', function () { if (form.classList.contains('is-open') && !input.value.trim()) setOpen(false); else setOpen(true); });
		var searchDebounce = 0;
		input.addEventListener('input', function () { window.clearTimeout(searchDebounce); searchDebounce = window.setTimeout(function () { form.classList.toggle('has-value', !!input.value.trim()); }, 180); });
		input.addEventListener('keydown', function (e) { if (e.key === 'Escape') { input.value = ''; form.classList.remove('has-value'); setOpen(false); toggle.focus(); } });
		form.addEventListener('submit', function (e) { if (!input.value.trim()) { e.preventDefault(); setOpen(false); } });
		document.addEventListener('click', function (e) { if (!form.contains(e.target) && !input.value.trim()) setOpen(false); });
	});
	function headerHeight() {
		var h = document.querySelector( '[data-ttc-header] .ttc-hdr__bar' ) || document.querySelector( '.elementor-location-header' );
		root.style.setProperty( '--ttc-header-h', ( h ? Math.round( h.getBoundingClientRect().height ) : 0 ) + 'px' );
	}
	headerHeight(); window.addEventListener( 'resize', headerHeight ); window.addEventListener( 'load', headerHeight, { once: true } );

}());

