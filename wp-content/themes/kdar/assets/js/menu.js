/* K.DAR phone menu: WordPress focuses the first field in the opened menu, which is the product search (functions.php
   puts it at the top of the overlay). On a phone that raises the keyboard over the menu. Focus goes to the close
   button instead; search is one Tab away. */
( function () {
	function watch( box ) {
		new MutationObserver( function () {
			if ( ! box.classList.contains( 'is-menu-open' ) ) {
				return;
			}
			// WordPress moves focus just after it opens the menu, so check once that has happened.
			setTimeout( function () {
				var a = document.activeElement;
				if ( a && a.matches( '.wp-block-search__input' ) && box.contains( a ) ) {
					var close = box.querySelector( '.wp-block-navigation__responsive-container-close' );
					if ( close ) {
						close.focus();
					}
				}
			}, 80 );
		} ).observe( box, { attributes: true, attributeFilter: [ 'class' ] } );
	}
	function start() {
		document.querySelectorAll( '.kdar-menu-phone .wp-block-navigation__responsive-container' ).forEach( watch );
	}
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', start );
	} else {
		start();
	}
} )();
