<?php
/**
 * Title: K.DAR home: new and notable
 * Slug: kdar/home-notable
 * Inserter: no
 *
 * The featured creations ("Discover Our Creations"): products tagged "new", as a row that scrolls with dots (assets/js/carousel.js).
 *
 * @package kdar
 */

$kdar_new_tag = get_term_by( 'slug', 'new', 'product_tag' );
$kdar_tax     = $kdar_new_tag ? '{"product_tag":[' . (int) $kdar_new_tag->term_id . ']}' : '';
// Without the "new" tag the section is left out: an empty tax query would list every product.
if ( '' === $kdar_tax ) {
	return;
}
?>
<!-- wp:group {"anchor":"notable","tagName":"section","className":"kdar-section kdar-notable"} -->
<section id="notable" class="wp-block-group kdar-section kdar-notable"><!-- wp:group {"className":"kdar-section__head","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-section__head"><!-- wp:heading {"textColor":"ink","className":"kdar-section__title"} -->
<h2 class="wp-block-heading kdar-section__title has-ink-color has-text-color"><?php echo kdar_e( 'Discover Our Creations', 'اكتشف إبداعاتنا' ); ?></h2>
<!-- /wp:heading -->

<!-- wp:paragraph {"className":"kdar-section__more"} -->
<p class="kdar-section__more"><a href="<?php echo esc_url( home_url( '/shop/' ) ); ?>"><?php echo kdar_e( 'Explore the Collection', 'استكشف المجموعة' ); ?></a></p>
<!-- /wp:paragraph --></div>
<!-- /wp:group -->

<!-- wp:woocommerce/product-collection {"queryId":1,"query":{"perPage":12,"pages":0,"offset":0,"postType":"product","order":"desc","orderBy":"date","search":"","exclude":[],"inherit":false,"taxQuery":<?php echo $kdar_tax; // phpcs:ignore WordPress.Security.EscapeOutput ?>,"isProductCollectionBlock":true,"featured":false,"woocommerceOnSale":false,"woocommerceStockStatus":["instock","outofstock","onbackorder"],"woocommerceAttributes":[],"woocommerceHandPickedProducts":[],"filterable":false,"relatedBy":{"categories":true,"tags":true}},"tagName":"div","displayLayout":{"type":"flex","columns":3,"shrinkColumns":true},"dimensions":{"widthType":"fill"},"queryContextIncludes":["collection"],"className":"kdar-carousel"} -->
<div class="wp-block-woocommerce-product-collection kdar-carousel"><!-- wp:woocommerce/product-template -->
<!-- wp:woocommerce/product-image {"showSaleBadge":false,"imageSizing":"thumbnail"} -->
<!-- wp:woocommerce/product-sale-badge {"align":"right"} /-->
<!-- /wp:woocommerce/product-image -->

<!-- wp:post-terms {"term":"product_cat","separator":", ","textAlign":"center","className":"kdar-card__kind"} /-->

<!-- wp:post-title {"textAlign":"center","level":3,"isLink":true,"fontSize":"medium","__woocommerceNamespace":"woocommerce/product-collection/product-title"} /-->

<!-- wp:woocommerce/product-price {"textAlign":"center","fontSize":"small"} /-->

<!-- wp:woocommerce/product-button {"textAlign":"center","fontSize":"small"} /-->
<!-- /wp:woocommerce/product-template --></div>
<!-- /wp:woocommerce/product-collection -->

<!-- wp:pattern {"slug":"kdar/carousel-controls"} /--></section>
<!-- /wp:group -->
