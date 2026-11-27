<?php
/**
 * K.DAR theme bootstrap.
 *
 * @package kdar
 */

add_action(
	'wp_enqueue_scripts',
	function () {
		$version = wp_get_theme()->get( 'Version' );
		wp_enqueue_style( 'kdar-style', get_stylesheet_uri(), array(), $version );
		wp_enqueue_style( 'kdar-header', get_theme_file_uri( 'assets/css/header.css' ), array( 'kdar-style' ), $version );
		// Absolute URL: a relative url() in a custom property would resolve against whichever stylesheet uses it.
		wp_add_inline_style( 'kdar-style', ':root{--kdar-pattern:url("' . esc_url_raw( get_theme_file_uri( 'assets/brand/pattern-tile.svg' ) ) . '")}' );
	}
);
