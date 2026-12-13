<?php
/**
 * Writes the K. Scent products' placeholder copy (dev/data/kscent-descriptions.json) into the store, until the owner
 * sends the real descriptions and notes. Per product (found by SKU):
 *  - English: tagline -> short description; overview -> description (one paragraph each); how to wear -> the custom
 *    attribute "How to Use" (the product page closes Product Overview with it);
 *  - Arabic: metas _kdar_tagline_ar, _kdar_overview_ar (paragraphs separated by a blank line) and _kdar_how_ar;
 *  - _kdar_copy_source: the file's "source", so placeholder copy can be told from staff copy.
 *  - _kdar_copy_hash: a fingerprint of the English text it wrote (short description, description, How to Use).
 * Running it again updates only products still carrying untouched placeholder copy. Kept: a product whose English text
 * no longer matches the fingerprint (staff edited it in wp-admin, where the hidden metas never change), a product whose
 * _kdar_copy_source does not start with "agent placeholder", and a product without _kdar_copy_source that already has
 * a short description, a description or How to Use (staff wrote it).
 * The word "replace" overwrites every product in the file.
 * Run with WP-CLI:   wp eval-file dev/import-kscent-descriptions.php [path/to/kscent-descriptions.json] [replace]
 * Checked locally by dev/check-import-descriptions.php. Run on the live site only with the owner's go-ahead.
 */

if ( ! function_exists( 'wc_get_product_id_by_sku' ) ) {
	WP_CLI::error( 'WooCommerce is not active.' );
}
$kdar_args    = isset( $args ) ? (array) $args : array();
$kdar_replace = (bool) array_intersect( array( 'replace', '--replace' ), $kdar_args );
$kdar_files   = array_values( array_diff( $kdar_args, array( 'replace', '--replace' ) ) );
$kdar_file    = $kdar_files[0] ?? __DIR__ . '/data/kscent-descriptions.json';
$kdar_data    = json_decode( (string) file_get_contents( $kdar_file ), true );
if ( empty( $kdar_data['products'] ) || empty( $kdar_data['source'] ) ) {
	WP_CLI::error( "No products or no source in $kdar_file" );
}

$kdar_count = array( 'updated' => 0, 'kept' => 0, 'missing' => 0 );
// The English text a visitor reads: How to Use, the short description and the description, as stored.
$kdar_how_of   = static function ( $product ) {
	foreach ( $product->get_attributes() as $attr ) {
		if ( ! $attr->is_taxonomy() && in_array( mb_strtolower( trim( $attr->get_name() ) ), array( 'how to use', 'طريقة الاستخدام' ), true ) ) {
			return trim( implode( ' ', $attr->get_options() ) );
		}
	}
	return '';
};
$kdar_english  = static function ( $product ) use ( $kdar_how_of ) {
	return array( trim( $product->get_short_description() ), trim( $product->get_description() ), $kdar_how_of( $product ) );
};
$kdar_print    = static function ( $product ) use ( $kdar_english ) {
	return md5( implode( "\x1f", $kdar_english( $product ) ) );
};
foreach ( $kdar_data['products'] as $kdar_sku => $kdar_copy ) {
	$kdar_id = wc_get_product_id_by_sku( $kdar_sku );
	$kdar_p  = $kdar_id ? wc_get_product( $kdar_id ) : null;
	if ( ! $kdar_p ) {
		++$kdar_count['missing'];
		WP_CLI::warning( "No product with SKU $kdar_sku" );
		continue;
	}
	if ( ! $kdar_replace ) {
		$kdar_source = (string) get_post_meta( $kdar_id, '_kdar_copy_source', true );
		$kdar_hash   = (string) get_post_meta( $kdar_id, '_kdar_copy_hash', true );
		if ( '' === $kdar_source ) {
			$kdar_staff = '' !== implode( '', $kdar_english( $kdar_p ) );
		} elseif ( 0 !== strpos( $kdar_source, 'agent placeholder' ) ) {
			$kdar_staff = true;
		} else {
			$kdar_staff = '' !== $kdar_hash && $kdar_hash !== $kdar_print( $kdar_p );
		}
		if ( $kdar_staff ) {
			++$kdar_count['kept'];
			continue;
		}
	}

	$kdar_paras = static function ( $list ) {
		return implode( "\n", array_map( static function ( $p ) { return '<p>' . esc_html( $p ) . '</p>'; }, (array) $list ) );
	};
	$kdar_p->set_short_description( $kdar_copy['tagline_en'] );
	$kdar_p->set_description( $kdar_paras( $kdar_copy['overview_en'] ) );

	// One "How to Use" attribute: an earlier one (English or Arabic name, not a global attribute) is replaced.
	$kdar_attrs = array();
	foreach ( $kdar_p->get_attributes() as $kdar_key => $kdar_attr ) {
		$kdar_name = mb_strtolower( trim( $kdar_attr->get_name() ) );
		if ( ! $kdar_attr->is_taxonomy() && in_array( $kdar_name, array( 'how to use', 'طريقة الاستخدام' ), true ) ) {
			continue;
		}
		$kdar_attrs[ $kdar_key ] = $kdar_attr;
	}
	$kdar_how = new WC_Product_Attribute();
	$kdar_how->set_name( 'How to Use' );
	$kdar_how->set_options( array( $kdar_copy['how_en'] ) );
	$kdar_how->set_visible( true );
	$kdar_how->set_variation( false );
	$kdar_how->set_position( count( $kdar_attrs ) );
	$kdar_attrs['how-to-use'] = $kdar_how;
	$kdar_p->set_attributes( $kdar_attrs );
	$kdar_p->save();

	update_post_meta( $kdar_id, '_kdar_tagline_ar', $kdar_copy['tagline_ar'] );
	update_post_meta( $kdar_id, '_kdar_overview_ar', implode( "\n\n", (array) $kdar_copy['overview_ar'] ) );
	update_post_meta( $kdar_id, '_kdar_how_ar', $kdar_copy['how_ar'] );
	update_post_meta( $kdar_id, '_kdar_copy_source', $kdar_data['source'] );
	// Fingerprint of the text as WooCommerce stored it (read back, so its own clean-up does not count as an edit).
	update_post_meta( $kdar_id, '_kdar_copy_hash', $kdar_print( wc_get_product( $kdar_id ) ) );
	++$kdar_count['updated'];
}
WP_CLI::success( sprintf( 'Product copy: updated %d, kept %d (staff copy), missing SKU %d.', $kdar_count['updated'], $kdar_count['kept'], $kdar_count['missing'] ) );
