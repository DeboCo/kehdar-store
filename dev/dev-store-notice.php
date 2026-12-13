<?php
/**
 * DEV ONLY (copied into mu-plugins by the Playground blueprints; never deployed). Also keeps the pinned versions
 * from auto-updating (see the end of the file).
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

// The dev sites stay on the pinned versions (dev/fetch-cache.mjs). Without this, WordPress's background updater
// picks up a newer release (7.2 from December 2026) and puts the site in maintenance mode in the middle of a test run
// ("Briefly unavailable for scheduled maintenance", then fatal errors on the missing .maintenance file).
add_filter( 'automatic_updater_disabled', '__return_true' );
add_filter( 'auto_update_core', '__return_false' );
add_filter( 'auto_update_plugin', '__return_false' );
add_filter( 'auto_update_theme', '__return_false' );
add_filter( 'auto_update_translation', '__return_false' );
