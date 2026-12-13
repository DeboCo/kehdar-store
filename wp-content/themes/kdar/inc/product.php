<?php
/**
 * Product page, mini-cart, cart and checkout details.
 *
 * @package kdar
 */

/**
 * The values of the product's detail attributes, keyed top / heart / base / size / concentration / ingredients / how /
 * precautions. Each reads a product attribute of the same name (Products > Edit > Attributes > Add custom attribute,
 * English or Arabic name), so staff fill them in without any code: for example an attribute "Top Notes" with the value
 * "Bergamot | Pink pepper". Several values (separated by "|") come back as a list.
 *
 * @param WC_Product $product The product.
 * @return array<string, string[]>
 */
function kdar_product_attr_values( $product ) {
	$aliases = array(
		'top'           => array( 'top notes', 'النوتات الافتتاحية' ),
		'heart'         => array( 'heart notes', 'نوتات القلب' ),
		'base'          => array( 'base notes', 'النوتات الأساسية' ),
		'size'          => array( 'size', 'الحجم' ),
		'concentration' => array( 'concentration', 'التركيز' ),
		'ingredients'   => array( 'ingredients', 'المكونات' ),
		'how'           => array( 'how to use', 'طريقة الاستخدام' ),
		'precautions'   => array( 'precautions', 'الاحتياطات' ),
	);
	$values  = array();
	foreach ( $product->get_attributes() as $attribute ) {
		if ( ! $attribute instanceof WC_Product_Attribute ) {
			continue;
		}
		$name = $attribute->get_name();
		$slug = $attribute->is_taxonomy() ? str_replace( 'pa_', '', $name ) : '';
		$text = trim( mb_strtolower( wp_strip_all_tags( wc_attribute_label( $name, $product ) ) ) );
		foreach ( $aliases as $key => $names ) {
			if ( in_array( $text, $names, true ) || ( $slug && $slug === $key ) ) {
				// The Size selector already shows the sizes of a product that is sold in several.
				if ( 'size' === $key && $attribute->get_variation() ) {
					continue;
				}
				$options = $attribute->is_taxonomy() ? wc_get_product_terms( $product->get_id(), $name, array( 'fields' => 'names' ) ) : $attribute->get_options();
				$options = array_values( array_filter( array_map( 'trim', array_map( 'strval', (array) $options ) ), 'strlen' ) );
				if ( $options ) {
					$values[ $key ] = $options;
				}
			}
		}
	}
	return $values;
}

/**
 * The product's own words, in the visitor's language: a one-line tagline, the overview and how to wear it.
 * English: the short description, the description and the "How to Use" attribute. Arabic: the metas _kdar_tagline_ar,
 * _kdar_overview_ar (paragraphs separated by a blank line) and _kdar_how_ar, each falling back to the English source
 * when empty (dev/import-kscent-descriptions.php writes all of them).
 *
 * @param WC_Product $product The product.
 * @return array{tagline:string, overview:string, how:string} Tagline and how as plain text; overview as HTML.
 */
function kdar_product_copy( $product ) {
	$id   = $product->get_id();
	$ar   = kdar_is_ar();
	$meta = static function ( $key ) use ( $id, $ar ) {
		return $ar ? trim( (string) get_post_meta( $id, $key, true ) ) : '';
	};

	$tagline = $meta( '_kdar_tagline_ar' );
	if ( '' === $tagline ) {
		// Plain text: tags dropped and entities decoded (the caller escapes it once).
		$tagline = trim( html_entity_decode( wp_strip_all_tags( (string) get_post_field( 'post_excerpt', $id ) ), ENT_QUOTES, 'UTF-8' ) );
	}

	$overview = $meta( '_kdar_overview_ar' );
	if ( '' !== $overview ) {
		$paras    = array_filter( array_map( 'trim', preg_split( '/\R\s*\R/u', $overview ) ), 'strlen' );
		$overview = '<p>' . implode( '</p><p>', array_map( 'esc_html', $paras ) ) . '</p>';
	} else {
		$content  = (string) get_post_field( 'post_content', $id );
		$overview = '' === trim( wp_strip_all_tags( $content ) ) ? '' : apply_filters( 'the_content', $content );
	}

	$how = $meta( '_kdar_how_ar' );
	if ( '' === $how ) {
		$values = kdar_product_attr_values( $product );
		$how    = isset( $values['how'] ) ? implode( ' ', $values['how'] ) : '';
	}
	return array( 'tagline' => $tagline, 'overview' => $overview, 'how' => $how );
}

