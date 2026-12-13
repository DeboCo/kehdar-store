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
