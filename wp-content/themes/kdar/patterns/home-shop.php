<?php
/**
 * Title: K.DAR home: shop
 * Slug: kdar/home-shop
 * Inserter: no
 *
 * The product grid, anchored #shop, with the same filter bar as the shop pages.
 *
 * @package kdar
 */

?>
<!-- wp:group {"anchor":"shop","tagName":"section","className":"kdar-section kdar-shop"} -->
<section id="shop" class="wp-block-group kdar-section kdar-shop"><!-- wp:heading {"textColor":"ink","className":"kdar-section__title"} -->
<h2 class="wp-block-heading kdar-section__title has-ink-color has-text-color"><?php echo esc_html_x( 'Shop', 'home section heading', 'kdar' ); ?></h2>
<!-- /wp:heading -->

<!-- wp:pattern {"slug":"kdar/shop-filters-home"} /-->

<!-- wp:woocommerce/product-collection {"queryId":2,"query":{"perPage":12,"pages":0,"offset":0,"postType":"product","order":"desc","orderBy":"date","search":"","exclude":[],"inherit":false,"taxQuery":{},"isProductCollectionBlock":true,"featured":false,"woocommerceOnSale":false,"woocommerceStockStatus":["instock","outofstock","onbackorder"],"woocommerceAttributes":[],"woocommerceHandPickedProducts":[],"filterable":true,"relatedBy":{"categories":true,"tags":true}},"tagName":"div","displayLayout":{"type":"flex","columns":4,"shrinkColumns":true},"dimensions":{"widthType":"fill"},"queryContextIncludes":["collection"],"className":"kdar-shop-grid"} -->
<div class="wp-block-woocommerce-product-collection kdar-shop-grid"><!-- wp:woocommerce/product-template -->
<!-- wp:woocommerce/product-image {"showSaleBadge":false,"imageSizing":"thumbnail"} -->
<!-- wp:woocommerce/product-sale-badge {"align":"right"} /-->
<!-- /wp:woocommerce/product-image -->

<!-- wp:post-terms {"term":"product_cat","separator":", ","textAlign":"center","className":"kdar-card__kind"} /-->

<!-- wp:post-title {"textAlign":"center","level":3,"isLink":true,"fontSize":"medium","__woocommerceNamespace":"woocommerce/product-collection/product-title"} /-->

<!-- wp:woocommerce/product-price {"textAlign":"center","fontSize":"small"} /-->

<!-- wp:woocommerce/product-button {"textAlign":"center","fontSize":"small"} /-->
<!-- /wp:woocommerce/product-template --></div>
<!-- /wp:woocommerce/product-collection --></section>
<!-- /wp:group -->
