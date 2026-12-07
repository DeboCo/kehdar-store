/* K.DAR mini-cart drawer enhancements (every page).
   1. Name: the drawer is a dialog, so it needs an accessible name. The server adds one; this sets it again whenever
      the drawer appears, is re-rendered, or loses it (the name is read from WooCommerce's own "Your cart" title).
   2. Focus: WooCommerce moves focus into the drawer and closes it on Escape, but leaves focus nowhere afterwards.
      The control that opened it (the cart button, or the Add to cart button pressed) gets focus back.
   The drawer may not exist yet when this script runs, so everything watches for it.
   3. Product page: Add to cart says "disabled" to assistive technology (aria-disabled) while WooCommerce marks it
      with a class only (no size or shade chosen yet), and the size/shade chips answer the arrow keys like a radio group. */
( function () {
	var opener = null;
	var bound = null;
	var attrObserver = null;

	function cartButton() {
		return document.querySelector( '.wc-block-mini-cart__button' );
	}

	function ensureName( d ) {
		if ( d.hasAttribute( 'aria-label' ) || d.hasAttribute( 'aria-labelledby' ) ) {
			return;
		}
		var title = d.querySelector( '.wp-block-woocommerce-mini-cart-title-label-block' );
		var text = title && title.textContent.trim();
		if ( text ) {
			d.setAttribute( 'aria-label', text );
		}
	}

	function onDrawerChange( d, records ) {
		ensureName( d );
		// Focus goes back only when aria-hidden itself changed (the drawer closed), not for a class, role or label change.
		var hiddenChanged = ( records || [] ).some( function ( r ) {
			return r.attributeName === 'aria-hidden';
		} );
		if ( ! hiddenChanged ) {
			return;
		}
		if ( d.getAttribute( 'aria-hidden' ) !== 'true' ) {
			d.kdarWasOpen = true;
			return;
		}
		// WooCommerce also sets aria-hidden="true" when it first renders the closed drawer on page load. Only a drawer
		// that was really open hands focus back; otherwise every page load would move focus to the cart button.
		if ( ! d.kdarWasOpen ) {
			return;
		}
		d.kdarWasOpen = false;
		var a = document.activeElement;
		if ( ! a || a === document.body || d.contains( a ) ) {
			var target = opener && document.contains( opener ) ? opener : cartButton();
			if ( target ) {
				target.focus();
			}
		}
	}

	function bind() {
		var d = document.querySelector( '.wc-block-mini-cart__drawer' );
		if ( ! d || d === bound ) {
			return;
		}
		bound = d;
		ensureName( d );
		if ( attrObserver ) {
			attrObserver.disconnect();
		}
		attrObserver = new MutationObserver( function ( records ) {
			onDrawerChange( d, records );
		} );
		attrObserver.observe( d, { attributes: true, attributeFilter: [ 'aria-hidden', 'aria-label', 'aria-labelledby', 'class', 'role' ] } );
	}

	document.addEventListener(
		'click',
		function ( e ) {
			var b = e.target.closest && e.target.closest( '.wc-block-mini-cart__button' );
			if ( b ) {
				opener = b;
			}
		},
		true
	);
	// Opened by adding to cart: the button that was pressed is where focus belongs afterwards.
	document.addEventListener( 'wc-blocks_added_to_cart', function () {
		var a = document.activeElement;
		opener = a && a !== document.body && ! a.closest( '.wc-block-mini-cart__drawer' ) ? a : cartButton();
	} );

	function syncAddToCart() {
		document.querySelectorAll( '.single_add_to_cart_button' ).forEach( function ( b ) {
			var off = b.classList.contains( 'disabled' ) || b.disabled;
			if ( off ) {
				b.setAttribute( 'aria-disabled', 'true' );
			} else {
				b.removeAttribute( 'aria-disabled' );
			}
		} );
	}

	document.addEventListener( 'keydown', function ( e ) {
		var chip = e.target.closest && e.target.closest( '.wc-block-product-filter-chips__item[role="radio"]' );
		if ( ! chip || [ 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp' ].indexOf( e.key ) < 0 ) {
			return;
		}
		var chips = Array.prototype.filter.call(
			chip.parentElement.querySelectorAll( '[role="radio"]' ),
			function ( c ) {
				return ! c.disabled && ! c.hidden && c.offsetParent !== null;
			}
		);
		var rtl = getComputedStyle( chip ).direction === 'rtl';
		var forward = e.key === 'ArrowDown' || e.key === ( rtl ? 'ArrowLeft' : 'ArrowRight' );
		var next = chips[ ( chips.indexOf( chip ) + ( forward ? 1 : -1 ) + chips.length ) % chips.length ];
		if ( next && next !== chip ) {
			e.preventDefault();
			next.focus();
			next.click();
		}
	} );

	// Orders closed (inc/closed.php): the bag and the mini-cart get a short note where "Proceed to Checkout" was
	// (CSS hides that button). Both are drawn in the browser, so the note is placed whenever they appear.
	function placeClosedNotes() {
		var tpl = document.getElementById( 'kdar-closed-note' );
		if ( ! tpl ) {
			return;
		}
		document.querySelectorAll( '.wc-block-mini-cart__footer, .wc-block-cart__submit-container' ).forEach( function ( box ) {
			if ( ! box.querySelector( '.kdar-closed-note' ) ) {
				box.insertBefore( tpl.content.cloneNode( true ), box.firstChild );
			}
		} );
	}

	function start() {
		syncAddToCart();
		if ( document.getElementById( 'kdar-closed-note' ) ) {
			placeClosedNotes();
			new MutationObserver( placeClosedNotes ).observe( document.body, { childList: true, subtree: true } );
		}
		// Only a product page has the Add to cart form; watch that form, not the whole page.
		var button = document.querySelector( '.single_add_to_cart_button' );
		var form = button && button.closest( 'form' );
		if ( form ) {
			new MutationObserver( syncAddToCart ).observe( form, { subtree: true, attributes: true, attributeFilter: [ 'class', 'disabled' ], childList: true } );
		}
		bind();
		// The drawer can be added or replaced later (client render, router region).
		new MutationObserver( bind ).observe( document.body, { childList: true, subtree: true } );
	}
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', start );
	} else {
		start();
	}
} )();
