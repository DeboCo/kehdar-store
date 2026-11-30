<?php
/**
 * Title: K.DAR New & notable banner
 * Slug: kdar/category-banner-new
 * Inserter: no
 *
 * The banner of the New & notable page (the "new" product tag). The title is fixed copy, not the tag name:
 * English "New & notable"; Arabic "وصل حديثًا" (the owner document's Arabic for "New Arrivals").
 *
 * @package kdar
 */

$kdar_title = is_rtl() ? 'وصل حديثًا' : 'New & notable';
?>
<!-- wp:cover {"dimRatio":0,"minHeight":0,"contentPosition":"center left","className":"kdar-banner","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-center-left kdar-banner"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><div class="wp-block-cover__inner-container"><!-- wp:heading {"level":1,"textColor":"on-ink","className":"kdar-banner__title"} -->
<h1 class="wp-block-heading kdar-banner__title has-on-ink-color has-text-color"><?php echo esc_html( $kdar_title ); ?></h1>
<!-- /wp:heading --></div></div>
<!-- /wp:cover -->
