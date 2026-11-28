<?php
/**
 * Content pages: the help side list and the page title.
 *
 * @package kdar
 */

/**
 * The help side list is a navigation landmark with a name, and the link of the page being viewed is marked
 * aria-current="page". Done when the block is shown, so the saved content stays plain and editable.
 */
add_filter(
	'render_block_core/group',
	function ( $content, $block ) {
		if ( false === strpos( $block['attrs']['className'] ?? '', 'kdar-help__nav' ) ) {
			return $content;
		}
		$here = '';
		if ( is_singular() ) {
			$here = untrailingslashit( (string) wp_parse_url( (string) get_permalink( get_queried_object_id() ), PHP_URL_PATH ) );
		}
		$tags = new WP_HTML_Tag_Processor( $content );
		while ( $tags->next_tag() ) {
			$tag = $tags->get_tag();
			if ( 'NAV' === $tag ) {
				$tags->set_attribute( 'aria-label', __( 'Help and information', 'kdar' ) );
			} elseif ( 'A' === $tag ) {
				$path = untrailingslashit( (string) wp_parse_url( (string) $tags->get_attribute( 'href' ), PHP_URL_PATH ) );
				if ( '' !== $here && $path === $here ) {
					$tags->set_attribute( 'aria-current', 'page' );
				}
			}
		}
		return $tags->get_updated_html();
	},
	10,
	2
);

/**
 * A page that opens with the page banner already has its heading (the banner's h1), so the template's page
 * title steps aside. Any other page (a new page, My account) keeps its title as the h1.
 */
add_filter(
	'render_block_core/post-title',
	function ( $content, $block ) {
		if ( false !== strpos( $block['attrs']['className'] ?? '', 'kdar-pagetitle' ) && is_singular( 'page' ) ) {
			$post = get_post();
			if ( $post && false !== strpos( $post->post_content, 'kdar-banner' ) ) {
				return '';
			}
		}
		return $content;
	},
	10,
	2
);
