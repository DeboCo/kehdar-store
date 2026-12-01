<?php
/**
 * Imports the Find Your Scent matching profiles (dev/data/kscent-profiles.json, built by dev/build-kscent-import.py)
 * into the theme's profiles table, and the note labels into the option kdar_scent_note_labels.
 * Run with WP-CLI:   wp eval-file dev/import-kscent-profiles.php [path/to/kscent-profiles.json]
 * The kdar theme must be active. All rows are replaced in one transaction, so a rerun leaves the same data.
 */

if ( ! function_exists( 'kdar_scent_install' ) ) {
	WP_CLI::error( 'The kdar theme with Find Your Scent is not active.' );
}

/** Replaces the profiles table with the given file's contents; returns [profiles, note labels]. */
function kdar_scent_import_profiles( $file ) {
	global $wpdb;
	$data = json_decode( (string) file_get_contents( $file ), true );
	if ( empty( $data['profiles'] ) || ! is_array( $data['profiles'] ) ) {
		WP_CLI::error( "No profiles in $file" );
	}
	kdar_scent_install();
	$table = $wpdb->prefix . 'kdar_scent_profiles';
	$wpdb->query( 'START TRANSACTION' );
	$wpdb->query( "DELETE FROM $table" ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
	foreach ( $data['profiles'] as $profile ) {
		if ( empty( $profile['sku'] ) ) {
			$wpdb->query( 'ROLLBACK' );
			WP_CLI::error( 'A profile has no SKU; nothing was changed.' );
		}
		$ok = $wpdb->insert(
			$table,
			array(
				'sku'  => $profile['sku'],
				'data' => wp_json_encode( $profile, JSON_UNESCAPED_UNICODE ),
			)
		);
		if ( false === $ok ) {
			$wpdb->query( 'ROLLBACK' );
			WP_CLI::error( 'Could not store ' . $profile['sku'] . '; nothing was changed.' );
		}
	}
	$wpdb->query( 'COMMIT' );
	update_option( 'kdar_scent_note_labels', $data['note_labels'] ?? array(), false );
	return array( count( $data['profiles'] ), count( $data['note_labels'] ?? array() ) );
}

list( $kdar_profiles, $kdar_labels ) = kdar_scent_import_profiles( $args[0] ?? __DIR__ . '/data/kscent-profiles.json' );
WP_CLI::log( sprintf( 'profiles: %d, note labels: %d', $kdar_profiles, $kdar_labels ) );
WP_CLI::success( 'Profiles imported.' );
