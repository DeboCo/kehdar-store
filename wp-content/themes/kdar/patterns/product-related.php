<?php
/**
 * Title: K.DAR related products
 * Slug: kdar/product-related
 * Inserter: no
 *
 * "You May Also Like": up to eight products related to the one shown (inc/product.php picks the closest scents), as a
 * sliding row with dots and arrows like the home page's New & Notable (assets/js/carousel.js). WooCommerce leaves the
 * whole block out when a product has no related products, so no empty heading is left behind; the controls stay
 * hidden then (carousel.js shows them only when the row scrolls).
 *
 * @package kdar
 */

?>
<!-- wp:group {"className":"kdar-related-wrap","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-related-wrap"><!-- wp:woocommerce/product-collection {"queryId":4,"query":{"perPage":8,"pages":1,"offset":0,"postType":"product","order":"asc","orderBy":"title","search":"","exclude":[],"inherit":false,"taxQuery":{},"isProductCollectionBlock":true,"featured":false,"woocommerceOnSale":false,"woocommerceStockStatus":["instock","onbackorder"],"woocommerceAttributes":[],"woocommerceHandPickedProducts":[],"filterable":false,"relatedBy":{"categories":true,"tags":true}},"tagName":"div","displayLayout":{"type":"flex","columns":4,"shrinkColumns":true},"dimensions":{"widthType":"fill"},"collection":"woocommerce/product-collection/related","hideControls":["inherit"],"queryContextIncludes":["collection"],"className":"kdar-section kdar-shop kdar-related kdar-shop-grid kdar-carousel"} -->
<div class="wp-block-woocommerce-product-collection kdar-section kdar-shop kdar-related kdar-shop-grid kdar-carousel"><!-- wp:heading {"textColor":"ink","className":"kdar-section__title"} -->
<h2 class="wp-block-heading kdar-section__title has-ink-color has-text-color"><?php echo kdar_e( 'You May Also Like', 'قد يعجبك أيضًا' ); ?></h2>
<!-- /wp:heading -->

<!-- wp:woocommerce/product-template -->
<!-- wp:woocommerce/product-image {"showSaleBadge":false,"imageSizing":"thumbnail"} -->
<!-- wp:woocommerce/product-sale-badge {"align":"right"} /-->
<!-- /wp:woocommerce/product-image -->

<!-- wp:post-title {"textAlign":"center","level":3,"isLink":true,"__woocommerceNamespace":"woocommerce/product-collection/product-title"} /-->

<!-- wp:woocommerce/product-price {"textAlign":"center","fontSize":"small"} /-->

<!-- wp:woocommerce/product-button {"textAlign":"center","fontSize":"small"} /-->
<!-- /wp:woocommerce/product-template --></div>
<!-- /wp:woocommerce/product-collection -->

<!-- wp:pattern {"slug":"kdar/carousel-controls"} /--></div>
<!-- /wp:group -->
