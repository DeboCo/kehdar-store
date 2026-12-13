<?php
/**
 * Product categories and the primary menu: the one place that knows their order.
 *
 * The categories, in house order (labels as given by K.DAR). Stored on each category as term meta "order", the
 * field WooCommerce itself uses to sort categories; anything staff add later sorts after these, by creation.
 * The menu is a wp_navigation post created once (see kdar_create_primary_menu() in functions.php); on a site
 * where it already exists, kdar_sync_primary_menu() moves it to the current items and leaves staff's own alone.
 *
 * @package kdar
 */

/** True on the Arabic site. */
function kdar_is_ar() {
	return 0 === strpos( determine_locale(), 'ar' );
}

/** The English text on the English site, the Arabic text on the Arabic site (never both in one view). */
function kdar_by_locale( $en, $ar ) {
	return kdar_is_ar() ? $ar : $en;
}

/**
 * The collections (product categories), in house order: slug => array( English label, Arabic label ).
 * Labels are the owner's copy document (KEHDAR_Ecommerce_Website_Copy_AR_EN_v1.0).
 */
function kdar_category_list() {
	return array(
		'perfumes'            => array( 'Fragrances', 'العطور' ),
		'body-mists'          => array( 'Body Mists', 'معطرات الجسم' ),
		'body-lotions'        => array( 'Body Lotions', 'لوشن الجسم' ),
	);
}

/** The name of the "new" product tag's page and button: New & Notable. */
function kdar_new_label() {
	return kdar_by_locale( 'New & Notable', 'جديد ومميز' );
}

/**
 * The shop's collection links, in house order: All, New & Notable (products tagged "new", when that tag exists), then
 * each collection. Each item is array( label, address, is the page being viewed ). Used by the collection buttons on
 * the shop pages (patterns/collection-row.php) and the Explore panel of the phone menu (functions.php).
 */
function kdar_collection_links() {
	$items = array(
		array( kdar_by_locale( 'All', 'الكل' ), wc_get_page_permalink( 'shop' ), function_exists( 'is_shop' ) && is_shop() ),
	);
	$new = get_term_by( 'slug', 'new', 'product_tag' );
	if ( $new && ! is_wp_error( $new ) ) {
		$url = get_term_link( $new );
		if ( ! is_wp_error( $url ) ) {
			$items[] = array( kdar_new_label(), $url, is_tax( 'product_tag', $new->term_id ) );
		}
	}
	foreach ( kdar_ordered_categories() as $term ) {
		$url = get_term_link( $term );
		if ( ! is_wp_error( $url ) ) {
			$items[] = array( kdar_category_label( $term->slug, $term->name ), $url, is_tax( 'product_cat', $term->term_id ) );
		}
	}
	return $items;
}

/** A collection's label for the current site language; falls back to the given name for any other category. */
function kdar_category_label( $slug, $fallback = '' ) {
	$list = kdar_category_list();
	return isset( $list[ $slug ] ) ? kdar_by_locale( $list[ $slug ][0], $list[ $slug ][1] ) : $fallback;
}

/**
 * The short landing-page description of a collection (owner copy document, "Collections & experiences"), shown in
 * its banner. Empty for a category the document has no description for.
 */
function kdar_category_intro( $slug ) {
	$intro = array(
		'perfumes'            => array( 'Find a fragrance for every mood, moment and occasion.', 'اكتشف عطرًا لكل مزاج ولحظة ومناسبة.' ),
		'body-mists'          => array( 'A light touch of fragrance for your everyday routine.', 'لمسة عطرية خفيفة ترافق تفاصيل يومك.' ),
		'body-lotions'        => array( 'Add a touch of fragrance and care to your daily routine.', 'أضف لمسة من العطر والعناية إلى روتينك اليومي.' ),
		'personalized-beauty' => array(
			'Explore personalized options for shampoo, shower gel, body lotion, lip oil and serum, with guidance from our specialist team. Choose from available formulations and preferences.',
			'اكتشف خيارات تخصيص الشامبو، وشاور جل، ولوشن الجسم، وزيت الشفاه، والسيروم، بمساعدة فريقنا المتخصص، ضمن التركيبات والخيارات المتاحة.',
		),
	);
	return isset( $intro[ $slug ] ) ? kdar_by_locale( $intro[ $slug ][0], $intro[ $slug ][1] ) : '';
}

