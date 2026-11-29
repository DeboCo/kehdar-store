<?php
/**
 * Seed data for the local K.DAR sites. DEV ONLY: never run this on the live store.
 * Idempotent: safe to run on every boot (existing products, and pages that have content, are left alone).
 * Run inside WordPress with WooCommerce active.
 */

function kdar_seed_term( $name, $slug, $taxonomy, $parent = 0 ) {
	$existing = get_term_by( 'slug', $slug, $taxonomy );
	if ( $existing ) {
		return (int) $existing->term_id;
	}
	$res = wp_insert_term( $name, $taxonomy, array( 'slug' => $slug, 'parent' => $parent ) );
	if ( is_wp_error( $res ) ) {
		throw new RuntimeException( sprintf( 'Seed: could not create %s "%s": %s', $taxonomy, $slug, $res->get_error_message() ) );
	}
	return (int) $res['term_id'];
}

function kdar_seed_attribute( $label, $slug, array $terms ) {
	if ( ! wc_attribute_taxonomy_id_by_name( $slug ) ) {
		wc_create_attribute( array( 'name' => $label, 'slug' => $slug, 'type' => 'select', 'order_by' => 'menu_order', 'has_archives' => false ) );
		delete_transient( 'wc_attribute_taxonomies' );
		WC_Cache_Helper::invalidate_cache_group( 'woocommerce-attributes' );
	}
	$tax = wc_attribute_taxonomy_name( $slug );
	if ( ! taxonomy_exists( $tax ) ) {
		register_taxonomy( $tax, array( 'product' ), array( 'hierarchical' => false, 'show_ui' => false, 'query_var' => true, 'rewrite' => false ) );
	}
	// Terms keep the order given here ("50 ml" before "100 ml"), which the product page chips follow.
	foreach ( $terms as $i => $t ) {
		$term_id = kdar_seed_term( $t, sanitize_title( $t ), $tax );
		update_term_meta( $term_id, 'order_' . $tax, $i );
	}
}

function kdar_seed_attr_object( $slug, array $term_names, $variation ) {
	$tax  = wc_attribute_taxonomy_name( $slug );
	$attr = new WC_Product_Attribute();
	$attr->set_id( wc_attribute_taxonomy_id_by_name( $slug ) );
	$attr->set_name( $tax );
	$ids = array();
	foreach ( $term_names as $n ) {
		$ids[] = (int) get_term_by( 'slug', sanitize_title( $n ), $tax )->term_id;
	}
	$attr->set_options( $ids );
	$attr->set_visible( true );
	$attr->set_variation( $variation );
	return $attr;
}

function kdar_seed_variable( $sku, $name, $cat, $tags, $attr_slug, array $options, array $prices ) {
	if ( wc_get_product_id_by_sku( $sku ) ) {
		return;
	}
	$p = new WC_Product_Variable();
	$p->set_name( $name );
	$p->set_sku( $sku );
	$p->set_status( 'publish' );
	$p->set_attributes( array( kdar_seed_attr_object( $attr_slug, $options, true ) ) );
	$p->set_category_ids( array( $cat ) );
	$p->set_tag_ids( $tags );
	$p->save();
	$tax = wc_attribute_taxonomy_name( $attr_slug );
	foreach ( $options as $i => $opt ) {
		$v = new WC_Product_Variation();
		$v->set_parent_id( $p->get_id() );
		$v->set_attributes( array( $tax => sanitize_title( $opt ) ) );
		$v->set_regular_price( $prices[ $i ] );
		$v->set_manage_stock( false );
		$v->set_stock_status( 'instock' );
		$v->save();
	}
	WC_Product_Variable::sync( $p->get_id() );
}

function kdar_seed_simple( $sku, $name, $price, $cat, $tags, $stock = 'instock' ) {
	if ( wc_get_product_id_by_sku( $sku ) ) {
		return;
	}
	$p = new WC_Product_Simple();
	$p->set_name( $name );
	$p->set_sku( $sku );
	$p->set_status( 'publish' );
	$p->set_regular_price( $price );
	$p->set_manage_stock( false );
	$p->set_stock_status( $stock );
	$p->set_category_ids( array( $cat ) );
	$p->set_tag_ids( $tags );
	$p->save();
}

