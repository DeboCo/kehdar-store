<?php
/**
 * ONE-OFF migration of the LIVE store to the owner's copy document (collections, menu, teaser and footer pages).
 * Run with WP-CLI, from anywhere:
 *   wp eval-file /path/to/dev/live-migrate-collections.php --path=/path/to/wordpress
 * dev/seed.php must sit next to this file (only its functions are used; kdar_seed() is not run). The new kdar theme
 * must already be deployed and active, with WooCommerce.
 *
 * What it does, and only this. Running it again changes nothing.
 *  1. Creates the collections Perfumes, Body Mists, Body Lotions and Personalized Beauty if missing, and stores
 *     their order. Existing categories are not renamed.
 *  2. Renames the earlier sample products that still have their old default name (Sample lipstick, Sample cream,
 *     Sample gift set) and moves the sample lipstick, cream, long-name and gift set to the new collections.
 *  3. Creates the Fragrance Family and Occasion attributes (sample terms) and gives each sample product one of each.
 *     Since 2026-12-08 it also makes sure the Gender attribute has its terms Men, Women and Unisex (no product gets one).
 *  4. Removes the Cosmetics and Gifts categories only if no product is left in them (otherwise warns and keeps them).
 *  5. Renames the footer pages whose address changed (the old address then redirects), gives a footer page that still
 *     holds the old placeholder the new title and placeholder, and creates the missing footer and teaser pages. A page
 *     staff wrote on is never overwritten (the story page is left alone too).
 *  6. Converts the primary menu: removes the items the theme itself made earlier (New & notable, Perfumes, Cosmetics,
 *     Gifts, Account), relabels House of K.DAR to Our Story, adds Home, Shop, Find Your Scent, Personalized Beauty.
 *     Links staff added are left alone.
 * Live already has the seven KD-SAMPLE-* products (checked), so no new product is created; the sample step only
 * renames and moves them. The old pages online-benefits, careers, user-content-terms and cookies-policy are not touched:
 * they stay published but unlinked once the footer is updated.
 * Everything is reported at the end. Does not touch orders, customers, settings or any other content.
 */
require_once __DIR__ . '/seed.php';

if ( ! function_exists( 'kdar_ensure_categories' ) || ! function_exists( 'kdar_sync_primary_menu' ) ) {
	WP_CLI::error( 'The new kdar theme is not active (kdar_ensure_categories() is missing). Deploy it first.' );
}
if ( ! function_exists( 'wc_get_products' ) ) {
	WP_CLI::error( 'WooCommerce is not active.' );
}

$report = array();

// 1-3. Collections, attributes, products (missing ones only), then the renames and moves.
$report['collections created'] = kdar_ensure_categories();
kdar_seed_collections(); // also creates the attributes and any sample product that is missing
$report['sample products renamed or moved'] = kdar_seed_migrate_samples();

// 4. Retire Cosmetics and Gifts when empty.
$report['retired categories'] = array();
foreach ( array( 'cosmetics', 'gifts' ) as $slug ) {
	$term = get_term_by( 'slug', $slug, 'product_cat' );
	if ( ! $term ) {
		continue;
	}
	$left = wc_get_products( array( 'status' => array( 'publish', 'draft', 'pending', 'private' ), 'category' => array( $slug ), 'limit' => 1, 'return' => 'ids' ) );
	if ( $left ) {
		WP_CLI::warning( sprintf( 'Category "%s" still has products; kept. Move them, then run this again.', $slug ) );
		continue;
	}
	wp_delete_term( $term->term_id, 'product_cat' );
	$report['retired categories'][] = $slug;
}

// 5. Pages: rename, refresh untouched placeholders, create what is missing.
$report['pages renamed'] = array();
foreach ( kdar_page_renames() as $old => $new ) {
	$page = get_page_by_path( $old, OBJECT, 'page' );
	if ( ! $page || get_page_by_path( $new, OBJECT, 'page' ) ) {
		continue;
	}
	$res = wp_update_post( array( 'ID' => $page->ID, 'post_name' => $new ), true );
	if ( is_wp_error( $res ) ) {
		WP_CLI::error( 'Could not rename page ' . $old . ': ' . $res->get_error_message() );
	}
	$report['pages renamed'][] = $old . ' -> ' . $new;
}
// A footer page that still holds the old placeholder text (nobody wrote on it) gets the new title and placeholder.
$report['pages refreshed'] = array();
$footer                    = kdar_seed_footer_page_defs();
foreach ( kdar_seed_old_page_markers() as $slug => $marker ) {
	$page = get_page_by_path( $slug, OBJECT, 'page' );
	if ( ! $page || false === strpos( $page->post_content, $marker ) ) {
		continue;
	}
	$p   = $footer[ $slug ];
	$res = wp_update_post(
		array(
			'ID'           => $page->ID,
			'post_title'   => $p[0],
			'post_content' => wp_slash( kdar_seed_content( 'kdar/help-page', array( 'title' => $p[0], 'intro' => $p[1], 'heading' => $p[2], 'body' => $p[3] ) ) ),
		),
		true
	);
	if ( is_wp_error( $res ) ) {
		WP_CLI::error( 'Could not refresh page ' . $slug . ': ' . $res->get_error_message() );
	}
	$report['pages refreshed'][] = $slug;
}
$before = (int) wp_count_posts( 'page' )->publish;
kdar_seed_pages(); // creates the missing footer and teaser pages; a page that has content is never overwritten
$report['pages created'] = (int) wp_count_posts( 'page' )->publish - $before;

// 6. Menu.
$menu                     = kdar_sync_primary_menu();
$report['menu changes']   = false === $menu ? 'no "K.DAR primary menu" found, left alone' : $menu;

flush_rewrite_rules();
foreach ( $report as $k => $v ) {
	WP_CLI::log( sprintf( '%-34s %s', $k . ':', is_array( $v ) ? ( $v ? implode( ', ', $v ) : 'none' ) : $v ) );
}
WP_CLI::success( 'Migration finished.' );