/**
 * Category names are stored in one language, so on the Arabic site the house collections get their Arabic label
 * wherever a visitor can see them (banner title, cards, filters, tabs). Never in the admin or the editor's REST calls.
 */
add_filter(
	'get_term',
	function ( $term, $taxonomy ) {
		if ( $term instanceof WP_Term && ! is_admin() && ! wp_is_serving_rest_request() ) {
			if ( 'product_cat' === $taxonomy ) {
				// The theme's list is the label in both languages, so a renamed collection (Perfumes -> Fragrances) reads
				// the same everywhere even before its stored name is changed.
				$term->name = kdar_category_label( $term->slug, $term->name );
			} elseif ( 'product_tag' === $taxonomy && 'new' === $term->slug ) {
				$term->name = kdar_new_label();
			}
		}
		return $term;
	},
	10,
	2
);

/**
 * Creates the house categories that are missing and stores their order. Never renames or moves an existing one.
 * Returns the number of categories created. Run by the dev seed and by the one-off live command.
 */
function kdar_ensure_categories() {
	$created = 0;
	$i       = 0;
	foreach ( kdar_category_list() as $slug => $labels ) {
		++$i;
		$label = $labels[0]; // Stored in English; the Arabic site shows the Arabic label (see the get_term filter).
		$term = get_term_by( 'slug', $slug, 'product_cat' );
		if ( ! $term ) {
			$res = wp_insert_term( $label, 'product_cat', array( 'slug' => $slug ) );
			if ( is_wp_error( $res ) ) {
				throw new RuntimeException( sprintf( 'Could not create category "%s": %s', $slug, $res->get_error_message() ) );
			}
			$term_id = (int) $res['term_id'];
			++$created;
		} else {
			$term_id = (int) $term->term_id;
		}
		update_term_meta( $term_id, 'order', $i );
	}
	return $created;
}

/**
 * Top-level product categories (not the default "Uncategorized") in house order: by stored order, then by id.
 * With $only_with_products, categories without a published, catalog-visible product are left out.
 *
 * @param bool $only_with_products Leave out empty categories.
 * @return WP_Term[]
 */
function kdar_ordered_categories( $only_with_products = false ) {
	$terms = get_terms(
		array(
			'taxonomy'   => 'product_cat',
			'parent'     => 0,
			'hide_empty' => false,
			'exclude'    => array( (int) get_option( 'default_product_cat' ) ),
		)
	);
	if ( is_wp_error( $terms ) ) {
		return array();
	}
	$order = array();
	foreach ( $terms as $term ) {
		$stored                  = get_term_meta( $term->term_id, 'order', true );
		$order[ $term->term_id ] = '' === $stored ? PHP_INT_MAX : (int) $stored;
	}
	usort(
		$terms,
		static function ( $a, $b ) use ( $order ) {
			return array( $order[ $a->term_id ], $a->term_id ) <=> array( $order[ $b->term_id ], $b->term_id );
		}
	);
	if ( $only_with_products ) {
		$terms = array_values(
			array_filter(
				$terms,
				static function ( $term ) {
					// Ask for a product, not the term's stored count: WooCommerce refreshes that count later.
					return (bool) wc_get_products(
						array(
							'status'     => 'publish',
							'visibility' => 'catalog',
							'category'   => array( $term->slug ),
							'limit'      => 1,
							'return'     => 'ids',
						)
					);
				}
			)
		);
	}
	return $terms;
}