/**
 * Under the product name: the fragrance family (plain text) and the tagline. Each line only when it has text.
 *
 * @param WC_Product $product The product.
 */
function kdar_product_lede( $product ) {
	$html   = '';
	$terms  = taxonomy_exists( 'pa_fragrance-family' ) ? wc_get_product_terms( $product->get_id(), 'pa_fragrance-family', array( 'fields' => 'all' ) ) : array();
	$family = array();
	foreach ( is_wp_error( $terms ) ? array() : $terms as $term ) {
		// On the Arabic site: the Arabic name dev/import-kscent-products.php keeps as term meta, else the stored name.
		$ar       = kdar_is_ar() ? trim( (string) get_term_meta( $term->term_id, 'kdar_name_ar', true ) ) : '';
		$family[] = '' !== $ar ? $ar : $term->name;
	}
	if ( $family ) {
		$html .= '<p class="kdar-product__family">' . esc_html( implode( kdar_is_ar() ? '، ' : ', ', $family ) ) . '</p>';
	}
	$tagline = kdar_product_copy( $product )['tagline'];
	if ( '' !== $tagline ) {
		$html .= '<p class="kdar-product__tagline">' . esc_html( $tagline ) . '</p>';
	}
	return $html;
}

/**
 * The product's detail sections, in this order: Product Overview (the overview, then "How to wear:"), Fragrance Notes
 * (Top, Heart and Base Notes), Size, Concentration, Ingredients, Precautions. A section exists only when the product
 * has data for it (the document: never show empty fields). How to Use has no section of its own: it closes the overview.
 *
 * @param WC_Product $product The product.
 * @return array<int, array{0:string,1:string}> Pairs of section title and HTML.
 */
function kdar_product_sections( $product ) {
	$values = kdar_product_attr_values( $product );
	$list   = static function ( $key ) use ( $values ) {
		return isset( $values[ $key ] ) ? esc_html( implode( ', ', $values[ $key ] ) ) : '';
	};
	$paras  = static function ( $key ) use ( $values ) {
		return isset( $values[ $key ] ) ? '<p>' . implode( '</p><p>', array_map( 'esc_html', $values[ $key ] ) ) . '</p>' : '';
	};

	$sections = array();
	$copy     = kdar_product_copy( $product );
	if ( '' !== $copy['overview'] || '' !== $copy['how'] ) {
		$body = '' === $copy['overview'] ? '' : '<div class="kdar-product__desc">' . $copy['overview'] . '</div>';
		if ( '' !== $copy['how'] ) {
			$body .= '<p class="kdar-product__how"><strong>' . esc_html( kdar_t( 'How to wear:', 'طريقة الاستخدام:' ) ) . '</strong> ' . esc_html( $copy['how'] ) . '</p>';
		}
		$sections[] = array( kdar_t( 'Product Overview', 'نظرة عامة' ), $body );
	}
	$notes = array(
		'top'   => kdar_t( 'Top Notes', 'النوتات الافتتاحية' ),
		'heart' => kdar_t( 'Heart Notes', 'نوتات القلب' ),
		'base'  => kdar_t( 'Base Notes', 'النوتات الأساسية' ),
	);
	$rows  = '';
	foreach ( $notes as $key => $label ) {
		if ( $list( $key ) ) {
			$rows .= '<dt>' . esc_html( $label ) . '</dt><dd>' . $list( $key ) . '</dd>';
		}
	}
	if ( $rows ) {
		$sections[] = array( kdar_t( 'Fragrance Notes', 'النوتات العطرية' ), '<dl class="kdar-product__notes">' . $rows . '</dl>' );
	}
	foreach ( array(
		'size'          => array( kdar_t( 'Size', 'الحجم' ), $list( 'size' ) ),
		'concentration' => array( kdar_t( 'Concentration', 'التركيز' ), $list( 'concentration' ) ),
		'ingredients'   => array( kdar_t( 'Ingredients', 'المكونات' ), $paras( 'ingredients' ) ),
		'precautions'   => array( kdar_t( 'Precautions', 'الاحتياطات' ), $paras( 'precautions' ) ),
	) as $key => $pair ) {
		if ( '' !== $pair[1] ) {
			$sections[] = array( $pair[0], 'size' === $key || 'concentration' === $key ? '<p>' . $pair[1] . '</p>' : $pair[1] );
		}
	}
	return $sections;
}

