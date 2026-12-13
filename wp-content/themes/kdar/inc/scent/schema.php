<?php
/**
 * Find Your Scent: storage and data access (spec docs/superpowers/specs/2026-12-01-find-your-scent-design.md).
 *
 * The owner's matching profiles live in their own table, one JSON row per store product (SKU = owner's PRD id), and
 * are only read on the server. Question definitions ship with the theme (questions.json, built from the handoff).
 *
 * @package kdar
 */

const KDAR_SCENT_DB_VERSION = '2'; // 2: ratings table

/** Creates or updates the Find Your Scent tables. */
function kdar_scent_install() {
	global $wpdb;
	require_once ABSPATH . 'wp-admin/includes/upgrade.php';
	$charset = $wpdb->get_charset_collate();
	dbDelta(
		"CREATE TABLE {$wpdb->prefix}kdar_scent_profiles (
  sku varchar(32) NOT NULL,
  data longtext NOT NULL,
  PRIMARY KEY  (sku)
) $charset;"
	);
	dbDelta(
		"CREATE TABLE {$wpdb->prefix}kdar_scent_ratings (
  id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  user_id bigint(20) unsigned NOT NULL,
  product_id bigint(20) unsigned NOT NULL,
  stars tinyint(3) unsigned NOT NULL,
  comment text NULL,
  created_at datetime NOT NULL,
  updated_at datetime NOT NULL,
  PRIMARY KEY  (id),
  UNIQUE KEY user_product (user_id,product_id),
  KEY product_id (product_id)
) $charset;"
	);
	update_option( 'kdar_scent_db_version', KDAR_SCENT_DB_VERSION, true );
}
add_action( 'after_switch_theme', 'kdar_scent_install' );
add_action(
	'init',
	function () {
		if ( (string) get_option( 'kdar_scent_db_version' ) !== KDAR_SCENT_DB_VERSION ) {
			kdar_scent_install();
		}
	}
);

/**
 * All matching profiles, keyed by SKU (decoded once per request).
 *
 * @return array<string, array>
 */
function kdar_scent_profiles() {
	static $profiles = null;
	if ( null === $profiles ) {
		global $wpdb;
		$profiles = array();
		$table    = $wpdb->prefix . 'kdar_scent_profiles';
		if ( $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $table ) ) === $table ) {
			foreach ( (array) $wpdb->get_results( "SELECT sku, data FROM $table", ARRAY_A ) as $row ) { // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
				$data = json_decode( (string) $row['data'], true );
				if ( is_array( $data ) ) {
					$profiles[ $row['sku'] ] = $data;
				}
			}
		}
	}
	return $profiles;
}

/** Note labels (note id => {en, ar, aliases_ar}). */
function kdar_scent_note_labels() {
	$labels = get_option( 'kdar_scent_note_labels', array() );
	return is_array( $labels ) ? $labels : array();
}

/** Question definitions (quick and deep sets, texts and options in English and Arabic). */
function kdar_scent_questions() {
	static $questions = null;
	if ( null === $questions ) {
		$questions = json_decode( (string) file_get_contents( __DIR__ . '/questions.json' ), true );
		$questions = is_array( $questions ) ? $questions : array( 'quick' => array(), 'deep' => array(), 'questions' => array() );
	}
	return $questions;
}

/**
 * Catalog products that may be suggested: public, priced, in stock, with a matching profile.
 * Check stock and catalog visibility together once per request.
 *
 * @return array<string, int> SKU => product id.
 */
function kdar_scent_eligible() {
	global $wpdb;
	static $cache = null;
	if ( null !== $cache ) {
		return $cache;
	}
	$profiles = kdar_scent_profiles();
	if ( ! $profiles || ! function_exists( 'wc_get_product_visibility_term_ids' ) ) {
		return array();
	}
	$visibility = wc_get_product_visibility_term_ids();
	$rows       = $wpdb->get_results(
		$wpdb->prepare(
			"SELECT l.sku, l.product_id FROM {$wpdb->prefix}wc_product_meta_lookup l
			 INNER JOIN {$wpdb->posts} p ON p.ID = l.product_id
			 WHERE p.post_type = 'product' AND p.post_status = 'publish' AND p.post_password = ''
			 AND l.stock_status = 'instock' AND l.max_price > 0
			 AND NOT EXISTS (
				SELECT 1 FROM {$wpdb->term_relationships} tr
				WHERE tr.object_id = p.ID AND tr.term_taxonomy_id = %d
			 )",
			$visibility['exclude-from-catalog']
		),
		ARRAY_A
	);
	$out = array();
	foreach ( (array) $rows as $row ) {
		if ( isset( $profiles[ $row['sku'] ] ) ) {
			$out[ $row['sku'] ] = (int) $row['product_id'];
		}
	}
	$cache = $out;
	return $out;
}
