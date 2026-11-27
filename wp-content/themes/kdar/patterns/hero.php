<?php
/**
 * Title: K.DAR hero
 * Slug: kdar/hero
 * Categories: banner
 *
 * A cover block: staff set a background image or video, the heading, the text and the two buttons in the
 * editor. With no media the theme shows the ink surface, the brand pattern layer and a "Video goes here" sign
 * (added in functions.php; the layer is decorative and never holds a logo).
 *
 * @package kdar
 */

?>
<!-- wp:cover {"overlayColor":"ink","dimRatio":40,"minHeight":0,"contentPosition":"center left","className":"kdar-hero kdar-slot kdar-slot--video","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-center-left kdar-hero kdar-slot kdar-slot--video"><span aria-hidden="true" class="wp-block-cover__background has-ink-background-color has-background-dim-40 has-background-dim"></span><div class="wp-block-cover__inner-container"><!-- wp:heading {"textAlign":"center","level":1,"textColor":"on-ink","className":"kdar-hero__title"} -->
<h1 class="wp-block-heading has-text-align-center kdar-hero__title has-on-ink-color has-text-color"><?php echo esc_html_x( 'Welcome to the House of K.DAR', 'hero heading', 'kdar' ); ?></h1>
<!-- /wp:heading -->

<!-- wp:paragraph {"align":"center","textColor":"on-ink","className":"kdar-hero__text"} -->
<p class="has-text-align-center kdar-hero__text has-on-ink-color has-text-color"><?php echo esc_html_x( 'Short introduction to the season\'s campaign.', 'hero text', 'kdar' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:buttons {"layout":{"type":"flex","justifyContent":"center"}} -->
<div class="wp-block-buttons"><!-- wp:button {"className":"kdar-btn-light"} -->
<div class="wp-block-button kdar-btn-light"><a class="wp-block-button__link wp-element-button" href="<?php echo esc_url( home_url( '/shop/' ) ); ?>"><?php echo esc_html_x( 'Shop now', 'hero button', 'kdar' ); ?></a></div>
<!-- /wp:button -->

<!-- wp:button {"className":"kdar-btn-light"} -->
<div class="wp-block-button kdar-btn-light"><a class="wp-block-button__link wp-element-button" href="<?php echo esc_url( home_url( '/the-story-of-k-dar/' ) ); ?>"><?php echo esc_html_x( 'Our story', 'hero button', 'kdar' ); ?></a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons --></div></div>
<!-- /wp:cover -->
