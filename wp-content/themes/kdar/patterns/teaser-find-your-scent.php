<?php
/**
 * Title: K.DAR teaser: Find Your Scent
 * Slug: kdar/teaser-find-your-scent
 * Inserter: no
 *
 * The Find Your Scent (K.INTELLIGENCE) page while the service is not open: the owner's copy, then "Coming soon".
 * No start button: the document asks for the discovery to appear only when the service is ready. The text follows
 * the site language (English or Arabic, never both).
 *
 * @package kdar
 */

$kdar_title = kdar_by_locale( 'Find Your Scent', 'اكتشف عطرك' );
$kdar_lead  = kdar_by_locale( 'Tell us what you like. Discover fragrance recommendations based on your preferences, lifestyle and occasion.', 'عرّفنا بذوقك، واكتشف ترشيحات عطرية تناسب تفضيلاتك وأسلوب حياتك والمناسبة التي تستعد لها.' );
$kdar_soon  = kdar_by_locale( 'Coming soon', 'قريبًا' );
?>
<!-- wp:cover {"dimRatio":0,"minHeight":0,"contentPosition":"center left","className":"kdar-banner","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-center-left kdar-banner"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><div class="wp-block-cover__inner-container"><!-- wp:heading {"level":1,"textColor":"on-ink","className":"kdar-banner__title"} -->
<h1 class="wp-block-heading kdar-banner__title has-on-ink-color has-text-color"><?php echo esc_html( $kdar_title ); ?></h1>
<!-- /wp:heading --></div></div>
<!-- /wp:cover -->

<!-- wp:group {"className":"kdar-teaser","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-teaser"><!-- wp:paragraph {"className":"kdar-teaser__lead"} -->
<p class="kdar-teaser__lead"><?php echo esc_html( $kdar_lead ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:paragraph {"className":"kdar-teaser__soon"} -->
<p class="kdar-teaser__soon"><?php echo esc_html( $kdar_soon ); ?></p>
<!-- /wp:paragraph --></div>
<!-- /wp:group -->
