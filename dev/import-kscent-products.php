<?php
/**
 * Imports the owner's K. Scent reference fragrances (dev/data/kscent-products.json, built by
 * dev/build-kscent-import.py) as WooCommerce products. Owner decisions 2026-12-01:
 *  - name "Inspired by <name>", price EGP 1,000, in stock; Perfumes, or Body Mists for the body mists;
 *  - the handoff id (PRD-...) is the SKU (Find Your Scent links its results by it);
 *  - product page data: Concentration, Top / Heart / Base Notes; filters: Fragrance Family, Occasion;
 *  - the first 8 products in the owner's list carry the "new" tag until the owner picks;
 *  - the 7 placeholder products (KD-SAMPLE-*) go to the Trash (recoverable), and sample-only filter terms that are
 *    left without products are removed.
 * Run with WP-CLI:   wp eval-file dev/import-kscent-products.php [path/to/kscent-products.json]
 * Running it again changes nothing: a product whose SKU exists is left as it is (staff edits are kept).
 */

if ( ! function_exists( 'wc_get_product_id_by_sku' ) ) {
	WP_CLI::error( 'WooCommerce is not active.' );
}
$file = $args[0] ?? __DIR__ . '/data/kscent-products.json';
$data = json_decode( (string) file_get_contents( $file ), true );
if ( empty( $data['products'] ) ) {
	WP_CLI::error( "No products in $file" );
}

$cats = array();
foreach ( array( 'perfumes', 'body-mists' ) as $slug ) {
	$term = get_term_by( 'slug', $slug, 'product_cat' );
	if ( ! $term ) {
		WP_CLI::error( "The $slug category is missing; nothing was changed." );
	}
	$cats[ $slug ] = (int) $term->term_id;
}
foreach ( array( 'pa_fragrance-family', 'pa_occasion' ) as $tax ) {
	if ( ! taxonomy_exists( $tax ) ) {
		WP_CLI::error( "The attribute $tax is missing; nothing was changed." );
	}
}

/** Term id in an attribute taxonomy, created when missing (English name; Arabic kept as term meta). */
function kdar_import_term( $taxonomy, $name, $name_ar ) {
	$term = get_term_by( 'name', $name, $taxonomy );
	if ( ! $term ) {
		$made = wp_insert_term( $name, $taxonomy );
		if ( is_wp_error( $made ) ) {
			$existing = $made->get_error_data( 'term_exists' );
			if ( ! $existing ) {
				WP_CLI::error( "Could not create $taxonomy term $name: " . $made->get_error_message() );
			}
			return (int) $existing;
		}
		if ( $name_ar ) {
			update_term_meta( (int) $made['term_id'], 'kdar_name_ar', $name_ar );
		}
		return (int) $made['term_id'];
	}
	return (int) $term->term_id;
}

/** A product attribute shown on the product page (not a filter). */
function kdar_import_local_attribute( $label, $values, $position ) {
	$attr = new WC_Product_Attribute();
	$attr->set_name( $label );
	$attr->set_options( array_values( $values ) );
	$attr->set_position( $position );
	$attr->set_visible( true );
	$attr->set_variation( false );
	return $attr;
}

/** A filter attribute (taxonomy) with one term. */
function kdar_import_tax_attribute( $taxonomy, $term_id, $position ) {
	$attr = new WC_Product_Attribute();
	$attr->set_id( wc_attribute_taxonomy_id_by_name( $taxonomy ) );
	$attr->set_name( $taxonomy );
	$attr->set_options( array( $term_id ) );
	$attr->set_position( $position );
	$attr->set_visible( true );
	$attr->set_variation( false );
	return $attr;
}

