/* K.DAR page-to-page scrolling through the collections (collection pages only).

   When the "next in the house" band (.kdar-next) is in view at the very end of the page (the footer may sit below it) and the visitor
   keeps scrolling down on purpose, a line fills along the band; when it completes the next page opens. The
   destination is the band's own link, so the order of the collections stays in one place (the band).

   What counts as "on purpose" (tuned for calm, never jumpy):
   - The gesture must START at the end: a scroll that merely arrives there (including a trackpad's inertia tail)
     never counts. A new gesture is recognised only after a short pause (ARM_GAP) while resting at the end.
   - Wheel: the line fills over WHEEL_MS of continued downward input; a gap longer than WHEEL_GAP, or deltas that
     fade below MIN_DELTA (the tail of a flick), end the attempt. One notch or one flick never gets there.
   - Keys (ArrowDown, PageDown, Space, End): hold the key or press repeatedly; a single press never gets there.
   - Touch: drag the page up past its end (TOUCH_PX) and hold for TOUCH_MS; lifting the finger lets the line
     ease back. The page's own overscroll bounce is left alone (no preventDefault anywhere).
   - Any upward input resets. Nothing happens while a dialog, drawer, menu overlay or filter panel is open, or
     while the product grid is loading.
   - Reduced motion: same gesture, same line, but the next page opens without the slide.
   The band stays a normal link (click, tap, Enter) and Back works as usual. */