/** The primary menu, in order: label (for the site language), url, extra attributes. */
function kdar_primary_menu_items() {
	return array(
		array( kdar_by_locale( 'Home', 'الرئيسية' ), '/', array() ),
		array( kdar_by_locale( 'Explore', 'استكشف' ), '/shop/', array() ),
		array( kdar_by_locale( 'Find Your Scent', 'اكتشف عطرك' ), '/find-your-scent/', array() ),
		array( kdar_by_locale( 'Personalized Beauty', 'عناية بتفاصيلك' ), '/personalized-beauty/', array() ),
		array( kdar_by_locale( 'The House of K.DAR', 'دار K.DAR' ), '/the-story-of-k-dar/', array() ),
	);
}

/**
 * Menu items an earlier version of the theme created that are no longer in the menu (address => label it had).
 * "House of K.DAR" points at the story page, which stays: it is relabelled instead (see kdar_sync_primary_menu()).
 */
function kdar_legacy_menu_items() {
	return array(
		'product-tag/new'            => 'New & notable',
		'product-category/perfumes'  => 'Perfumes',
		'product-category/cosmetics' => 'Cosmetics',
		'product-category/gifts'     => 'Gifts',
		'my-account'                 => 'Account',
	);
}

/**
 * A site-relative path ('/shop/') under the site's own address. A site installed under a sub-path (an Arabic site at
 * https://kehdar.com/ar/) then keeps its shoppers inside it; at the root nothing changes. Full addresses, '//' links
 * and paths already under the site's path are returned as they are.
 *
 * @param string $url A link as saved.
 */
function kdar_site_link( $url ) {
	$url = (string) $url;
	if ( '' === $url || '/' !== $url[0] || 0 === strpos( $url, '//' ) ) {
		return $url;
	}
	$base = untrailingslashit( (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH ) );
	if ( '' === $base || $url === $base || 0 === strpos( $url, $base . '/' ) ) {
		return $url;
	}
	return $base . $url;
}

/**
 * A link's path relative to the site ('/ar/shop/' on a site at /ar/ is '/shop'), without its trailing slash, for
 * comparing a link with a known page whatever address the site has.
 *
 * @param string $url A link.
 */
function kdar_site_path( $url ) {
	$path = (string) wp_parse_url( (string) $url, PHP_URL_PATH );
	$base = untrailingslashit( (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH ) );
	if ( '' !== $base && ( $path === $base || 0 === strpos( $path, $base . '/' ) ) ) {
		$path = substr( $path, strlen( $base ) );
	}
	return untrailingslashit( $path );
}

// The menu's links are saved as site-relative paths ('/shop/', see kdar_primary_menu_items()); they are printed
// under the site's address, so the saved menu needs no change when a site lives under a sub-path.
function kdar_nav_link_under_site( $content ) {
	$tags = new WP_HTML_Tag_Processor( $content );
	if ( $tags->next_tag( 'a' ) ) {
		$href = $tags->get_attribute( 'href' );
		if ( is_string( $href ) && kdar_site_link( $href ) !== $href ) {
			$tags->set_attribute( 'href', kdar_site_link( $href ) );
			return $tags->get_updated_html();
		}
	}
	return $content;
}
add_filter( 'render_block_core/navigation-link', 'kdar_nav_link_under_site', 5 );
add_filter( 'render_block_core/navigation-submenu', 'kdar_nav_link_under_site', 5 );

/** One navigation-link block, as serialized block markup. */
function kdar_nav_link_markup( $label, $url, $extra = array() ) {
	return '<!-- wp:navigation-link ' . wp_json_encode(
		array_merge(
			array(
				'label'          => $label,
				'type'           => 'custom',
				'url'            => $url,
				'kind'           => 'custom',
				'isTopLevelLink' => true,
			),
			$extra
		),
		JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
	) . ' /-->';
}

/**
 * Brings the primary menu to the current item list without touching what staff made:
 *  1. removes the items an earlier theme version created (kdar_legacy_menu_items(), matched by address);
 *  2. relabels the story page's item from the theme's old labels ("House of K.DAR", "Our Story") to its new one, only if still unchanged;
 *  3. adds each missing item after the one before it in house order. An item is present when a link with the same
 *     address (or, failing that, the same label) is in the menu.
 * Everything else (links staff added, their order, their labels) stays. Safe to run again. Returns the number of
 * changes made (removed + relabelled + added), or false when there is no "K.DAR primary menu".
 */
