/* K.DAR shop page: the category tab bar.
   The tabs are plain in-page links and work without this script. The script adds: the highlight for the
   section in view (aria-current), a smooth jump that lands the heading below the bar (instant under reduced
   motion) and moves focus to it, the bar's offset when something above it is also pinned, and keeping the
   active tab in view inside the swipeable strip on phones. */
( function () {
	var bar = document.querySelector( '.kdar-tabs' );
	if ( ! bar ) {
		return;
	}
	var strip = bar.querySelector( '.wp-block-navigation__container' ) || bar;
	var links = Array.prototype.slice.call( bar.querySelectorAll( 'a[href^="#cat-"]' ) );
	var items = links
		.map( function ( a ) {
			var heading = document.getElementById( a.getAttribute( 'href' ).slice( 1 ) );
			return heading ? { link: a, heading: heading, section: heading.closest( '.kdar-cat-section' ) || heading } : null;
		} )
		.filter( Boolean );
	if ( ! items.length ) {
		return;
	}
	var reduce = window.matchMedia( '(prefers-reduced-motion: reduce)' );
	var current = null;
	var locked = false;
	var unlockTimer = 0;

	// Where the bar sticks: below a pinned admin bar or a pinned site header, if there are any.
	function pinnedBottom( el ) {
		if ( ! el ) {
			return 0;
		}
		var pos = window.getComputedStyle( el ).position;
		return pos === 'fixed' || pos === 'sticky' ? el.getBoundingClientRect().bottom : 0;
	}
	function measure() {
		var top = Math.max( pinnedBottom( document.getElementById( 'wpadminbar' ) ), pinnedBottom( document.querySelector( 'header.wp-block-template-part' ) ) );
		document.documentElement.style.setProperty( '--kdar-tabs-top', Math.round( top ) + 'px' );
		document.documentElement.style.setProperty( '--kdar-tabs-h', Math.round( bar.getBoundingClientRect().height ) + 'px' );
	}

	function keepInView( link ) {
		if ( strip.scrollWidth <= strip.clientWidth ) {
			return;
		}
		var s = strip.getBoundingClientRect();
		var l = link.getBoundingClientRect();
		var delta = 0;
		if ( l.left < s.left ) {
			delta = l.left - s.left;
		} else if ( l.right > s.right ) {
			delta = l.right - s.right;
		}
		if ( delta ) {
			strip.scrollBy( { left: delta, behavior: reduce.matches ? 'auto' : 'smooth' } );
		}
	}
	function setCurrent( item ) {
		if ( item === current ) {
			return;
		}
		current = item;
		items.forEach( function ( i ) {
			if ( i === item ) {
				i.link.setAttribute( 'aria-current', 'true' );
			} else {
				i.link.removeAttribute( 'aria-current' );
			}
		} );
		keepInView( item.link );
	}

	// The section in view is the last one whose top has passed a line a little below the bar.
	function update() {
		if ( locked ) {
			return; // a jump is under way: the clicked tab stays current until the scroll ends
		}
		var doc = document.documentElement;
		if ( doc.scrollHeight <= window.innerHeight + 2 ) {
			// Nothing scrolls, so scrolling cannot say which section is "in view": the first until a tab is clicked.
			if ( ! current ) {
				setCurrent( items[ 0 ] );
			}
			return;
		}
		var line = bar.getBoundingClientRect().bottom + window.innerHeight * 0.25;
		var found = items[ 0 ];
		items.forEach( function ( i ) {
			if ( i.section.getBoundingClientRect().top <= line ) {
				found = i;
			}
		} );
		// At the very bottom the last section is current, however short it is. Only on a page that scrolls (a page
		// that does not is handled above).
		if ( window.innerHeight + window.scrollY >= doc.scrollHeight - 2 ) {
			found = items[ items.length - 1 ];
		}
		setCurrent( found );
	}

	// Fallback for scroll events that do not fire (some embedded views); the scroll listener below is the main path.
	if ( 'IntersectionObserver' in window ) {
		var io = new IntersectionObserver( update, { threshold: [ 0, 0.1, 0.25, 0.5, 0.75, 1 ] } );
		items.forEach( function ( i ) {
			io.observe( i.section );
		} );
	}
	var queued = false;
	window.addEventListener(
		'scroll',
		function () {
			if ( ! queued ) {
				queued = true;
				window.requestAnimationFrame( function () {
					queued = false;
					update();
				} );
			}
		},
		{ passive: true }
	);
	window.addEventListener( 'resize', function () {
		measure();
		update();
	} );
	// The bar's offset also changes when the header or the bar itself changes size (menu wrapping, fonts loading).
	if ( 'ResizeObserver' in window ) {
		var ro = new ResizeObserver( function () {
			measure();
		} );
		ro.observe( bar );
		var header = document.querySelector( 'header.wp-block-template-part' );
		if ( header ) {
			ro.observe( header );
		}
	}

	// Ends the hold on the clicked tab. Hoisted so listeners never pile up across clicks.
	function unlock() {
		window.clearTimeout( unlockTimer );
		locked = false;
		update();
	}
	if ( 'onscrollend' in window ) {
		window.addEventListener( 'scrollend', function () {
			if ( locked ) {
				unlock();
			}
		} );
	}
	// Without scrollend: unlock when the scroll position has been the same for 150 ms (or after 3 s at most).
	function waitSettled() {
		var last = window.scrollY;
		var still = 0;
		var started = Date.now();
		( function poll() {
			if ( ! locked ) {
				return;
			}
			still = window.scrollY === last ? still + 1 : 0;
			last = window.scrollY;
			if ( still >= 9 || Date.now() - started > 3000 ) {
				unlock();
				return;
			}
			unlockTimer = window.setTimeout( poll, 16 );
		}() );
	}

	bar.addEventListener( 'click', function ( e ) {
		var a = e.target.closest ? e.target.closest( 'a[href^="#cat-"]' ) : null;
		var item = a && items.filter( function ( i ) { return i.link === a; } )[ 0 ];
		if ( ! item || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey ) {
			return;
		}
		e.preventDefault();
		// Hold the clicked tab until the scroll ends: on scrollend, or, where that is not supported, once the
		// scroll position has stopped changing.
		locked = true;
		window.clearTimeout( unlockTimer );
		if ( 'onscrollend' in window ) {
			unlockTimer = window.setTimeout( unlock, 3000 ); // safety net
		} else {
			waitSettled();
		}
		item.heading.scrollIntoView( { behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' } );
		item.heading.setAttribute( 'tabindex', '-1' );
		item.heading.focus( { preventScroll: true } );
		if ( window.history && history.replaceState ) {
			history.replaceState( null, '', '#' + item.heading.id );
		}
		setCurrent( item );
	} );

	measure();
	update();
}() );
