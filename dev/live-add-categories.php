<?php
/**
 * ONE-OFF, for the live store (run with WP-CLI from the WordPress folder):
 *   wp eval-file /path/to/dev/live-add-categories.php --path=/path/to/wordpress
 * (dev/seed.php must sit next to this file; only its functions are used, kdar_seed() is not run.)
 *
 * Adds the K.DAR house categories that are missing (in order), one neutral "Sample ..." product in each new
 * category that has none, and the missing primary menu items. Nothing is renamed, removed, moved or duplicated:
 * running it twice changes nothing the second time. Needs the kdar theme active and WooCommerce.
 */
require_once __DIR__ . '/seed.php';

if ( ! function_exists( 'kdar_ensure_categories' ) ) {
	WP_CLI::error( 'The kdar theme is not active (kdar_ensure_categories() is missing).' );
}
kdar_seed_category_samples();
$added = kdar_sync_primary_menu();
if ( false === $added ) {
	WP_CLI::warning( 'No "K.DAR primary menu" found; the menu was left alone.' );
} else {
	WP_CLI::success( sprintf( 'Categories and sample products are in place; %d menu item(s) added.', $added ) );
}
