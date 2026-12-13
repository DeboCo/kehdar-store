<?php
/**
 * Local check only (not for the live site): runs dev/import-kscent-products.php inside a Playground site, where
 * WP-CLI is not available, with a minimal WP_CLI stand-in that writes to dev/data/import-local.log.
 */
set_time_limit( 0 ); // The photo import (266 photos) runs well past PHP's default time limit.
require '/wordpress/wp-load.php';
if ( ! class_exists( 'WP_CLI' ) ) {
	class WP_CLI {
		public static function log( $m ) {
			file_put_contents( '/kehdar-dev/data/import-local.log', $m . "\n", FILE_APPEND );
		}
		public static function success( $m ) {
			self::log( 'Success: ' . $m );
		}
		public static function warning( $m ) {
			self::log( 'Warning: ' . $m );
		}
		public static function error( $m ) {
			self::log( 'Error: ' . $m );
			throw new RuntimeException( $m );
		}
	}
}
$args = array( '/kehdar-dev/data/kscent-products.json' );
require '/kehdar-dev/import-kscent-products.php';
// Find Your Scent matching profiles for the same products.
$args = array( '/kehdar-dev/data/kscent-profiles.json' );
require '/kehdar-dev/import-kscent-profiles.php';
// The placeholder product copy (tagline, overview, how to wear; English and Arabic).
$args = array( '/kehdar-dev/data/kscent-descriptions.json' );
require '/kehdar-dev/import-kscent-descriptions.php';
// The owner's product photos, only when they were prepared on this machine (python dev/build-product-images.py
// --download, into the git-ignored dev/data/product-images/). Without that folder the site keeps the placeholders.
if ( is_dir( '/kehdar-dev/data/product-images' ) ) {
	$args = array( '/kehdar-dev/data/product-images.json', '/kehdar-dev/data/product-images' );
	require '/kehdar-dev/import-product-images.php';
}