( function () {
	'use strict';

	var ARM_GAP = 160; // ms of rest at the end before a gesture can start
	var WHEEL_MS = 800; // continued intent needed (wheel and keys)
	var WHEEL_GAP = 240; // ms without input that ends a wheel attempt
	var SHOW_AFTER = 140; // ms of continued input before the line appears at all
	var KEY_GAP = 650; // key repeat starts after ~500 ms
	var MIN_DELTA = 8; // px; weaker wheel events are an inertia tail
	var TOUCH_PX = 110; // px of drag past the end
	var TOUCH_MS = 700; // ms of holding that drag
	var FLAG = 'kdar-chain';

	var band = document.querySelector( '.kdar-next' );
	var link = band && band.querySelector( 'a[href]' );
	if ( ! band || ! link ) {
		return;
	}
	var url;
	try {
		url = new URL( link.getAttribute( 'href' ), location.href );
	} catch ( e ) {
		return;
	}
	if ( url.origin !== location.origin ) {
		return;
	}

	var reduce = window.matchMedia( '(prefers-reduced-motion: reduce)' );
	var bar = document.createElement( 'span' );
	bar.className = 'kdar-next__progress';
	bar.setAttribute( 'aria-hidden', 'true' );
	document.body.appendChild( bar ); // fixed to the viewport edge: the footer may sit under the band

	var lastInput = 0; // time of the latest wheel/key input of any kind
	var session = null; // { src, start, last }
	var touch = null; // { y0, y, start, base, live }
	var raf = 0;
	var going = false;

	/* ---- prefetch the next page once the band first appears ---- */
	function prefetch() {
		var h = url.href;
		if ( window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports( 'speculationrules' ) ) {
			var s = document.createElement( 'script' );
			s.type = 'speculationrules';
			s.textContent = JSON.stringify( { prefetch: [ { source: 'list', urls: [ h ] } ] } );
			document.head.appendChild( s );
		} else {
			var l = document.createElement( 'link' );
			l.rel = 'prefetch';
			l.href = h;
			document.head.appendChild( l );
		}
	}
	if ( 'IntersectionObserver' in window ) {
		var io = new IntersectionObserver( function ( entries ) {
			if ( entries.some( function ( e ) { return e.isIntersecting; } ) ) {
				io.disconnect();
				prefetch();
			}
		}, { rootMargin: '400px 0px' } );
		io.observe( band );
	} else {
		prefetch();
	}

	/* ---- guards ---- */
	function shown( sel ) {
		var list = document.querySelectorAll( sel );
		for ( var i = 0; i < list.length; i++ ) {
			var el = list[ i ];
			if ( ! el.closest( '[aria-hidden="true"]' ) && el.getClientRects().length && getComputedStyle( el ).visibility !== 'hidden' ) {
				return true;
			}
		}
		return false;
	}
	function blocked() {
		if ( shown( 'dialog[open], [role="dialog"][aria-modal="true"]:not(.wp-block-navigation__responsive-dialog):not([aria-hidden="true"]), .wc-block-components-drawer__screen-overlay:not([aria-hidden="true"]):not(.wc-block-components-drawer__screen-overlay--is-hidden),.wc-block-mini-cart__drawer:not([aria-hidden="true"])' ) ) {
			return true;
		}
		if ( document.documentElement.classList.contains( 'has-modal-open' ) ) {
			return true;
		}
		if ( document.querySelector( '.kdar-filters.is-open, .kdar-filters[open], .kdar-filters-panel.is-open, [data-kdar-filters-open="true"], details.kdar-filter[open]' ) ) {
			return true;
		}
		return !! document.querySelector( '.kdar-shop-grid[aria-busy="true"]' );
	}

	function atEnd() {
		var doc = document.documentElement;
		if ( window.scrollY + window.innerHeight < doc.scrollHeight - 2 ) {
			return false;
		}
		// The very end of the page counts (the footer sits below the band and can be taller than a phone screen);
		// the progress line is fixed to the screen edge so it is seen wherever the band is.
		return true;
	}

	function typing( t ) {
		return !! ( t && t.closest && t.closest( 'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="listbox"], [role="menu"]' ) );
	}

	/* ---- progress drawing ---- */
	function paint( p ) {
		var v = String( Math.max( 0, Math.min( 1, p ) ) );
		band.style.setProperty( '--kdar-chain', v );
		document.documentElement.style.setProperty( '--kdar-chain', v );
		document.documentElement.classList.toggle( 'kdar-is-chaining', p > 0.001 );
	}

	function reset() {
		session = null;
		touch = null;
		cancelAnimationFrame( raf );
		raf = 0;
		document.documentElement.classList.add( 'kdar-chain-reset' );
		paint( 0 );
	}

	function go() {
		if ( going ) {
			return;
		}
		going = true;
		paint( 1 );
		if ( ! reduce.matches ) {
			try {
				sessionStorage.setItem( FLAG, String( Date.now() ) );
			} catch ( e ) {}
		}
		location.assign( url.href );
	}

	function tick() {
		raf = 0;
		var now = performance.now();
		var p;
		if ( session ) {
			var gap = session.src === 'key' ? KEY_GAP : WHEEL_GAP;
			if ( now - session.last > gap || ! atEnd() || blocked() ) {
				reset();
				return;
			}
			// A key needs a second press (or its repeat) before anything shows; a wheel shows after a beat.
			p = session.src === 'key' && session.events < 2 ? 0 : ( now - session.start ) / WHEEL_MS;
			if ( now - session.start < SHOW_AFTER && p < 1 ) {
				p = 0;
			}
		} else if ( touch && touch.live ) {
			if ( ! atEnd() || blocked() ) {
				reset();
				return;
			}
			p = Math.min( ( touch.y0 - touch.y ) / TOUCH_PX, ( now - touch.start ) / TOUCH_MS );
		} else {
			return;
		}
		paint( p );
		if ( p >= 1 ) {
			go();
			return;
		}
		raf = requestAnimationFrame( tick );
	}

	function input( src, now ) {
		var armed = now - lastInput > ARM_GAP;
		lastInput = now;
		if ( session ) {
			session.last = now;
			session.events++;
			if ( src === 'key' && session.events === 2 ) {
				session.start = now;
			}
			return;
		}
		if ( ! armed || going ) {
			return;
		}
		document.documentElement.classList.remove( 'kdar-chain-reset' );
		session = { src: src, start: now, last: now, events: 1 };
		if ( ! raf ) {
			raf = requestAnimationFrame( tick );
		}
	}

	/* ---- wheel ---- */
	window.addEventListener( 'wheel', function ( e ) {
		var now = performance.now();
		if ( e.ctrlKey || e.deltaY === 0 ) {
			return;
		}
		if ( e.deltaY < 0 ) {
			lastInput = now;
			if ( session || touch ) {
				reset();
			}
			return;
		}
		if ( ! atEnd() || blocked() || typing( e.target ) ) {
			lastInput = now; // arriving here by scrolling: not a fresh gesture
			if ( session ) {
				reset();
			}
			return;
		}
		if ( e.deltaY < MIN_DELTA ) {
			// An inertia tail: it neither starts nor feeds an attempt.
			if ( session && now - session.last > WHEEL_GAP ) {
				reset();
			}
			lastInput = now;
			return;
		}
		input( 'wheel', now );
	}, { passive: true } );

	/* ---- keyboard ---- */
	window.addEventListener( 'keydown', function ( e ) {
		if ( e.altKey || e.ctrlKey || e.metaKey ) {
			return;
		}
		var down = e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'End' || ( e.key === ' ' && ! e.shiftKey );
		var up = e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'Home' || ( e.key === ' ' && e.shiftKey );
		var now = performance.now();
		if ( up ) {
			lastInput = now;
			reset();
			return;
		}
		if ( ! down ) {
			return;
		}
		var onControl = e.target && e.target.closest && e.target.closest( 'button, a, summary, [role="button"]' );
		if ( ! atEnd() || blocked() || typing( e.target ) || ( onControl && e.key === ' ' ) ) {
			lastInput = now;
			if ( session ) {
				reset();
			}
			return;
		}
		input( 'key', now );
	} );

	/* ---- touch ---- */
	window.addEventListener( 'touchstart', function ( e ) {
		reset();
		if ( e.touches.length === 1 ) {
			touch = { y0: 0, y: 0, start: 0, base: e.touches[ 0 ].clientY, live: false };
		}
	}, { passive: true } );
	window.addEventListener( 'touchmove', function ( e ) {
		if ( ! touch || e.touches.length !== 1 ) {
			return;
		}
		var y = e.touches[ 0 ].clientY;
		if ( ! touch.live ) {
			// The drag counts from the moment the page is already at its end while the finger moves up.
			if ( atEnd() && ! blocked() && ! typing( e.target ) && touch.base - y > 0 ) {
				touch.live = true;
				touch.y0 = y;
				touch.y = y;
				touch.start = performance.now();
				document.documentElement.classList.remove( 'kdar-chain-reset' );
				if ( ! raf ) {
					raf = requestAnimationFrame( tick );
				}
			} else {
				touch.base = y;
			}
			return;
		}
		touch.y = y;
		if ( y > touch.y0 ) {
			touch.y0 = y; // moving back down: the baseline follows, so progress drops
		}
	}, { passive: true } );
	function touchEnd() {
		if ( touch && ! going ) {
			reset();
		}
	}
	window.addEventListener( 'touchend', touchEnd, { passive: true } );
	window.addEventListener( 'touchcancel', touchEnd, { passive: true } );

	/* ---- plain scrolling away from the end resets ---- */
	window.addEventListener( 'scroll', function () {
		if ( ( session || touch ) && ! atEnd() ) {
			reset();
		}
	}, { passive: true } );

	// Coming back (Back button, bfcache) must show a quiet band.
	window.addEventListener( 'pageshow', function () {
		going = false;
		reset();
	} );

	// The band link itself: a click is a chain step too, so it gets the same transition.
	link.addEventListener( 'click', function ( e ) {
		if ( e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey ) {
			return;
		}
		if ( ! reduce.matches ) {
			try {
				sessionStorage.setItem( FLAG, String( Date.now() ) );
			} catch ( x ) {}
		}
	} );
} )();
