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
	}
);
