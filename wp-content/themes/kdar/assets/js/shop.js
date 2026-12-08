/* K.DAR shop filter bar behaviour.
   Every box in the bar (Sort and the filters) is a native <details> dropdown, so it opens with Enter or Space, is
   announced by screen readers and works without JavaScript. This script adds: one dropdown open at a time; a click
   outside, Tab away or Escape closes it (Escape returns focus to its box); the arrow keys move through an open menu;
   on tablets and phones, where the row scrolls sideways, the open menu is placed in the viewport under its box; and a
   Sort choice goes through WooCommerce's own select, so the list re-sorts in place.
   WooCommerce swaps the filter region when a filter changes, so everything here is delegated. */
( function () {
	var EDGE = 12; // px kept free at the screen edges
	var GAP = 4; // px between a box and its menu

	function summaryOf( d ) {
		return d.querySelector( ':scope > summary' );
	}
	function menuOf( d ) {
		return d.querySelector( ':scope > :not(summary)' );
	}
	function openBox() {
		return document.querySelector( '.kdar-filter[open]' );
	}
	function closeDropdowns( except ) {
		document.querySelectorAll( '.kdar-filter[open]' ).forEach( function ( d ) {
			if ( d !== except ) {
				d.removeAttribute( 'open' );
			}
		} );
	}
	function closeAndFocus( d ) {
		d.removeAttribute( 'open' );
		var s = summaryOf( d );
		if ( s ) {
			s.focus();
		}
	}

	// A box cut off at an edge of the scrolling row is brought fully into it first (scrollBy is physical, so this
	// works the same right to left).
	function reveal( d ) {
		var row = d.closest( '.kdar-filters__row' );
		var s = summaryOf( d );
		if ( ! row || ! s || row.scrollWidth <= row.clientWidth ) {
			return;
		}
		var r = s.getBoundingClientRect();
		var box = row.getBoundingClientRect();
		var pad = 10;
		if ( r.left < box.left + pad ) {
			row.scrollBy( { left: r.left - box.left - pad } );
		} else if ( r.right > box.right - pad ) {
			row.scrollBy( { left: r.right - box.right + pad } );
		}
	}

	// Tablets and phones: the open menu is fixed to the viewport (shop.css), so the scrolling row cannot clip it. It
	// goes under its box, lined up with the box's start, kept inside the screen; above the box when there is more
	// room there. Its height is capped to the room left, and it scrolls inside if needed.
	function place( d ) {
		var menu = menuOf( d );
		var s = summaryOf( d );
		if ( ! menu || ! s || getComputedStyle( menu ).position !== 'fixed' ) {
			return;
		}
		var r = s.getBoundingClientRect();
		var vw = document.documentElement.clientWidth;
		var vh = window.innerHeight;
		var width = Math.min( Math.max( r.width, 260 ), vw - 2 * EDGE );
		var rtl = getComputedStyle( d ).direction === 'rtl';
		var left = Math.max( EDGE, Math.min( rtl ? r.right - width : r.left, vw - EDGE - width ) );
		var below = vh - r.bottom - GAP - EDGE;
		var above = r.top - GAP - EDGE;
		var st = d.style;
		st.setProperty( '--kdar-menu-left', left + 'px' );
		st.setProperty( '--kdar-menu-width', width + 'px' );
		if ( below >= 240 || below >= above ) {
			st.setProperty( '--kdar-menu-top', ( r.bottom + GAP ) + 'px' );
			st.setProperty( '--kdar-menu-bottom', 'auto' );
			st.setProperty( '--kdar-menu-max', Math.max( below, 0 ) + 'px' );
		} else {
			st.setProperty( '--kdar-menu-top', 'auto' );
			st.setProperty( '--kdar-menu-bottom', ( vh - r.top + GAP ) + 'px' );
			st.setProperty( '--kdar-menu-max', Math.max( above, 0 ) + 'px' );
		}
	}

	function opening( d ) {
		closeDropdowns( d );
		reveal( d );
		place( d );
	}

	document.addEventListener( 'click', function ( e ) {
		var t = e.target;
		if ( ! t.closest ) {
			return;
		}
		// A Sort choice: WooCommerce's select (hidden, kept by kdar_sort_box()) gets the value and its change handler
		// re-sorts the list. The click is not stopped: once WooCommerce's script runs it stops the form's submit itself;
		// before that, the form submits and the page reloads sorted.
		var option = t.closest( '.kdar-sort__option' );
		if ( option ) {
			var box = option.closest( '.kdar-filter' );
			if ( box ) {
				closeAndFocus( box );
			}
			if ( option.getAttribute( 'aria-current' ) === 'true' ) {
				e.preventDefault(); // already the order shown
				return;
			}
			var select = option.form && option.form.querySelector( 'select.orderby' );
			if ( select ) {
				select.value = option.value;
				select.dispatchEvent( new Event( 'change', { bubbles: true } ) );
			}
			return;
		}
		var summary = t.closest( '.kdar-filter > summary' );
		if ( summary ) {
			if ( ! summary.parentElement.open ) {
				opening( summary.parentElement );
			}
			return;
		}
		if ( ! t.closest( '.kdar-filter' ) ) {
			closeDropdowns( null );
		}
	} );

	// A box opened any other way (a script, the find-in-page of a browser) is treated the same.
	document.addEventListener(
		'toggle',
		function ( e ) {
			var d = e.target;
			if ( d.matches && d.matches( '.kdar-filter' ) && d.open ) {
				opening( d );
			}
		},
		true
	);

	document.addEventListener( 'keydown', function ( e ) {
		var d;
		if ( e.key === 'Escape' ) {
			d = openBox();
			if ( d ) {
				e.preventDefault();
				closeAndFocus( d );
			}
			return;
		}
		if ( e.key !== 'ArrowDown' && e.key !== 'ArrowUp' ) {
			return;
		}
		var t = e.target;
		d = t.closest && t.closest( '.kdar-filter' );
		// The price boxes and slider keep their own arrow keys.
		if ( ! d || ! d.open || t.matches( 'input:not([type="checkbox"]), select, textarea' ) ) {
			return;
		}
		var menu = menuOf( d );
		if ( ! menu ) {
			return;
		}
		var items = Array.prototype.filter.call( menu.querySelectorAll( 'button, a[href], input[type="checkbox"]' ), function ( n ) {
			return ! n.disabled && n.getClientRects().length > 0;
		} );
		if ( ! items.length ) {
			return;
		}
		e.preventDefault();
		var i = items.indexOf( t );
		if ( e.key === 'ArrowDown' ) {
			items[ Math.min( i + 1, items.length - 1 ) ].focus();
		} else if ( i <= 0 ) {
			summaryOf( d ).focus();
		} else {
			items[ i - 1 ].focus();
		}
	} );

	// Tabbing out of an open dropdown closes it.
	document.addEventListener( 'focusin', function ( e ) {
		var d = openBox();
		if ( d && ! d.contains( e.target ) ) {
			d.removeAttribute( 'open' );
		}
	} );

	// The open menu follows its box when the page or the row scrolls, and closes once the box has left the screen.
	var queued = false;
	function follow() {
		if ( queued ) {
			return;
		}
		queued = true;
		requestAnimationFrame( function () {
			queued = false;
			var d = openBox();
			var s = d && summaryOf( d );
			if ( ! s ) {
				return;
			}
			var r = s.getBoundingClientRect();
			if ( r.bottom < 0 || r.top > window.innerHeight ) {
				d.removeAttribute( 'open' );
				return;
			}
			place( d );
		} );
	}
	document.addEventListener( 'scroll', follow, { capture: true, passive: true } );
	window.addEventListener( 'resize', follow );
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