/**
 * Adds a visible, non-variation attribute (e.g. Gender) to an existing seeded product. Idempotent.
 * The shop filters need products carrying terms for every filter.
 */
function kdar_seed_add_attribute( $sku, $attr_slug, array $term_names ) {
	$id = wc_get_product_id_by_sku( $sku );
	if ( ! $id ) {
		throw new RuntimeException( 'Seed: no product with SKU ' . $sku );
	}
	$p   = wc_get_product( $id );
	$tax = wc_attribute_taxonomy_name( $attr_slug );
	$all = $p->get_attributes();
	if ( isset( $all[ $tax ] ) ) {
		return;
	}
	$all[ $tax ] = kdar_seed_attr_object( $attr_slug, $term_names, false );
	$p->set_attributes( $all );
	$p->save();
}

function kdar_seed_shipping() {
	foreach ( WC_Shipping_Zones::get_zones() as $z ) {
		if ( 'Egypt' === $z['zone_name'] ) {
			return;
		}
	}
	$zone = new WC_Shipping_Zone();
	$zone->set_zone_name( 'Egypt' );
	$zone->add_location( 'EG', 'country' );
	$zone->save();
	$free = $zone->add_shipping_method( 'free_shipping' );
	update_option( 'woocommerce_free_shipping_' . $free . '_settings', array( 'title' => 'Free shipping', 'requires' => 'min_amount', 'min_amount' => '1500', 'ignore_discounts' => 'no' ) );
	$flat = $zone->add_shipping_method( 'flat_rate' );
	update_option( 'woocommerce_flat_rate_' . $flat . '_settings', array( 'title' => 'Flat rate', 'tax_status' => 'none', 'cost' => '75' ) );
}

/**
 * The content of a theme pattern with nested pattern references expanded. Fails loudly if it is missing.
 */
function kdar_seed_pattern( $slug ) {
	$p = WP_Block_Patterns_Registry::get_instance()->get_registered( $slug );
	if ( ! $p || empty( $p['content'] ) ) {
		throw new RuntimeException( 'Seed: pattern not found: ' . $slug );
	}
	return preg_replace_callback(
		'#<!-- wp:pattern \{"slug":"([^"]+)"\} /-->#',
		static function ( $m ) {
			return kdar_seed_pattern( $m[1] );
		},
		$p['content']
	);
}

/**
 * Sets the text of a heading or paragraph block, keeping its tags and classes.
 */
function kdar_seed_set_text( array &$block, $text ) {
	if ( ! empty( $block['innerBlocks'] ) ) {
		throw new RuntimeException( 'Seed: ' . $block['blockName'] . ' block has inner blocks; text can only be set on a leaf block' );
	}
	$html = preg_replace( '#(<(h[1-6]|p)\b[^>]*>).*(</\2>)#s', '${1}' . addcslashes( esc_html( $text ), '\\$' ) . '${3}', (string) $block['innerHTML'], 1, $n );
	if ( 1 !== $n ) {
		throw new RuntimeException( 'Seed: could not set the text of a ' . $block['blockName'] . ' block' );
	}
	$block['innerHTML']    = $html;
	$block['innerContent'] = array( $html );
}

/**
 * Walks parsed blocks and sets text by the theme's own class names, not by the (translatable) English copy:
 * 'title' and 'intro' go to .kdar-banner__title and .kdar-banner__intro, 'heading' and 'body' to the first
 * heading and the first paragraph (not the draft notice) inside .kdar-help__body. $done records what was set.
 */
function kdar_seed_fill( array $blocks, array $texts, array &$done, $in_body = false ) {
	foreach ( $blocks as $i => $block ) {
		$cls = (string) ( $block['attrs']['className'] ?? '' );
		$key = '';
		if ( false !== strpos( $cls, 'kdar-banner__title' ) ) {
			$key = 'title';
		} elseif ( false !== strpos( $cls, 'kdar-banner__intro' ) ) {
			$key = 'intro';
		} elseif ( $in_body && 'core/heading' === $block['blockName'] ) {
			$key = 'heading';
		} elseif ( $in_body && 'core/paragraph' === $block['blockName'] && false === strpos( $cls, 'kdar-draft-notice' ) ) {
			$key = 'body';
		}
		if ( $key && isset( $texts[ $key ] ) && empty( $done[ $key ] ) ) {
			kdar_seed_set_text( $block, $texts[ $key ] );
			$done[ $key ] = true;
		}
		if ( $block['innerBlocks'] ) {
			$block['innerBlocks'] = kdar_seed_fill( $block['innerBlocks'], $texts, $done, $in_body || false !== strpos( $cls, 'kdar-help__body' ) );
		}
		$blocks[ $i ] = $block;
	}
	return $blocks;
}

