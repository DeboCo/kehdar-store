<?php
/**
 * Checkout rules.
 *
 * @package kdar
 */

/**
 * No postal code for Egypt: the owner decided delivery does not use one. WooCommerce's locale data for a
 * country can mark a field hidden and optional; the checkout block reads the same data, so the field
 * disappears there and is never required.
 */
add_filter(
	'woocommerce_get_country_locale',
	function ( $locale ) {
		$locale['EG']             = isset( $locale['EG'] ) && is_array( $locale['EG'] ) ? $locale['EG'] : array();
		$locale['EG']['postcode'] = array_merge(
			isset( $locale['EG']['postcode'] ) && is_array( $locale['EG']['postcode'] ) ? $locale['EG']['postcode'] : array(),
			array(
				'required' => false,
				'hidden'   => true,
			)
		);
		// Egypt's regions are governorates (WooCommerce's generic label reads "State / County").
		$locale['EG']['state'] = array_merge(
			isset( $locale['EG']['state'] ) && is_array( $locale['EG']['state'] ) ? $locale['EG']['state'] : array(),
			array( 'label' => kdar_t( 'Governorate', 'المحافظة' ) )
		);
		return $locale;
	}
);

/**
 * True when $phone is a complete Egyptian number the courier can call: a mobile number (010, 011, 012 or 015 and
 * 8 more digits) or a landline (Cairo and Giza 02 + 8 digits, Alexandria 03 + 7 digits, the other governorates a
 * three-digit code such as 040 + 7 digits). The country code may be written as +20, 0020 or 20 in place of the
 * first 0. Spaces, dashes, dots and brackets are ignored, and Arabic-Indic digits count as digits.
 *
 * @param string $phone As typed.
 */
function kdar_is_egyptian_phone( $phone ) {
	$digits = strtr( (string) $phone, array_combine( preg_split( '//u', '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', -1, PREG_SPLIT_NO_EMPTY ), str_split( '01234567890123456789' ) ) );
	$digits = preg_replace( '/[\s\-\.\(\)\/]/u', '', $digits );
	if ( ! preg_match( '/^\+?\d+$/', $digits ) ) {
		return false;
	}
	$digits = preg_replace( '/^(?:\+20|0020|20(?=1[0125]\d{8}$|2\d{8}$|3\d{7}$|[4-9]\d{8}$))/', '0', $digits );
	$digits = preg_replace( '/^(?=1[0125]\d{8}$)/', '0', $digits ); // A mobile number typed without its first 0.
	return (bool) preg_match( '/^0(?:1[0125]\d{8}|2\d{8}|3\d{7}|[4-9]\d{8})$/', $digits );
}

/**
 * A delivery in Egypt needs a phone number the courier can call: an incomplete number (010) is refused before the
 * order is made, with a message at the field. WooCommerce runs this check for the checkout block (Store API address
 * validation) and the classic checkout alike; addresses outside Egypt keep WooCommerce's own check.
 */
add_filter(
	'woocommerce_validate_phone',
	function ( $valid, $phone, $country ) {
		if ( 'EG' !== $country || '' === trim( (string) $phone ) ) {
			return $valid;
		}
		return kdar_is_egyptian_phone( $phone );
	},
	10,
	3
);

/**
 * Orders without a payment method: when the store has no payment method a shopper could use, checkout does not ask
 * for one and the order is saved unpaid. Enabling a method in WooCommerce > Settings > Payments restores the
 * normal payment step.
 */
function kdar_no_payment_methods() {
	return function_exists( 'WC' ) && ! WC()->payment_gateways()->get_available_payment_gateways();
}
function kdar_skip_payment( $needs_payment ) {
	return $needs_payment && ! kdar_no_payment_methods();
}
add_filter( 'woocommerce_cart_needs_payment', 'kdar_skip_payment' );
add_filter( 'woocommerce_order_needs_payment', 'kdar_skip_payment' );

/** WooCommerce treats an order that needs no payment as paid. Keep these on hold with no paid date: no money came in. */
add_filter(
	'woocommerce_payment_complete_order_status',
	function ( $status, $order_id, $order ) {
		// Only while the order is being placed: WooCommerce asks again on later status changes to set the paid date.
		if ( $order && $order->has_status( array( 'checkout-draft', 'pending', 'failed' ) ) && '' === $order->get_payment_method() && $order->get_total() > 0 && kdar_no_payment_methods() ) {
			$order->set_date_paid( null );
			return 'on-hold';
		}
		return $status;
	},
	10,
	3
);

