<?php
/**
 * ONE-OFF for the live store (owner decision 2026-12-01): Personalized Beauty is a service page (an AI feature, like
 * Find Your Scent), not a product collection.
 *   wp eval-file dev/live-retire-personalized-collection.php
 * What it does, and only this; running it again changes nothing:
 *  1. Moves every product in the "personalized-beauty" category to "body-lotions" (kept in any other categories).
 *  2. Renames the sample "Sample personalized beauty" (KD-SAMPLE-GIFT) to "Sample rich body lotion" if it still has
 *     that name. Real products are never renamed.
 *  3. Deletes the "personalized-beauty" category once it is empty. Its old address then forwards to /personalized-beauty/.
 * The Personalized Beauty page (/personalized-beauty/) and the menu are not touched.
 */

if ( ! function_exists( 'wc_get_products' ) ) {
	WP_CLI::error( 'WooCommerce is not active.' );
}
$from = get_term_by( 'slug', 'personalized-beauty', 'product_cat' );
if ( ! $from ) {
	WP_CLI::success( 'Nothing to do: there is no personalized-beauty category.' );
	return;
}
$to = get_term_by( 'slug', 'body-lotions', 'product_cat' );
if ( ! $to ) {
	WP_CLI::error( 'The body-lotions category is missing; nothing was changed.' );
}

$moved   = 0;
$renamed = 0;
$ids     = wc_get_products(
	array(
		'status'   => array( 'publish', 'private', 'draft', 'pending' ),
		'category' => array( 'personalized-beauty' ),
		'limit'    => -1,
		'return'   => 'ids',
	)
);
foreach ( $ids as $id ) {
	$product = wc_get_product( $id );
	$cats    = array_diff( $product->get_category_ids(), array( (int) $from->term_id ) );
	$cats[]  = (int) $to->term_id;
	$product->set_category_ids( array_values( array_unique( $cats ) ) );
	if ( 'KD-SAMPLE-GIFT' === $product->get_sku() && 'Sample personalized beauty' === $product->get_name() ) {
		$product->set_name( 'Sample rich body lotion' );
		++$renamed;
	}
	$product->save();
	++$moved;
}

clean_term_cache( (int) $from->term_id, 'product_cat' );
$left = wc_get_products( array( 'status' => 'any', 'category' => array( 'personalized-beauty' ), 'limit' => 1, 'return' => 'ids' ) );
if ( $left ) {
	WP_CLI::warning( 'Products are still in personalized-beauty; the category was kept.' );
} else {
	wp_delete_term( (int) $from->term_id, 'product_cat' );
}
WP_CLI::log( sprintf( 'products moved: %d, samples renamed: %d, category deleted: %s', $moved, $renamed, $left ? 'no' : 'yes' ) );
WP_CLI::success( 'Done.' );
