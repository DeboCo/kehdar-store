<?php
/**
 * Title: K.DAR next-in-the-house band
 * Slug: kdar/next-band
 * Categories: banner
 *
 * A band that ends a category page and leads to another category. The copy and link are editable.
 * On a category page it points at the next top-level category (wrapping round); elsewhere, at the first.
 * When it points at Gifts it shows the closed K.SCENT gift box (assets/images/next-gifts.webp).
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
$kdar_img   = 'gifts' === $kdar_next->slug ? esc_url( get_theme_file_uri( 'assets/images/next-gifts.webp' ) ) : '';
$kdar_alt   = esc_attr_x( 'K.SCENT gift box, closed', 'next band image alt', 'kdar' );
$kdar_color = $kdar_img ? 'on-ink' : 'ink';
if ( $kdar_img ) {
	$kdar_attrs = '{"url":' . wp_json_encode( $kdar_img, JSON_UNESCAPED_SLASHES ) . ',"alt":' . wp_json_encode( html_entity_decode( $kdar_alt, ENT_QUOTES ), JSON_UNESCAPED_UNICODE ) . ',"overlayColor":"ink","dimRatio":50,';
	$kdar_dim   = '<span aria-hidden="true" class="wp-block-cover__background has-ink-background-color has-background-dim-50 has-background-dim"></span><img class="wp-block-cover__image-background" alt="' . $kdar_alt . '" src="' . $kdar_img . '" data-object-fit="cover"/>';
} else {
	$kdar_attrs = '{"dimRatio":0,';
	$kdar_dim   = '<span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span>';
}
?>
<!-- wp:cover <?php echo $kdar_attrs; // phpcs:ignore WordPress.Security.EscapeOutput ?>"minHeight":0,"contentPosition":"center left","className":"kdar-next","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-center-left kdar-next"><?php echo $kdar_dim; // phpcs:ignore WordPress.Security.EscapeOutput ?><div class="wp-block-cover__inner-container"><!-- wp:paragraph {"textColor":"<?php echo $kdar_color; ?>","className":"kdar-next__label"} -->
<p class="kdar-next__label has-<?php echo $kdar_color; ?>-color has-text-color"><?php echo esc_html_x( 'Next in the house', 'next band label', 'kdar' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:heading {"level":2,"textColor":"<?php echo $kdar_color; ?>","className":"kdar-next__title"} -->
<h2 class="wp-block-heading kdar-next__title has-<?php echo $kdar_color; ?>-color has-text-color"><a href="<?php echo esc_url( $kdar_link ); ?>"><?php echo esc_html( $kdar_next->name ); ?></a></h2>
<!-- /wp:heading --></div></div>
<!-- /wp:cover -->
