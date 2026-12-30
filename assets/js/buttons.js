/*
 * Site-wide button hover: the letter slide the home page's buttons have, on every
 * button the site renders (Elementor buttons, WooCommerce buttons, form submits).
 *
 * The label is rebuilt as two stacked rows of characters inside the button's text
 * element; on hover the characters slide up one row with a small stagger (CSS in
 * buttons.css). Fine pointers only, never under reduced motion, never twice, and
 * only on plain single-line labels (icons beside the text are left alone).
 */
(function () {
	'use strict';

	if ( ! window.matchMedia( '(pointer: fine)' ).matches || window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches ) { return; }

	var SEL = '.elementor-button, a.button, button.button, .single_add_to_cart_button, .checkout-button, .ttc-btn';
	var SKIP = '.ttc-hdr__link, .ttc-hdr__icon';

	/* The element whose text gets split: Elementor's text span, the home page's [data-letters] span, or the button
	   itself when it holds nothing but text. */
	function textEl( btn ) {
		var t = btn.querySelector( '.elementor-button-text' ) || btn.querySelector( '[data-letters]' );
		if ( t ) { return t; }
		if ( btn.classList.contains( 'ttc-btn' ) ) { return null; }
		var live = Array.prototype.filter.call( btn.childNodes, function ( n ) { return n.nodeType !== 3 || n.textContent.trim(); } );
		return live.length === 1 && live[ 0 ].nodeType === 3 ? btn : null;
	}

	function build( el, text ) {
		el.textContent = '';
		el.classList.add( 'ttc-letters' );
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

	function apply( btn ) {
		if ( btn.dataset.ttcLetters || btn.matches( SKIP ) ) { return; }
		var el = textEl( btn );
		if ( ! el || el.classList.contains( 'ttc-letters' ) ) { return; }
		var text = el.textContent.trim();
		if ( ! text || text.length > 36 || text.indexOf( '\n' ) !== -1 ) { return; }
		btn.dataset.ttcLetters = '1';
		btn.classList.add( 'ttc-has-letters' );
		if ( el === btn ) { var span = document.createElement( 'span' ); btn.textContent = ''; btn.appendChild( span ); el = span; }
		build( el, text );
	}

	function scan() { Array.prototype.forEach.call( document.querySelectorAll( SEL ), apply ); }

	scan();
	/* Buttons that arrive later (cart drawer, AJAX fragments, popups). */
	var wait;
	new MutationObserver( function () { clearTimeout( wait ); wait = setTimeout( scan, 150 ); } ).observe( document.body, { childList: true, subtree: true } );
}());
