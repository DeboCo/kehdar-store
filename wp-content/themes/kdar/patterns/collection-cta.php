<?php
/**
 * Title: K.DAR collection line to Personalized Beauty
 * Slug: kdar/collection-cta
 * Inserter: no
 *
 * On Body Mists and Body Lotions (owner, 2026-12-01): the copy document's personalization line, "Beauty, made around
 * you." with "Discover More", leading to the Personalized Beauty page (as Perfumes leads to Find Your Scent).
 * Prints nothing on any other page.
 *
 * @package kdar
 */

if ( ! is_tax( 'product_cat', array( 'body-mists', 'body-lotions' ) ) ) {
	return;
}
?>
<!-- wp:paragraph {"className":"kdar-colcta"} -->
<p class="kdar-colcta"><?php echo kdar_e( 'Beauty, made around you.', 'عناية بتفاصيلك.' ); ?> <a href="<?php echo esc_url( home_url( '/personalized-beauty/' ) ); ?>"><?php echo kdar_e( 'Discover More', 'اكتشف المزيد' ); ?></a></p>
<!-- /wp:paragraph -->
