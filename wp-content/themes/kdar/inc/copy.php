<?php
/**
 * Customer-facing copy: the owner's copy document (KEHDAR e-commerce website copy, v1.0), English and Arabic.
 *
 * The English site shows only English and the Arabic site only Arabic (one language per site, never mixed in a
 * customer view), so patterns and filters pick the text by locale with kdar_t(). There is no translation plugin
 * yet. Brand names (KEHDAR, K.SCENT, K.INTELLIGENCE) stay in Latin letters on both sites, as in the document.
 *
 * @package kdar
 */

/** True on the Arabic site (any Arabic locale). */
if ( ! function_exists( 'kdar_is_ar' ) ) {
	function kdar_is_ar() {
		return 0 === strpos( determine_locale(), 'ar' );
	}
}

/**
 * The text for the current site language.
 *
 * @param string $en English text.
 * @param string $ar Arabic text.
 */
function kdar_t( $en, $ar ) {
	return kdar_is_ar() ? $ar : $en;
}

/** kdar_t(), escaped for HTML text. */
function kdar_e( $en, $ar ) {
	return esc_html( kdar_t( $en, $ar ) );
}

/** kdar_t(), escaped for an HTML attribute. */
function kdar_attr( $en, $ar ) {
	return esc_attr( kdar_t( $en, $ar ) );
}

/**
 * Labels of the shop filters, by attribute slug. The attribute's own name is the fallback for any other attribute.
 *
 * @return array<string, array{0:string,1:string}>
 */
function kdar_filter_labels() {
	return array(
		'fragrance-family' => array( 'Fragrance Family', 'العائلة العطرية' ),
		'occasion'         => array( 'Occasion', 'المناسبة' ),
		'size'             => array( 'Size', 'الحجم' ),
	);
}

/**
 * Store strings the document words differently. Scoped: the exact WooCommerce string, front end only
 * (never the admin screens), and only the strings listed here.
 */
add_filter(
	'gettext',
	function ( $translated, $text, $domain ) {
		if ( 'woocommerce' !== $domain || is_admin() ) {
			return $translated;
		}
		static $map = null;
		if ( null === $map ) {
			$map = array(
				'Add to cart'  => array( 'Add to Bag', 'أضف إلى الحقيبة' ),
				'Add to cart: “%s”' => array( 'Add to Bag: “%s”', 'أضف إلى الحقيبة: “%s”' ),
				// WooCommerce's PHP templates write the quotes as entities; this is the label the product buttons carry.
				'Add to cart: &ldquo;%s&rdquo;' => array( 'Add to Bag: &ldquo;%s&rdquo;', 'أضف إلى الحقيبة: &ldquo;%s&rdquo;' ),
				'Subtotal'     => array( 'Subtotal', 'المجموع الفرعي' ),
				'Total'        => array( 'Order Total', 'إجمالي الطلب' ),
				'Estimated total' => array( 'Order Total', 'إجمالي الطلب' ),
				'Shipping'     => array( 'Delivery Fee', 'رسوم التوصيل' ),
				'View cart'    => array( 'View Bag', 'عرض الحقيبة' ),
				'Related products' => array( 'You May Also Like', 'قد يعجبك أيضًا' ),
				'In stock'     => array( 'In Stock', 'متوفر' ),
				'Out of stock' => array( 'Out of Stock', 'غير متوفر' ),
				'Your cart is currently empty!' => array( 'Your bag is waiting for something you love.', 'حقيبتك في انتظار ما تحب.' ),
				'Your cart is empty' => array( 'Your bag is waiting for something you love.', 'حقيبتك في انتظار ما تحب.' ),
				'Return to shop' => array( 'Explore Our Collections', 'استكشف مجموعاتنا' ),
			);
		}
		return isset( $map[ $text ] ) ? kdar_t( $map[ $text ][0], $map[ $text ][1] ) : $translated;
	},
	10,
	3
);

// Stock wording on the product page: "In Stock" / "Out of Stock".
add_filter(
	'woocommerce_get_availability_text',
	function ( $text, $product ) {
		if ( ! $product->is_in_stock() ) {
			return kdar_t( 'Out of Stock', 'غير متوفر' );
		}
		return $product->is_on_backorder() ? $text : kdar_t( 'In Stock', 'متوفر' );
	},
	10,
	2
);