$created  = 0;
$skipped  = 0;
$new_tag  = get_term_by( 'slug', 'new', 'product_tag' );
$new_id   = $new_tag ? (int) $new_tag->term_id : (int) ( wp_insert_term( 'New & notable', 'product_tag', array( 'slug' => 'new' ) )['term_id'] ?? 0 );
foreach ( $data['products'] as $i => $row ) {
	if ( wc_get_product_id_by_sku( $row['sku'] ) ) {
		++$skipped;
		continue;
	}
	$product = new WC_Product_Simple();
	$product->set_name( $row['name'] );
	$product->set_sku( $row['sku'] );
	$product->set_status( 'publish' );
	$product->set_catalog_visibility( 'visible' );
	$product->set_regular_price( (string) $row['price'] );
	$product->set_manage_stock( false );
	$product->set_stock_status( 'instock' );
	$product->set_category_ids( array( $cats[ $row['category'] ] ) );
	if ( $i < 8 && $new_id ) {
		$product->set_tag_ids( array( $new_id ) );
	}
	$attributes = array();
	$pos        = 0;
	if ( ! empty( $row['family'] ) ) {
		$attributes['pa_fragrance-family'] = kdar_import_tax_attribute( 'pa_fragrance-family', kdar_import_term( 'pa_fragrance-family', $row['family'], $row['family_ar'] ?? '' ), $pos++ );
	}
	if ( ! empty( $row['occasion'] ) ) {
		$attributes['pa_occasion'] = kdar_import_tax_attribute( 'pa_occasion', kdar_import_term( 'pa_occasion', $row['occasion'], $row['occasion_ar'] ?? '' ), $pos++ );
	}
	if ( ! empty( $row['concentration'] ) ) {
		$attributes['concentration'] = kdar_import_local_attribute( 'Concentration', array( $row['concentration'] ), $pos++ );
	}
	foreach ( array( 'top' => 'Top Notes', 'heart' => 'Heart Notes', 'base' => 'Base Notes' ) as $key => $label ) {
		if ( ! empty( $row[ $key ] ) ) {
			$attributes[ sanitize_title( $label ) ] = kdar_import_local_attribute( $label, $row[ $key ], $pos++ );
		}
	}
	$product->set_attributes( $attributes );
	$product->update_meta_data( '_kdar_name_ar', $row['name_ar'] );
	$product->update_meta_data( '_kdar_reference', wp_json_encode( $row['reference'], JSON_UNESCAPED_UNICODE ) );
	$product->update_meta_data( '_kdar_source', $data['source'] );
	$product->save();
	++$created;
}

// The placeholder products go to the Trash (recoverable from Products > Trash).
$trashed = 0;
foreach ( array( 'KD-SAMPLE-PERFUME-VAR', 'KD-SAMPLE-PERFUME', 'KD-SAMPLE-LIPSTICK', 'KD-SAMPLE-CREAM', 'KD-SAMPLE-SOLDOUT', 'KD-SAMPLE-LONGNAME', 'KD-SAMPLE-GIFT' ) as $sku ) {
	$id = wc_get_product_id_by_sku( $sku );
	if ( $id && 'trash' !== get_post_status( $id ) ) {
		wp_trash_post( $id );
		++$trashed;
	}
}

// Filter terms the theme made for the samples, now without products, are removed (data terms with products stay).
// A product in any state other than the Trash keeps its terms: a draft, pending, scheduled or private product counts.
$removed = array();
foreach ( array( 'pa_fragrance-family' => array( 'Floral', 'Woody', 'Oriental', 'Fresh' ), 'pa_occasion' => array( 'Day', 'Evening', 'Special occasion' ) ) as $tax => $names ) {
	foreach ( $names as $name ) {
		$term = get_term_by( 'name', $name, $tax );
		if ( ! $term ) {
			continue;
		}
		$live = get_posts( array( 'post_type' => 'product', 'post_status' => array( 'publish', 'draft', 'pending', 'future', 'private' ), 'numberposts' => 1, 'fields' => 'ids', 'tax_query' => array( array( 'taxonomy' => $tax, 'terms' => (int) $term->term_id ) ) ) );
		if ( ! $live ) {
			wp_delete_term( (int) $term->term_id, $tax );
			$removed[] = "$tax:$name";
		}
	}
}

wc_delete_product_transients();
WP_CLI::log( sprintf( 'created: %d, already there: %d, samples trashed: %d, sample terms removed: %s', $created, $skipped, $trashed, $removed ? implode( ', ', $removed ) : 'none' ) );
WP_CLI::success( 'Import done.' );
