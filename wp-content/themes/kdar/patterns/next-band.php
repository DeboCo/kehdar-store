<?php
/**
 * Title: K.DAR next-in-the-house band
 * Slug: kdar/next-band
 * Categories: banner
 *
 * A band that ends a category page and leads to another category. The copy and link are editable.
 * On a category page it points at the next top-level category (wrapping round); elsewhere, at the first.
 *
 * @package kdar
 */

$kdar_terms = get_terms(
	array(
		'taxonomy'   => 'product_cat',
		'parent'     => 0,
		'hide_empty' => false,
		'exclude'    => array( (int) get_option( 'default_product_cat' ) ),
		'orderby'    => 'term_id',
	)
);
if ( is_wp_error( $kdar_terms ) || ! $kdar_terms ) {
	return;
}
$kdar_current = is_tax( 'product_cat' ) ? get_queried_object_id() : 0;
$kdar_next    = $kdar_terms[0];
foreach ( $kdar_terms as $kdar_i => $kdar_term ) {
	if ( (int) $kdar_term->term_id === $kdar_current ) {
		$kdar_next = $kdar_terms[ ( $kdar_i + 1 ) % count( $kdar_terms ) ];
		break;
	}
}
$kdar_link = get_term_link( $kdar_next );
if ( is_wp_error( $kdar_link ) ) {
	return;
}
?>
<!-- wp:cover {"dimRatio":0,"minHeight":0,"contentPosition":"center left","className":"kdar-next","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-center-left kdar-next"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><div class="wp-block-cover__inner-container"><!-- wp:paragraph {"textColor":"ink","className":"kdar-next__label"} -->
<p class="kdar-next__label has-ink-color has-text-color"><?php echo esc_html_x( 'Next in the house', 'next band label', 'kdar' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:heading {"level":2,"textColor":"ink","className":"kdar-next__title"} -->
<h2 class="wp-block-heading kdar-next__title has-ink-color has-text-color"><a href="<?php echo esc_url( $kdar_link ); ?>"><?php echo esc_html( $kdar_next->name ); ?></a></h2>
<!-- /wp:heading --></div></div>
<!-- /wp:cover -->