/**
 * Sort options: New Arrivals, Price low to high, Price high to low. New Arrivals is also the order a visitor
 * gets without choosing, so the select shows what the list really is.
 */
add_filter(
	'woocommerce_catalog_orderby',
	function () {
		return array(
			'date'       => kdar_t( 'New Arrivals', 'وصل حديثًا' ),
			'price'      => kdar_t( 'Price: Low to High', 'السعر: من الأقل إلى الأعلى' ),
			'price-desc' => kdar_t( 'Price: High to Low', 'السعر: من الأعلى إلى الأقل' ),
		);
	}
);
add_filter(
	'woocommerce_default_catalog_orderby',
	function () {
		return 'date';
	}
);

/** The cart page heading reads "Your Bag". */
add_filter(
	'the_title',
	function ( $title, $post_id ) {
		if ( ! is_admin() && function_exists( 'wc_get_page_id' ) && (int) $post_id === (int) wc_get_page_id( 'cart' ) && in_the_loop() ) {
			return kdar_t( 'Your Bag', 'حقيبة التسوق' );
		}
		return $title;
	},
	10,
	2
);

/** Order confirmation (WooCommerce's order-confirmation-status block reads this filter). */
add_filter(
	'woocommerce_thankyou_order_received_text',
	function () {
		return kdar_t(
			'Thank you for your order. We have received it and will share updates through your contact details.',
			'شكرًا لطلبك. استلمنا طلبك وسنرسل إليك التحديثات عبر بيانات التواصل التي أدخلتها.'
		);
	}
);

/**
 * Words the cart, checkout and mini-cart blocks draw in the browser (so PHP's gettext cannot reach them).
 * They read their text through @wordpress/i18n, so the theme hands that library the document's wording for
 * exactly these strings in the "woocommerce" domain.
 */
function kdar_browser_words() {
	$map = array(
			'Subtotal'                          => array( 'Subtotal', 'المجموع الفرعي' ),
			'Shipping'                          => array( 'Delivery Fee', 'رسوم التوصيل' ),
			'Total'                             => array( 'Order Total', 'إجمالي الطلب' ),
			'Estimated total'                   => array( 'Order Total', 'إجمالي الطلب' ),
			'Proceed to Checkout'               => array( 'Proceed to Checkout', 'إتمام الشراء' ),
			'Your cart is currently empty!'     => array( 'Your bag is waiting for something you love.', 'حقيبتك في انتظار ما تحب.' ),
			'Your cart is empty'                => array( 'Your bag is waiting for something you love.', 'حقيبتك في انتظار ما تحب.' ),
			'Return to shop'                    => array( 'Explore Our Collections', 'استكشف مجموعاتنا' ),
			'Add to cart: “%s”'            => array( 'Add to Bag: “%s”', 'أضف إلى الحقيبة: “%s”' ),
			'Your cart'                         => array( 'Your Bag', 'حقيبة التسوق' ),
			'Cart totals'                       => array( 'Summary', 'الملخص' ),
		);
	$data = array();
	foreach ( $map as $source => $pair ) {
		$data[ $source ] = array( kdar_t( $pair[0], $pair[1] ) );
	}
	return $data;
}
add_action(
	'wp_enqueue_scripts',
	function () {
		$data = array( '' => array( 'domain' => 'woocommerce' ) ) + kdar_browser_words();
		wp_add_inline_script( 'wp-i18n', 'wp.i18n.setLocaleData(' . wp_json_encode( $data, JSON_UNESCAPED_UNICODE ) . ',"woocommerce");', 'after' );
	},
	20
);
// The language pack's own browser translations are loaded after the line above and would win: put the document's words into them too.
add_filter(
	'load_script_translations',
	function ( $translations, $file, $handle, $domain ) {
		if ( 'woocommerce' !== $domain || is_admin() || ! $translations ) {
			return $translations;
		}
		$json = json_decode( $translations, true );
		if ( ! is_array( $json ) || ! isset( $json['locale_data'] ) ) {
			return $translations;
		}
		// WordPress reads locale_data[domain] when it exists, else locale_data.messages (language packs use "messages").
		// Writing to a "woocommerce" key that the pack lacks made a bucket with no "" header, which broke the page's script.
		$bucket = isset( $json['locale_data'][ $domain ] ) ? $domain : 'messages';
		if ( ! isset( $json['locale_data'][ $bucket ] ) ) {
			return $translations;
		}
		foreach ( kdar_browser_words() as $source => $words ) {
			$json['locale_data'][ $bucket ][ $source ] = $words;
		}
		return wp_json_encode( $json, JSON_UNESCAPED_UNICODE );
	},
	10,
	4
);