/** Fills a pattern's content with $texts and fails loudly if any of them found no block to go into. */
function kdar_seed_content( $slug, array $texts ) {
	$done   = array();
	$blocks = kdar_seed_fill( parse_blocks( kdar_seed_pattern( $slug ) ), $texts, $done );
	foreach ( array_keys( $texts ) as $key ) {
		if ( empty( $done[ $key ] ) ) {
			throw new RuntimeException( sprintf( 'Seed: pattern %s has no block for "%s" (class names changed?)', $slug, $key ) );
		}
	}
	return serialize_blocks( $blocks );
}

/**
 * Creates a content page. Non-destructive: an existing page is repaired only when it is empty (auto-draft) or is
 * WordPress's own draft privacy page and has never been edited; a page with real content is never overwritten.
 * Bodies are neutral placeholders: no facts about K.DAR are invented, and every page carries the draft notice.
 */
function kdar_seed_page( $slug, $title, $content, $template = '' ) {
	$existing = get_page_by_path( $slug, OBJECT, 'page' );
	$write    = true;
	if ( $existing ) {
		$id = (int) $existing->ID;
		// WordPress's own draft privacy page counts as untouched only while it has never been saved since creation.
		$untouched_wp_draft = (int) get_option( 'wp_page_for_privacy_policy' ) === $id && 'draft' === $existing->post_status && $existing->post_modified_gmt === $existing->post_date_gmt;
		$write              = '' === trim( $existing->post_content ) || 'auto-draft' === $existing->post_status || $untouched_wp_draft;
		if ( $write ) {
			$id = wp_update_post( array( 'ID' => $id, 'post_title' => $title, 'post_content' => $content, 'post_status' => 'publish' ), true );
		} else {
			error_log( 'Seed: left page "' . $slug . '" alone (it has content)' );
		}
	} else {
		$id = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => $title, 'post_name' => $slug, 'post_content' => $content ), true );
	}
	if ( is_wp_error( $id ) || ! $id ) {
		throw new RuntimeException( 'Seed: could not save page ' . $slug . ( is_wp_error( $id ) ? ': ' . $id->get_error_message() : '' ) );
	}
	// The template is set only when the page was created or repaired here, never on a page that already had content.
	if ( $write && $template ) {
		update_post_meta( $id, '_wp_page_template', $template );
	}
	return (int) $id;
}

function kdar_seed_pages() {
	$legal = 'This page is a placeholder awaiting the legal text from K.DAR.';
	$pages = array(
		'contact-us'           => array( 'Contact us', 'Ways to reach K.DAR will be added here.', 'Contact details', 'Contact details will be added here.' ),
		'help-centre'          => array( 'Help centre', 'Answers to common questions will be added here.', 'Questions and answers', 'Questions and answers will be added here.' ),
		'returns-policy'       => array( 'Returns policy', 'The returns policy will be added here.', 'Returns', 'The returns policy will be added here.' ),
		'delivery-information' => array( 'Delivery information', 'Delivery information will be added here.', 'Delivery', 'Delivery information will be added here.' ),
		'online-benefits'      => array( 'Online benefits', 'The benefits of shopping online will be added here.', 'Online benefits', 'The benefits of shopping online will be added here.' ),
		'store-locator'        => array( 'Store locator', 'Store locations will be added here.', 'Our stores', 'Store locations will be added here.' ),
		'careers'              => array( 'Careers', 'Open roles will be added here.', 'Open roles', 'Open roles will be added here.' ),
		'privacy-policy'       => array( 'Privacy policy', $legal, 'Privacy policy', 'This is a placeholder. The privacy policy will be supplied by K.DAR.' ),
		'user-content-terms'   => array( 'User content terms', $legal, 'User content terms', 'This is a placeholder. The user content terms will be supplied by K.DAR.' ),
		'cookies-policy'       => array( 'Cookies policy', $legal, 'Cookies policy', 'This is a placeholder. The cookies policy will be supplied by K.DAR.' ),
		'terms-of-sale'        => array( 'Terms of sale', $legal, 'Terms of sale', 'This is a placeholder. The terms of sale will be supplied by K.DAR.' ),
	);
	foreach ( $pages as $slug => $p ) {
		$c = kdar_seed_content( 'kdar/help-page', array( 'title' => $p[0], 'intro' => $p[1], 'heading' => $p[2], 'body' => $p[3] ) );
		kdar_seed_page( $slug, $p[0], $c );
	}

	// The House page: banner (its title stays "House of K.DAR") then the story sections.
	$banner = kdar_seed_content( 'kdar/house-banner', array( 'intro' => 'An introduction to the House of K.DAR will be added here.' ) );
	kdar_seed_page( 'the-story-of-k-dar', 'The story of K.DAR', $banner . "\n\n" . kdar_seed_pattern( 'kdar/house-story' ), 'page-house' );
}

