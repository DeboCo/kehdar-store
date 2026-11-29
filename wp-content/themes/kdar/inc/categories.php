<?php
/**
 * Product categories and the primary menu: the one place that knows their order.
 *
 * The categories, in house order (labels as given by K.DAR). Stored on each category as term meta "order", the
 * field WooCommerce itself uses to sort categories; anything staff add later sorts after these, by creation.
 * The menu is a wp_navigation post created once (see kdar_create_primary_menu() in functions.php); on a site
 * where it already exists, kdar_sync_primary_menu() adds the items it lacks, in order, and removes nothing.
 *
 * @package kdar
 */

/** Category slug => label, in house order. */
function kdar_category_list() {
	return array(
		'creations'           => 'Creations',
		'inspired-fragrances' => 'Inspired fragrances',
		'body-splash'         => 'Body splash',
		'perfumes'            => 'Perfumes',
		'cosmetics'           => 'Cosmetics',
		'body-luxuries'       => 'Body luxuries',
		'gifts'               => 'Gifts',
		'home'                => 'Home',
	);
}

/**
 * Creates the house categories that are missing and stores their order. Never renames or moves an existing one.
 * Returns the number of categories created. Run by the dev seed and by the one-off live command.
 */
function kdar_ensure_categories() {
	$created = 0;
	$i       = 0;
	foreach ( kdar_category_list() as $slug => $label ) {
		++$i;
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

/** The primary menu, in order: label, url, extra attributes. */
function kdar_primary_menu_items() {
	$items = array( array( 'New & notable', '/product-tag/new/', array() ) );
	foreach ( kdar_category_list() as $slug => $label ) {
		$items[] = array( $label, '/product-category/' . $slug . '/', array() );
	}
	$items[] = array( 'House of K.DAR', '/the-story-of-k-dar/', array() );
	// Shown only in the phone overlay (hidden on desktop by CSS).
	$items[] = array( 'Account', '/my-account/', array( 'className' => 'kdar-nav-account' ) );
	return $items;
}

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
 * Adds the menu items the primary menu lacks, each after the item that precedes it in house order. An item counts
 * as present when a link with the same address (or, failing that, the same label) is in the menu. Nothing is
 * removed, renamed or moved, so staff edits stay. Safe to run again. Returns the number of items added, or
 * false when there is no "K.DAR primary menu" to update.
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
	$post   = $posts[0];
	$blocks = parse_blocks( $post->post_content );
	$norm   = static function ( $url ) {
		return trim( (string) wp_parse_url( (string) $url, PHP_URL_PATH ), '/' );
	};
	$find   = static function ( array $blocks, $label, $url ) use ( $norm ) {
		foreach ( $blocks as $i => $b ) {
			if ( 'core/navigation-link' !== $b['blockName'] ) {
				continue;
			}
			$same_url   = '' !== $norm( $url ) && $norm( $b['attrs']['url'] ?? '' ) === $norm( $url );
			$same_label = 0 === strcasecmp( trim( wp_strip_all_tags( html_entity_decode( (string) ( $b['attrs']['label'] ?? '' ) ) ) ), $label );
			if ( $same_url || $same_label ) {
				return $i;
			}
		}
		return -1;
	};
	$added  = 0;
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
		++$added;
	}
	if ( $added ) {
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
	return $added;
}
