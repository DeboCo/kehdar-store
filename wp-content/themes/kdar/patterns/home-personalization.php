<?php
/**
 * Title: K.DAR home: personalization teaser
 * Slug: kdar/home-personalization
 * Inserter: no
 *
 * A light band that leads to the Personalized Beauty page.
 *
 * @package kdar
 */

?>
<!-- wp:group {"tagName":"section","className":"kdar-band kdar-band--stage","layout":{"type":"constrained"}} -->
<section class="wp-block-group kdar-band kdar-band--stage"><!-- wp:heading {"textAlign":"center","textColor":"ink","className":"kdar-band__title"} -->
<h2 class="wp-block-heading has-text-align-center kdar-band__title has-ink-color has-text-color"><?php echo kdar_e( 'Beauty, made around you.', 'عناية بتفاصيلك.' ); ?></h2>
<!-- /wp:heading -->

<!-- wp:paragraph {"align":"center","className":"kdar-band__text"} -->
<p class="has-text-align-center kdar-band__text"><?php echo kdar_e( 'Explore a more personal approach to your beauty routine.', 'اكتشف تجربة عناية شخصية تناسب احتياجاتك وتفضيلاتك.' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:buttons {"layout":{"type":"flex","justifyContent":"center"}} -->
<div class="wp-block-buttons"><!-- wp:button {"className":"kdar-btn-ink"} -->
<div class="wp-block-button kdar-btn-ink"><a class="wp-block-button__link wp-element-button" href="<?php echo esc_url( home_url( '/personalized-beauty/' ) ); ?>"><?php echo kdar_e( 'Discover More', 'اكتشف المزيد' ); ?></a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons --></section>
<!-- /wp:group -->