/**
 * The house categories (created and ordered by the theme's kdar_ensure_categories()) and one neutral sample product
 * in each of the new ones, with the attributes the shop filters read. Non-destructive and safe to run again; it is
 * also what dev/live-add-categories.php runs on the live store, where it adds only what is missing.
 */
function kdar_seed_category_samples(): void {
	kdar_ensure_categories();
	kdar_seed_attribute( 'Gender', 'gender', array( 'Women', 'Men', 'Unisex' ) );
	$cat = static function ( $slug ) {
		$term = get_term_by( 'slug', $slug, 'product_cat' );
		if ( ! $term ) {
			throw new RuntimeException( 'Seed: no category ' . $slug );
		}
		return (int) $term->term_id;
	};
	$new = array( kdar_seed_term( 'New', 'new', 'product_tag' ) );
	// Prices are placeholders (EGP). One product carries the "new" tag, so the New & notable carousel gains one.
	$samples = array(
		array( 'KD-SAMPLE-CREATION', 'Sample creation', '1800', 'creations', $new, 'Unisex' ),
		array( 'KD-SAMPLE-INSPIRED', 'Sample inspired fragrance', '950', 'inspired-fragrances', array(), 'Women' ),
		array( 'KD-SAMPLE-SPLASH', 'Sample body splash', '350', 'body-splash', array(), 'Women' ),
		array( 'KD-SAMPLE-LOTION', 'Sample body lotion', '450', 'body-luxuries', array(), 'Unisex' ),
		array( 'KD-SAMPLE-HOME', 'Sample home fragrance', '700', 'home', array(), '' ),
	);
	foreach ( $samples as $s ) {
		kdar_seed_simple( $s[0], $s[1], $s[2], $cat( $s[3] ), $s[4] );
		if ( $s[5] ) {
			kdar_seed_add_attribute( $s[0], 'gender', array( $s[5] ) );
		}
	}
}

