<?php
/**
 * K.DAR theme bootstrap.
 *
 * @package kdar
 */

add_action(
	'wp_enqueue_scripts',
	function () {
		// filemtime() versions bust caches whenever a file changes.
		wp_enqueue_style( 'kdar-style', get_stylesheet_uri(), array(), (string) filemtime( get_theme_file_path( 'style.css' ) ) );
		foreach ( array( 'header', 'footer', 'banner', 'home', 'shop', 'product', 'cart', 'pages' ) as $kdar_css ) {
			wp_enqueue_style( 'kdar-' . $kdar_css, get_theme_file_uri( 'assets/css/' . $kdar_css . '.css' ), array( 'kdar-style' ), (string) filemtime( get_theme_file_path( 'assets/css/' . $kdar_css . '.css' ) ) );
		}
		// Absolute URL: a relative url() in a custom property would resolve against whichever stylesheet uses it.
		wp_add_inline_style( 'kdar-style', ':root{--kdar-pattern:url("' . esc_url_raw( get_theme_file_uri( 'assets/brand/pattern-tile.svg' ) ) . '");--kdar-illustration:url("' . esc_url_raw( get_theme_file_uri( 'assets/brand/illustration.svg' ) ) . '")}' );
	}
);

/**
 * Staff view: placeholders and drafts carry signs ("Photo goes here", "Draft for K.DAR to review", crop marks) that
 * tell editors what still needs content. Shoppers never see them; they get the brand pattern and the page as it is.
 */
function kdar_staff_view() {
	return is_user_logged_in() && current_user_can( 'edit_pages' );
}
add_filter(
	'body_class',
	function ( $classes ) {
		if ( kdar_staff_view() ) {
			$classes[] = 'kdar-staff-view';
		}
		return $classes;
	}
);
add_filter(
	'render_block_core/paragraph',
	function ( $content ) {
		return ( false !== strpos( $content, 'kdar-draft-notice' ) && ! kdar_staff_view() ) ? '' : $content;
	}
);

/**
 * Header controls read "Account" and "Bag" with an icon, as in the design.
 * WooCommerce's account block says "Login" when logged out, and its cart button has no text.
 */
add_filter(
	'render_block',
	function ( $content, $block ) {
		if ( 'woocommerce/customer-account' === $block['blockName'] ) {
			// Translated by WooCommerce on the Arabic site.
			return preg_replace( '#(<span class="label">).*?(</span>)#s', '$1' . kdar_e( 'Account', 'الحساب' ) . '$2', $content, 1 );
		}
		if ( 'woocommerce/mini-cart' === $block['blockName'] ) {
			$label = '<span class="kdar-cart-label">' . kdar_e( 'Bag', 'الحقيبة' ) . '</span>';
			return preg_replace( '#(wc-block-mini-cart__quantity-badge.*?</span>\s*</span>)#s', '$1' . $label, $content, 1 );
		}
		return $content;
	},
	10,
	2
);

/**
 * One editable menu, two navigation blocks.
 *
 * The header has a phone navigation (menu button, overlay) before the logo and a desktop navigation after
 * the cart, so Tab follows the visual order at every width. Neither block has items or a ref in
 * parts/header.html: core's navigation block then uses the most recently published wp_navigation post,
 * in the Site Editor and on the front end alike. That post, "K.DAR primary menu", is created once
 * (theme activation, or the dev seed) and is edited under Appearance > Editor > Navigation.
 * The front end only reads; it never creates the menu.
 */
function kdar_create_primary_menu() {
	if ( get_option( 'kdar_primary_menu_created' ) ) {
		return; // Created before; staff may have renamed or deleted it on purpose.
	}
	$existing = get_posts(
		array(
			'post_type'   => 'wp_navigation',
			'post_status' => 'any',
			'name'        => 'kdar-primary-menu',
			'numberposts' => 1,
			'fields'      => 'ids',
		)
	);
	if ( $existing ) {
		update_option( 'kdar_primary_menu_created', 1 );
		return;
	}
	$content = implode(
		"

",
		array_map(
			static function ( $item ) {
				return kdar_nav_link_markup( $item[0], $item[1], $item[2] );
			},
			kdar_primary_menu_items()
		)
	);
	$id      = wp_insert_post(
		array(
			'post_type'    => 'wp_navigation',
			'post_status'  => 'publish',
			'post_title'   => 'K.DAR primary menu',
			'post_name'    => 'kdar-primary-menu',
			'post_content' => $content,
		)
	);
	if ( $id && ! is_wp_error( $id ) ) {
		update_option( 'kdar_primary_menu_created', 1 );
	}
}
add_action( 'after_switch_theme', 'kdar_create_primary_menu' );

