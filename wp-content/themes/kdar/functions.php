<?php
/**
 * K.DAR theme bootstrap.
 *
 * @package kdar
 */

add_action(
	'wp_enqueue_scripts',
	function () {
		wp_enqueue_style( 'kdar-style', get_stylesheet_uri(), array(), wp_get_theme()->get( 'Version' ) );
		// Absolute URL: a relative url() in a custom property would resolve against whichever stylesheet uses it.
		wp_add_inline_style( 'kdar-style', ':root{--kdar-pattern:url("' . esc_url( get_theme_file_uri( 'assets/brand/pattern-tile.svg' ) ) . '")}' );
	}
);