function kdar_sync_primary_menu() {
	$posts = get_posts(
		array(
			'post_type'   => 'wp_navigation',
			'post_status' => array( 'publish', 'draft', 'private' ),
			'name'        => 'kdar-primary-menu',
			'numberposts' => 1,
		)
	);
	if ( ! $posts ) {
		return false;
	}
	$post    = $posts[0];
	$blocks  = parse_blocks( $post->post_content );
	$changes = 0;
	$norm    = static function ( $url ) {
		return trim( (string) wp_parse_url( (string) $url, PHP_URL_PATH ), '/' );
	};
	$plain   = static function ( $block ) {
		return trim( wp_strip_all_tags( html_entity_decode( (string) ( $block['attrs']['label'] ?? '' ) ) ) );
	};

	// 1. Remove the theme's own earlier items.
	$legacy = kdar_legacy_menu_items();
	foreach ( $blocks as $i => $b ) {
		if ( 'core/navigation-link' === $b['blockName'] && isset( $legacy[ $norm( $b['attrs']['url'] ?? '' ) ] ) ) {
			unset( $blocks[ $i ] );
			++$changes;
		}
	}
	$blocks = array_values( $blocks );

	// 2. The story page's item was "House of K.DAR", then "Our Story" (owner, 2026-12-08: "The House of K.DAR").
	foreach ( $blocks as $i => $b ) {
		if ( 'core/navigation-link' === $b['blockName'] && 'the-story-of-k-dar' === $norm( $b['attrs']['url'] ?? '' ) && in_array( $plain( $b ), array( 'House of K.DAR', 'Our Story', 'حكايتنا' ), true ) ) {
			$blocks[ $i ]['attrs']['label'] = kdar_by_locale( 'The House of K.DAR', 'دار K.DAR' );
			++$changes;
		}
	}
	// 2b. The products item was "Shop" (owner, 2026-12-08: "Explore"), only if still unchanged.
	foreach ( $blocks as $i => $b ) {
		if ( in_array( $b['blockName'], array( 'core/navigation-link', 'core/navigation-submenu' ), true ) && 'shop' === $norm( $b['attrs']['url'] ?? '' ) && in_array( $plain( $b ), array( 'Shop', 'تسوّق' ), true ) ) {
			$blocks[ $i ]['attrs']['label'] = kdar_by_locale( 'Explore', 'استكشف' );
			++$changes;
		}
	}

	// 3. Add what is missing, in order. The home link ("/") matches only a link to "/" itself.
	$find   = static function ( array $blocks, $label, $url ) use ( $norm, $plain ) {
		foreach ( $blocks as $i => $b ) {
			if ( 'core/navigation-link' !== $b['blockName'] && 'core/navigation-submenu' !== $b['blockName'] ) {
				continue;
			}
			// Exact addresses only: a staff item with no address or "#" never matches, and Home ("/") matches only a link to the site root.
			$theirs     = trim( (string) ( $b['attrs']['url'] ?? '' ) );
			$same_url   = '' !== $theirs && '#' !== $theirs && $norm( $theirs ) === $norm( $url )
				&& ( '' !== $norm( $url ) || untrailingslashit( $theirs ) === untrailingslashit( home_url() ) || '/' === $theirs );
			$same_label = 0 === strcasecmp( $plain( $b ), $label );
			if ( $same_url || $same_label ) {
				return $i;
			}
		}
		return -1;
	};
	$anchor = -1; // index of the item before the one being placed
	foreach ( kdar_primary_menu_items() as $item ) {
		list( $label, $url, $extra ) = $item;
		$at = $find( $blocks, $label, $url );
		if ( $at >= 0 ) {
			$anchor = $at;
			continue;
		}
		$new = parse_blocks( kdar_nav_link_markup( $label, $url, $extra ) );
		array_splice( $blocks, $anchor + 1, 0, array( $new[0] ) );
		++$anchor;
		++$changes;
	}

	// 4. The Shop dropdown of 2026-12-01 is replaced by the collection buttons on the shop pages: a Shop dropdown
	//    becomes a plain Shop link again (same label). Collections live on the pages (patterns/collection-row.php).
	foreach ( $blocks as $i => $b ) {
		if ( 'core/navigation-submenu' === $b['blockName'] && 'shop' === $norm( $b['attrs']['url'] ?? '' ) ) {
			$new          = parse_blocks( kdar_nav_link_markup( (string) ( $b['attrs']['label'] ?? kdar_by_locale( 'Explore', 'استكشف' ) ), '/shop/' ) );
			$blocks[ $i ] = $new[0];
			++$changes;
			break;
		}
	}
	if ( $changes ) {
		$res = wp_update_post(
			array(
				'ID'           => $post->ID,
				'post_content' => wp_slash( serialize_blocks( $blocks ) ),
			),
			true
		);
		if ( is_wp_error( $res ) ) {
			throw new RuntimeException( 'Could not update the primary menu: ' . $res->get_error_message() );
		}
	}
	return $changes;
}