/**
 * The phone menu drawer (header.css draws it, menu.js runs the Explore panel). Read-only: it only edits rendered HTML.
 *  - A top bar: a Home icon at the start (the close X sits at the end), so the list itself drops its Home row.
 *  - Product search under it, then the menu.
 *  - The Explore row opens a panel of the shop's collections (All, New & Notable, each collection) with a Back
 *    button. The row keeps its link in the markup (the desktop menu and any script without the panel use it); in the
 *    drawer a button with the same label stands in for it.
 */
add_filter(
	'render_block',
	function ( $content, $block ) {
		if ( 'core/navigation' !== $block['blockName'] || false === strpos( $block['attrs']['className'] ?? '', 'kdar-menu-phone' ) ) {
			return $content;
		}
		$path = static function ( $url ) {
			return trim( (string) wp_parse_url( (string) $url, PHP_URL_PATH ), '/' );
		};
		$home = $path( home_url( '/' ) );
		$shop = $path( function_exists( 'wc_get_page_permalink' ) ? wc_get_page_permalink( 'shop' ) : home_url( '/shop/' ) );

		// Mark the Home and Explore rows (by address, so a relabelled item keeps its place).
		$tags  = new WP_HTML_Tag_Processor( $content );
		$found = array();
		while ( $tags->next_tag() ) {
			if ( 'LI' === $tags->get_tag() && $tags->has_class( 'wp-block-navigation-item' ) ) {
				$tags->set_bookmark( 'li' );
				continue;
			}
			if ( 'A' !== $tags->get_tag() || ! $tags->has_class( 'wp-block-navigation-item__content' ) || ! $tags->has_bookmark( 'li' ) ) {
				continue;
			}
			$at  = $path( $tags->get_attribute( 'href' ) );
			$cls = $at === $home && ! isset( $found['home'] ) ? 'home' : ( $at === $shop && ! isset( $found['explore'] ) ? 'explore' : '' );
			if ( $cls ) {
				$found[ $cls ] = true;
				$tags->seek( 'li' );
				$tags->add_class( 'kdar-nav-' . $cls );
				$tags->next_tag(); // back past the link
			}
			$tags->release_bookmark( 'li' );
		}
		$content = $tags->get_updated_html();

		$chevron = '<svg class="kdar-nav-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" focusable="false"><path d="M9 5l7 7-7 7"/></svg>';
		$sub     = '';
		if ( isset( $found['explore'] ) && function_exists( 'kdar_collection_links' ) ) {
			$label = '';
			// The Explore row: its button and the panel carry the row's own label.
			$content = preg_replace_callback(
				'#(<li class="[^"]*\bkdar-nav-explore\b[^"]*"[^>]*>\s*<a\b[^>]*>.*?</a>)#s',
				static function ( $m ) use ( &$label, $chevron ) {
					$label = preg_match( '#<span class="wp-block-navigation-item__label">(.*?)</span>#s', $m[1], $l ) ? trim( wp_strip_all_tags( $l[1] ) ) : '';
					return $m[1] . '<button type="button" class="kdar-nav-more" aria-expanded="false" aria-controls="kdar-nav-explore"><span>' . esc_html( $label ) . '</span>' . $chevron . '</button>';
				},
				$content,
				1
			);
			$rows = '';
			foreach ( kdar_collection_links() as $item ) {
				$rows .= '<li><a class="kdar-nav-sub__link" href="' . esc_url( $item[1] ) . '"' . ( $item[2] ? ' aria-current="page"' : '' ) . '>' . esc_html( $item[0] ) . '</a></li>';
			}
			$sub = '<div class="kdar-nav-sub" id="kdar-nav-explore" role="group" aria-labelledby="kdar-nav-explore-title">'
				. '<div class="kdar-nav-top"><button type="button" class="kdar-nav-back">' . str_replace( 'M9 5l7 7-7 7', 'M15 5l-7 7 7 7', $chevron ) . '<span>' . kdar_e( 'Back', 'رجوع' ) . '</span></button></div>'
				. '<h2 class="kdar-nav-sub__title" id="kdar-nav-explore-title">' . esc_html( $label ) . '</h2>'
				. '<ul class="kdar-nav-sub__list">' . $rows . '</ul></div>';
		}

		$top = '<div class="kdar-nav-top"><a class="kdar-nav-homeicon" href="' . esc_url( home_url( '/' ) ) . '" aria-label="' . esc_attr( kdar_t( 'Home', 'الرئيسية' ) ) . '">'
			. '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3.5 10.5L12 4l8.5 6.5"/><path d="M5.5 9v11h13V9"/><path d="M10 20v-6h4v6"/></svg></a></div>';

		$search = render_block(
			array(
				'blockName'    => 'core/search',
				'attrs'        => array(
					'label'         => kdar_t( 'Search products', 'ابحث عن منتج' ),
					'showLabel'     => false,
					'placeholder'   => kdar_t( 'Search products', 'ابحث عن منتج' ),
					'buttonText'    => kdar_t( 'Search', 'بحث' ),
					'buttonUseIcon' => true,
					'query'         => array( 'post_type' => 'product' ),
					'namespace'     => 'woocommerce/product-search',
					'className'     => 'kdar-nav-search',
				),
				'innerBlocks'  => array(),
				'innerHTML'    => '',
				'innerContent' => array(),
			)
		);
		// The panel goes just before the content (outside it, so the list can move aside under it), the top bar and
		// search at the start of the content. Callbacks, so "$1" or backslashes in the HTML are never backreferences.
		return preg_replace_callback(
			'#(<div[^>]*class="wp-block-navigation__responsive-container-content"[^>]*>)#',
			static function ( $m ) use ( $sub, $top, $search ) {
				return $sub . $m[1] . $top . $search;
			},
			$content,
			1
		);
	},
	10,
	2
);

