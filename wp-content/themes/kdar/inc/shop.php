<?php
/**
 * Shop pieces: the filter bar markup and the product card details.
 *
 * @package kdar
 */

/**
 * One dropdown filter: a core Details block (native open/close, keyboard and screen reader support)
 * around a WooCommerce filter block.
 *
 * @param string $label Summary text.
 * @param string $inner Filter block markup.
 */
function kdar_filter_dropdown( $label, $inner ) {
	return '<!-- wp:details {"className":"kdar-filter"} -->' . "\n"
		. '<details class="wp-block-details kdar-filter"><summary>' . esc_html( $label ) . '</summary>' . "\n"
		. $inner . "\n"
		. '</details>' . "\n"
		. '<!-- /wp:details -->';
}

/** Checkbox list inside a WooCommerce filter block (the list display style). */
function kdar_filter_list_markup() {
	return '<!-- wp:woocommerce/product-filter-checkbox-list {"lock":{"remove":true}} -->' . "\n"
		. '<div class="wp-block-woocommerce-product-filter-checkbox-list wc-block-product-filter-checkbox-list"></div>' . "\n"
		. '<!-- /wp:woocommerce/product-filter-checkbox-list -->';
}

/**
 * The Clear all button, as the block editor saves it: WooCommerce's clear-button block wraps a core Buttons
 * block holding one Button (the front end turns the link into a real button). Only the label is the theme's.
 * The product-filters wrapper in kdar_shop_filters_markup() carries the classes the editor saves for it too
 * (overlay off adds is-filter-drawer-disabled); with anything else the editor reports these blocks as invalid.
 *
 * @param string $label Button text (already escaped).
 */
function kdar_filter_clear_button_markup( $label ) {
	return '<!-- wp:buttons {"layout":{"type":"flex","verticalAlignment":"stretched"}} -->' . "\n"
		. '<div class="wp-block-buttons"><!-- wp:button {"className":"wc-block-product-filter-clear-button is-style-outline","style":{"border":{"width":"1px"},"typography":{"textDecoration":"none"},"outline":"none","fontSize":"medium","spacing":{"padding":{"left":"8px","right":"8px","top":"5px","bottom":"5px"}}}} -->' . "\n"
		. '<div class="wp-block-button wc-block-product-filter-clear-button is-style-outline"><a class="wp-block-button__link wp-element-button" style="border-width:1px;padding-top:5px;padding-right:8px;padding-bottom:5px;padding-left:8px;text-decoration:none">' . $label . '</a></div>' . "\n"
		. '<!-- /wp:button --></div>' . "\n"
		. '<!-- /wp:buttons -->';
}

/**
 * Block markup for the filter bar: Category, Fragrance Family, Occasion, Size, Price, then Sort (owner copy document).
 *
 * Block names (WooCommerce 11.3.1): woocommerce/product-filters (overlay off: the theme folds the
 * bar into its own panel on phones), product-filter-attribute, product-filter-price (+ price-slider),
 * product-filter-taxonomy (+ checkbox-list), product-filter-active (+ removable-chips, clear-button),
 * woocommerce/product-results-count and woocommerce/catalog-sorting.
 *
 * Attribute ids come from the database (the seed and live stores number them differently); an
 * attribute that does not exist is left out.
 *
 * @param bool $with_sort Whether to end the bar with the sort control (archives only: it reads the main query).
 */
