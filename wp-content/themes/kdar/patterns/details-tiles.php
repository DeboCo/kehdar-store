<?php
/**
 * Title: K.DAR details tiles
 * Slug: kdar/details-tiles
 * Categories: featured
 *
 * Four tiles: a photo slot, a title and a line of text each. Placeholder copy until K.DAR supplies the details.
 *
 * @package kdar
 */

?>
<!-- wp:group {"className":"kdar-details","layout":{"type":"constrained"}} -->
<div class="wp-block-group kdar-details"><!-- wp:heading {"textAlign":"center","textColor":"ink"} -->
<h2 class="wp-block-heading has-text-align-center has-ink-color has-text-color"><?php echo esc_html_x( 'Every detail considered', 'details heading', 'kdar' ); ?></h2>
<!-- /wp:heading -->

<!-- wp:columns {"className":"kdar-details__grid"} -->
<div class="wp-block-columns kdar-details__grid"><!-- wp:column -->
<div class="wp-block-column"><!-- wp:group {"className":"kdar-details__tile","layout":{"type":"flex","orientation":"vertical","justifyContent":"center"}} -->
<div class="wp-block-group kdar-details__tile"><!-- wp:cover {"url":"<?php echo esc_url( get_theme_file_uri( 'assets/images/tile-glass.webp' ) ); ?>","alt":"","dimRatio":0,"minHeight":0,"className":"kdar-slot kdar-slot--photo kdar-details__media","layout":{"type":"constrained"}} -->
<div class="wp-block-cover kdar-slot kdar-slot--photo kdar-details__media"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><img class="wp-block-cover__image-background" alt="" src="<?php echo esc_url( get_theme_file_uri( 'assets/images/tile-glass.webp' ) ); ?>" data-object-fit="cover"/><div class="wp-block-cover__inner-container"></div></div>
<!-- /wp:cover -->

<!-- wp:heading {"textAlign":"center","level":3,"textColor":"ink"} -->
<h3 class="wp-block-heading has-text-align-center has-ink-color has-text-color"><?php echo esc_html_x( 'Detail title', 'details tile heading', 'kdar' ); ?></h3>
<!-- /wp:heading -->

<!-- wp:paragraph {"align":"center"} -->
<p class="has-text-align-center"><?php echo esc_html_x( 'Short text about this detail.', 'details tile text', 'kdar' ); ?></p>
<!-- /wp:paragraph --></div>
<!-- /wp:group --></div>
<!-- /wp:column -->

<!-- wp:column -->
<div class="wp-block-column"><!-- wp:group {"className":"kdar-details__tile","layout":{"type":"flex","orientation":"vertical","justifyContent":"center"}} -->
<div class="wp-block-group kdar-details__tile"><!-- wp:cover {"url":"<?php echo esc_url( get_theme_file_uri( 'assets/images/tile-gold.webp' ) ); ?>","alt":"","dimRatio":0,"minHeight":0,"className":"kdar-slot kdar-slot--photo kdar-details__media","layout":{"type":"constrained"}} -->
<div class="wp-block-cover kdar-slot kdar-slot--photo kdar-details__media"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><img class="wp-block-cover__image-background" alt="" src="<?php echo esc_url( get_theme_file_uri( 'assets/images/tile-gold.webp' ) ); ?>" data-object-fit="cover"/><div class="wp-block-cover__inner-container"></div></div>
<!-- /wp:cover -->

<!-- wp:heading {"textAlign":"center","level":3,"textColor":"ink"} -->
<h3 class="wp-block-heading has-text-align-center has-ink-color has-text-color"><?php echo esc_html_x( 'Detail title', 'details tile heading', 'kdar' ); ?></h3>
<!-- /wp:heading -->

<!-- wp:paragraph {"align":"center"} -->
<p class="has-text-align-center"><?php echo esc_html_x( 'Short text about this detail.', 'details tile text', 'kdar' ); ?></p>
<!-- /wp:paragraph --></div>
<!-- /wp:group --></div>
<!-- /wp:column -->

<!-- wp:column -->
<div class="wp-block-column"><!-- wp:group {"className":"kdar-details__tile","layout":{"type":"flex","orientation":"vertical","justifyContent":"center"}} -->
<div class="wp-block-group kdar-details__tile"><!-- wp:cover {"url":"<?php echo esc_url( get_theme_file_uri( 'assets/images/tile-paper.webp' ) ); ?>","alt":"","dimRatio":0,"minHeight":0,"className":"kdar-slot kdar-slot--photo kdar-details__media","layout":{"type":"constrained"}} -->
<div class="wp-block-cover kdar-slot kdar-slot--photo kdar-details__media"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><img class="wp-block-cover__image-background" alt="" src="<?php echo esc_url( get_theme_file_uri( 'assets/images/tile-paper.webp' ) ); ?>" data-object-fit="cover"/><div class="wp-block-cover__inner-container"></div></div>
<!-- /wp:cover -->

<!-- wp:heading {"textAlign":"center","level":3,"textColor":"ink"} -->
<h3 class="wp-block-heading has-text-align-center has-ink-color has-text-color"><?php echo esc_html_x( 'Detail title', 'details tile heading', 'kdar' ); ?></h3>
<!-- /wp:heading -->

<!-- wp:paragraph {"align":"center"} -->
<p class="has-text-align-center"><?php echo esc_html_x( 'Short text about this detail.', 'details tile text', 'kdar' ); ?></p>
<!-- /wp:paragraph --></div>
<!-- /wp:group --></div>
<!-- /wp:column -->

<!-- wp:column -->
<div class="wp-block-column"><!-- wp:group {"className":"kdar-details__tile","layout":{"type":"flex","orientation":"vertical","justifyContent":"center"}} -->
<div class="wp-block-group kdar-details__tile"><!-- wp:cover {"url":"<?php echo esc_url( get_theme_file_uri( 'assets/images/tile-petals.webp' ) ); ?>","alt":"","dimRatio":0,"minHeight":0,"className":"kdar-slot kdar-slot--photo kdar-details__media","layout":{"type":"constrained"}} -->
<div class="wp-block-cover kdar-slot kdar-slot--photo kdar-details__media"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><img class="wp-block-cover__image-background" alt="" src="<?php echo esc_url( get_theme_file_uri( 'assets/images/tile-petals.webp' ) ); ?>" data-object-fit="cover"/><div class="wp-block-cover__inner-container"></div></div>
<!-- /wp:cover -->

<!-- wp:heading {"textAlign":"center","level":3,"textColor":"ink"} -->
<h3 class="wp-block-heading has-text-align-center has-ink-color has-text-color"><?php echo esc_html_x( 'Detail title', 'details tile heading', 'kdar' ); ?></h3>
<!-- /wp:heading -->

<!-- wp:paragraph {"align":"center"} -->
<p class="has-text-align-center"><?php echo esc_html_x( 'Short text about this detail.', 'details tile text', 'kdar' ); ?></p>
<!-- /wp:paragraph --></div>
<!-- /wp:group --></div>
<!-- /wp:column --></div>
<!-- /wp:columns -->

<!-- wp:pattern {"slug":"kdar/draft-notice"} /--></div>
<!-- /wp:group -->
