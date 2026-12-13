/* K.DAR skeleton loading (every page).

   1. Images the theme renders carry .kdar-skeleton from the server; it is removed when the image loads (then a
      200 ms fade-in) or fails. Images that were already there when this script runs lose it silently.
   2. The product grid shows skeleton cards (aria-busy="true") while a filter, sort or page change re-renders it.
      WooCommerce's Interactivity API router gives no loading class, so the change is seen where it starts (a
      click or change inside the filters, the sort, the pagination) and ends when the grid is replaced
      (wc-blocks_product_list_rendered, or the grid's markup changing), with a safety timeout.
   Server-rendered text is never hidden; skeletons only reserve the size of what is still coming. */
( function () {
	'use strict';

	/* ---- images ---- */
	function clear( img, fade ) {
		if ( ! img.classList.contains( 'kdar-skeleton' ) ) {
			return;
		}
		img.classList.remove( 'kdar-skeleton' );
		if ( fade ) {
			img.classList.add( 'kdar-img-in' );
			img.addEventListener( 'animationend', function () {
				img.classList.remove( 'kdar-img-in' );
			}, { once: true } );
		}
	}
	function watch( img ) {
		if ( img.complete ) {
			clear( img, false ); // loaded (or failed) before we looked
			return;
		}
		img.addEventListener( 'load', function () { clear( img, true ); }, { once: true } );
		img.addEventListener( 'error', function () { clear( img, false ); }, { once: true } );
	}
	function scan( root ) {
		if ( root.matches && root.matches( 'img.kdar-skeleton' ) ) {
			watch( root );
		}
		if ( root.querySelectorAll ) {
			root.querySelectorAll( 'img.kdar-skeleton' ).forEach( watch );
		}
	}
	scan( document );
	new MutationObserver( function ( records ) {
		records.forEach( function ( r ) {
			r.addedNodes.forEach( function ( n ) {
				if ( n.nodeType === 1 ) {
					scan( n );
				}
			} );
		} );
	} ).observe( document.documentElement, { childList: true, subtree: true } );

	/* ---- product grid while filters / sort / pages re-render ---- */
	var busyTimer = 0;
	function grids() {
		return document.querySelectorAll( '.kdar-shop-grid' );
	}
	function setBusy( on ) {
		clearTimeout( busyTimer );
		grids().forEach( function ( g ) {
			if ( on ) {
				g.setAttribute( 'aria-busy', 'true' );
			} else {
				g.removeAttribute( 'aria-busy' );
			}
		} );
		if ( on ) {
			busyTimer = setTimeout( function () { setBusy( false ); }, 12000 );
		}
	}
	var TRIGGERS = '.wp-block-woocommerce-product-filters, .wc-block-product-filters, .kdar-filters, .wc-block-product-filter-removable-chips, .wp-block-query-pagination, .wc-block-product-collection__pagination, .wc-block-product-filter-clear-button, .woocommerce-ordering';
	function fromTrigger( e ) {
		return e.target && e.target.closest && e.target.closest( TRIGGERS );
	}
	function maybeBusy( e ) {
		var t = fromTrigger( e );
		if ( ! t || ! grids().length ) {
			return;
		}
		if ( e.type === 'click' ) {
			// Native inputs (including label clicks) emit change when committed. Focusing a price
			// field or touching a slider without changing it will never replace the grid.
			var c = e.target.closest( 'a[href], button, [role="checkbox"]:not(input), [role="option"]' );
			if ( ! c || c.closest( 'summary' ) || c.matches( 'summary' ) || c.getAttribute( 'aria-expanded' ) !== null || c.getAttribute( 'aria-current' ) === 'true' ) {
				return;
			}
		}
		setBusy( true );
	}
	document.addEventListener( 'change', maybeBusy, true );
	document.addEventListener( 'click', maybeBusy, true );
	document.addEventListener( 'wc-blocks_product_list_rendered', function () { setBusy( false ); } );

	// The grid is replaced (new nodes) when results arrive.
	new MutationObserver( function ( records ) {
		if ( ! document.querySelector( '.kdar-shop-grid[aria-busy="true"]' ) ) {
			return;
		}
		for ( var i = 0; i < records.length; i++ ) {
			var r = records[ i ];
			var inGrid = r.target.closest && r.target.closest( '.kdar-shop-grid' );
			if ( inGrid && r.type === 'childList' && ( r.addedNodes.length || r.removedNodes.length ) ) {
				// The new cards are in; let the next frame paint them, then lift the skeleton.
				requestAnimationFrame( function () { setBusy( false ); } );
				return;
			}
		}
	} ).observe( document.documentElement, { childList: true, subtree: true } );

	/* ---- mini-cart drawer: a skeleton until its contents have rendered (it fills in after the drawer opens) ---- */
	function syncCart() {
		document.querySelectorAll( '.wc-block-mini-cart__drawer .wp-block-woocommerce-mini-cart-contents' ).forEach( function ( c ) {
			var empty = c.textContent.trim() === '';
			c.classList.toggle( 'kdar-loading-block', empty );
			if ( empty ) {
				c.setAttribute( 'aria-busy', 'true' );
			} else {
				c.removeAttribute( 'aria-busy' );
			}
		} );
	}
	new MutationObserver( syncCart ).observe( document.documentElement, { childList: true, subtree: true, characterData: true } );
	syncCart();
} )();
