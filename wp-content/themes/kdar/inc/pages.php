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
			$items .= '<li><a href="' . esc_attr( kdar_site_link( '/' . $slug . '/' ) ) . '">' . esc_html( $label ) . '</a></li>';
		}
		$content = preg_replace( '#(<ul\b[^>]*kdar-help__list[^>]*>).*?(</ul>)#s', '$1' . $items . '$2', $content, 1 );
		$here = '';
		if ( is_singular() ) {
			$here = kdar_site_path( (string) get_permalink( get_queried_object_id() ) );
		}
		$tags = new WP_HTML_Tag_Processor( $content );
		while ( $tags->next_tag() ) {
			$tag = $tags->get_tag();
			if ( 'NAV' === $tag ) {
				$tags->set_attribute( 'aria-label', kdar_t( 'Help and information', 'المساعدة والمعلومات' ) );
			} elseif ( 'A' === $tag ) {
				$path = kdar_site_path( (string) $tags->get_attribute( 'href' ) );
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
 * Page banners (owner decision 2026-12-01): only photo banners stay (Perfumes, The House of K.DAR). A banner made of the brand
 * pattern alone (Shop, the other collections, search, the teaser and footer pages) is not shown. In its place the page
 * gets a plain text heading in ink on paper, with the banner's intro line under it (owner, 2026-12-07: shoppers need to
 * see where they are). Done when the block is shown, so saved pages need no edit.
 */
add_filter(
	'render_block_core/cover',
	function ( $content, $block ) {
		if ( false === strpos( $block['attrs']['className'] ?? '', 'kdar-banner' ) || ! empty( $block['attrs']['url'] ) ) {
			return $content;
		}
		if ( ! preg_match( '#<h1\b[^>]*>(.*?)</h1>#s', $content, $m ) ) {
			return '';
		}
		$html = '<div class="kdar-pagehead"><h1 class="kdar-pagehead__title">' . esc_html( wp_strip_all_tags( $m[1] ) ) . '</h1>';
		// The intro line, unless it is still the pattern's placeholder sentence (shown to staff only, like the draft notice).
		$placeholders = array( 'The page text will be added here.', 'Short introduction to this page.' );
		if ( preg_match( '#<p\b[^>]*kdar-banner__intro[^>]*>(.*?)</p>#s', $content, $intro ) ) {
			$text = trim( html_entity_decode( wp_strip_all_tags( $intro[1] ), ENT_QUOTES ) );
			if ( '' !== $text && ( ! in_array( $text, $placeholders, true ) || kdar_staff_view() ) ) {
				$html .= '<p class="kdar-pagehead__intro">' . esc_html( $text ) . '</p>';
			}
		}
		return $html . '</div>';
	},
	20,
	2
);

/**
 * The menu's Shop item is marked as the current section on the collection, search and product pages under it (core
 * marks only the Shop page itself), with the same gold underline as the current page.
 */
add_filter(
	'render_block_core/navigation-link',
	function ( $content, $block ) {
		$url = (string) ( $block['attrs']['url'] ?? '' );
		if ( ! function_exists( 'is_product' ) || '/shop' !== kdar_site_path( $url ) ) {
			return $content;
		}
		if ( ! ( is_product() || is_product_taxonomy() || ( is_search() && 'product' === get_query_var( 'post_type' ) ) ) ) {
			return $content;
		}
		$tags = new WP_HTML_Tag_Processor( $content );
		if ( $tags->next_tag( 'a' ) && null === $tags->get_attribute( 'aria-current' ) ) {
			$tags->add_class( 'kdar-current-section' );
		}
		return $tags->get_updated_html();
	},
	10,
	2
);

/**
 * The footer's social icons (owner 2026-12-13: Instagram, Facebook, X, TikTok, as in the reference). Icons only for
 * now: an icon whose url is '' is shown but cannot be clicked. To link one, put its address in 'url'.
 */
function kdar_social_links() {
	return array(
		array( 'key' => 'instagram', 'label' => 'Instagram', 'url' => '' ),
		array( 'key' => 'facebook', 'label' => 'Facebook', 'url' => '' ),
		array( 'key' => 'x', 'label' => 'X', 'url' => '' ),
		array( 'key' => 'tiktok', 'label' => 'TikTok', 'url' => '' ),
	);
}

/** Line icons for kdar_social_links(), drawn in the text colour (24-unit grid). */
function kdar_social_icon( $key ) {
	$paths = array(
		'instagram' => '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>',
		'facebook'  => '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8.5a.5.5 0 0 1 .5-.5Z"/>',
		'x'         => '<path d="M4 4l16 16M20 4L4 20"/>',
		'tiktok'    => '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.5 3 2.5 5 5.5 5.2"/>',
	);
	return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' . ( $paths[ $key ] ?? '' ) . '</svg>';
}