function kdar_shop_filters_markup( $with_sort ) {
	$bar_class = $with_sort ? 'kdar-filters' : 'kdar-filters kdar-filters--home';
	$dropdowns = '';
	$attribute = static function ( $slug ) {
		$id = (int) wc_attribute_taxonomy_id_by_name( $slug );
		if ( ! $id ) {
			return '';
		}
		$obj    = wc_get_attribute( $id );
		$labels = kdar_filter_labels();
		return kdar_filter_dropdown(
			isset( $labels[ $slug ] ) ? kdar_t( $labels[ $slug ][0], $labels[ $slug ][1] ) : ( $obj ? $obj->name : $slug ),
			'<!-- wp:woocommerce/product-filter-attribute {"attributeId":' . $id . '} -->' . "\n"
			. '<div class="wp-block-woocommerce-product-filter-attribute">' . kdar_filter_list_markup() . '</div>' . "\n"
			. '<!-- /wp:woocommerce/product-filter-attribute -->'
		);
	};

	$dropdowns .= kdar_filter_dropdown(
		kdar_t( 'Category', 'الفئة' ),
		'<!-- wp:woocommerce/product-filter-taxonomy {"taxonomy":"product_cat"} -->' . "\n"
		. '<div class="wp-block-woocommerce-product-filter-taxonomy">' . kdar_filter_list_markup() . '</div>' . "\n"
		. '<!-- /wp:woocommerce/product-filter-taxonomy -->'
	);
	$dropdowns .= $attribute( 'fragrance-family' );
	$dropdowns .= $attribute( 'occasion' );
	$dropdowns .= $attribute( 'size' );
	$dropdowns .= kdar_filter_dropdown(
		kdar_t( 'Price', 'السعر' ),
		'<!-- wp:woocommerce/product-filter-price -->' . "\n"
		. '<div class="wp-block-woocommerce-product-filter-price">'
		. '<!-- wp:woocommerce/product-filter-price-slider -->' . "\n"
		. '<div class="wp-block-woocommerce-product-filter-price-slider wc-block-product-filter-price-slider"></div>' . "\n"
		. '<!-- /wp:woocommerce/product-filter-price-slider --></div>' . "\n"
		. '<!-- /wp:woocommerce/product-filter-price -->'
	);

	$sort = $with_sort ? '<!-- wp:woocommerce/catalog-sorting /-->' : '';

	// No wording in the document for these panel controls: English from the theme, Arabic from the document's own words where it has them.
	$title = kdar_e( 'Filters', 'التصفية' );
	$done  = kdar_e( 'Show results', 'عرض النتائج' );
	$open  = kdar_e( 'Filter', 'تصفية' );
	$close = kdar_attr( 'Close filters', 'إغلاق التصفية' );
	$clear = kdar_e( 'Clear all', 'مسح الكل' );

	$count = $with_sort ? '<!-- wp:woocommerce/product-results-count /-->' : '';

	return '<!-- wp:woocommerce/product-filters {"overlayMode":"off","className":"' . $bar_class . '"} -->' . "\n"
		. '<div class="wp-block-woocommerce-product-filters wc-block-product-filters is-filter-drawer-disabled ' . $bar_class . '">'
		. '<!-- wp:html -->' . "\n"
		. '<button type="button" class="kdar-filters__toggle" aria-expanded="false" hidden>' . $open . '</button>' . "\n"
		. '<!-- /wp:html -->' . "\n"
		. '<!-- wp:group {"className":"kdar-filters__panel","layout":{"type":"default"}} -->' . "\n"
		. '<div class="wp-block-group kdar-filters__panel">'
		. '<!-- wp:html -->' . "\n"
		. '<div class="kdar-filters__head"><p class="kdar-filters__title" id="kdar-filters-title">' . $title . '</p><button type="button" class="kdar-filters__close" aria-label="' . $close . '"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' . "\n"
		. '<!-- /wp:html -->' . "\n"
		. $dropdowns . "\n"
		. $sort . "\n"
		. '<!-- wp:html -->' . "\n"
		. '<button type="button" class="kdar-filters__done wp-element-button">' . $done . '</button>' . "\n"
		. '<!-- /wp:html --></div>' . "\n"
		. '<!-- /wp:group -->' . "\n"
		. '<!-- wp:group {"className":"kdar-filters__status","layout":{"type":"default"}} -->' . "\n"
		. '<div class="wp-block-group kdar-filters__status">' . $count . "\n"
		. '<!-- wp:woocommerce/product-filter-active -->' . "\n"
		. '<div class="wp-block-woocommerce-product-filter-active">'
		. '<!-- wp:woocommerce/product-filter-removable-chips -->' . "\n"
		. '<div class="wp-block-woocommerce-product-filter-removable-chips wc-block-product-filter-removable-chips"></div>' . "\n"
		. '<!-- /wp:woocommerce/product-filter-removable-chips -->' . "\n"
		. '<!-- wp:woocommerce/product-filter-clear-button -->' . "\n"
		. kdar_filter_clear_button_markup( $clear ) . "\n"
		. '<!-- /wp:woocommerce/product-filter-clear-button --></div>' . "\n"
		. '<!-- /wp:woocommerce/product-filter-active --></div>' . "\n"
		. '<!-- /wp:group --></div>' . "\n"
		. '<!-- /wp:woocommerce/product-filters -->';
}

/**
 * Product cards: the brand placeholder in place of WooCommerce's grey picture (no tag on the picture: owner,
 * 2026-12-01), and an "Out of Stock" label instead of an add-to-cart or read-more link.
 */
