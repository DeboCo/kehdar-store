/* K.DAR shop filter bar behaviour.
   Desktop: each filter is a native <details> dropdown; opening one closes the others, and a click outside or
   Escape closes it (focus returns to its summary).
   Phone and tablet (up to 960px): the bar folds into a full-screen panel behind a "Filter" button. The panel is a
   modal dialog while open (role, label, focus moved in and kept in, Escape or Close or Show results to leave,
   focus returned to the button).
   Without JavaScript the filters stay as plain stacked dropdowns. WooCommerce swaps the filter region when a
   filter changes, so everything here is delegated and enhancement is re-applied after each swap. */
( function () {
	var phone = window.matchMedia( '(max-width: 960px)' );
	// WooCommerce swaps the filter region after every change, resetting classes on it. The panel's state lives
	// here and is put back after each swap, so the panel stays open while several filters are chosen.
	var panelOpen = false;
	var focusId = '';

	function roots() {
		return document.querySelectorAll( '.kdar-filters' );
	}
	function panelOf( root ) {
		return root.querySelector( '.kdar-filters__panel' );
	}
	function openRoot() {
		return panelOpen ? document.querySelector( '.kdar-filters.is-open' ) : null;
	}
	function applyOpen( root, open ) {
		var panel = panelOf( root );
		root.classList.toggle( 'is-open', open );
		if ( panel ) {
			if ( open ) {
				panel.setAttribute( 'role', 'dialog' );
				panel.setAttribute( 'aria-modal', 'true' );
				panel.setAttribute( 'aria-labelledby', 'kdar-filters-title' );
			} else {
				panel.removeAttribute( 'role' );
				panel.removeAttribute( 'aria-modal' );
				panel.removeAttribute( 'aria-labelledby' );
			}
		}
		var t = root.querySelector( '.kdar-filters__toggle' );
		if ( t ) {
			t.setAttribute( 'aria-expanded', open ? 'true' : 'false' );
		}
	}

	function enhance() {
		roots().forEach( function ( root, i ) {
			if ( ! root.classList.contains( 'is-enhanced' ) ) {
				root.classList.add( 'is-enhanced' );
			}
			if ( panelOpen && phone.matches && ! root.classList.contains( 'is-open' ) ) {
				applyOpen( root, true );
				var back = focusId && document.getElementById( focusId );
				var panelEl = panelOf( root );
				if ( panelEl && ! panelEl.contains( document.activeElement ) ) {
					( back || panelEl.querySelector( '.kdar-filters__close' ) ).focus();
				}
			}
			var toggle = root.querySelector( '.kdar-filters__toggle' );
			var panel = panelOf( root );
			if ( toggle ) {
				toggle.hidden = false;
				if ( panel ) {
					if ( ! panel.id ) {
						panel.id = 'kdar-filters-panel-' + i;
					}
					toggle.setAttribute( 'aria-controls', panel.id );
				}
			}
		} );
	}

	function focusables( el ) {
		return Array.prototype.filter.call(
			el.querySelectorAll( 'summary, button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])' ),
			function ( n ) {
				return ! n.disabled && n.offsetParent !== null;
			}
		);
	}

	function openPanel( root ) {
		var panel = panelOf( root );
		if ( ! panel ) {
			return;
		}
		panelOpen = true;
		applyOpen( root, true );
		var close = panel.querySelector( '.kdar-filters__close' );
		if ( close ) {
			close.focus();
		}
	}

	function closePanel( root, restoreFocus ) {
		panelOpen = false;
		focusId = '';
		applyOpen( root, false );
		var t = root.querySelector( '.kdar-filters__toggle' );
		if ( restoreFocus && t && t.offsetParent !== null ) {
			t.focus();
		}
	}

	function closeDropdowns( except ) {
		document.querySelectorAll( '.kdar-filter[open]' ).forEach( function ( d ) {
			if ( d !== except ) {
				d.removeAttribute( 'open' );
			}
		} );
	}

	document.addEventListener( 'click', function ( e ) {
		var t = e.target;
		if ( ! t.closest ) {
			return;
		}
		var toggle = t.closest( '.kdar-filters__toggle' );
		if ( toggle ) {
			openPanel( toggle.closest( '.kdar-filters' ) );
			return;
		}
		var closer = t.closest( '.kdar-filters__close, .kdar-filters__done' );
		if ( closer ) {
			closePanel( closer.closest( '.kdar-filters' ), true );
			return;
		}
		var summary = t.closest( '.kdar-filter > summary' );
		if ( summary && ! phone.matches ) {
			closeDropdowns( summary.parentElement );
			return;
		}
		if ( ! t.closest( '.kdar-filter' ) ) {
			closeDropdowns( null );
		}
	} );

	document.addEventListener( 'keydown', function ( e ) {
		var root = openRoot();
		if ( e.key === 'Escape' ) {
			if ( root ) {
				e.preventDefault();
				closePanel( root, true );
				return;
			}
			var d = document.querySelector( '.kdar-filter[open]' );
			if ( d && ! phone.matches ) {
				d.removeAttribute( 'open' );
				var s = d.querySelector( 'summary' );
				if ( s ) {
					s.focus();
				}
			}
			return;
		}
		if ( e.key === 'Tab' && root ) {
			var panel = panelOf( root );
			var items = focusables( panel );
			if ( ! items.length ) {
				return;
			}
			var first = items[ 0 ];
			var last = items[ items.length - 1 ];
			var inside = panel.contains( document.activeElement );
			if ( e.shiftKey && ( document.activeElement === first || ! inside ) ) {
				e.preventDefault();
				last.focus();
			} else if ( ! e.shiftKey && ( document.activeElement === last || ! inside ) ) {
				e.preventDefault();
				first.focus();
			}
		}
	} );

	// Tabbing out of an open dropdown closes it; inside the phone panel, remember where focus was.
	document.addEventListener( 'focusin', function ( e ) {
		if ( panelOpen && e.target.id ) {
			focusId = e.target.id;
		}
		if ( phone.matches ) {
			return;
		}
		var open = document.querySelector( '.kdar-filter[open]' );
		if ( open && ! open.contains( e.target ) ) {
			open.removeAttribute( 'open' );
		}
	} );

	if ( phone.addEventListener ) {
		phone.addEventListener( 'change', function () {
			if ( ! phone.matches ) {
				roots().forEach( function ( r ) {
					closePanel( r, false );
				} );
			}
		} );
	}

	enhance();
	// Runs as a microtask, before the browser paints, so a swap never flashes a closed panel.
	new MutationObserver( enhance ).observe( document.body, { childList: true, subtree: true, attributes: true, attributeFilter: [ 'class' ] } );
} )();

/* Collection buttons on a phone: the row scrolls sideways; has-more-start / has-more-end tell the CSS which side has
   more buttons, for a soft fade there. scrollLeft is negative in a right-to-left page, hence Math.abs. */
( function () {
	document.querySelectorAll( '.kdar-colrow__list' ).forEach( function ( list ) {
		function update() {
			var max = list.scrollWidth - list.clientWidth;
			var pos = Math.abs( list.scrollLeft );
			list.classList.toggle( 'has-more-start', max > 2 && pos > 2 );
			list.classList.toggle( 'has-more-end', max > 2 && pos < max - 2 );
		}
		list.addEventListener( 'scroll', update, { passive: true } );
		window.addEventListener( 'resize', update );
		update();
	} );
} )();