/**
 * Cover blocks the theme dresses: the page banner, the hero and the photo/video slots.
 * Each gets a decorative brand pattern layer (never a logo) right after the cover's own overlay; CSS hides the
 * layer when staff set an image or video. Slots also get a small framed sign naming what belongs there.
 */
add_filter(
	'render_block_core/cover',
	function ( $content, $block ) {
		$class = $block['attrs']['className'] ?? '';
		$art   = '';
		if ( false !== strpos( $class, 'kdar-banner' ) ) {
			$art = '<div class="kdar-banner__art" aria-hidden="true"></div>';
		} elseif ( false !== strpos( $class, 'kdar-next' ) ) {
			$art = '<div class="kdar-next__art" aria-hidden="true"></div>';
		} elseif ( false !== strpos( $class, 'kdar-slot' ) ) {
			$art = '<div class="kdar-slot__art" aria-hidden="true"></div>';
			// The sign naming what belongs in the slot is for staff only; shoppers see the brand pattern alone.
			if ( false !== strpos( $class, 'kdar-slot--video' ) ) {
				$art = '<div class="kdar-hero__art" aria-hidden="true"></div>' . ( kdar_staff_view() ? '<p class="kdar-slot__sign">' . esc_html_x( 'Video goes here', 'media slot sign', 'kdar' ) . '</p>' : '' );
			} elseif ( false !== strpos( $class, 'kdar-slot--photo' ) && kdar_staff_view() ) {
				$art .= '<p class="kdar-slot__sign">' . esc_html_x( 'Photo goes here', 'media slot sign', 'kdar' ) . '</p>';
			}
		}
		if ( '' === $art ) {
			return $content;
		}
		return preg_replace_callback(
			'#(<span[^>]*class="wp-block-cover__background[^"]*"[^>]*></span>)#',
			static function ( $m ) use ( $art ) {
				return $m[1] . $art;
			},
			$content,
			1
		);
	},
	10,
	2
);

/**
 * srcset and sizes for a cover picture the theme ships, from its smaller copies (<name>-<width>w.webp, made by
 * dev/build-image-sizes.py). A cover crops the picture to fill its box, so on a phone a wide picture shows much
 * wider than the screen: each size below is the width the cropped picture is drawn at (measured 2026-12-08 at 390
 * and 1440 px wide), not the box width.
 *
 * @param string $file  The file name as served (hero.webp).
 * @param array  $size  getimagesize() of the original.
 * @param string $class The cover's classes.
 * @return string The attributes, with a leading space, or '' when there are no copies.
 */
