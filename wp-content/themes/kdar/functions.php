<?php
/**
 * K.DAR theme bootstrap.
 *
 * @package kdar
 */

add_action(
	'wp_enqueue_scripts',
	function () {
		// filemtime() versions bust caches whenever a file changes.
		wp_enqueue_style( 'kdar-style', get_stylesheet_uri(), array(), (string) filemtime( get_theme_file_path( 'style.css' ) ) );
		wp_enqueue_style( 'kdar-header', get_theme_file_uri( 'assets/css/header.css' ), array( 'kdar-style' ), (string) filemtime( get_theme_file_path( 'assets/css/header.css' ) ) );
		// Absolute URL: a relative url() in a custom property would resolve against whichever stylesheet uses it.
		wp_add_inline_style( 'kdar-style', ':root{--kdar-pattern:url("' . esc_url_raw( get_theme_file_uri( 'assets/brand/pattern-tile.svg' ) ) . '")}' );
	}
);

/**
 * Header controls read "Account" and "Cart" with an icon, as in the design.
 * WooCommerce's account block says "Login" when logged out, and its cart button has no text.
 */
add_filter(
	'render_block',
	function ( $content, $block ) {
		if ( 'woocommerce/customer-account' === $block['blockName'] ) {
			// Translated by WooCommerce on the Arabic site.
			return preg_replace( '#(<span class="label">).*?(</span>)#s', '$1' . esc_html__( 'Account', 'woocommerce' ) . '$2', $content, 1 );
		}
		if ( 'woocommerce/mini-cart' === $block['blockName'] ) {
			$label = '<span class="kdar-cart-label">' . esc_html__( 'Cart', 'woocommerce' ) . '</span>';
			return preg_replace( '#(wc-block-mini-cart__quantity-badge.*?</span>\s*</span>)#s', '$1' . $label, $content, 1 );
		}
		return $content;
	},
	10,
	2
);