/**
 * A database view of WooCommerce orders, one row per purchased line.
 * WooCommerce owns the writes. A view follows edits and status changes without
 * a second checkout write or a copy of customer addresses and payment details.
 */
function kdar_order_lines_sql( $hpos ) {
	global $wpdb;
	$p = $wpdb->prefix;
	if ( $hpos ) {
		$orders = "{$p}wc_orders o";
		$fields = "o.date_created_gmt AS ordered_gmt, o.status AS order_status,
			o.currency AS currency, o.total_amount AS order_total";
		$where  = "o.type = 'shop_order' AND o.status";
	} else {
		$orders = "{$p}posts o
			LEFT JOIN {$p}postmeta cur ON cur.post_id = o.ID AND cur.meta_key = '_order_currency'
			LEFT JOIN {$p}postmeta tot ON tot.post_id = o.ID AND tot.meta_key = '_order_total'";
		$fields = "o.post_date_gmt AS ordered_gmt, o.post_status AS order_status,
			cur.meta_value AS currency, tot.meta_value AS order_total";
		$where  = "o.post_type = 'shop_order' AND o.post_status";
	}

	return "SELECT i.order_id, i.order_item_id, $fields,
		i.order_item_name AS product_name, prod.meta_value AS product_id,
		vari.meta_value AS variation_id, qty.meta_value AS quantity,
		amt.meta_value AS line_total_ex_tax,
		1.0 * CAST(amt.meta_value AS DECIMAL(26,8)) / NULLIF(CAST(qty.meta_value AS DECIMAL(26,8)),0) AS unit_price_ex_tax
		FROM $orders
		INNER JOIN {$p}woocommerce_order_items i ON i.order_id = o.id AND i.order_item_type = 'line_item'
		LEFT JOIN {$p}woocommerce_order_itemmeta prod ON prod.order_item_id = i.order_item_id AND prod.meta_key = '_product_id'
		LEFT JOIN {$p}woocommerce_order_itemmeta vari ON vari.order_item_id = i.order_item_id AND vari.meta_key = '_variation_id'
		LEFT JOIN {$p}woocommerce_order_itemmeta qty ON qty.order_item_id = i.order_item_id AND qty.meta_key = '_qty'
		LEFT JOIN {$p}woocommerce_order_itemmeta amt ON amt.order_item_id = i.order_item_id AND amt.meta_key = '_line_total'
		WHERE $where NOT IN ('wc-checkout-draft','auto-draft','trash')";
}

/** Install once on a normal page load, outside checkout submissions. */
function kdar_install_order_lines_view() {
	global $wpdb;
	if ( 'GET' !== ( $_SERVER['REQUEST_METHOD'] ?? '' ) || ! class_exists( 'Automattic\\WooCommerce\\Utilities\\OrderUtil' ) ) {
		return;
	}
	$hpos = \Automattic\WooCommerce\Utilities\OrderUtil::custom_orders_table_usage_is_enabled();
	$mode = $hpos ? 'hpos-v1' : 'posts-v1';
	if ( get_option( 'kdar_order_lines_view' ) === $mode || get_transient( 'kdar_order_lines_retry' ) ) {
		return;
	}

	$sqlite = defined( 'DB_ENGINE' ) && 'sqlite' === DB_ENGINE;
	$view = $wpdb->prefix . 'kdar_order_lines';
	$old  = $wpdb->suppress_errors();
	try {
		// Never replace an unknown object on first installation.
		$verb = get_option( 'kdar_order_lines_view' ) ? 'CREATE OR REPLACE' : 'CREATE';
		$sql  = "$verb SQL SECURITY INVOKER VIEW `$view` AS " . kdar_order_lines_sql( $hpos );
		if ( $sqlite ) {
			// SQLite supports plain CREATE VIEW. Do not drop an existing view.
			$sql = "CREATE VIEW `$view` AS " . kdar_order_lines_sql( $hpos );
		}
		if ( false !== $wpdb->query( $sql ) ) {
			update_option( 'kdar_order_lines_view', $mode );
		} else {
			// A restricted database account may lack CREATE VIEW. Leave checkout independent.
			set_transient( 'kdar_order_lines_retry', 1, HOUR_IN_SECONDS );
		}
	} catch ( Throwable $error ) {
		// Some adapters throw for unsupported view DDL.
		set_transient( 'kdar_order_lines_retry', 1, HOUR_IN_SECONDS );
	} finally {
		$wpdb->suppress_errors( $old );
	}
}
add_action( 'wp', 'kdar_install_order_lines_view', 20 );
