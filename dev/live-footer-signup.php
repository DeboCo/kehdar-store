<?php
/**
 * ONE-OFF for the LIVE store: the footer sign-up (owner 2026-12-13, spec 2026-12-13-footer-signup-design.md).
 * Run with WP-CLI after the theme with inc/news.php is deployed and active:
 *   wp eval-file /path/to/dev/live-footer-signup.php --path=/path/to/wordpress
 * dev/seed.php must sit next to this file (only its functions are used; kdar_seed() is not run).
 *
 * What it does, and only this. Running it again changes nothing.
 *  1. Lets customers create an account on My account, choosing their own password (DW23).
 *  2. Puts the Cookies Policy text into the cookies-policy page, only while that page still holds its old placeholder;
 *     a page staff wrote on is left alone (warning).
 * The footer pages online-benefits and user-content-terms already exist on live (checked 2026-12-13) and are not touched.
 */
require_once __DIR__ . '/seed.php';

if ( ! function_exists( 'kdar_cookies_policy_content' ) || ! function_exists( 'kdar_news_opt_in' ) ) {
	WP_CLI::error( 'Needs dev/seed.php next to this file and the kdar theme with inc/news.php active.' );
}

foreach ( array( 'woocommerce_enable_myaccount_registration' => 'yes', 'woocommerce_registration_generate_password' => 'no' ) as $kdar_option => $kdar_value ) {
	$kdar_before = get_option( $kdar_option );
	if ( $kdar_before === $kdar_value ) {
		WP_CLI::log( "$kdar_option already $kdar_value." );
	} else {
		update_option( $kdar_option, $kdar_value );
		WP_CLI::log( "$kdar_option: " . var_export( $kdar_before, true ) . " -> $kdar_value" );
	}
}

$kdar_page = get_page_by_path( 'cookies-policy', OBJECT, 'page' );
if ( ! $kdar_page ) {
	WP_CLI::warning( 'No cookies-policy page: nothing written.' );
} elseif ( false !== strpos( $kdar_page->post_content, 'wp_woocommerce_session_' ) ) {
	WP_CLI::log( 'cookies-policy already holds the policy text.' );
} elseif ( false === strpos( $kdar_page->post_content, 'The cookies policy will be supplied by K.DAR.' ) ) {
	WP_CLI::warning( 'cookies-policy has text that is not the old placeholder: left alone.' );
} else {
	$kdar_id = wp_update_post(
		array(
			'ID'           => $kdar_page->ID,
			'post_title'   => 'Cookies Policy',
			'post_content' => wp_slash( kdar_cookies_policy_content() ),
		),
		true
	);
	if ( is_wp_error( $kdar_id ) ) {
		WP_CLI::error( 'cookies-policy: ' . $kdar_id->get_error_message() );
	}
	WP_CLI::log( 'cookies-policy: policy text written (old content kept as a revision).' );
}
WP_CLI::success( 'Done.' );
