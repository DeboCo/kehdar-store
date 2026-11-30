<?php
/**
 * Title: K.DAR next-in-the-house band
 * Slug: kdar/next-band
 * Categories: banner
 *
 * A band that ends a category page and leads to another category. The copy and link are editable.
 * The pages form a chain: New & notable, then each collection in house order, then the Shop. The band points at the
 * next page in the chain (New & notable at Perfumes, the last collection at the Shop); elsewhere, at the first collection.
 *
 * @package kdar
 */

// The chain of pages, in order: New & notable, each collection, then the Shop (where the chain ends).
$kdar_chain = array();
$kdar_tag   = get_term_by( 'slug', 'new', 'product_tag' );
if ( $kdar_tag && ! is_wp_error( $kdar_tag ) && ! is_wp_error( get_term_link( $kdar_tag ) ) ) {
	$kdar_chain[] = array( 'key' => 'tag:' . $kdar_tag->term_id, 'url' => get_term_link( $kdar_tag ), 'name' => kdar_by_locale( 'New & notable', 'وصل حديثًا' ) );
}
foreach ( kdar_ordered_categories() as $kdar_term ) {
	$kdar_url = get_term_link( $kdar_term );
	if ( ! is_wp_error( $kdar_url ) ) {
		$kdar_chain[] = array( 'key' => 'cat:' . $kdar_term->term_id, 'url' => $kdar_url, 'name' => $kdar_term->name );
	}
}
$kdar_chain[] = array( 'key' => 'shop', 'url' => wc_get_page_permalink( 'shop' ), 'name' => kdar_by_locale( 'Shop', 'تسوّق' ) );
if ( count( $kdar_chain ) < 2 ) {
	return;
}
$kdar_here = '';
if ( is_tax( 'product_cat' ) ) {
	$kdar_here = 'cat:' . get_queried_object_id();
} elseif ( is_tax( 'product_tag' ) ) {
	$kdar_here = 'tag:' . get_queried_object_id();
}
// Anywhere else (or on the last page) the band points at the first collection; the last collection points at the Shop.
$kdar_first = 0;
foreach ( $kdar_chain as $kdar_i => $kdar_item ) {
	if ( 0 === strpos( $kdar_item['key'], 'cat:' ) ) {
		$kdar_first = $kdar_i;
		break;
	}
}
$kdar_next = $kdar_chain[ $kdar_first ];
foreach ( $kdar_chain as $kdar_i => $kdar_item ) {
	if ( $kdar_item['key'] === $kdar_here && isset( $kdar_chain[ $kdar_i + 1 ] ) ) {
		$kdar_next = $kdar_chain[ $kdar_i + 1 ];
		break;
	}
}
$kdar_link  = $kdar_next['url'];
$kdar_color = 'ink';
?>
<!-- wp:cover {"dimRatio":0,"minHeight":0,"contentPosition":"center left","className":"kdar-next","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-center-left kdar-next"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><div class="wp-block-cover__inner-container"><!-- wp:paragraph {"textColor":"<?php echo $kdar_color; ?>","className":"kdar-next__label"} -->
<p class="kdar-next__label has-<?php echo $kdar_color; ?>-color has-text-color"><?php echo esc_html_x( 'Next in the house', 'next band label', 'kdar' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:heading {"level":2,"textColor":"<?php echo $kdar_color; ?>","className":"kdar-next__title"} -->
<h2 class="wp-block-heading kdar-next__title has-<?php echo $kdar_color; ?>-color has-text-color"><a href="<?php echo esc_url( $kdar_link ); ?>"><?php echo esc_html( $kdar_next['name'] ); ?></a></h2>
<!-- /wp:heading --></div></div>
<!-- /wp:cover -->
