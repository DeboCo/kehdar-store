/* K.DAR phone menu: WordPress core's navigation overlay, drawn as a side drawer by header.css. Core opens and closes
   it, traps focus and returns it; this adds three things.
   1. WordPress focuses the first control in the opened menu (the Home icon; before it, the product search, which on
      a phone raises the keyboard over the menu). Focus goes to the close button instead, the drawer's first stop.
   2. Tapping the dimmed page beside the drawer closes it. It presses core's own close button, so focus goes back to
      the menu button exactly as it does for the X.
   3. The Explore row opens the collections panel (functions.php adds it) and Back closes it. While the panel is
      open the list under it is inert, Tab stays between the X and the panel, and Escape closes the panel only.
      Closing the drawer leaves the panel shut for next time. */
( function () {
	var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled])';

	function closeButton( box ) {
		return box.querySelector( '.wp-block-navigation__responsive-container-close' );
	}
	function watch( box ) {
		var panel = box.querySelector( '.wp-block-navigation__responsive-close' );
		var content = box.querySelector( '.wp-block-navigation__responsive-container-content' );
		var sub = box.querySelector( '.kdar-nav-sub' );
		var more = box.querySelector( '.kdar-nav-more' );
		var resetTimer = 0;

		function setSub( open, moveFocus ) {
			if ( ! sub || ! more ) {
				return;
			}
			sub.classList.toggle( 'is-open', open );
			panel.classList.toggle( 'kdar-sub-open', open );
			more.setAttribute( 'aria-expanded', open ? 'true' : 'false' );
			if ( content ) {
				content.inert = open;
			}
			if ( moveFocus ) {
				( open ? sub.querySelector( '.kdar-nav-back' ) : more ).focus( { preventScroll: true } );
			}
		}

		new MutationObserver( function () {
			clearTimeout( resetTimer );
			if ( ! box.classList.contains( 'is-menu-open' ) ) {
				// Shut the panel once the drawer has slid away, so the next opening starts at the list.
				resetTimer = setTimeout( function () {
					setSub( false, false );
				}, 400 );
				return;
			}
			setSub( false, false );
			// WordPress moves focus just after it opens the menu, so check once that has happened.
			setTimeout( function () {
				var a = document.activeElement;
				var close = closeButton( box );
				if ( a && close && a !== close && box.contains( a ) ) {
					// No scroll: the panel is still sliding in.
					close.focus( { preventScroll: true } );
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

		if ( ! sub || ! more ) {
			return;
		}
		more.addEventListener( 'click', function () {
			setSub( true, true );
		} );
		sub.querySelector( '.kdar-nav-back' ).addEventListener( 'click', function () {
			setSub( false, true );
		} );
		// Runs before core's own keydown handler on the container (capture), and keeps it out while the panel is open.
		panel.addEventListener(
			'keydown',
			function ( e ) {
				if ( ! sub.classList.contains( 'is-open' ) ) {
					return;
				}
				if ( 'Escape' === e.key ) {
					e.preventDefault();
					e.stopPropagation();
					setSub( false, true );
					return;
				}
				if ( 'Tab' !== e.key ) {
					return;
				}
				var stops = [ closeButton( box ) ].concat( Array.prototype.slice.call( sub.querySelectorAll( FOCUSABLE ) ) ).filter( Boolean );
				var at = stops.indexOf( document.activeElement );
				var next = e.shiftKey ? ( at <= 0 ? stops.length - 1 : at - 1 ) : ( at === stops.length - 1 || at < 0 ? 0 : at + 1 );
				e.preventDefault();
				e.stopPropagation();
				stops[ next ].focus();
			},
			true
		);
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
