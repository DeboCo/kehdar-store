/* K.DAR phone menu: WordPress core's navigation overlay, drawn as a drawer by header.css. Core opens and closes it,
   traps focus and returns it; this adds two things.
   1. WordPress focuses the first field in the opened menu, which is the product search (functions.php puts it at
      the top of the overlay). On a phone that raises the keyboard over the menu. Focus goes to the close button
      instead; search is one Tab away.
   2. Tapping the dimmed page beside the drawer closes it. It presses core's own close button, so focus goes back to
      the menu button exactly as it does for the X. */
( function () {
	function closeButton( box ) {
		return box.querySelector( '.wp-block-navigation__responsive-container-close' );
	}
	function watch( box ) {
		new MutationObserver( function () {
			if ( ! box.classList.contains( 'is-menu-open' ) ) {
				return;
			}
			// WordPress moves focus just after it opens the menu, so check once that has happened.
			setTimeout( function () {
				var a = document.activeElement;
				if ( a && a.matches( '.wp-block-search__input' ) && box.contains( a ) ) {
					var close = closeButton( box );
					if ( close ) {
						// No scroll: the panel is still sliding in.
						close.focus( { preventScroll: true } );
					}
				}
			}, 80 );
		} ).observe( box, { attributes: true, attributeFilter: [ 'class' ] } );
		// The container is the backdrop and the panel its only child, so a click aimed at the container itself
		// landed beside the drawer.
		box.addEventListener( 'click', function ( e ) {
			var close = closeButton( box );
			if ( e.target === box && box.classList.contains( 'is-menu-open' ) && close ) {
				close.click();
			}
		} );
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
