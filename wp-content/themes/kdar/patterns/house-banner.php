<?php
/**
 * Title: K.DAR house banner
 * Slug: kdar/house-banner
 * Inserter: no
 *
 * The page banner with its own image (assets/images/banner-house.webp). Staff can replace the image in the editor.
 *
 * @package kdar
 */

?>
<!-- wp:cover {"url":"<?php echo esc_url( get_theme_file_uri( 'assets/images/banner-house.webp' ) ); ?>","alt":"","overlayColor":"ink","dimRatio":60,"minHeight":0,"contentPosition":"center left","className":"kdar-banner","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-center-left kdar-banner"><span aria-hidden="true" class="wp-block-cover__background has-ink-background-color has-background-dim-60 has-background-dim"></span><img class="wp-block-cover__image-background" alt="" src="<?php echo esc_url( get_theme_file_uri( 'assets/images/banner-house.webp' ) ); ?>" data-object-fit="cover"/><div class="wp-block-cover__inner-container"><!-- wp:heading {"level":1,"textColor":"on-ink","className":"kdar-banner__title"} -->
<h1 class="wp-block-heading kdar-banner__title has-on-ink-color has-text-color"><?php echo esc_html_x( 'House of K.DAR', 'banner heading', 'kdar' ); ?></h1>
<!-- /wp:heading -->

<!-- wp:paragraph {"textColor":"on-ink","className":"kdar-banner__intro"} -->
<p class="kdar-banner__intro has-on-ink-color has-text-color"><?php echo esc_html_x( 'Short introduction to this page.', 'banner intro', 'kdar' ); ?></p>
<!-- /wp:paragraph --></div></div>
<!-- /wp:cover -->
