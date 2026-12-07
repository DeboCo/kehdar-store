<?php
/**
 * Title: K.DAR shop listing
 * Slug: kdar/shop-listing
 * Inserter: no
 *
 * Filter bar, results and the product grid for the shop, category and search pages.
 *
 * @package kdar
 */

?>
<!-- wp:group {"tagName":"section","className":"kdar-section kdar-shop kdar-shop--archive"} -->
<section class="wp-block-group kdar-section kdar-shop kdar-shop--archive"><?php echo kdar_shop_filters_markup( true ); // phpcs:ignore WordPress.Security.EscapeOutput ?>

<!-- wp:heading {"className":"kdar-sr-only"} -->
<h2 class="wp-block-heading kdar-sr-only"><?php echo kdar_e( 'Products', 'المنتجات' ); ?></h2>
<!-- /wp:heading -->

<!-- wp:woocommerce/product-collection {"queryId":3,"query":{"perPage":12,"pages":0,"offset":0,"postType":"product","order":"desc","orderBy":"date","search":"","exclude":[],"inherit":true,"taxQuery":{},"isProductCollectionBlock":true,"featured":false,"woocommerceOnSale":false,"woocommerceStockStatus":["instock","outofstock","onbackorder"],"woocommerceAttributes":[],"woocommerceHandPickedProducts":[],"filterable":true,"relatedBy":{"categories":true,"tags":true}},"tagName":"div","displayLayout":{"type":"flex","columns":4,"shrinkColumns":true},"dimensions":{"widthType":"fill"},"queryContextIncludes":["collection"],"className":"kdar-shop-grid"} -->
<div class="wp-block-woocommerce-product-collection kdar-shop-grid"><!-- wp:woocommerce/product-template -->
<!-- wp:woocommerce/product-image {"showSaleBadge":false,"imageSizing":"thumbnail"} -->
<!-- wp:woocommerce/product-sale-badge {"align":"right"} /-->
<!-- /wp:woocommerce/product-image -->

<!-- wp:post-terms {"term":"product_cat","separator":", ","textAlign":"center","className":"kdar-card__kind"} /-->

<!-- wp:post-title {"textAlign":"center","level":3,"isLink":true,"__woocommerceNamespace":"woocommerce/product-collection/product-title"} /-->

<!-- wp:woocommerce/product-price {"textAlign":"center","fontSize":"small"} /-->

<!-- wp:woocommerce/product-button {"textAlign":"center","fontSize":"small"} /-->
<!-- /wp:woocommerce/product-template -->

<!-- wp:query-pagination {"layout":{"type":"flex","justifyContent":"center"}} -->
<!-- wp:query-pagination-previous /-->
<!-- wp:query-pagination-numbers /-->
<!-- wp:query-pagination-next /-->
<!-- /wp:query-pagination -->

<!-- wp:woocommerce/product-collection-no-results -->
<!-- wp:group {"className":"kdar-shop__empty","layout":{"type":"constrained"}} -->
<div class="wp-block-group kdar-shop__empty"><!-- wp:heading {"level":2,"textAlign":"center","fontSize":"medium"} -->
<h2 class="wp-block-heading has-text-align-center has-medium-font-size"><?php echo esc_html_x( 'No products match these filters', 'shop empty state', 'kdar' ); ?></h2>
<!-- /wp:heading -->

<!-- wp:paragraph {"align":"center"} -->
<p class="has-text-align-center"><?php echo esc_html_x( 'Remove a filter, or clear them all, to see the range again.', 'shop empty state', 'kdar' ); ?></p>
<!-- /wp:paragraph --></div>
<!-- /wp:group -->
<!-- /wp:woocommerce/product-collection-no-results --></div>
<!-- /wp:woocommerce/product-collection --></section>
<!-- /wp:group -->