/**
 * Real product photos (owner, 2026-12-07): the main photo is "Full notes" (the bottle among its notes), the first
 * gallery photo is "Bottle and box". Both have white backgrounds, so the picture area is marked kdar-has-photo and
 * drawn as a white tile with the whole photo shown.
 * - On a card, the gallery photo is added on top of the main one; on a device with a mouse it crossfades in, with a
 *   slow zoom, while the card is hovered (shop.css). Phones never load it (display: none with lazy loading).
 * - On the product page, every gallery photo follows the main one (stacked; a swipe row on phones).
 */
function kdar_product_photos( $content, $post_id, $single ) {
	$product = $post_id ? wc_get_product( $post_id ) : null;
	if ( ! $product || ! $product->get_image_id() ) {
		return $content;
	}
	$content = preg_replace( '#class="([^"]*wc-block-components-product-image(?:\s[^"]*)?)"#', 'class="$1 kdar-has-photo"', $content, 1 );
	// WooCommerce writes object-fit:cover inline on the image (its "scale" setting), which would crop the photo.
	$content = str_replace( 'object-fit:cover;', 'object-fit:contain;', $content );
	$gallery = array_filter( array_map( 'absint', $product->get_gallery_image_ids() ) );
	if ( ! $gallery ) {
		return $content;
	}
	if ( $single ) {
		foreach ( $gallery as $id ) {
			$content .= '<div class="kdar-product__more kdar-has-photo">' . wp_get_attachment_image( $id, 'woocommerce_single', false, array( 'loading' => 'lazy', 'decoding' => 'async' ) ) . '</div>';
		}
		return $content;
	}
	$alt = wp_get_attachment_image(
		$gallery[0],
		'woocommerce_thumbnail',
		false,
		array( 'class' => 'kdar-card__alt', 'alt' => '', 'aria-hidden' => 'true', 'loading' => 'lazy', 'decoding' => 'async' )
	);
	return preg_replace_callback(
		'#<img\b[^>]*>#',
		function ( $m ) use ( $alt ) {
			return $m[0] . $alt;
		},
		$content,
		1
	);
}

// With more than one photo the product page's photo column becomes a swipe row on phones: a scrolling region,
// so it is named and reachable from the keyboard.
add_filter(
	'render_block_core/group',
	function ( $content, $block ) {
		if ( false === strpos( $block['attrs']['className'] ?? '', 'kdar-product__media' ) || false === strpos( $content, 'kdar-product__more' ) ) {
			return $content;
		}
		$tags = new WP_HTML_Tag_Processor( $content );
		if ( $tags->next_tag() ) {
			$tags->set_attribute( 'role', 'region' );
			$tags->set_attribute( 'aria-label', kdar_t( 'Product photos', 'صور المنتج' ) );
			$tags->set_attribute( 'tabindex', '0' );
		}
		return $tags->get_updated_html();
	},
	10,
	2
);

add_filter(
	'render_block_woocommerce/product-image',
	function ( $content, $parsed_block, $block ) {
		$post_id = $block->context['postId'] ?? 0;
		if ( false !== strpos( $content, 'woocommerce-placeholder' ) ) {
			$content = preg_replace( '#<img\b[^>]*>#', '<span class="kdar-slot__art" aria-hidden="true"></span>' . ( kdar_staff_view() ? '<span class="kdar-slot__sign" aria-hidden="true">' . esc_html_x( 'Photo goes here', 'media slot sign', 'kdar' ) . '</span>' : '' ), $content, 1 );
			$content = preg_replace( '#class="([^"]*wc-block-components-product-image[^"]*)"#', 'class="$1 kdar-slot"', $content, 1 );
		} else {
			$content = kdar_product_photos( $content, $post_id, ! empty( $parsed_block['attrs']['isDescendentOfSingleProductBlock'] ) );
		}
		// The picture's link is a second tab stop to the same page as the title link, and a link around a
		// placeholder has no name at all. The title link names the product, so the picture link steps aside.
		$processor = new WP_HTML_Tag_Processor( $content );
		if ( $processor->next_tag( 'a' ) ) {
			$processor->set_attribute( 'aria-hidden', 'true' );
			$processor->set_attribute( 'tabindex', '-1' );
			$processor->remove_attribute( 'aria-label' );
			$content = $processor->get_updated_html();
		}
		return $content;
	},
	10,
	3
);

