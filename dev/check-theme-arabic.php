<?php
/**
 * Local check of theme output on the Arabic site that the Playground sites cannot show (their seed stores Arabic
 * names directly), run in a throwaway site:
 *   MSYS_NO_PATHCONV=1 npx wp-playground-cli run-blueprint --wp=https://wordpress.org/wordpress-7.1.5.zip \
 *     --mount=./dev:/kehdar-dev --mount=./wp-content/themes/kdar:/wordpress/wp-content/themes/kdar \
 *     --blueprint=dev/blueprint.check-theme-arabic.json
 * Writes PASS / FAIL lines to dev/data/check-theme-arabic.log.
 */
require '/wordpress/wp-load.php';
$log = '/kehdar-dev/data/check-theme-arabic.log';
file_put_contents( $log, '' );
$fails = 0;
$check = static function ( $ok, $what ) use ( $log, &$fails ) {
	$fails += $ok ? 0 : 1;
	file_put_contents( $log, ( $ok ? 'PASS ' : 'FAIL ' ) . $what . "\n", FILE_APPEND );
};

// As on the live store: the family term is named in English, its Arabic name kept as term meta by
// dev/import-kscent-products.php.
wc_create_attribute( array( 'name' => 'Fragrance Family', 'slug' => 'fragrance-family', 'type' => 'select' ) );
register_taxonomy( 'pa_fragrance-family', 'product' );
$term = wp_insert_term( 'Woody', 'pa_fragrance-family' );
update_term_meta( $term['term_id'], 'kdar_name_ar', 'خشبي' );
$attr = new WC_Product_Attribute();
$attr->set_id( wc_attribute_taxonomy_id_by_name( 'fragrance-family' ) );
$attr->set_name( 'pa_fragrance-family' );
$attr->set_options( array( (int) $term['term_id'] ) );
$attr->set_visible( true );
$p = new WC_Product_Simple();
$p->set_name( 'Sample' );
$p->set_attributes( array( $attr ) );
$p->set_status( 'publish' );
$id = $p->save();

$en = kdar_product_lede( wc_get_product( $id ) );
$check( false !== strpos( $en, '>Woody<' ), "English site: family in English ($en)" );
add_filter( 'determine_locale', static function () { return 'ar'; } );
$ar = kdar_product_lede( wc_get_product( $id ) );
$check( false !== strpos( $ar, '>خشبي<' ), "Arabic site: family in Arabic ($ar)" );

file_put_contents( $log, ( $fails ? "RESULT: $fails failed\n" : "RESULT: all passed\n" ), FILE_APPEND );
