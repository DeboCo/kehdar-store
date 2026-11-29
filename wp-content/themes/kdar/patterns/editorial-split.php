<?php
/**
 * Title: K.DAR editorial split
 * Slug: kdar/editorial-split
 * Categories: featured
 *
 * A photo slot beside a short text. The slot is a cover block: staff set the photo in the editor.
 *
 * @package kdar
 */

?>
<!-- wp:columns {"verticalAlignment":"center","className":"kdar-split"} -->
<div class="wp-block-columns are-vertically-aligned-center kdar-split"><!-- wp:column {"verticalAlignment":"center"} -->
<div class="wp-block-column is-vertically-aligned-center"><!-- wp:cover {"url":"<?php echo esc_url( get_theme_file_uri( 'assets/images/story.webp' ) ); ?>","alt":"","dimRatio":0,"minHeight":0,"className":"kdar-slot kdar-slot--photo kdar-split__media","layout":{"type":"constrained"}} -->
<div class="wp-block-cover kdar-slot kdar-slot--photo kdar-split__media"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><img class="wp-block-cover__image-background" alt="" src="<?php echo esc_url( get_theme_file_uri( 'assets/images/story.webp' ) ); ?>" data-object-fit="cover"/><div class="wp-block-cover__inner-container"></div></div>
<!-- /wp:cover --></div>
<!-- /wp:column -->

<!-- wp:column {"verticalAlignment":"center"} -->
<div class="wp-block-column is-vertically-aligned-center"><!-- wp:group {"className":"kdar-split__copy","layout":{"type":"flex","orientation":"vertical","justifyContent":"center"}} -->
<div class="wp-block-group kdar-split__copy"><!-- wp:heading {"textAlign":"center","textColor":"ink"} -->
<h2 class="wp-block-heading has-text-align-center has-ink-color has-text-color"><?php echo esc_html_x( 'A story, in a few words', 'editorial heading', 'kdar' ); ?></h2>
<!-- /wp:heading -->

<!-- wp:paragraph {"align":"center"} -->
<p class="has-text-align-center"><?php echo esc_html_x( 'Short text about this part of the House of K.DAR.', 'editorial text', 'kdar' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:pattern {"slug":"kdar/draft-notice"} /--></div>
<!-- /wp:group --></div>
<!-- /wp:column --></div>
<!-- /wp:columns -->
