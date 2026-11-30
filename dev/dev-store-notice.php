<?php
/**
 * DEV ONLY (copied into mu-plugins by the Playground blueprints; never deployed).
 * Keeps the site out of coming-soon mode, and turns the WooCommerce store notice on for a visitor who sends the cookie kdar_store_notice=1, so the
 * tests can see the notice without logging in or changing the stored option.
 */
add_filter(
	'pre_option_woocommerce_demo_store',
	function ( $pre ) {
		return ( isset( $_COOKIE['kdar_store_notice'] ) && '1' === $_COOKIE['kdar_store_notice'] ) ? 'yes' : $pre;
	}
);

// The dev sites are never "coming soon": on a slow machine WooCommerce can switch that on after the seed has run.
add_filter( 'pre_option_woocommerce_coming_soon', function () { return 'no'; } );
