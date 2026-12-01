<?php
/**
 * ONE-OFF rollout of Find Your Scent on the live store (plan docs/superpowers/plans/2026-12-01-find-your-scent.md,
 * Task 7). The new kdar theme must already be deployed. Run with WP-CLI:
 *   wp eval-file dev/live-find-your-scent.php [path/to/kscent-profiles.json]
 * It creates or updates the Find Your Scent tables, imports the matching profiles (all rows replaced; see
 * dev/import-kscent-profiles.php, which must sit next to this file), backs up the current find-your-scent page
 * content to ~/kdar-backups/fys-page-<UTC>.html, and replaces it with the kdar/find-your-scent pattern.
 * Running it again re-imports the same profiles and leaves the page alone ("already new").
 */

if ( ! function_exists( 'kdar_scent_install' ) ) {
	WP_CLI::error( 'The kdar theme with Find Your Scent is not active. Deploy it first.' );
}
kdar_scent_install();

$args = array( $args[0] ?? __DIR__ . '/data/kscent-profiles.json' );
require __DIR__ . '/import-kscent-profiles.php'; // Logs "profiles: N, note labels: M".

$kdar_page = get_page_by_path( 'find-your-scent' );
if ( ! $kdar_page ) {
	WP_CLI::error( 'There is no find-your-scent page.' );
}
if ( false !== strpos( (string) $kdar_page->post_content, 'data-kdar-scent' ) ) {
	WP_CLI::log( 'page: already new' );
	WP_CLI::success( 'Find Your Scent is in place.' );
	return;
}
$kdar_pattern = WP_Block_Patterns_Registry::get_instance()->get_registered( 'kdar/find-your-scent' );
if ( empty( $kdar_pattern['content'] ) || false === strpos( $kdar_pattern['content'], 'data-kdar-scent' ) ) {
	WP_CLI::error( 'The kdar/find-your-scent pattern is not registered; clear the site transients (wp transient delete --all --network) and run again.' );
}
$kdar_dir = rtrim( (string) getenv( 'HOME' ), '/' ) . '/kdar-backups';
wp_mkdir_p( $kdar_dir );
$kdar_backup = $kdar_dir . '/fys-page-' . gmdate( 'Ymd-His' ) . '.html';
if ( false === file_put_contents( $kdar_backup, (string) $kdar_page->post_content ) ) {
	WP_CLI::error( "Could not write the backup $kdar_backup; nothing was changed." );
}
// WP-CLI runs without a user, so the content filter (kses) would strip the pattern's <noscript> fallback.
kses_remove_filters();
$kdar_done = wp_update_post(
	array(
		'ID'           => $kdar_page->ID,
		'post_content' => wp_slash( $kdar_pattern['content'] ),
	),
	true
);
if ( is_wp_error( $kdar_done ) ) {
	WP_CLI::error( 'Could not update the page: ' . $kdar_done->get_error_message() . " (backup: $kdar_backup)" );
}
clean_post_cache( $kdar_page->ID );
$kdar_saved = (string) get_post_field( 'post_content', $kdar_page->ID );
if ( false === strpos( $kdar_saved, 'data-kdar-scent' ) || false === strpos( $kdar_saved, '<noscript>' ) ) {
	wp_update_post( array( 'ID' => $kdar_page->ID, 'post_content' => wp_slash( (string) file_get_contents( $kdar_backup ) ) ) );
	WP_CLI::error( "The saved page lost its advisor markup; the previous content was restored from $kdar_backup." );
}
WP_CLI::log( "page: replaced (backup: $kdar_backup)" );
WP_CLI::success( 'Find Your Scent is in place.' );