function kdar_cover_srcset( $file, $size, $class ) {
	$name   = basename( $file, '.webp' );
	$copies = array();
	foreach ( (array) glob( get_theme_file_path( 'assets/images/' . $name . '-*w.webp' ) ) as $path ) {
		if ( preg_match( '/-(\d+)w\.webp$/', $path, $w ) ) {
			$copies[ (int) $w[1] ] = get_theme_file_uri( 'assets/images/' . basename( $path ) ) . ' ' . (int) $w[1] . 'w';
		}
	}
	if ( ! $copies ) {
		return '';
	}
	ksort( $copies );
	$copies[ (int) $size[0] ] = get_theme_file_uri( 'assets/images/' . $name . '.webp' ) . ' ' . (int) $size[0] . 'w';
	$wide = max( 1, $size[0] / max( 1, $size[1] ) ); // How much wider than a square box the cropped picture is drawn.
	if ( preg_match( '/\bkdar-hero\b/', $class ) ) {
		$sizes = '(max-width: 600px) 290vw, (max-width: 960px) 160vw, 100vw';
	} elseif ( preg_match( '/\bkdar-banner\b/', $class ) ) {
		// On a phone the banner is drawn about 170vw wide (cropped), which at 3x screens asked for the 2400 px
		// original. A dimmed backdrop behind text needs less: 100vw everywhere (about 2x on those phones, 1200 px copy).
		$sizes = '100vw';
	} elseif ( preg_match( '/\bkdar-house-row__media\b/', $class ) ) {
		$sizes = sprintf( '(max-width: 781px) %dvw, %dvw', ceil( 100 * $wide ), ceil( 57 * $wide ) ); // A 1:1 box on phones, 4:5 beside the text.
	} elseif ( preg_match( '/\bkdar-split__media\b/', $class ) ) {
		$sizes = sprintf( '(max-width: 960px) %dvw, %dvw', ceil( 90 * $wide ), ceil( 45 * $wide ) );
	} else {
		$sizes = '100vw';
	}
	return ' srcset="' . esc_attr( implode( ', ', $copies ) ) . '" sizes="' . esc_attr( $sizes ) . '"';
}

/**
 * Cover images the theme ships: the first hero or banner on a page is the largest paint, so it loads at once
 * with high priority; every other cover image is lazy. Width and height come from the file so the layout
 * does not shift. A cover image staff upload gets WordPress's own handling and is left alone.
 */
add_filter(
	'render_block_core/cover',
	function ( $content, $block ) {
		static $lcp_done = false;
		$class = (string) ( $block['attrs']['className'] ?? '' );
		$lcp   = (bool) preg_match( '/\bkdar-(hero|banner)\b/', $class );
		return preg_replace_callback(
			'#<img\b[^>]*wp-block-cover__image-background[^>]*>#',
			static function ( $m ) use ( &$lcp_done, $lcp, $class ) {
				$tag = $m[0];
				if ( ! preg_match( '#\ssrc="' . preg_quote( get_theme_file_uri( 'assets/images/' ), '#' ) . '([^"?]+)"#', $tag, $f ) ) {
					return $tag;
				}
				$file = get_theme_file_path( 'assets/images/' . basename( $f[1] ) );
				$size = is_readable( $file ) ? getimagesize( $file ) : false;
				$attr = '';
				if ( $size && false === strpos( $tag, ' width=' ) ) {
					$attr .= ' width="' . (int) $size[0] . '" height="' . (int) $size[1] . '"';
				}
				if ( $size && false === strpos( $tag, ' srcset=' ) ) {
					$attr .= kdar_cover_srcset( $f[1], $size, $class );
				}
				if ( $lcp && ! $lcp_done ) {
					$lcp_done = true;
					$attr    .= ' loading="eager" fetchpriority="high" decoding="async"';
				} else {
					$attr .= ' loading="lazy" decoding="async"';
				}
				return preg_replace( '#\s*/?>$#', $attr . ' />', $tag );
			},
			$content
		);
	},
	20,
	2
);