add_filter(
	'render_block_woocommerce/product-button',
	function ( $content, $parsed_block, $block ) {
		$post_id = $block->context['postId'] ?? 0;
		$product = $post_id ? wc_get_product( $post_id ) : null;
		if ( ! $product || $product->is_in_stock() ) {
			return $content;
		}
		return '<div class="wp-block-button wc-block-components-product-button kdar-soldout"><button type="button" class="wp-block-button__link wp-element-button" disabled aria-disabled="true">' . kdar_e( 'Out of Stock', 'غير متوفر' ) . '</button></div>';
	},
	10,
	3
);

// Search results always list the products found, with the filters, even when only one matches.
add_filter( 'woocommerce_redirect_single_search_result', '__return_false' );

/** Query id of the home page's shop collection (collection and filter bar must agree). */
function kdar_home_shop_query_id() {
	return 2;
}

/** The home page's shop collection query (one place: the collection and its filter bar must agree). */
function kdar_home_shop_query() {
	return array(
		'perPage'                      => 12,
		'pages'                        => 0,
		'offset'                       => 0,
		'postType'                     => 'product',
		'order'                        => 'desc',
		'orderBy'                      => 'date',
		'search'                       => '',
		'exclude'                      => array(),
		'inherit'                      => false,
		'taxQuery'                     => new stdClass(),
		'isProductCollectionBlock'     => true,
		'featured'                     => false,
		'woocommerceOnSale'            => false,
		'woocommerceStockStatus'       => array( 'instock', 'outofstock', 'onbackorder' ),
		'woocommerceAttributes'        => array(),
		'woocommerceHandPickedProducts' => array(),
		'filterable'                   => true,
		'relatedBy'                    => array(
			'categories' => true,
			'tags'       => true,
		),
	);
}

/**
 * Filters read the query of the collection they filter. On archives that is the main query. On the home
 * page the collection is a sibling, not an ancestor, so hand the filter bar the collection's query.
 */
add_filter(
	'render_block_context',
	function ( $context, $parsed_block ) {
		if ( 'woocommerce/product-filters' !== ( $parsed_block['blockName'] ?? '' ) ) {
			return $context;
		}
		// Match the class as a whole word, so a longer class name never triggers it by accident.
		$classes = preg_split( '/\s+/', (string) ( $parsed_block['attrs']['className'] ?? '' ), -1, PREG_SPLIT_NO_EMPTY );
		if ( in_array( 'kdar-filters--home', $classes, true ) ) {
			// taxQuery is an object ({}) in the collection's own JSON; the context wants plain arrays.
			$context['query']   = json_decode( wp_json_encode( kdar_home_shop_query() ), true );
			$context['queryId'] = kdar_home_shop_query_id();
		}
		return $context;
	},
	10,
	2
);

// Arabic shows the Egyptian pound as its Arabic abbreviation; English keeps "EGP".
add_filter(
	'woocommerce_currency_symbol',
	function ( $symbol, $currency ) {
		return ( 'EGP' === $currency && 0 === strpos( determine_locale(), 'ar' ) ) ? 'ج.م' : $symbol;
	},
	10,
	2
);

/**
 * An empty collection (no products yet, no filter chosen) says so, instead of the filters' "No products match these
 * filters", which blamed filters nobody had set. It points to what can be explored now.
 */
add_filter(
	'render_block_woocommerce/product-collection-no-results',
	function ( $content ) {
		if ( ! is_product_category() ) {
			return $content;
		}
		foreach ( array_keys( $_GET ) as $key ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			if ( ! in_array( $key, array( 'paged', 'orderby', 'product-page' ), true ) ) {
				return $content; // A filter, sort or search is set: the filters' own message is right.
			}
		}
		$html  = '<div class="wp-block-group kdar-shop__empty kdar-shop__empty--soon">';
		$html .= '<h2 class="wp-block-heading has-text-align-center">' . kdar_e( 'This collection is coming soon', 'هذه المجموعة قادمة قريبًا' ) . '</h2>';
		$html .= '<p class="has-text-align-center">' . kdar_e( 'In the meantime, explore our fragrances or let us help you find your scent.', 'حتى ذلك الحين، اكتشف عطورنا أو دعنا نساعدك في اختيار عطرك.' ) . '</p>';
		$html .= '<p class="has-text-align-center kdar-shop__empty-links"><a href="' . esc_url( home_url( '/product-category/perfumes/' ) ) . '">' . kdar_e( 'Explore Fragrances', 'اكتشف العطور' ) . '</a>';
		$html .= '<a href="' . esc_url( home_url( '/find-your-scent/' ) ) . '">' . kdar_e( 'Find Your Scent', 'اكتشف عطرك' ) . '</a></p>';
		return $html . '</div>';
	}
);
