<?php
/**
 * Title: K.DAR house story
 * Slug: kdar/house-story
 * Categories: featured
 *
 * The sections of the House of K.DAR page: a text with the brand illustration (decorative, drawn by CSS),
 * then a photo beside a short text. Put the page banner pattern above it.
 *
 * @package kdar
 */

?>
<!-- wp:columns {"verticalAlignment":"center","className":"kdar-house-block"} -->
<div class="wp-block-columns are-vertically-aligned-center kdar-house-block"><!-- wp:column {"verticalAlignment":"center"} -->
<div class="wp-block-column is-vertically-aligned-center"><!-- wp:group {"className":"kdar-house-block__copy","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-house-block__copy"><!-- wp:heading {"level":2,"textColor":"ink"} -->
<h2 class="wp-block-heading has-ink-color has-text-color"><?php echo esc_html_x( 'The story of K.DAR', 'house heading', 'kdar' ); ?></h2>
<!-- /wp:heading -->

<!-- wp:paragraph -->
<p><?php echo esc_html_x( 'The story of the House of K.DAR will be added here.', 'house text', 'kdar' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:pattern {"slug":"kdar/draft-notice"} /--></div>
<!-- /wp:group --></div>
<!-- /wp:column -->

<!-- wp:column {"verticalAlignment":"center"} -->
<div class="wp-block-column is-vertically-aligned-center"><!-- wp:group {"className":"kdar-house-art","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-house-art"></div>
<!-- /wp:group --></div>
<!-- /wp:column --></div>
<!-- /wp:columns -->

<!-- wp:pattern {"slug":"kdar/editorial-split"} /-->