function kdar_seed(): void {
	// Make sure WooCommerce tables and store pages exist.
	if ( ! get_option( 'woocommerce_shop_page_id' ) ) {
		WC_Install::install();
	}

	// Store settings: Egypt only, EGP, guest checkout, COD only.
	update_option( 'woocommerce_default_country', 'EG' );
	update_option( 'woocommerce_allowed_countries', 'specific' );
	update_option( 'woocommerce_specific_allowed_countries', array( 'EG' ) );
	update_option( 'woocommerce_ship_to_countries', '' );
	update_option( 'woocommerce_currency', 'EGP' );
	// Prices read "EGP 1,100": symbol before, a space, no decimals.
	update_option( 'woocommerce_price_num_decimals', '0' );
	update_option( 'woocommerce_currency_pos', 'left_space' );
	update_option( 'woocommerce_enable_guest_checkout', 'yes' );
	// The checkout block asks every shopper for a phone number (delivery is by courier). All three field options are
	// set together: if any is missing, WooCommerce re-reads the checkout block's attributes and resets the phone to optional.
	update_option( 'woocommerce_checkout_phone_field', 'required' );
	update_option( 'woocommerce_checkout_company_field', 'hidden' );
	update_option( 'woocommerce_checkout_address_2_field', 'optional' );
	update_option( 'woocommerce_coming_soon', 'no' );
	update_option( 'woocommerce_store_pages_only', 'no' );
	update_option( 'woocommerce_calc_taxes', 'no' );
	foreach ( array( 'bacs', 'cheque', 'paypal' ) as $gw ) {
		$s            = (array) get_option( 'woocommerce_' . $gw . '_settings', array() );
		$s['enabled'] = 'no';
		update_option( 'woocommerce_' . $gw . '_settings', $s );
	}
	$cod            = (array) get_option( 'woocommerce_cod_settings', array() );
	$cod['enabled'] = 'yes';
	update_option( 'woocommerce_cod_settings', $cod );

	kdar_seed_shipping();

	// The header menu (a wp_navigation post). Created once; the theme front end only reads it.
	if ( function_exists( 'kdar_create_primary_menu' ) ) {
		kdar_create_primary_menu();
	}

	// Categories: all eight, in house order (the theme owns the list).
	kdar_ensure_categories();
	$perfumes  = kdar_seed_term( 'Perfumes', 'perfumes', 'product_cat' );
	$cosmetics = kdar_seed_term( 'Cosmetics', 'cosmetics', 'product_cat' );
	$gifts     = kdar_seed_term( 'Gifts', 'gifts', 'product_cat' );

	// Attributes.
	kdar_seed_attribute( 'Size', 'size', array( '50 ml', '100 ml' ) );
	kdar_seed_attribute( 'Shade', 'shade', array( 'Rose', 'Nude', 'Red' ) );
	kdar_seed_attribute( 'Gender', 'gender', array( 'Women', 'Men', 'Unisex' ) );
	kdar_seed_attribute( 'Skin type', 'skin-type', array( 'Dry', 'Oily', 'All' ) );

	$tags = array( kdar_seed_term( 'New', 'new', 'product_tag' ) );

	$long_title = ( 0 === strpos( get_locale(), 'ar' ) )
		? 'منتج تجريبي باسم طويل جداً يمتد على عدة أسطر لاختبار بطاقة المنتج'
		: 'Sample long name that wraps across several lines to test the product card layout';

	kdar_seed_variable( 'KD-SAMPLE-PERFUME-VAR', 'Sample perfume variable', $perfumes, $tags, 'size', array( '50 ml', '100 ml' ), array( '2850', '3950' ) );
	kdar_seed_simple( 'KD-SAMPLE-PERFUME', 'Sample perfume simple', '1200', $perfumes, $tags );
	kdar_seed_variable( 'KD-SAMPLE-LIPSTICK', 'Sample lipstick', $cosmetics, $tags, 'shade', array( 'Rose', 'Nude', 'Red' ), array( '650', '650', '650' ) );
	kdar_seed_simple( 'KD-SAMPLE-CREAM', 'Sample cream', '900', $cosmetics, $tags );
	kdar_seed_simple( 'KD-SAMPLE-SOLDOUT', 'Sample sold out', '750', $perfumes, $tags, 'outofstock' );
	kdar_seed_simple( 'KD-SAMPLE-LONGNAME', $long_title, '1100', $cosmetics, $tags );
	// One gift, so the shop's Gifts section has something in it. No "new" tag: the New & notable carousel keeps its six.
	kdar_seed_simple( 'KD-SAMPLE-GIFT', 'Sample gift set', '1500', $gifts, array() );

	// Gender terms for the shop filters (Shade comes with the lipstick, Size with the variable perfume).
	kdar_seed_add_attribute( 'KD-SAMPLE-PERFUME-VAR', 'gender', array( 'Women' ) );
	kdar_seed_add_attribute( 'KD-SAMPLE-PERFUME', 'gender', array( 'Men' ) );
	kdar_seed_add_attribute( 'KD-SAMPLE-SOLDOUT', 'gender', array( 'Unisex' ) );
	kdar_seed_add_attribute( 'KD-SAMPLE-LIPSTICK', 'gender', array( 'Women' ) );
	kdar_seed_add_attribute( 'KD-SAMPLE-CREAM', 'gender', array( 'Unisex' ) );
	kdar_seed_add_attribute( 'KD-SAMPLE-LONGNAME', 'gender', array( 'Women' ) );

	kdar_seed_category_samples();

	kdar_seed_pages();
}
