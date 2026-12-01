<?php
/**
 * Title: K.DAR hero
 * Slug: kdar/hero
 * Categories: banner
 *
 * A cover block with the campaign image (assets/images/hero.webp; staff replace it, or set a film, in the
 * editor). With no media the theme shows the ink surface, the brand pattern layer and a "Video goes here" sign
 * (added in functions.php; the layer is decorative and never holds a logo).
 *
 * @package kdar
 */

?>
<!-- wp:cover {"url":"<?php echo esc_url( get_theme_file_uri( 'assets/images/hero.webp' ) ); ?>","alt":"","overlayColor":"ink","dimRatio":40,"minHeight":0,"contentPosition":"center left","className":"kdar-hero kdar-slot kdar-slot--video","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-center-left kdar-hero kdar-slot kdar-slot--video"><span aria-hidden="true" class="wp-block-cover__background has-ink-background-color has-background-dim-40 has-background-dim"></span><img class="wp-block-cover__image-background" alt="" src="<?php echo esc_url( get_theme_file_uri( 'assets/images/hero.webp' ) ); ?>" data-object-fit="cover"/><div class="wp-block-cover__inner-container"><!-- wp:heading {"textAlign":"center","level":1,"textColor":"on-ink","className":"kdar-hero__title"} -->
<h1 class="wp-block-heading has-text-align-center kdar-hero__title has-on-ink-color has-text-color"><?php echo kdar_e( 'A House of Endless Possibilities.', 'دار لكل ما يشبهك.' ); ?></h1>
<!-- /wp:heading -->

<!-- wp:paragraph {"align":"center","textColor":"on-ink","className":"kdar-hero__text"} -->
<p class="has-text-align-center kdar-hero__text has-on-ink-color has-text-color"><?php echo kdar_e( 'Discover signature fragrances, beauty essentials and experiences made around you.', 'اكتشف عطورنا المميزة ومنتجات الجمال والعناية، وتجارب صُممت حولك.' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:buttons {"layout":{"type":"flex","justifyContent":"center"}} -->
<div class="wp-block-buttons"><!-- wp:button {"className":"kdar-btn-light"} -->
<div class="wp-block-button kdar-btn-light"><a class="wp-block-button__link wp-element-button" href="<?php echo esc_url( home_url( '/shop/' ) ); ?>"><?php echo kdar_e( 'Shop Now', 'تسوّق الآن' ); ?></a></div>
<!-- /wp:button -->

<!-- wp:button {"className":"kdar-btn-light"} -->
<div class="wp-block-button kdar-btn-light"><a class="wp-block-button__link wp-element-button" href="<?php echo esc_url( home_url( '/find-your-scent/' ) ); ?>"><?php echo kdar_e( 'Find Your Scent', 'اكتشف عطرك' ); ?></a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons --></div></div>
<!-- /wp:cover -->
