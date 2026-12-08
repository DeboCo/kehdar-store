<?php
/**
 * Speed: scripts a shopper's phone does not need to download.
 *
 * - WordPress's emoji script and styles: every browser the shop serves draws emoji itself.
 * - WooCommerce's classic scripts (woocommerce, wc-add-to-cart, jquery-blockui, js-cookie) and the jQuery they pull
 *   in, render-blocking in the head. The shop, the collections, the bag and checkout are blocks that do not use
 *   them; the only classic job left on those pages is the store notice's Dismiss, which inc/closed.php does without
 *   jQuery. They stay where classic forms still run: the product page (add to cart form), the account pages, the
 *   order pages under checkout (order received, pay for order), and the cart or checkout page if staff ever put
 *   the classic shortcode back in place of the block.
 *
 * @package kdar
 */

remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
remove_action( 'wp_print_styles', 'print_emoji_styles' );
remove_action( 'wp_enqueue_scripts', 'wp_enqueue_emoji_styles' );
add_filter( 'emoji_svg_url', '__return_false' );

add_action(
	'wp_enqueue_scripts',
	function () {
		if ( ! function_exists( 'is_account_page' ) || is_product() || is_account_page() || is_wc_endpoint_url() ) {
			return;
		}
		if ( ( is_cart() && ! has_block( 'woocommerce/cart', wc_get_page_id( 'cart' ) ) )
			|| ( is_checkout() && ! has_block( 'woocommerce/checkout', wc_get_page_id( 'checkout' ) ) ) ) {
			return;
		}
		foreach ( array( 'wc-add-to-cart', 'woocommerce', 'jquery-blockui', 'wc-jquery-blockui', 'js-cookie', 'wc-js-cookie' ) as $handle ) {
			wp_dequeue_script( $handle );
		}
	},
	100
);
