/* K.DAR mini-cart drawer: give focus back when it closes.
   WooCommerce opens the drawer as a dialog, moves focus into it and closes it on Escape, but leaves focus
   nowhere afterwards. The control that opened it (the cart button, or the Add to cart button that opened
   it after adding) gets focus back, so keyboard and screen reader users keep their place. */
( function () {
	var opener = null;

	function drawer() {
		return document.querySelector( '.wc-block-mini-cart__drawer' );
	}
	function cartButton() {
		return document.querySelector( '.wc-block-mini-cart__button' );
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

	function watch() {
		var d = drawer();
		if ( ! d ) {
			return;
		}
		new MutationObserver( function () {
			if ( d.getAttribute( 'aria-hidden' ) !== 'true' ) {
				return;
			}
			var a = document.activeElement;
			if ( ! a || a === document.body || d.contains( a ) ) {
				var target = opener && document.contains( opener ) ? opener : cartButton();
				if ( target ) {
					target.focus();
				}
			}
		} ).observe( d, { attributes: true, attributeFilter: [ 'aria-hidden' ] } );
	}
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', watch );
	} else {
		watch();
	}
} )();