// New & notable carousel: dots and arrows are built from the product list, on the home page, The House of K.DAR page
// and the product page's You May Also Like row.
add_action(
	'wp_enqueue_scripts',
	function () {
		if ( is_front_page() || is_shop() || is_product_taxonomy() || is_search() ) {
			wp_enqueue_script( 'kdar-shop', get_theme_file_uri( 'assets/js/shop.js' ), array(), (string) filemtime( get_theme_file_path( 'assets/js/shop.js' ) ), array( 'strategy' => 'defer' ) );
		}
		// Every page has the mini-cart drawer.
		wp_enqueue_script( 'kdar-cart', get_theme_file_uri( 'assets/js/cart.js' ), array(), (string) filemtime( get_theme_file_path( 'assets/js/cart.js' ) ), array( 'strategy' => 'defer' ) );
		wp_enqueue_script( 'kdar-menu', get_theme_file_uri( 'assets/js/menu.js' ), array(), (string) filemtime( get_theme_file_path( 'assets/js/menu.js' ) ), array( 'strategy' => 'defer' ) );
		if ( is_front_page() || is_page_template( 'page-house' ) || is_product() ) {
			wp_enqueue_script( 'kdar-carousel', get_theme_file_uri( 'assets/js/carousel.js' ), array(), (string) filemtime( get_theme_file_path( 'assets/js/carousel.js' ) ), array( 'strategy' => 'defer' ) );
		}
		// Product page photos: arrows, thumbnails and Enlarge (assets/js/product-gallery.js).
		if ( is_product() ) {
			wp_enqueue_script( 'kdar-product-gallery', get_theme_file_uri( 'assets/js/product-gallery.js' ), array(), (string) filemtime( get_theme_file_path( 'assets/js/product-gallery.js' ) ), array( 'strategy' => 'defer' ) );
			wp_localize_script(
				'kdar-product-gallery',
				'kdarGallery',
				array(
					'prev'    => kdar_t( 'Previous photo', 'الصورة السابقة' ),
					'next'    => kdar_t( 'Next photo', 'الصورة التالية' ),
					'zoom'    => kdar_t( 'Enlarge photo', 'تكبير الصورة' ),
					'close'   => kdar_t( 'Close', 'إغلاق' ),
					/* translators: 1: photo number, 2: number of photos. */
					'photoOf' => kdar_t( 'Photo %1$s of %2$s', 'صورة %1$s من %2$s' ),
				)
			);
		}
		// The K.INTELLIGENCE preview card on the home page saves the answer picked there for Find Your Scent.
		if ( is_front_page() ) {
			wp_enqueue_script( 'kdar-home-advisor', get_theme_file_uri( 'assets/js/home-advisor.js' ), array(), (string) filemtime( get_theme_file_path( 'assets/js/home-advisor.js' ) ), array( 'strategy' => 'defer' ) );
		}
	}
);

require_once get_theme_file_path( 'inc/categories.php' );
require_once get_theme_file_path( 'inc/copy.php' );
require_once get_theme_file_path( 'inc/shop.php' );
require_once get_theme_file_path( 'inc/product.php' );
require_once get_theme_file_path( 'inc/pages.php' );
require_once get_theme_file_path( 'inc/checkout.php' );
require_once get_theme_file_path( 'inc/news.php' );
require_once get_theme_file_path( 'inc/closed.php' );
require_once get_theme_file_path( 'inc/speed.php' );

require_once get_theme_file_path( 'inc/motion.php' );

// Find Your Scent (K.INTELLIGENCE): storage, matching, REST and ratings.
foreach ( array( 'schema', 'engine', 'rest', 'page', 'ratings' ) as $kdar_scent_part ) {
	if ( file_exists( get_theme_file_path( "inc/scent/$kdar_scent_part.php" ) ) ) {
		require_once get_theme_file_path( "inc/scent/$kdar_scent_part.php" );
	}
}

// Browser tab icon: the K.DAR mark (unchanged brand file) until staff set a Site Icon in Settings > General.
add_action(
	'wp_head',
	function () {
		if ( ! has_site_icon() ) {
			echo '<link rel="icon" href="' . esc_url( get_theme_file_uri( 'assets/brand/logo-mark.svg' ) ) . '" type="image/svg+xml" />' . "\n";
		}
	},
	2
);

// Marks that JavaScript runs, before the first paint, so script-enhanced parts (the phone filter row, which scrolls
// sideways only with scripts) take their final shape at once instead of jumping when their script loads.
add_action(
	'wp_head',
	function () {
		echo "<script>document.documentElement.classList.add('kdar-js');</script>
";
	},
	0
);
