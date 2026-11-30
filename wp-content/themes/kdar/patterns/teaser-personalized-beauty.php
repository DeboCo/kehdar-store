<?php
/**
 * Title: K.DAR teaser: Personalized Beauty
 * Slug: kdar/teaser-personalized-beauty
 * Inserter: no
 *
 * The Personalized Beauty page while personalization is not open: the owner's copy, "Coming soon", and a link to
 * the Personalized Beauty collection once it has a product. No booking button. The text follows the site language.
 *
 * @package kdar
 */

$kdar_title   = kdar_by_locale( 'Personalized Beauty', 'عناية بتفاصيلك' );
$kdar_heading = kdar_by_locale( 'Beauty, Made Around You.', 'عناية بتفاصيلك.' );
$kdar_lead    = kdar_category_intro( 'personalized-beauty' );
$kdar_soon    = kdar_by_locale( 'Coming soon', 'قريبًا' );
$kdar_term    = get_term_by( 'slug', 'personalized-beauty', 'product_cat' );
$kdar_link    = '';
if ( $kdar_term && ! is_wp_error( $kdar_term ) && function_exists( 'wc_get_products' ) && wc_get_products(
	array(
		'status'     => 'publish',
		'visibility' => 'catalog',
		'category'   => array( 'personalized-beauty' ),
		'limit'      => 1,
		'return'     => 'ids',
	)
) ) {
	$kdar_link = get_term_link( $kdar_term );
	$kdar_link = is_wp_error( $kdar_link ) ? '' : $kdar_link;
}
?>
<!-- wp:cover {"dimRatio":0,"minHeight":0,"contentPosition":"center left","className":"kdar-banner","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-center-left kdar-banner"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><div class="wp-block-cover__inner-container"><!-- wp:heading {"level":1,"textColor":"on-ink","className":"kdar-banner__title"} -->
<h1 class="wp-block-heading kdar-banner__title has-on-ink-color has-text-color"><?php echo esc_html( $kdar_title ); ?></h1>
<!-- /wp:heading --></div></div>
<!-- /wp:cover -->

<!-- wp:group {"className":"kdar-teaser","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-teaser"><!-- wp:heading {"level":2,"textColor":"ink","className":"kdar-teaser__heading"} -->
<h2 class="wp-block-heading kdar-teaser__heading has-ink-color has-text-color"><?php echo esc_html( $kdar_heading ); ?></h2>
<!-- /wp:heading -->

<!-- wp:paragraph {"className":"kdar-teaser__lead"} -->
<p class="kdar-teaser__lead"><?php echo esc_html( $kdar_lead ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:paragraph {"className":"kdar-teaser__soon"} -->
<p class="kdar-teaser__soon"><?php echo esc_html( $kdar_soon ); ?></p>
<!-- /wp:paragraph -->
<?php if ( $kdar_link ) : ?>

<!-- wp:paragraph {"className":"kdar-teaser__link"} -->
<p class="kdar-teaser__link"><a href="<?php echo esc_url( $kdar_link ); ?>"><?php echo esc_html( kdar_by_locale( 'Explore Personalization', 'اكتشف تجربة التخصيص' ) ); ?></a></p>
<!-- /wp:paragraph -->
<?php endif; ?></div>
<!-- /wp:group -->