/**
 * The line under the product name (family and tagline) is built here: the saved block is an empty group.
 */
add_filter(
	'render_block_core/group',
	function ( $content, $parsed_block, $block ) {
		$classes = preg_split( '/\s+/', (string) ( $parsed_block['attrs']['className'] ?? '' ), -1, PREG_SPLIT_NO_EMPTY );
		if ( ! in_array( 'kdar-product__lede', $classes, true ) ) {
			return $content;
		}
		$post_id = $block->context['postId'] ?? get_the_ID();
		$product = $post_id ? wc_get_product( $post_id ) : null;
		$html    = $product ? kdar_product_lede( $product ) : '';
		return '' === $html ? '' : '<div class="wp-block-group kdar-product__lede">' . $html . '</div>';
	},
	10,
	3
);

/**
 * The accordion on the product page is built here from the product's data (see kdar_product_sections()): the saved
 * block is an empty group, so a product without data shows no panels at all. Read-only: it only builds rendered HTML.
 */
add_filter(
	'render_block_core/group',
	function ( $content, $parsed_block, $block ) {
		$classes = preg_split( '/\s+/', (string) ( $parsed_block['attrs']['className'] ?? '' ), -1, PREG_SPLIT_NO_EMPTY );
		if ( ! in_array( 'kdar-product__accordion', $classes, true ) ) {
			return $content;
		}
		$post_id = $block->context['postId'] ?? get_the_ID();
		$product = $post_id ? wc_get_product( $post_id ) : null;
		if ( ! $product ) {
			return '';
		}
		$html = '';
		foreach ( kdar_product_sections( $product ) as $i => $section ) {
			$html .= '<details class="wp-block-details kdar-accordion"' . ( 0 === $i ? ' open' : '' ) . '><summary>' . esc_html( $section[0] ) . '</summary><div class="kdar-accordion__body">' . $section[1] . '</div></details>';
		}
		return '' === $html ? '' : '<div class="wp-block-group kdar-product__accordion">' . $html . '</div>';
	},
	10,
	3
);

/**
 * Mini-cart wording, from the owner's copy document: "Your Bag", "Proceed to Checkout", and in the empty state
 * "Explore Our Collections". Set through the blocks' own label attributes (WooCommerce's defaults read "Your cart",
 * "Return to shop" and "Cart"), so the words stay translatable; a label an editor typed in the Site Editor is left
 * alone. "View Bag" is the theme's own word, from the document's bag wording (the document has no label for it).
 * tests/e2e/buy.spec.ts fails if WooCommerce stops honouring these attributes.
 */
add_filter(
	'render_block_data',
	function ( $parsed_block ) {
		$labels = array(
			'woocommerce/mini-cart-title-label-block'     => array( 'label', kdar_t( 'Your Bag', 'حقيبة التسوق' ) ),
			'woocommerce/mini-cart-shopping-button-block' => array( 'startShoppingButtonLabel', kdar_t( 'Explore Our Collections', 'استكشف مجموعاتنا' ) ),
			'woocommerce/mini-cart-cart-button-block'     => array( 'cartButtonLabel', kdar_t( 'View Bag', 'عرض الحقيبة' ) ),
			'woocommerce/mini-cart-checkout-button-block' => array( 'checkoutButtonLabel', kdar_t( 'Proceed to Checkout', 'إتمام الشراء' ) ),
		);
		$name   = $parsed_block['blockName'] ?? '';
		if ( isset( $labels[ $name ] ) && empty( $parsed_block['attrs'][ $labels[ $name ][0] ] ) ) {
			$parsed_block['attrs'][ $labels[ $name ][0] ] = $labels[ $name ][1];
		}
		return $parsed_block;
	}
);

