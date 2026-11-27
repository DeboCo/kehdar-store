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

/**
 * One editable menu, two navigation blocks.
 *
 * The header has a phone navigation (menu button, overlay) before the logo and a desktop navigation after
 * the cart, so Tab follows the visual order at every width. Both render the items of ONE wp_navigation post
 * ("K.DAR primary menu"), created on first use; staff edit that menu under Appearance > Editor > Navigation.
 * The items written inline in parts/header.html are only a fallback.
 */
function kdar_primary_menu_blocks() {
	$id = (int) get_option( 'kdar_primary_menu_id' );
	if ( ! $id || 'wp_navigation' !== get_post_type( $id ) || 'publish' !== get_post_status( $id ) ) {
		$link    = static function ( $label, $url, $extra = '' ) {
			return '<!-- wp:navigation-link ' . wp_json_encode(
				array_merge(
					array(
						'label'          => $label,
						'type'           => 'custom',
						'url'            => $url,
						'kind'           => 'custom',
						'isTopLevelLink' => true,
					),
					$extra ? array( 'className' => $extra ) : array()
				),
				JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
			) . ' /-->';
		};
		$content = implode(
			"\n\n",
			array(
				$link( 'New & notable', '/product-tag/new/' ),
				$link( 'Perfumes', '/product-category/perfumes/' ),
				$link( 'Cosmetics', '/product-category/cosmetics/' ),
				$link( 'Gifts', '/product-category/gifts/' ),
				$link( 'House of K.DAR', '/the-story-of-k-dar/' ),
				$link( 'Account', '/my-account/', 'kdar-nav-account' ),
			)
		);
		$id      = (int) wp_insert_post(
			array(
				'post_type'    => 'wp_navigation',
				'post_status'  => 'publish',
				'post_title'   => 'K.DAR primary menu',
				'post_name'    => 'kdar-primary-menu',
				'post_content' => $content,
			)
		);
		update_option( 'kdar_primary_menu_id', $id );
	}
	$post = $id ? get_post( $id ) : null;
	if ( ! $post ) {
		return array();
	}
	return array_values(
		array_filter(
			parse_blocks( $post->post_content ),
			static function ( $b ) {
				return ! empty( $b['blockName'] );
			}
		)
	);
}

add_filter(
	'render_block_data',
	function ( $parsed ) {
		if ( 'core/navigation' !== $parsed['blockName'] ) {
			return $parsed;
		}
		$class = $parsed['attrs']['className'] ?? '';
		if ( false === strpos( $class, 'kdar-menu-' ) ) {
			return $parsed;
		}
		$blocks = kdar_primary_menu_blocks();
		if ( ! $blocks ) {
			return $parsed;
		}
		if ( false !== strpos( $class, 'kdar-menu-phone' ) ) {
			// Phone overlay: product search first, then the shared menu.
			$search = parse_blocks( '<!-- wp:search {"label":"Search products","showLabel":false,"placeholder":"Search products","buttonText":"Search","buttonUseIcon":true,"query":{"post_type":"product"},"namespace":"woocommerce/product-search","className":"kdar-nav-search"} /-->' );
			array_unshift( $blocks, $search[0] );
		}
		$parsed['innerBlocks']  = $blocks;
		$parsed['innerContent'] = array_fill( 0, count( $blocks ), null );
		return $parsed;
	}
);
