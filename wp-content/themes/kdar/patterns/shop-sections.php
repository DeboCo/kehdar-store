<?php
/**
 * Title: K.DAR shop sections
 * Slug: kdar/shop-sections
 * Inserter: no
 *
 * The shop page: a sticky category tab bar, then one section per category (heading, product grid and a
 * "View all" link). A category with no products leaves out both its tab and its section. Category ids
 * come from the database (the seed and live stores number them differently).
 *
 * @package kdar
 */

$kdar_sections = array();
foreach ( array( 'perfumes', 'cosmetics', 'gifts' ) as $kdar_slug ) {
	$kdar_term = get_term_by( 'slug', $kdar_slug, 'product_cat' );
	// Ask for a product, not the term's stored count: WooCommerce refreshes that count later.
	if ( $kdar_term && ! is_wp_error( $kdar_term ) && wc_get_products(
		array(
			'status'     => 'publish',
			'visibility' => 'catalog',
			'category'   => array( $kdar_slug ),
			'limit'      => 1,
			'return'     => 'ids',
		)
	) ) {
		$kdar_sections[] = $kdar_term;
	}
}

if ( ! $kdar_sections ) {
	// No category to section by: fall back to the plain listing.
	?>
<!-- wp:pattern {"slug":"kdar/shop-listing"} /-->
	<?php
	return;
}

$kdar_query_id = 10;
$kdar_tabs     = '';
foreach ( $kdar_sections as $kdar_term ) {
	$kdar_tabs .= '<!-- wp:navigation-link ' . wp_json_encode(
		array(
			'label' => $kdar_term->name,
			'type'  => 'custom',
			'url'   => '#cat-' . $kdar_term->slug,
			'kind'  => 'custom',
		),
		JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
	) . ' /-->' . "\n";
}
?>
<!-- wp:group {"className":"kdar-tabs","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-tabs"><!-- wp:navigation {"ariaLabel":"Product categories","overlayMenu":"never","showSubmenuIcon":false,"layout":{"type":"flex","orientation":"horizontal"},"className":"kdar-tabs__nav"} -->
<?php echo $kdar_tabs; // phpcs:ignore WordPress.Security.EscapeOutput ?>
<!-- /wp:navigation --></div>
<!-- /wp:group -->

<?php
foreach ( $kdar_sections as $kdar_term ) :
	++$kdar_query_id;
	$kdar_query               = kdar_home_shop_query();
	$kdar_query['perPage']    = 8;
	$kdar_query['taxQuery']   = array( 'product_cat' => array( (int) $kdar_term->term_id ) );
	$kdar_query['filterable'] = false;
	$kdar_link                = get_term_link( $kdar_term );
	?>
<!-- wp:group {"tagName":"section","className":"kdar-section kdar-shop kdar-cat-section"} -->
<section class="wp-block-group kdar-section kdar-shop kdar-cat-section"><!-- wp:heading {"anchor":"cat-<?php echo esc_attr( $kdar_term->slug ); ?>","textColor":"ink","className":"kdar-section__title kdar-cat-section__title"} -->
<h2 class="wp-block-heading kdar-section__title kdar-cat-section__title has-ink-color has-text-color" id="cat-<?php echo esc_attr( $kdar_term->slug ); ?>"><?php echo esc_html( $kdar_term->name ); ?></h2>
<!-- /wp:heading -->

<!-- wp:woocommerce/product-collection {"queryId":<?php echo (int) $kdar_query_id; ?>,"query":<?php echo wp_json_encode( $kdar_query ); // phpcs:ignore WordPress.Security.EscapeOutput ?>,"tagName":"div","displayLayout":{"type":"flex","columns":4,"shrinkColumns":true},"dimensions":{"widthType":"fill"},"queryContextIncludes":["collection"],"className":"kdar-shop-grid"} -->
<div class="wp-block-woocommerce-product-collection kdar-shop-grid"><!-- wp:woocommerce/product-template -->
<!-- wp:woocommerce/product-image {"showSaleBadge":false,"imageSizing":"thumbnail"} -->
<!-- wp:woocommerce/product-sale-badge {"align":"right"} /-->
<!-- /wp:woocommerce/product-image -->

<!-- wp:post-terms {"term":"product_cat","separator":", ","textAlign":"center","className":"kdar-card__kind"} /-->

<!-- wp:post-title {"textAlign":"center","level":3,"isLink":true,"fontSize":"medium","__woocommerceNamespace":"woocommerce/product-collection/product-title"} /-->

<!-- wp:woocommerce/product-price {"textAlign":"center","fontSize":"small"} /-->

<!-- wp:woocommerce/product-button {"textAlign":"center","fontSize":"small"} /-->
<!-- /wp:woocommerce/product-template --></div>
<!-- /wp:woocommerce/product-collection -->

<!-- wp:paragraph {"className":"kdar-cat-section__more"} -->
<p class="kdar-cat-section__more"><a href="<?php echo esc_url( $kdar_link ); ?>"><?php
	/* translators: %s: product category name */
	echo esc_html( sprintf( _x( 'View all %s', 'shop section link', 'kdar' ), $kdar_term->name ) );
?></a></p>
<!-- /wp:paragraph --></section>
<!-- /wp:group -->

<?php endforeach; ?>
