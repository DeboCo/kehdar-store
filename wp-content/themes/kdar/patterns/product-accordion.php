<?php
/**
 * Title: K.DAR product accordion
 * Slug: kdar/product-accordion
 * Inserter: no
 *
 * Description, Ingredients, and Delivery and returns, as native disclosure blocks (keyboard and screen reader
 * support built in). Ingredients and Delivery and returns are placeholders until K.DAR supplies the copy.
 *
 * @package kdar
 */

?>
<!-- wp:group {"className":"kdar-product__accordion","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-product__accordion"><!-- wp:details {"showContent":true,"className":"kdar-accordion"} -->
<details class="wp-block-details kdar-accordion" open><summary><?php echo esc_html_x( 'Description', 'product accordion', 'kdar' ); ?></summary><!-- wp:group {"className":"kdar-product__desc","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-product__desc"><!-- wp:post-content {"className":"kdar-product__desc-own"} /-->

<!-- wp:group {"className":"kdar-product__desc-fallback","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-product__desc-fallback"><!-- wp:paragraph -->
<p><?php echo esc_html_x( 'The description of this product will be added here.', 'product accordion', 'kdar' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:pattern {"slug":"kdar/draft-notice"} /--></div>
<!-- /wp:group --></div>
<!-- /wp:group --></details>
<!-- /wp:details -->

<!-- wp:details {"className":"kdar-accordion"} -->
<details class="wp-block-details kdar-accordion"><summary><?php echo esc_html_x( 'Ingredients', 'product accordion', 'kdar' ); ?></summary><!-- wp:paragraph -->
<p><?php echo esc_html_x( 'The ingredients of this product will be listed here.', 'product accordion', 'kdar' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:pattern {"slug":"kdar/draft-notice"} /--></details>
<!-- /wp:details -->

<!-- wp:details {"className":"kdar-accordion"} -->
<details class="wp-block-details kdar-accordion"><summary><?php echo esc_html_x( 'Delivery and returns', 'product accordion', 'kdar' ); ?></summary><!-- wp:paragraph -->
<p><?php echo esc_html_x( 'Delivery and returns information will be added here.', 'product accordion', 'kdar' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:pattern {"slug":"kdar/draft-notice"} /--></details>
<!-- /wp:details --></div>
<!-- /wp:group -->
