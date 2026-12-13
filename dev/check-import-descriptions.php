<?php
/**
 * Local check of dev/import-kscent-descriptions.php, run inside a throwaway Playground site (no WP-CLI there):
 *   npx wp-playground-cli run-blueprint --wp=https://wordpress.org/wordpress-7.1.5.zip --mount=./dev:/kehdar-dev \
 *     --blueprint=dev/blueprint.check-descriptions.json
 * Writes PASS / FAIL lines to dev/data/check-import-descriptions.log (git-ignored with the other local logs).
 */
require '/wordpress/wp-load.php';
$log_file = '/kehdar-dev/data/check-import-descriptions.log';
file_put_contents( $log_file, '' );
if ( ! class_exists( 'WP_CLI' ) ) {
	class WP_CLI {
		public static $lines = array();
		public static function log( $m ) {
			self::$lines[] = $m;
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
$fails = 0;
function kdar_check( $ok, $what ) {
	global $fails, $log_file;
	$fails += $ok ? 0 : 1;
	file_put_contents( $log_file, ( $ok ? 'PASS ' : 'FAIL ' ) . $what . "\n", FILE_APPEND );
}
function kdar_check_run( $extra = array() ) {
	WP_CLI::$lines = array();
	$args = array_merge( array( '/kehdar-dev/data/kscent-descriptions.json' ), $extra );
	try {
		require '/kehdar-dev/import-kscent-descriptions.php';
	} catch ( Throwable $e ) {
		WP_CLI::log( 'Thrown: ' . $e->getMessage() );
	}
	return implode( ' | ', WP_CLI::$lines );
}
function kdar_check_how( $id ) {
	foreach ( wc_get_product( $id )->get_attributes() as $a ) {
		if ( 'how to use' === strtolower( $a->get_name() ) ) {
			return implode( ' ', $a->get_options() );
		}
	}
	return '';
}

$ids = array();
foreach ( array( 'PRD-100176' => 'Inspired by Great Way', 'PRD-100018' => 'Inspired by Delina Exclusif', 'PRD-100011' => 'Inspired by Ombre Leather' ) as $sku => $name ) {
	$p = new WC_Product_Simple();
	$p->set_name( $name );
	$p->set_sku( $sku );
	$p->set_regular_price( '1000' );
	$p->set_status( 'publish' );
	$ids[ $sku ] = $p->save();
}

$out = kdar_check_run();
kdar_check( false !== strpos( $out, 'updated 3' ), "first run updates 3 ($out)" );
$gw = wc_get_product( $ids['PRD-100176'] );
kdar_check( 'Warm spice and soft oud, made for everyday warmth.' === $gw->get_short_description(), 'tagline in the short description' );
kdar_check( 0 === strpos( $gw->get_description(), '<p>It opens with heat: cardamom' ), 'overview paragraphs in the description' );
kdar_check( 0 === strpos( kdar_check_how( $ids['PRD-100176'] ), 'Two or three sprays' ), 'How to Use attribute' );
kdar_check( 'دفا التوابل مع نعومة العود، لكل يوم.' === get_post_meta( $ids['PRD-100176'], '_kdar_tagline_ar', true ), 'Arabic tagline meta' );
kdar_check( 0 === strpos( (string) get_post_meta( $ids['PRD-100176'], '_kdar_how_ar', true ), 'رشتين' ), 'Arabic how meta' );
kdar_check( '' !== (string) get_post_meta( $ids['PRD-100176'], '_kdar_overview_ar', true ), 'Arabic overview meta' );
kdar_check( 0 === strpos( (string) get_post_meta( $ids['PRD-100176'], '_kdar_copy_source', true ), 'agent placeholder' ), 'copy source meta' );

$out = kdar_check_run();
kdar_check( false !== strpos( $out, 'updated 3' ), "second run updates the placeholders again ($out)" );
$attrs = array_filter( wc_get_product( $ids['PRD-100176'] )->get_attributes(), static function ( $a ) { return 'how to use' === strtolower( $a->get_name() ); } );
kdar_check( 1 === count( $attrs ), 'still one How to Use attribute' );

// Staff write their own description: the importer keeps it.
$dl = wc_get_product( $ids['PRD-100018'] );
$dl->set_description( '<p>Staff text.</p>' );
$dl->save();
delete_post_meta( $ids['PRD-100018'], '_kdar_copy_source' );
$out = kdar_check_run();
kdar_check( false !== strpos( $out, 'updated 2' ) && false !== strpos( $out, 'kept 1' ), "staff text kept ($out)" );
kdar_check( '<p>Staff text.</p>' === wc_get_product( $ids['PRD-100018'] )->get_description(), 'staff description unchanged' );

$out = kdar_check_run( array( 'replace' ) );
kdar_check( false !== strpos( $out, 'updated 3' ), "replace overwrites all ($out)" );
kdar_check( 0 === strpos( wc_get_product( $ids['PRD-100018'] )->get_description(), '<p>Sparkling bergamot' ), 'replace wrote the placeholder' );

file_put_contents( $log_file, ( $fails ? "RESULT: $fails failed\n" : "RESULT: all passed\n" ), FILE_APPEND );
