<?php
/**
 * Title: K.DAR Gifts category banner
 * Slug: kdar/category-banner-gifts
 * Inserter: no
 *
 * The banner of the Gifts category page, with its own image (assets/images/banner-gifts.webp). It is used by the
 * taxonomy-product_cat-gifts template; staff can replace the image in the Site Editor.
 *
 * @package kdar
 */

?>
<!-- wp:cover {"url":"<?php echo esc_url( get_theme_file_uri( 'assets/images/banner-gifts.webp' ) ); ?>","alt":"K.SCENT gift box, open, with two perfume bottles","overlayColor":"ink","dimRatio":60,"minHeight":0,"contentPosition":"center left","className":"kdar-banner","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-center-left kdar-banner"><span aria-hidden="true" class="wp-block-cover__background has-ink-background-color has-background-dim-60 has-background-dim"></span><img class="wp-block-cover__image-background" alt="K.SCENT gift box, open, with two perfume bottles" src="<?php echo esc_url( get_theme_file_uri( 'assets/images/banner-gifts.webp' ) ); ?>" data-object-fit="cover"/><div class="wp-block-cover__inner-container"><!-- wp:query-title {"type":"archive","showPrefix":false,"level":1,"textColor":"on-ink","className":"kdar-banner__title"} /-->

<!-- wp:paragraph {"textColor":"on-ink","className":"kdar-banner__intro"} -->
<p class="kdar-banner__intro has-on-ink-color has-text-color"><?php echo esc_html_x( 'Short introduction to this category.', 'category banner intro', 'kdar' ); ?></p>
<!-- /wp:paragraph --></div></div>
<!-- /wp:cover -->
