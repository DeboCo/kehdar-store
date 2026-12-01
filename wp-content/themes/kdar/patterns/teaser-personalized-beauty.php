<?php
/**
 * Title: K.DAR teaser: Personalized Beauty
 * Slug: kdar/teaser-personalized-beauty
 * Inserter: no
 *
 * The Personalized Beauty page while the service is not open: the owner's copy and "Coming soon". No booking button.
 * Personalized Beauty is a service (an AI-assisted one, later), not a product collection. The text follows the site language.
 *
 * @package kdar
 */

$kdar_title   = kdar_by_locale( 'Personalized Beauty', 'عناية بتفاصيلك' );
$kdar_heading = kdar_by_locale( 'Beauty, Made Around You.', 'عناية بتفاصيلك.' );
$kdar_lead    = kdar_category_intro( 'personalized-beauty' );
$kdar_soon    = kdar_by_locale( 'Coming soon', 'قريبًا' );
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
</div>
<!-- /wp:group -->