/**
 * Footer pages whose address changed with the owner's copy document: old slug => new slug. The old address
 * redirects (301) to the new one; the live migration renames the page itself.
 */
function kdar_page_renames() {
	return array(
		'help-centre'          => 'faqs',
		'returns-policy'       => 'returns-exchanges',
		'delivery-information' => 'shipping-delivery',
		'store-locator'        => 'visit-us',
		'terms-of-sale'        => 'terms-conditions',
	);
}

/** Old addresses leave no dead link behind: renamed pages and the retired Cosmetics and Gifts categories. */
add_action(
	'template_redirect',
	function () {
		$path = trim( (string) wp_parse_url( (string) ( $_SERVER['REQUEST_URI'] ?? '' ), PHP_URL_PATH ), '/' ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
		$base = trim( (string) wp_parse_url( home_url(), PHP_URL_PATH ), '/' );
		if ( '' !== $base && 0 === strpos( $path . '/', $base . '/' ) ) {
			$path = trim( substr( $path, strlen( $base ) ), '/' );
		}
		$renames = kdar_page_renames();
		if ( isset( $renames[ $path ] ) && ! get_page_by_path( $path ) ) {
			wp_safe_redirect( home_url( '/' . $renames[ $path ] . '/' ), 301 );
			exit;
		}
		if ( in_array( $path, array( 'product-category/cosmetics', 'product-category/gifts' ), true ) && is_404() ) {
			wp_safe_redirect( home_url( '/shop/' ), 301 );
			exit;
		}
		// Personalized Beauty is a service page now, not a collection (owner, 2026-12-01).
		if ( 'product-category/personalized-beauty' === $path && is_404() ) {
			wp_safe_redirect( home_url( '/personalized-beauty/' ), 301 );
			exit;
		}
	}
);

/**
 * Ruling R37: the primary menu no longer has an Account item, and phones hide the header's account icon, so the
 * phone menu overlay gets an Account link of its own. The item carries kdar-nav-account, which header.css hides
 * everywhere except inside the open phone overlay. Staff never need to add it to the menu.
 */
add_filter(
	'render_block_core/navigation',
	function ( $content, $block ) {
		$class = $block['attrs']['className'] ?? '';
		if ( false === strpos( $class, 'kdar-menu-phone' ) || ! function_exists( 'wc_get_page_permalink' ) || false !== strpos( $content, 'kdar-nav-account' ) ) {
			return $content;
		}
		$pos = strrpos( $content, '</ul>' );
		if ( false === $pos ) {
			return $content;
		}
		$item = sprintf(
			'<li class="wp-block-navigation-item kdar-nav-account wp-block-navigation-link"><a class="wp-block-navigation-item__content" href="%s"><span class="wp-block-navigation-item__label">%s</span></a></li>',
			esc_url( wc_get_page_permalink( 'myaccount' ) ),
			esc_html( kdar_by_locale( 'Account', 'حسابي' ) )
		);
		return substr_replace( $content, $item, $pos, 0 );
	},
	10,
	2
);
