<?php
/**
 * Attaches the owner's product photos (dev/data/product-images.json, built by dev/build-product-images.py from the
 * owner's Google Drive folder) to the products, matched by SKU. Owner decisions 2026-12-07:
 *  - "Full notes" (the bottle among its notes) is the product image;
 *  - "Bottle and box" is the first gallery photo (the hover photo on cards, the second photo on the product page);
 *  - "Simple" is not used.
 * Each photo is taken from a folder of prepared files (<SKU>-notes.jpg, <SKU>-box.jpg) when a folder is given and
 * holds it, otherwise downloaded from Google Drive. It is shrunk to at most 1200 px and saved as JPEG before it
 * enters the media library (the Drive originals are PNGs of about 1.3 MB).
 * Running it again changes nothing: a product that already has a product image is left as it is (staff choices kept).
 * Run with WP-CLI:   wp eval-file dev/import-product-images.php [path/to/product-images.json] [photo-folder]
 */

if ( ! function_exists( 'wc_get_product_id_by_sku' ) ) {
	WP_CLI::error( 'WooCommerce is not active.' );
}
require_once ABSPATH . 'wp-admin/includes/file.php';
require_once ABSPATH . 'wp-admin/includes/media.php';
require_once ABSPATH . 'wp-admin/includes/image.php';

$kdar_list = $args[0] ?? __DIR__ . '/data/product-images.json';
$kdar_dir  = $args[1] ?? '';
$kdar_data = json_decode( (string) file_get_contents( $kdar_list ), true );
if ( empty( $kdar_data['products'] ) ) {
	WP_CLI::error( "No products in $kdar_list" );
}

/** One photo into the media library, attached to the product. Returns the attachment id, or 0 (with a warning). */
function kdar_import_photo( $row, $kind, $dir, $product_id, $alt ) {
	$label = "{$row['sku']} {$kind}";
	$src   = '' !== $dir ? rtrim( $dir, '/\\' ) . "/{$row['sku']}-{$kind}.jpg" : '';
	if ( '' !== $src && is_readable( $src ) ) {
		$tmp = wp_tempnam( $src );
		copy( $src, $tmp );
	} else {
		$tmp = download_url( 'https://drive.usercontent.google.com/download?id=' . rawurlencode( $row[ $kind ] ) . '&export=download', 300 );
		if ( is_wp_error( $tmp ) ) {
			WP_CLI::warning( "$label: download failed: " . $tmp->get_error_message() );
			return 0;
		}
	}
	$editor = wp_get_image_editor( $tmp );
	if ( is_wp_error( $editor ) ) {
		@unlink( $tmp );
		WP_CLI::warning( "$label: not an image: " . $editor->get_error_message() );
		return 0;
	}
	$editor->resize( 1200, 1200, false );
	$editor->set_quality( 84 );
	$saved = $editor->save( $tmp . '-kdar.jpg', 'image/jpeg' );
	@unlink( $tmp );
	if ( is_wp_error( $saved ) ) {
		WP_CLI::warning( "$label: could not save: " . $saved->get_error_message() );
		return 0;
	}
	$file = array(
		'name'     => strtolower( $row['sku'] ) . "-{$kind}.jpg",
		'tmp_name' => $saved['path'],
	);
	$id = media_handle_sideload( $file, $product_id, $alt );
	if ( is_wp_error( $id ) ) {
		@unlink( $saved['path'] );
		WP_CLI::warning( "$label: " . $id->get_error_message() );
		return 0;
	}
	update_post_meta( $id, '_wp_attachment_image_alt', $alt );
	return (int) $id;
}

$kdar_done    = 0;
$kdar_kept    = 0;
$kdar_missing = 0;
$kdar_failed  = 0;
foreach ( $kdar_data['products'] as $row ) {
	$product_id = wc_get_product_id_by_sku( $row['sku'] );
	if ( ! $product_id ) {
		WP_CLI::warning( "No product with SKU {$row['sku']} ({$row['folder']})." );
		++$kdar_missing;
		continue;
	}
	$product = wc_get_product( $product_id );
	if ( $product->get_image_id() ) {
		++$kdar_kept;
		continue;
	}
	$name  = wp_strip_all_tags( $product->get_name() );
	$t     = function_exists( 'kdar_t' ) ? 'kdar_t' : function ( $en ) {
		return $en;
	};
	$notes = kdar_import_photo( $row, 'notes', $kdar_dir, $product_id, $name . ' ' . $t( 'with its notes', 'مع مكوّناته' ) );
	$box   = $notes ? kdar_import_photo( $row, 'box', $kdar_dir, $product_id, $name . ' ' . $t( 'bottle and box', 'الزجاجة والعلبة' ) ) : 0;
	if ( ! $notes || ! $box ) {
		// Both photos or neither: a half-done product is tried again on the next run.
		if ( $notes ) {
			wp_delete_attachment( $notes, true );
		}
		++$kdar_failed;
		continue;
	}
	$product->set_image_id( $notes );
	$product->set_gallery_image_ids( array( $box ) );
	$product->save();
	++$kdar_done;
	WP_CLI::log( "{$row['sku']} {$name}: photos added." );
}
WP_CLI::success( "$kdar_done products got their photos; $kdar_kept already had a product image (left as they are); $kdar_missing SKUs not in the store; $kdar_failed failed (run again to retry)." );
