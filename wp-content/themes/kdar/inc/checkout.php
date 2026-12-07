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
