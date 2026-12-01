<?php
/**
 * Content pages: the help side list and the page title.
 *
 * @package kdar
 */

/**
 * The help side list: the owner copy document's help pages (slug => label in the site's language).
 */
function kdar_help_links() {
	return array(
		'contact-us'         => kdar_t( 'Contact Us', 'تواصل معنا' ),
		'faqs'               => kdar_t( 'FAQs', 'الأسئلة الشائعة' ),
		'shipping-delivery'  => kdar_t( 'Shipping & Delivery', 'الشحن والتوصيل' ),
		'returns-exchanges'  => kdar_t( 'Returns & Exchanges', 'الاسترجاع والاستبدال' ),
		'visit-us'           => kdar_t( 'Visit Us', 'زرنا' ),
	);
}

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
		// The list itself comes from the theme, not the saved page: the owner copy document's help pages in the site's
		// language. Pages saved earlier with the demo's list (Help centre, Online benefits...) show the current one.
		$items = '';
		foreach ( kdar_help_links() as $slug => $label ) {
			$items .= '<li><a href="/' . esc_attr( $slug ) . '/">' . esc_html( $label ) . '</a></li>';
		}
		$content = preg_replace( '#(<ul\b[^>]*kdar-help__list[^>]*>).*?(</ul>)#s', '$1' . $items . '$2', $content, 1 );
		$here = '';
		if ( is_singular() ) {
			$here = untrailingslashit( (string) wp_parse_url( (string) get_permalink( get_queried_object_id() ), PHP_URL_PATH ) );
		}
		$tags = new WP_HTML_Tag_Processor( $content );
		while ( $tags->next_tag() ) {
			$tag = $tags->get_tag();
			if ( 'NAV' === $tag ) {
				$tags->set_attribute( 'aria-label', kdar_t( 'Help and information', 'المساعدة والمعلومات' ) );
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

/**
 * Page banners (owner decision 2026-12-01): only photo banners stay (Perfumes, Our Story). A banner made of the brand
 * pattern alone (Shop, the other collections, search, the teaser and footer pages) is not shown; its heading stays for
 * screen readers so every page keeps one h1. Done when the block is shown, so saved pages need no edit.
 */
add_filter(
	'render_block_core/cover',
	function ( $content, $block ) {
		if ( false === strpos( $block['attrs']['className'] ?? '', 'kdar-banner' ) || ! empty( $block['attrs']['url'] ) ) {
			return $content;
		}
		if ( preg_match( '#<h1\b[^>]*>(.*?)</h1>#s', $content, $m ) ) {
			return '<h1 class="kdar-sr-only">' . wp_strip_all_tags( $m[1] ) . '</h1>';
		}
		return '';
	},
	20,
	2
);
