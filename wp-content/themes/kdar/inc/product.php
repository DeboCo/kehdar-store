<?php
/**
 * Product page, mini-cart, cart and checkout details.
 *
 * @package kdar
 */

/**
 * The Description panel shows the product's own description when it has one; otherwise it shows a placeholder
 * (and the draft notice) until K.DAR supplies the text. Read-only: it only drops or keeps rendered HTML.
 */
add_filter(
	'render_block_core/group',
	function ( $content, $parsed_block, $block ) {
		$classes = preg_split( '/\s+/', (string) ( $parsed_block['attrs']['className'] ?? '' ), -1, PREG_SPLIT_NO_EMPTY );
		if ( ! in_array( 'kdar-product__desc-fallback', $classes, true ) ) {
			return $content;
		}
		$post_id = $block->context['postId'] ?? get_the_ID();
		$own     = $post_id ? trim( wp_strip_all_tags( (string) get_post_field( 'post_content', $post_id ) ) ) : '';
		return '' !== $own ? '' : $content;
	},
	10,
	3
);

/**
 * Mini-cart wording: "Continue shopping" in the empty state and "View cart" beside "Checkout".
 * Set through the blocks' own label attributes (WooCommerce's defaults read "Return to shop" and "Cart"), so the words
 * stay translatable; a label an editor typed in the Site Editor is left alone. tests/e2e/buy.spec.ts fails
 * if WooCommerce stops honouring these attributes.
 */
add_filter(
	'render_block_data',
	function ( $parsed_block ) {
		$labels = array(
			'woocommerce/mini-cart-shopping-button-block' => array( 'startShoppingButtonLabel', _x( 'Continue shopping', 'mini-cart', 'kdar' ) ),
			'woocommerce/mini-cart-cart-button-block'     => array( 'cartButtonLabel', _x( 'View cart', 'mini-cart', 'kdar' ) ),
		);
		$name   = $parsed_block['blockName'] ?? '';
		if ( isset( $labels[ $name ] ) && empty( $parsed_block['attrs'][ $labels[ $name ][0] ] ) ) {
			$parsed_block['attrs'][ $labels[ $name ][0] ] = $labels[ $name ][1];
		}
		return $parsed_block;
	}
);

/**
 * The drawer is a dialog (WooCommerce sets the role, moves focus in and closes it on Escape); it also needs a name.
 * This is the no-JavaScript baseline; assets/js/cart.js sets the same name again if it is ever lost.
 * WooCommerce prints the drawer from wp_footer (not as part of the mini-cart block's own output), so the footer
 * output at its priority is held for a moment and the dialog's tag gets an aria-label.
 * "Your cart" is WooCommerce's own title, so it reads the same in Arabic.
 */
/** Output buffer level opened for the drawer's tag (0 when none). Static, so nothing leaks into globals. */
function kdar_footer_buffer_level( $set = null ) {
	static $level = 0;
	if ( null !== $set ) {
		$level = $set;
	}
	return $level;
}
add_action(
	'wp_footer',
	function () {
		ob_start(
			static function ( $html ) {
				return preg_replace(
					'#(<div\b(?=[^>]*\bclass="[^"]*\bwc-block-mini-cart__drawer\b)[^>]*?)(\s*>)#s',
					'$1 aria-label="' . esc_attr__( 'Your cart', 'woocommerce' ) . '"$2',
					$html,
					1
				);
			}
		);
		kdar_footer_buffer_level( ob_get_level() );
	},
	9
);
add_action(
	'wp_footer',
	function () {
		// Only the buffer opened above, and only if nothing left another one open on top of it.
		if ( kdar_footer_buffer_level() && ob_get_level() === kdar_footer_buffer_level() ) {
			ob_end_flush();
		}
		kdar_footer_buffer_level( 0 );
	},
	11
);

/**
 * WooCommerce wraps the size/shade chooser in role="list", but what it holds are radio groups, not list items
 * (axe aria-required-children). The wrapper is a plain container, so the role is dropped.
 */
add_filter(
	'render_block_woocommerce/add-to-cart-with-options-variation-selector',
	function ( $content ) {
		return preg_replace( '#(<div\b[^>]*?)\s+role="list"#', '$1', $content, 1 );
	}
);
