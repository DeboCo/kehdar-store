<?php
/**
 * Title: K.DAR page banner
 * Slug: kdar/page-banner
 * Categories: banner
 *
 * @package kdar
 */

?>
<!-- wp:group {"className":"kdar-banner"} -->
<div class="wp-block-group kdar-banner"><!-- wp:html -->
<div class="kdar-banner__art" aria-hidden="true"></div>
<!-- /wp:html -->

<!-- wp:group {"className":"kdar-banner__copy"} -->
<div class="wp-block-group kdar-banner__copy"><!-- wp:heading {"level":1,"textColor":"on-ink"} -->
<h1 class="wp-block-heading has-on-ink-color has-text-color"><?php echo esc_html_x( 'House of K.DAR', 'banner heading', 'kdar' ); ?></h1>
<!-- /wp:heading -->

<!-- wp:paragraph {"textColor":"on-ink"} -->
<p class="has-on-ink-color has-text-color"><?php echo esc_html_x( 'Perfumes and cosmetics, made with care in Egypt.', 'banner intro', 'kdar' ); ?></p>
<!-- /wp:paragraph --></div>
<!-- /wp:group --></div>
<!-- /wp:group -->