/** Home page: the title and meta description from the document. The site stays noindex while the store is closed. */
add_filter(
	'pre_get_document_title',
	function ( $title ) {
		return is_front_page() ? kdar_t( 'KEHDAR | Fragrance, Beauty & Personalization', 'KEHDAR | العطور والجمال والعناية المخصصة' ) : $title;
	}
);
add_action(
	'wp_head',
	function () {
		if ( is_front_page() ) {
			$text = kdar_t(
				'Shop signature fragrances and beauty essentials at KEHDAR. Discover personalized care and find a fragrance that suits your taste.',
				'تسوّق عطور ومنتجات العناية من KEHDAR، واكتشف تجربة العناية المخصصة والعطر الذي يناسب ذوقك.'
			);
			echo '<meta name="description" content="' . esc_attr( $text ) . '" />' . "\n";
		}
	},
	1
);

/**
 * The offer strip shows only when staff have written a real offer in it (Appearance > Editor > Patterns > the
 * header). With no text it renders nothing, so no band is left empty.
 */
add_filter(
	'render_block_core/group',
	function ( $content, $block ) {
		if ( false === strpos( $block['attrs']['className'] ?? '', 'kdar-promo' ) ) {
			return $content;
		}
		return '' === trim( wp_strip_all_tags( $content ) ) ? '' : $content;
	},
	10,
	2
);

/** The header search box: the document's wording for the placeholder and the name a screen reader hears. */
add_filter(
	'render_block_data',
	function ( $parsed_block ) {
		if ( 'core/search' === ( $parsed_block['blockName'] ?? '' ) && false !== strpos( $parsed_block['attrs']['className'] ?? '', 'kdar-search' ) ) {
			$parsed_block['attrs']['label']       = kdar_t( 'Search products', 'ابحث عن منتج' );
			$parsed_block['attrs']['placeholder'] = kdar_t( 'Search products', 'ابحث عن منتج' );
			$parsed_block['attrs']['buttonText']  = kdar_t( 'Search', 'بحث' );
		}
		return $parsed_block;
	}
);

/**
 * The empty cart page: WooCommerce saves the empty state's words in the cart page itself (at install), so they
 * are swapped as the block is shown: the heading reads the document's empty-bag line and the button
 * "Explore Our Collections". Nothing else in the block is touched.
 */
add_filter(
	'render_block_woocommerce/empty-cart-block',
	function ( $content ) {
		$content = preg_replace_callback(
			'#(<h[1-4]\b[^>]*>)(.*?)(</h[1-4]>)#s',
			static function ( $m ) {
				return $m[1] . kdar_e( 'Your bag is waiting for something you love.', 'حقيبتك في انتظار ما تحب.' ) . $m[3];
			},
			$content,
			1
		);
		return preg_replace_callback(
			'#(<a\b[^>]*wp-block-button__link[^>]*>)(.*?)(</a>)#s',
			static function ( $m ) {
				return $m[1] . kdar_e( 'Explore Our Collections', 'استكشف مجموعاتنا' ) . $m[3];
			},
			$content,
			1
		);
	}
);

// The breadcrumb's first crumb and the search results line, in the site's language.
add_filter(
	'woocommerce_breadcrumb_defaults',
	function ( $defaults ) {
		$defaults['home'] = kdar_t( 'Home', 'الرئيسية' );
		return $defaults;
	}
);
add_filter(
	'render_block_core/paragraph',
	function ( $content ) {
		return false !== strpos( $content, 'Products that match your search.' ) ? str_replace( 'Products that match your search.', kdar_e( 'Products that match your search.', 'منتجات تطابق بحثك.' ), $content ) : $content;
	}
);
