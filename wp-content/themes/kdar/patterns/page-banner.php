<?php
/**
 * Title: K.DAR page banner
 * Slug: kdar/page-banner
 * Categories: banner
 *
 * A cover block: staff can set a banner image, heading and intro in the editor. With no image the
 * theme adds the brand pattern layer (.kdar-banner__art) in functions.php.
 *
 * @package kdar
 */

?>
<!-- wp:cover {"dimRatio":0,"minHeight":0,"contentPosition":"center left","className":"kdar-banner","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-center-left kdar-banner"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><div class="wp-block-cover__inner-container"><!-- wp:heading {"level":1,"textColor":"on-ink","className":"kdar-banner__title"} -->
<h1 class="wp-block-heading kdar-banner__title has-on-ink-color has-text-color"><?php echo esc_html_x( 'House of K.DAR', 'banner heading', 'kdar' ); ?></h1>
<!-- /wp:heading -->

<!-- wp:paragraph {"textColor":"on-ink","className":"kdar-banner__intro"} -->
<p class="kdar-banner__intro has-on-ink-color has-text-color"><?php echo esc_html_x( 'Short introduction to this page.', 'banner intro', 'kdar' ); ?></p>
<!-- /wp:paragraph --></div></div>
<!-- /wp:cover -->
