<?php
/**
 * Motion: page-to-page scrolling through the collections, and skeleton loading.
 *
 * - Collection pages (product categories and the New & notable tag) load assets/js/page-chain.js and
 *   assets/css/chain.css. The destination is read from the "next in the house" band's own link.
 * - Every page loads assets/css/skeleton.css and assets/js/skeleton.js (shimmer placeholders).
 *
 * @package kdar
 */

/**
 * True on the pages that form the collection chain.
 */
function kdar_is_chain_page() {
	return is_tax( array( 'product_cat', 'product_tag' ) );
}

add_action(
	'wp_enqueue_scripts',
	function () {
		$ver = static function ( $rel ) {
			return (string) filemtime( get_theme_file_path( $rel ) );
		};
		wp_enqueue_style( 'kdar-skeleton', get_theme_file_uri( 'assets/css/skeleton.css' ), array( 'kdar-style' ), $ver( 'assets/css/skeleton.css' ) );
		wp_enqueue_script( 'kdar-skeleton', get_theme_file_uri( 'assets/js/skeleton.js' ), array(), $ver( 'assets/js/skeleton.js' ), array( 'strategy' => 'defer' ) );
		if ( kdar_is_chain_page() ) {
			wp_enqueue_style( 'kdar-chain', get_theme_file_uri( 'assets/css/chain.css' ), array( 'kdar-style' ), $ver( 'assets/css/chain.css' ) );
			wp_enqueue_script( 'kdar-page-chain', get_theme_file_uri( 'assets/js/page-chain.js' ), array(), $ver( 'assets/js/page-chain.js' ), array( 'strategy' => 'defer' ) );
		}
	}
);

/**
 * Cross-document View Transitions are used only for a chain step: the script that starts the step leaves a
 * flag, and these two tiny listeners (inline, so they exist before the first paint of the new page) skip the
 * transition for every other navigation (menu, Back, links). Without View Transitions support nothing runs.
 */
add_action(
	'wp_head',
	function () {
		if ( ! kdar_is_chain_page() ) {
			return;
		}
		?>
<script id="kdar-chain-vt">
( function () {
	var KEY = 'kdar-chain';
	function flag() { try { return Date.now() - parseInt( sessionStorage.getItem( KEY ), 10 ) < 6000; } catch ( e ) { return false; } }
	function note( v ) { try { sessionStorage.setItem( 'kdar-chain-last', v ); } catch ( e ) {} }
	addEventListener( 'pageswap', function ( e ) {
		if ( e.viewTransition && ! flag() ) { e.viewTransition.skipTransition(); }
	} );
	addEventListener( 'pagereveal', function ( e ) {
		var on = !! flag();
		try { sessionStorage.setItem( 'kdar-chain-dbg', JSON.stringify( { on: on, vt: !! e.viewTransition } ) ); } catch ( x ) {}
		try { sessionStorage.removeItem( KEY ); } catch ( x ) {}
		if ( e.viewTransition ) {
			if ( on ) { note( 'vt' ); } else { e.viewTransition.skipTransition(); }
		} else if ( on ) { note( 'plain' ); }
	} );
} )();
</script>
		<?php
	},
	1
);

/**
 * Images the theme renders get the skeleton class until they load (assets/js/skeleton.js removes it).
 * Without JavaScript the <noscript> rule below keeps them plain.
 */
add_filter(
	'render_block',
	function ( $content, $block ) {
		if ( ! in_array( $block['blockName'], array( 'core/cover', 'core/image', 'woocommerce/product-image', 'core/post-featured-image' ), true ) ) {
			return $content;
		}
		return preg_replace_callback(
			'#<img\b[^>]*>#',
			static function ( $m ) {
				$tag = $m[0];
				if ( false !== strpos( $tag, 'kdar-skeleton' ) ) {
					return $tag;
				}
				if ( preg_match( '#\sclass="([^"]*)"#', $tag ) ) {
					return preg_replace( '#\sclass="([^"]*)"#', ' class="$1 kdar-skeleton"', $tag, 1 );
				}
				return preg_replace( '#<img\b#', '<img class="kdar-skeleton"', $tag, 1 );
			},
			$content
		);
	},
	40,
	2
);

add_action(
	'wp_head',
	function () {
		echo '<noscript><style>.kdar-skeleton{background:none!important;animation:none!important;color:inherit!important}</style></noscript>' . "\n";
	}
);
