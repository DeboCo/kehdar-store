/* New & notable carousel: builds the dots and the previous/next buttons for a scrolling product list.
   The controls ship hidden; this script reveals them. Without it the list is a normal scrollable row
   with a visible scrollbar. */
( function () {
	function init( root ) {
		var list = root.querySelector( '.wc-block-product-template' );
		var foot = root.parentElement && root.parentElement.querySelector( '.kdar-carousel-foot' );
		var dots = foot && foot.querySelector( '.kdar-carousel-dots' );
		var prev = foot && foot.querySelector( '.kdar-carousel-prev' );
		var next = foot && foot.querySelector( '.kdar-carousel-next' );
		if ( ! list || ! dots ) {
			return;
		}
		var label = dots.getAttribute( 'data-label' ) || 'Go to slide %d';
		var rtl = getComputedStyle( list ).direction === 'rtl';
		var reduce = window.matchMedia( '(prefers-reduced-motion: reduce)' );
		var buttons = [];
		var positions = [ 0 ];

		// Reachable scroll offsets: one page is a viewport plus the grid gap; the last page is the scroll end.
		function measure() {
			var max = list.scrollWidth - list.clientWidth;
			var gap = parseFloat( getComputedStyle( list ).columnGap ) || 0;
			var step = list.clientWidth + gap;
			positions = [ 0 ];
			if ( max > 1 ) {
				var n = Math.ceil( ( max - 1 ) / step );
				for ( var i = 1; i < n; i++ ) {
					positions.push( i * step );
				}
				positions.push( max );
			}
		}
		function current() {
			var x = Math.abs( list.scrollLeft );
			var best = 0;
			positions.forEach( function ( p, i ) {
				if ( Math.abs( p - x ) < Math.abs( positions[ best ] - x ) ) {
					best = i;
				}
			} );
			return best;
		}
		function goTo( i ) {
			i = Math.max( 0, Math.min( positions.length - 1, i ) );
			list.scrollTo( { left: ( rtl ? -1 : 1 ) * positions[ i ], behavior: reduce.matches ? 'auto' : 'smooth' } );
		}
		function setDisabled( btn, off ) {
			if ( btn ) {
				btn.setAttribute( 'aria-disabled', off ? 'true' : 'false' );
			}
		}
		function mark() {
			var c = current();
			buttons.forEach( function ( b, i ) {
				if ( i === c ) {
					b.setAttribute( 'aria-current', 'true' );
				} else {
					b.removeAttribute( 'aria-current' );
				}
			} );
			setDisabled( prev, c === 0 );
			setDisabled( next, c >= positions.length - 1 );
		}
		function build() {
			measure();
			dots.textContent = '';
			buttons = [];
			positions.forEach( function ( p, i ) {
				var b = document.createElement( 'button' );
				b.type = 'button';
				b.setAttribute( 'aria-label', label.replace( '%d', String( i + 1 ) ) );
				b.addEventListener( 'click', function () {
					goTo( i );
				} );
				dots.appendChild( b );
				buttons.push( b );
			} );
			foot.hidden = positions.length < 2;
			mark();
		}
		function step( btn, delta ) {
			if ( btn ) {
				btn.addEventListener( 'click', function () {
					if ( btn.getAttribute( 'aria-disabled' ) !== 'true' ) {
						goTo( current() + delta );
					}
				} );
			}
		}
		step( prev, -1 );
		step( next, 1 );
		list.addEventListener( 'scroll', mark, { passive: true } );
		window.addEventListener( 'resize', build );
		root.classList.add( 'is-enhanced' );
		build();
	}
	document.querySelectorAll( '.kdar-carousel' ).forEach( init );
} )();
