/* New & notable carousel: builds the dots and the previous/next buttons for a scrolling product list.
   Without this script the list is still a normal horizontally scrollable row. */
( function () {
	function init( root ) {
		var list = root.querySelector( '.wc-block-product-template' );
		var dots = root.parentElement && root.parentElement.querySelector( '.kdar-carousel-dots' );
		var prev = root.parentElement && root.parentElement.querySelector( '.kdar-carousel-prev' );
		var next = root.parentElement && root.parentElement.querySelector( '.kdar-carousel-next' );
		if ( ! list || ! dots ) {
			return;
		}
		var label = dots.getAttribute( 'data-label' ) || 'Go to slide %d';
		var rtl = getComputedStyle( list ).direction === 'rtl';
		var buttons = [];

		function pageWidth() {
			return list.clientWidth;
		}
		function pageCount() {
			return Math.max( 1, Math.ceil( ( list.scrollWidth - 1 ) / pageWidth() ) );
		}
		function current() {
			return Math.min( pageCount() - 1, Math.round( Math.abs( list.scrollLeft ) / pageWidth() ) );
		}
		function goTo( i ) {
			list.scrollTo( { left: ( rtl ? -1 : 1 ) * i * pageWidth(), behavior: 'smooth' } );
		}
		function build() {
			dots.textContent = '';
			buttons = [];
			for ( var i = 0; i < pageCount(); i++ ) {
				var b = document.createElement( 'button' );
				b.type = 'button';
				b.setAttribute( 'aria-label', label.replace( '%d', String( i + 1 ) ) );
				( function ( n ) {
					b.addEventListener( 'click', function () {
						goTo( n );
					} );
				} )( i );
				dots.appendChild( b );
				buttons.push( b );
			}
			mark();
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
			if ( prev ) {
				prev.disabled = c === 0;
			}
			if ( next ) {
				next.disabled = c >= pageCount() - 1;
			}
		}
		if ( prev ) {
			prev.addEventListener( 'click', function () {
				goTo( Math.max( 0, current() - 1 ) );
			} );
		}
		if ( next ) {
			next.addEventListener( 'click', function () {
				goTo( Math.min( pageCount() - 1, current() + 1 ) );
			} );
		}
		list.addEventListener( 'scroll', mark, { passive: true } );
		window.addEventListener( 'resize', build );
		build();
	}
	document.querySelectorAll( '.kdar-carousel' ).forEach( init );
} )();
