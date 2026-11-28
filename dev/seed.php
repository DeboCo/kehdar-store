<?php
/**
 * Seed data for the local K.DAR sites. Idempotent: safe to run on every boot.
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

/** Replaces one known placeholder string exactly once; throws if the pattern no longer contains it. */
function kdar_seed_swap( $content, $from, $to ) {
	if ( 1 !== substr_count( $content, $from ) ) {
		throw new RuntimeException( 'Seed: placeholder not found exactly once: ' . $from );
	}
	return str_replace( $from, esc_html( $to ), $content );
}

/**
 * Creates a content page (or completes WordPress's own draft of the same slug). Bodies are neutral placeholders:
 * no facts about K.DAR are invented here, and every page carries the draft notice from its pattern.
 */
function kdar_seed_page( $slug, $title, $intro, $content, $template = '' ) {
	$existing = get_page_by_path( $slug, OBJECT, 'page' );
	$id       = 0;
	if ( $existing ) {
		$id = (int) $existing->ID;
		if ( 'publish' !== $existing->post_status || '' === trim( $existing->post_content ) || false === strpos( $existing->post_content, 'kdar-banner' ) ) {
			$id = wp_update_post( array( 'ID' => $id, 'post_title' => $title, 'post_content' => $content, 'post_status' => 'publish' ), true );
		}
	} else {
		$id = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => $title, 'post_name' => $slug, 'post_content' => $content ), true );
	}
	if ( is_wp_error( $id ) || ! $id ) {
		throw new RuntimeException( 'Seed: could not save page ' . $slug . ( is_wp_error( $id ) ? ': ' . $id->get_error_message() : '' ) );
	}
	if ( $template ) {
		update_post_meta( $id, '_wp_page_template', $template );
	}
	return (int) $id;
}

function kdar_seed_pages() {
	$banner_title = 'House of K.DAR';
	$banner_intro = 'Short introduction to this page.';
	$help         = kdar_seed_pattern( 'kdar/help-page' );
	$pages        = array(
		'contact-us'           => array( 'Contact us', 'Ways to reach K.DAR will be added here.', 'Contact details', 'Contact details will be added here.' ),
		'help-centre'          => array( 'Help centre', 'Answers to common questions will be added here.', 'Questions and answers', 'Questions and answers will be added here.' ),
		'returns-policy'       => array( 'Returns policy', 'The returns policy will be added here.', 'Returns', 'The returns policy will be added here.' ),
		'delivery-information' => array( 'Delivery information', 'Delivery information will be added here.', 'Delivery', 'Delivery information will be added here.' ),
		'online-benefits'      => array( 'Online benefits', 'The benefits of shopping online will be added here.', 'Online benefits', 'The benefits of shopping online will be added here.' ),
		'store-locator'        => array( 'Store locator', 'Store locations will be added here.', 'Our stores', 'Store locations will be added here.' ),
		'careers'              => array( 'Careers', 'Open roles will be added here.', 'Open roles', 'Open roles will be added here.' ),
		'privacy-policy'       => array( 'Privacy policy', 'This page is a placeholder awaiting the legal text from K.DAR.', 'Privacy policy', 'This is a placeholder. The privacy policy will be supplied by K.DAR.' ),
		'user-content-terms'   => array( 'User content terms', 'This page is a placeholder awaiting the legal text from K.DAR.', 'User content terms', 'This is a placeholder. The user content terms will be supplied by K.DAR.' ),
		'cookies-policy'       => array( 'Cookies policy', 'This page is a placeholder awaiting the legal text from K.DAR.', 'Cookies policy', 'This is a placeholder. The cookies policy will be supplied by K.DAR.' ),
		'terms-of-sale'        => array( 'Terms of sale', 'This page is a placeholder awaiting the legal text from K.DAR.', 'Terms of sale', 'This is a placeholder. The terms of sale will be supplied by K.DAR.' ),
	);
	foreach ( $pages as $slug => $p ) {
		$c = kdar_seed_swap( $help, $banner_title, $p[0] );
		$c = kdar_seed_swap( $c, $banner_intro, $p[1] );
		$c = kdar_seed_swap( $c, 'Section heading', $p[2] );
		$c = kdar_seed_swap( $c, 'The page text will be added here.', $p[3] );
		kdar_seed_page( $slug, $p[0], $p[1], $c );
	}

	$house = kdar_seed_pattern( 'kdar/page-banner' ) . "\n\n" . kdar_seed_pattern( 'kdar/house-story' );
	$house = kdar_seed_swap( $house, $banner_intro, 'An introduction to the House of K.DAR will be added here.' );
	kdar_seed_page( 'the-story-of-k-dar', 'The story of K.DAR', '', $house, 'page-house' );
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

	// Categories (perfumes and cosmetics top level).
	$perfumes  = kdar_seed_term( 'Perfumes', 'perfumes', 'product_cat' );
	$cosmetics = kdar_seed_term( 'Cosmetics', 'cosmetics', 'product_cat' );
	kdar_seed_term( 'Gifts', 'gifts', 'product_cat' );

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

	// Gender terms for the shop filters (Shade comes with the lipstick, Size with the variable perfume).
	kdar_seed_add_attribute( 'KD-SAMPLE-PERFUME-VAR', 'gender', array( 'Women' ) );
	kdar_seed_add_attribute( 'KD-SAMPLE-PERFUME', 'gender', array( 'Men' ) );
	kdar_seed_add_attribute( 'KD-SAMPLE-SOLDOUT', 'gender', array( 'Unisex' ) );
	kdar_seed_add_attribute( 'KD-SAMPLE-LIPSTICK', 'gender', array( 'Women' ) );
	kdar_seed_add_attribute( 'KD-SAMPLE-CREAM', 'gender', array( 'Unisex' ) );
	kdar_seed_add_attribute( 'KD-SAMPLE-LONGNAME', 'gender', array( 'Women' ) );

	kdar_seed_pages();
}
