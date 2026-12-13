<?php
/**
 * Title: K.DAR product accordion
 * Slug: kdar/product-accordion
 * Inserter: no
 *
 * The product's detail sections as native disclosure panels (keyboard and screen reader support built in):
 * Product Overview (ending with How to wear), Fragrance Notes, Size, Concentration, Ingredients, Precautions. The saved block is an
 * empty group: the theme builds the panels from the product's data when the page is shown (inc/product.php), and
 * shows only the sections that have data.
 *
 * @package kdar
 */

?>
<!-- wp:group {"className":"kdar-product__accordion","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-product__accordion"></div>
<!-- /wp:group -->