/**
 * The drawer is a dialog (WooCommerce sets the role, moves focus in and closes it on Escape); it also needs a name.
 * This is the no-JavaScript baseline; assets/js/cart.js sets the same name again if it is ever lost.
 * WooCommerce prints the drawer from wp_footer (not as part of the mini-cart block's own output), so the footer
 * output at its priority is held for a moment and the dialog's tag gets an aria-label.
 * It carries the same name as the drawer's title.
 */
/** Output buffer level opened for the drawer's tag (0 when none). Static, so nothing leaks into globals. */
function kdar_footer_buffer_level( $set = null ) {
	static $level = 0;
	if ( null !== $set ) {
		$level = $set;
	}
	return $level;
}
add_action(
	'wp_footer',
	function () {
		ob_start(
			static function ( $html ) {
				return preg_replace(
					'#(<div\b(?=[^>]*\bclass="[^"]*\bwc-block-mini-cart__drawer\b)[^>]*?)(\s*>)#s',
					'$1 aria-label="' . kdar_attr( 'Your Bag', 'حقيبة التسوق' ) . '"$2',
					$html,
					1
				);
			}
		);
		kdar_footer_buffer_level( ob_get_level() );
	},
	9
);
add_action(
	'wp_footer',
	function () {
		// Only the buffer opened above, and only if nothing left another one open on top of it.
		if ( kdar_footer_buffer_level() && ob_get_level() === kdar_footer_buffer_level() ) {
			ob_end_flush();
		}
		kdar_footer_buffer_level( 0 );
	},
	11
);

/**
 * WooCommerce wraps the size/shade chooser in role="list", but what it holds are radio groups, not list items
 * (axe aria-required-children). The wrapper is a plain container, so the role is dropped.
 */
add_filter(
	'render_block_woocommerce/add-to-cart-with-options-variation-selector',
	function ( $content ) {
		return preg_replace( '#(<div\b[^>]*?)\s+role="list"#', '$1', $content, 1 );
	}
);

/**
 * "You May Also Like": the perfumes whose scent fingerprint is closest to this one (Find Your Scent profiles: freshness,
 * sweetness, warmth, season and the other axes), instead of WooCommerce's same-category list, which in a 146-perfume
 * collection gave every product the same four alphabetical neighbours. Products without a profile keep WooCommerce's list.
 * WooCommerce shuffles and trims what this returns, so it returns exactly the eight best (the row shows eight).
 */
add_filter(
	'woocommerce_related_products',
	function ( $related, $product_id ) {
		if ( ! function_exists( 'kdar_scent_similarity' ) || ! function_exists( 'kdar_scent_profiles' ) ) {
			return $related;
		}
		$product  = wc_get_product( $product_id );
		$sku      = $product ? (string) $product->get_sku() : '';
		$profiles = kdar_scent_profiles();
		if ( '' === $sku || ! isset( $profiles[ $sku ] ) ) {
			return $related;
		}
		$scores = array();
		foreach ( kdar_scent_eligible() as $other => $id ) {
			if ( $other !== $sku && (int) $id !== (int) $product_id ) {
				$scores[ (int) $id ] = kdar_scent_similarity( $profiles[ $sku ], $profiles[ $other ] );
			}
		}
		if ( count( $scores ) < 4 ) {
			return $related;
		}
		arsort( $scores );
		return array_slice( array_keys( $scores ), 0, 8 );
	},
	10,
	2
);

/**
 * WooCommerce's grey picture icon (cart, checkout summary, "New in store" on the empty bag) becomes the brand pattern on
 * the stage colour, like the product cards. The file name keeps "woocommerce-placeholder" so the rules that recognise a
 * placeholder by its address (cart.css, inc/shop.php) still do.
 */
add_filter(
	'woocommerce_placeholder_img_src',
	function () {
		return get_theme_file_uri( 'assets/images/woocommerce-placeholder-kdar.svg' );
	}
);
