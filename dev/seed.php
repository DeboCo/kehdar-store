<?php
/**
 * Seed data for the local K.DAR sites. DEV ONLY: never run this on the live store.
 * Idempotent: safe to run on every boot (existing products, and pages that have content, are left alone).
 * Run inside WordPress with WooCommerce active.
 */

function kdar_seed_term( $name, $slug, $taxonomy, $parent = 0 ) {
	$existing = get_term_by( 'slug', $slug, $taxonomy );
	if ( $existing ) {
		return (int) $existing->term_id;
	}
	$res = wp_insert_term( $name, $taxonomy, array( 'slug' => $slug, 'parent' => $parent ) );
	if ( is_wp_error( $res ) ) {
		throw new RuntimeException( sprintf( 'Seed: could not create %s "%s": %s', $taxonomy, $slug, $res->get_error_message() ) );
	}
	return (int) $res['term_id'];
}

function kdar_seed_attribute( $label, $slug, array $terms ) {
	if ( ! wc_attribute_taxonomy_id_by_name( $slug ) ) {
		wc_create_attribute( array( 'name' => $label, 'slug' => $slug, 'type' => 'select', 'order_by' => 'menu_order', 'has_archives' => false ) );
		delete_transient( 'wc_attribute_taxonomies' );
		WC_Cache_Helper::invalidate_cache_group( 'woocommerce-attributes' );
	}
	$tax = wc_attribute_taxonomy_name( $slug );
	if ( ! taxonomy_exists( $tax ) ) {
		register_taxonomy( $tax, array( 'product' ), array( 'hierarchical' => false, 'show_ui' => false, 'query_var' => true, 'rewrite' => false ) );
	}
	// Terms keep the order given here ("50 ml" before "100 ml"), which the product page chips follow.
	// A term is "English" or array( "English", "Arabic" ): the slug always comes from the English, the name from the site language.
	foreach ( $terms as $i => $t ) {
		$en      = is_array( $t ) ? $t[0] : $t;
		$term_id = kdar_seed_term( is_array( $t ) && kdar_is_ar() ? $t[1] : $en, sanitize_title( $en ), $tax );
		update_term_meta( $term_id, 'order_' . $tax, $i );
	}
}

/**
 * Stores the order of an attribute's terms under the term meta key WooCommerce sorts by ("order"), so a filter that
 * lists terms in menu order shows them as given here. Terms are matched by slug; a missing one is skipped.
 */
function kdar_seed_term_order( $slug, array $term_slugs ) {
	$tax = wc_attribute_taxonomy_name( $slug );
	foreach ( $term_slugs as $i => $term_slug ) {
		$term = get_term_by( 'slug', $term_slug, $tax );
		if ( $term ) {
			update_term_meta( (int) $term->term_id, 'order', $i );
		}
	}
}

function kdar_seed_attr_object( $slug, array $term_names, $variation ) {
	$tax  = wc_attribute_taxonomy_name( $slug );
	$attr = new WC_Product_Attribute();
	$attr->set_id( wc_attribute_taxonomy_id_by_name( $slug ) );
	$attr->set_name( $tax );
	$ids = array();
	foreach ( $term_names as $n ) {
		$ids[] = (int) get_term_by( 'slug', sanitize_title( $n ), $tax )->term_id;
	}
	$attr->set_options( $ids );
	$attr->set_visible( true );
	$attr->set_variation( $variation );
	return $attr;
}

function kdar_seed_variable( $sku, $name, $cat, $tags, $attr_slug, array $options, array $prices ) {
	if ( wc_get_product_id_by_sku( $sku ) ) {
		return;
	}
	$p = new WC_Product_Variable();
	$p->set_name( $name );
	$p->set_sku( $sku );
	$p->set_status( 'publish' );
	$p->set_attributes( array( kdar_seed_attr_object( $attr_slug, $options, true ) ) );
	$p->set_category_ids( array( $cat ) );
	$p->set_tag_ids( $tags );
	$p->save();
	$tax = wc_attribute_taxonomy_name( $attr_slug );
	foreach ( $options as $i => $opt ) {
		$v = new WC_Product_Variation();
		$v->set_parent_id( $p->get_id() );
		$v->set_attributes( array( $tax => sanitize_title( $opt ) ) );
		$v->set_regular_price( $prices[ $i ] );
		$v->set_manage_stock( false );
		$v->set_stock_status( 'instock' );
		$v->save();
	}
	WC_Product_Variable::sync( $p->get_id() );
}

function kdar_seed_simple( $sku, $name, $price, $cat, $tags, $stock = 'instock' ) {
	if ( wc_get_product_id_by_sku( $sku ) ) {
		return;
	}
	$p = new WC_Product_Simple();
	$p->set_name( $name );
	$p->set_sku( $sku );
	$p->set_status( 'publish' );
	$p->set_regular_price( $price );
	$p->set_manage_stock( false );
	$p->set_stock_status( $stock );
	$p->set_category_ids( array( $cat ) );
	$p->set_tag_ids( $tags );
	$p->save();
}

/**
 * Adds a visible, non-variation attribute (e.g. Gender) to an existing seeded product. Idempotent.
 * The shop filters need products carrying terms for every filter.
 */
function kdar_seed_add_attribute( $sku, $attr_slug, array $term_names ) {
	$id = wc_get_product_id_by_sku( $sku );
	if ( ! $id ) {
		throw new RuntimeException( 'Seed: no product with SKU ' . $sku );
	}
	$p   = wc_get_product( $id );
	$tax = wc_attribute_taxonomy_name( $attr_slug );
	$all = $p->get_attributes();
	if ( isset( $all[ $tax ] ) ) {
		return;
	}
	$all[ $tax ] = kdar_seed_attr_object( $attr_slug, $term_names, false );
	$p->set_attributes( $all );
	$p->save();
}

function kdar_seed_shipping() {
	foreach ( WC_Shipping_Zones::get_zones() as $z ) {
		if ( 'Egypt' === $z['zone_name'] ) {
			return;
		}
	}
	$zone = new WC_Shipping_Zone();
	$zone->set_zone_name( 'Egypt' );
	$zone->add_location( 'EG', 'country' );
	$zone->save();
	$free = $zone->add_shipping_method( 'free_shipping' );
	update_option( 'woocommerce_free_shipping_' . $free . '_settings', array( 'title' => 'Free shipping', 'requires' => 'min_amount', 'min_amount' => '1500', 'ignore_discounts' => 'no' ) );
	$flat = $zone->add_shipping_method( 'flat_rate' );
	update_option( 'woocommerce_flat_rate_' . $flat . '_settings', array( 'title' => 'Flat rate', 'tax_status' => 'none', 'cost' => '75' ) );
}

/**
 * The content of a theme pattern with nested pattern references expanded. Fails loudly if it is missing.
 */
function kdar_seed_pattern( $slug ) {
	$p = WP_Block_Patterns_Registry::get_instance()->get_registered( $slug );
	if ( ! $p || empty( $p['content'] ) ) {
		throw new RuntimeException( 'Seed: pattern not found: ' . $slug );
	}
	return preg_replace_callback(
		'#<!-- wp:pattern \{"slug":"([^"]+)"\} /-->#',
		static function ( $m ) {
			return kdar_seed_pattern( $m[1] );
		},
		$p['content']
	);
}

/**
 * Sets the text of a heading or paragraph block, keeping its tags and classes.
 */
function kdar_seed_set_text( array &$block, $text ) {
	if ( ! empty( $block['innerBlocks'] ) ) {
		throw new RuntimeException( 'Seed: ' . $block['blockName'] . ' block has inner blocks; text can only be set on a leaf block' );
	}
	$html = preg_replace( '#(<(h[1-6]|p)\b[^>]*>).*(</\2>)#s', '${1}' . addcslashes( esc_html( $text ), '\\$' ) . '${3}', (string) $block['innerHTML'], 1, $n );
	if ( 1 !== $n ) {
		throw new RuntimeException( 'Seed: could not set the text of a ' . $block['blockName'] . ' block' );
	}
	$block['innerHTML']    = $html;
	$block['innerContent'] = array( $html );
}

/**
 * Walks parsed blocks and sets text by the theme's own class names, not by the (translatable) English copy:
 * 'title' and 'intro' go to .kdar-banner__title and .kdar-banner__intro, 'heading' and 'body' to the first
 * heading and the first paragraph (not the draft notice) inside .kdar-help__body. $done records what was set.
 */
function kdar_seed_fill( array $blocks, array $texts, array &$done, $in_body = false ) {
	foreach ( $blocks as $i => $block ) {
		$cls = (string) ( $block['attrs']['className'] ?? '' );
		$key = '';
		if ( false !== strpos( $cls, 'kdar-banner__title' ) ) {
			$key = 'title';
		} elseif ( false !== strpos( $cls, 'kdar-banner__intro' ) ) {
			$key = 'intro';
		} elseif ( $in_body && 'core/heading' === $block['blockName'] ) {
			$key = 'heading';
		} elseif ( $in_body && 'core/paragraph' === $block['blockName'] && false === strpos( $cls, 'kdar-draft-notice' ) ) {
			$key = 'body';
		}
		if ( $key && isset( $texts[ $key ] ) && empty( $done[ $key ] ) ) {
			kdar_seed_set_text( $block, $texts[ $key ] );
			$done[ $key ] = true;
		}
		if ( $block['innerBlocks'] ) {
			$block['innerBlocks'] = kdar_seed_fill( $block['innerBlocks'], $texts, $done, $in_body || false !== strpos( $cls, 'kdar-help__body' ) );
		}
		$blocks[ $i ] = $block;
	}
	return $blocks;
}

/** Fills a pattern's content with $texts and fails loudly if any of them found no block to go into. */
function kdar_seed_content( $slug, array $texts ) {
	$done   = array();
	$blocks = kdar_seed_fill( parse_blocks( kdar_seed_pattern( $slug ) ), $texts, $done );
	foreach ( array_keys( $texts ) as $key ) {
		if ( empty( $done[ $key ] ) ) {
			throw new RuntimeException( sprintf( 'Seed: pattern %s has no block for "%s" (class names changed?)', $slug, $key ) );
		}
	}
	return serialize_blocks( $blocks );
}

/**
 * Creates a content page. Non-destructive: an existing page is repaired only when it is empty (auto-draft) or is
 * WordPress's own draft privacy page and has never been edited; a page with real content is never overwritten.
 * Bodies are neutral placeholders: no facts about K.DAR are invented, and every page carries the draft notice.
 */
function kdar_seed_page( $slug, $title, $content, $template = '' ) {
	$existing = get_page_by_path( $slug, OBJECT, 'page' );
	$write    = true;
	if ( $existing ) {
		$id = (int) $existing->ID;
		// WordPress's own draft privacy page counts as untouched only while it has never been saved since creation.
		$untouched_wp_draft = (int) get_option( 'wp_page_for_privacy_policy' ) === $id && 'draft' === $existing->post_status && $existing->post_modified_gmt === $existing->post_date_gmt;
		$write              = '' === trim( $existing->post_content ) || 'auto-draft' === $existing->post_status || $untouched_wp_draft;
		if ( $write ) {
			$id = wp_update_post( array( 'ID' => $id, 'post_title' => $title, 'post_content' => $content, 'post_status' => 'publish' ), true );
		} else {
			error_log( 'Seed: left page "' . $slug . '" alone (it has content)' );
		}
	} else {
		$id = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => $title, 'post_name' => $slug, 'post_content' => $content ), true );
	}
	if ( is_wp_error( $id ) || ! $id ) {
		throw new RuntimeException( 'Seed: could not save page ' . $slug . ( is_wp_error( $id ) ? ': ' . $id->get_error_message() : '' ) );
	}
	// The template is set only when the page was created or repaired here, never on a page that already had content.
	if ( $write && $template ) {
		update_post_meta( $id, '_wp_page_template', $template );
	}
	return (int) $id;
}

/**
 * The footer pages, per the owner's copy document (titles in both languages). Bodies stay neutral placeholders
 * with the draft notice: contact details and policy texts come from K.DAR's management. The Visit Us introduction
 * is the document's own VISIT US text. Returns slug => array( title, intro, heading, body ) for the site language.
 */
function kdar_seed_footer_page_defs() {
	$t      = 'kdar_by_locale';
	$legal  = $t( 'This page is a placeholder awaiting the legal text from K.DAR.', 'هذه الصفحة نص مبدئي بانتظار النص القانوني من K.DAR.' );
	$later  = $t( 'The page text will be added here.', 'سيُضاف نص هذه الصفحة هنا.' );
	$titles = array(
		'contact-us'        => array( 'Contact Us', 'تواصل معنا' ),
		'visit-us'          => array( 'Visit Us', 'زرنا' ),
		'faqs'              => array( 'FAQs', 'الأسئلة الشائعة' ),
		'shipping-delivery' => array( 'Shipping & Delivery', 'الشحن والتوصيل' ),
		'returns-exchanges' => array( 'Returns & Exchanges', 'الاسترجاع والاستبدال' ),
		'privacy-policy'    => array( 'Privacy Policy', 'سياسة الخصوصية' ),
		'terms-conditions'  => array( 'Terms & Conditions', 'الشروط والأحكام' ),
		// Footer columns since 2026-12-13 (live already has these three pages).
		'online-benefits'    => array( 'Online Benefits', 'مزايا التسوق عبر الإنترنت' ),
		'user-content-terms' => array( 'User Content Terms', 'شروط محتوى المستخدم' ),
		'cookies-policy'     => array( 'Cookies Policy', 'سياسة ملفات تعريف الارتباط' ),
	);
	$defs   = array();
	foreach ( $titles as $slug => $tt ) {
		$title         = $t( $tt[0], $tt[1] );
		$policy        = in_array( $slug, array( 'privacy-policy', 'terms-conditions', 'user-content-terms', 'cookies-policy' ), true );
		$defs[ $slug ] = array( $title, $policy ? $legal : $later, $title, $later );
	}
	$defs['visit-us'][1] = $t( 'Experience KEHDAR in person. Explore our products and discover what suits you with help from our team.', 'عِش تجربة KEHDAR عن قرب. استكشف منتجاتنا واكتشف ما يناسبك بمساعدة فريقنا.' );
	return $defs;
}

/** The old placeholder text of each footer page (by its new slug), to tell a page nobody edited from one staff wrote. */
function kdar_seed_old_page_markers() {
	return array(
		'contact-us'        => 'Ways to reach K.DAR will be added here.',
		'faqs'              => 'Answers to common questions will be added here.',
		'returns-exchanges' => 'The returns policy will be added here.',
		'shipping-delivery' => 'Delivery information will be added here.',
		'visit-us'          => 'Store locations will be added here.',
		'privacy-policy'    => 'This is a placeholder. The privacy policy will be supplied by K.DAR.',
		'terms-conditions'  => 'This is a placeholder. The terms of sale will be supplied by K.DAR.',
	);
}

/**
 * The Cookies Policy page content (help page layout), written 2026-12-13 from what the site really sets: WooCommerce
 * session and bag cookies, WordPress sign-in cookies, the store notice cookie (inc/closed.php), WooCommerce order
 * attribution (sbjs_*), and session storage for Find Your Scent and page-to-page scrolling. No advertising or analytics
 * trackers were found. Also used by dev/live-footer-signup.php. Keeps the draft notice for K.DAR to review.
 */
function kdar_cookies_policy_content() {
	$t     = 'kdar_by_locale';
	$title = $t( 'Cookies Policy', 'سياسة ملفات تعريف الارتباط' );
	$base  = kdar_seed_content(
		'kdar/help-page',
		array(
			'title'   => $title,
			'intro'   => $t( 'How the K.DAR website uses cookies and similar storage in your browser.', 'كيف يستخدم موقع K.DAR ملفات تعريف الارتباط وما يشبهها من تخزين في متصفحك.' ),
			'heading' => $t( 'What cookies are', 'ما هي ملفات تعريف الارتباط' ),
			'body'    => $t( 'Cookies are small text files a website saves in your browser so it can remember things from page to page, such as what is in your bag.', 'ملفات تعريف الارتباط (الكوكيز) ملفات نصية صغيرة يحفظها الموقع في متصفحك ليتذكر أشياء أثناء تنقلك بين الصفحات، مثل محتويات حقيبتك.' ),
		)
	);
	$h  = static function ( $text ) {
		return "<!-- wp:heading {\"level\":2} -->\n<h2 class=\"wp-block-heading\">" . esc_html( $text ) . "</h2>\n<!-- /wp:heading -->\n\n";
	};
	$p  = static function ( $html ) {
		return "<!-- wp:paragraph -->\n<p>" . $html . "</p>\n<!-- /wp:paragraph -->\n\n";
	};
	$ul = static function ( array $items ) {
		$out = "<!-- wp:list -->\n<ul class=\"wp-block-list\">";
		foreach ( $items as $item ) {
			$out .= "<!-- wp:list-item -->\n<li>" . $item . "</li>\n<!-- /wp:list-item -->";
		}
		return $out . "</ul>\n<!-- /wp:list -->\n\n";
	};
	$c  = static function ( $name ) {
		return '<code>' . esc_html( $name ) . '</code>';
	};
	$extra  = $h( $t( 'Cookies the shop needs', 'ملفات تعريف الارتباط التي يحتاجها المتجر' ) );
	$extra .= $ul(
		array(
			$t( 'Your bag and checkout: ', 'حقيبتك وإتمام الطلب: ' ) . $c( 'wp_woocommerce_session_*' ) . ', ' . $c( 'woocommerce_cart_hash' ) . ', ' . $c( 'woocommerce_items_in_cart' ) . $t( ' keep what you added while you shop.', ' تحفظ ما أضفته أثناء التسوق.' ),
			$t( 'Signing in: ', 'تسجيل الدخول: ' ) . $c( 'wordpress_logged_in_*' ) . ', ' . $c( 'wordpress_sec_*' ) . $t( ' keep you signed in to your account.', ' تبقيك مسجّل الدخول إلى حسابك.' ),
			$t( 'Notices: ', 'التنبيهات: ' ) . $c( 'store_notice*' ) . $t( ' remembers that you closed a notice on the site, so it stays closed.', ' يتذكر أنك أغلقت تنبيهًا على الموقع فيبقى مغلقًا.' ),
		)
	);
	$extra .= $p( esc_html( $t( 'Without these the bag, checkout and your account cannot work, so they are always on.', 'لا تعمل الحقيبة وإتمام الطلب وحسابك من دونها، لذلك تبقى مفعّلة دائمًا.' ) ) );
	$extra .= $h( $t( 'Where a visit came from', 'من أين جاءت الزيارة' ) );
	$extra .= $p( $c( 'sbjs_*' ) . esc_html( $t( ' cookies (WooCommerce order attribution) note where a visit came from, for example Instagram, a search engine or typing our address. If you place an order, that source is saved with it, so we learn how customers find us. It stays with K.DAR and is not sold or shared.', ' (ملفات إسناد الطلبات من WooCommerce) تسجّل مصدر الزيارة، مثل إنستغرام أو محرك بحث أو كتابة عنواننا مباشرة. إذا أتممت طلبًا يُحفظ هذا المصدر معه لنعرف كيف يصل إلينا العملاء. تبقى هذه المعلومة لدى K.DAR ولا تُباع ولا تُشارك.' ) ) );
	$extra .= $h( $t( 'Storage in your browser', 'التخزين في متصفحك' ) );
	$extra .= $p( esc_html( $t( "Find Your Scent remembers your answers, and moving from page to page remembers where you were, using your browser's session storage. It is not a cookie, and it is cleared when you close the tab.", 'تتذكر «اكتشف عطرك» إجاباتك، ويتذكر التنقل بين الصفحات موضعك، باستخدام تخزين الجلسة في متصفحك. هذا ليس ملف تعريف ارتباط، ويُمحى عند إغلاق علامة التبويب.' ) ) );
	$extra .= $h( $t( 'No advertising or analytics trackers', 'لا أدوات تتبع إعلانية أو تحليلية' ) );
	$extra .= $p( esc_html( $t( 'K.DAR does not use advertising or analytics trackers.', 'لا تستخدم K.DAR أدوات تتبع إعلانية أو تحليلية.' ) ) );
	$extra .= $h( $t( 'Deleting or blocking cookies', 'حذف ملفات تعريف الارتباط أو حظرها' ) );
	$extra .= $p( esc_html( $t( "You can delete or block cookies in your browser's settings. If you block the cookies the shop needs, your bag, checkout and account will not work.", 'يمكنك حذف ملفات تعريف الارتباط أو حظرها من إعدادات متصفحك. إذا حظرت الملفات التي يحتاجها المتجر فلن تعمل الحقيبة وإتمام الطلب وحسابك.' ) ) );
	$extra .= $h( $t( 'Questions', 'أسئلة' ) );
	$extra .= $p( esc_html( $t( 'Questions about this policy? ', 'هل لديك أسئلة عن هذه السياسة؟ ' ) ) . '<a href="/contact-us/">' . esc_html( $t( 'Contact Us', 'تواصل معنا' ) ) . '</a>' );
	$extra .= $p( esc_html( $t( 'Last updated: 13 December 2026.', 'آخر تحديث: 13 ديسمبر 2026.' ) ) );

	$marker = '<!-- wp:paragraph {"className":"kdar-draft-notice"} -->';
	if ( 1 !== substr_count( $base, $marker ) ) {
		throw new RuntimeException( 'Seed: the help page pattern has no single draft notice (class names changed?)' );
	}
	return str_replace( $marker, $extra . $marker, $base );
}

/** The footer pages, the two teaser pages and the story page's banner. Non-destructive (see kdar_seed_page()). */
function kdar_seed_pages() {
	foreach ( kdar_seed_footer_page_defs() as $slug => $p ) {
		$c = 'cookies-policy' === $slug ? kdar_cookies_policy_content() : kdar_seed_content( 'kdar/help-page', array( 'title' => $p[0], 'intro' => $p[1], 'heading' => $p[2], 'body' => $p[3] ) );
		kdar_seed_page( $slug, $p[0], $c );
	}

	// Find Your Scent (the advisor) and the Personalized Beauty teaser (the owner's copy and "Coming soon").
	kdar_seed_page( 'find-your-scent', kdar_by_locale( 'Find Your Scent', 'اكتشف عطرك' ), kdar_seed_pattern( 'kdar/find-your-scent' ) );
	kdar_seed_page( 'personalized-beauty', kdar_by_locale( 'Personalized Beauty', 'عناية بتفاصيلك' ), kdar_seed_pattern( 'kdar/teaser-personalized-beauty' ) );

	// The House of K.DAR page. Its template (page-house) shows the banner and story patterns itself; the content below
	// is only what the editor shows.
	kdar_seed_page( 'the-story-of-k-dar', 'The House of K.DAR', kdar_seed_pattern( 'kdar/house-banner' ) . "

" . kdar_seed_pattern( 'kdar/house-story' ), 'page-house' );
}

/**
 * The sample products, by SKU: name, collection, fragrance family, occasion. One place for the dev seed and for the
 * live migration, which renames and re-assigns the earlier samples (old name in the last column) to fit the four
 * collections. Prices and stock are placeholders, as before.
 */
function kdar_seed_sample_defs() {
	$long_title = ( 0 === strpos( get_locale(), 'ar' ) )
		? 'منتج تجريبي باسم طويل جداً يمتد على عدة أسطر لاختبار بطاقة المنتج'
		: 'Sample long name that wraps across several lines to test the product card layout';
	return array(
		'KD-SAMPLE-PERFUME-VAR' => array( 'Sample perfume variable', 'perfumes', 'Floral', 'Evening', '' ),
		'KD-SAMPLE-PERFUME'     => array( 'Sample perfume simple', 'perfumes', 'Woody', 'Day', '' ),
		'KD-SAMPLE-SOLDOUT'     => array( 'Sample sold out', 'perfumes', 'Fresh', 'Special occasion', '' ),
		'KD-SAMPLE-LIPSTICK'    => array( 'Sample body mist', 'body-mists', 'Fresh', 'Day', 'Sample lipstick' ),
		'KD-SAMPLE-LONGNAME'    => array( $long_title, 'body-mists', 'Floral', 'Day', $long_title ),
		'KD-SAMPLE-CREAM'       => array( 'Sample body lotion', 'body-lotions', 'Floral', 'Day', 'Sample cream' ),
		'KD-SAMPLE-GIFT'        => array( 'Sample rich body lotion', 'body-lotions', 'Oriental', 'Special occasion', 'Sample gift set' ),
	);
}

/**
 * Moves the earlier sample products to the new collections: a sample that still has its old default name is renamed,
 * and the four that were Cosmetics or Gifts get their new collection. Products staff renamed keep their name.
 * Returns the number of products changed. Idempotent; used by the live migration.
 */
function kdar_seed_migrate_samples() {
	$changed = 0;
	foreach ( kdar_seed_sample_defs() as $sku => $d ) {
		$id = wc_get_product_id_by_sku( $sku );
		if ( ! $id || '' === $d[4] ) {
			continue;
		}
		$p    = wc_get_product( $id );
		$term = get_term_by( 'slug', $d[1], 'product_cat' );
		if ( ! $term ) {
			throw new RuntimeException( 'Migrate: no collection ' . $d[1] );
		}
		$dirty = false;
		if ( $p->get_name() === $d[4] && $d[0] !== $d[4] ) {
			$p->set_name( $d[0] );
			$dirty = true;
		}
		if ( array( (int) $term->term_id ) !== array_map( 'intval', $p->get_category_ids() ) ) {
			$p->set_category_ids( array( (int) $term->term_id ) );
			$dirty = true;
		}
		if ( $dirty ) {
			$p->save();
			++$changed;
		}
	}
	return $changed;
}

/**
 * The four collections (created and ordered by the theme's kdar_ensure_categories()), the filter attributes and
 * the sample products with their fragrance family and occasion. Non-destructive and safe to run again.
 */
function kdar_seed_collections(): void {
	kdar_ensure_categories();
	$cat = static function ( $slug ) {
		$term = get_term_by( 'slug', $slug, 'product_cat' );
		if ( ! $term ) {
			throw new RuntimeException( 'Seed: no category ' . $slug );
		}
		return (int) $term->term_id;
	};

	// Product attributes: Fragrance Family, Occasion and Gender are filters (Gender with no product yet); Size is shown on
	// the product page only. Shade stays for the variable sample.
	kdar_seed_attribute( kdar_by_locale( 'Size', 'الحجم' ), 'size', array( '50 ml', '100 ml' ) );
	kdar_seed_attribute( 'Shade', 'shade', array( 'Rose', 'Nude', 'Red' ) );
	kdar_seed_attribute(
		kdar_by_locale( 'Fragrance Family', 'العائلة العطرية' ),
		'fragrance-family',
		array( array( 'Floral', 'زهري' ), array( 'Woody', 'خشبي' ), array( 'Oriental', 'شرقي' ), array( 'Fresh', 'منعش' ) )
	);
	kdar_seed_attribute(
		kdar_by_locale( 'Occasion', 'المناسبة' ),
		'occasion',
		array( array( 'Day', 'نهاري' ), array( 'Evening', 'مسائي' ), array( 'Special occasion', 'مناسبة خاصة' ) )
	);
	// Gender (owner, 2026-12-08): Men, Women, Unisex, in that order. No product carries one yet; staff assign them.
	kdar_seed_attribute(
		kdar_by_locale( 'Gender', 'الجنس' ),
		'gender',
		array( array( 'Men', 'رجالي' ), array( 'Women', 'نسائي' ), array( 'Unisex', 'للجنسين' ) )
	);
	kdar_seed_term_order( 'gender', array( 'men', 'women', 'unisex' ) );

	$tags = array( kdar_seed_term( 'New', 'new', 'product_tag' ) );
	$defs = kdar_seed_sample_defs();
	$c    = static function ( $sku ) use ( $defs, $cat ) {
		return $cat( $defs[ $sku ][1] );
	};
	kdar_seed_variable( 'KD-SAMPLE-PERFUME-VAR', $defs['KD-SAMPLE-PERFUME-VAR'][0], $c( 'KD-SAMPLE-PERFUME-VAR' ), $tags, 'size', array( '50 ml', '100 ml' ), array( '2850', '3950' ) );
	kdar_seed_simple( 'KD-SAMPLE-PERFUME', $defs['KD-SAMPLE-PERFUME'][0], '1200', $c( 'KD-SAMPLE-PERFUME' ), $tags );
	kdar_seed_variable( 'KD-SAMPLE-LIPSTICK', $defs['KD-SAMPLE-LIPSTICK'][0], $c( 'KD-SAMPLE-LIPSTICK' ), $tags, 'shade', array( 'Rose', 'Nude', 'Red' ), array( '650', '650', '650' ) );
	kdar_seed_simple( 'KD-SAMPLE-CREAM', $defs['KD-SAMPLE-CREAM'][0], '900', $c( 'KD-SAMPLE-CREAM' ), $tags );
	kdar_seed_simple( 'KD-SAMPLE-SOLDOUT', $defs['KD-SAMPLE-SOLDOUT'][0], '750', $c( 'KD-SAMPLE-SOLDOUT' ), $tags, 'outofstock' );
	kdar_seed_simple( 'KD-SAMPLE-LONGNAME', $defs['KD-SAMPLE-LONGNAME'][0], '1100', $c( 'KD-SAMPLE-LONGNAME' ), $tags );
	// No "new" tag on this one: the New & notable carousel keeps its six.
	kdar_seed_simple( 'KD-SAMPLE-GIFT', $defs['KD-SAMPLE-GIFT'][0], '1500', $c( 'KD-SAMPLE-GIFT' ), array() );

	foreach ( $defs as $sku => $d ) {
		kdar_seed_add_attribute( $sku, 'fragrance-family', array( $d[2] ) );
		kdar_seed_add_attribute( $sku, 'occasion', array( $d[3] ) );
	}
	// A size on two simple products, so the Size filter has more than the variable perfume.
	kdar_seed_add_attribute( 'KD-SAMPLE-PERFUME', 'size', array( '100 ml' ) );
	kdar_seed_add_attribute( 'KD-SAMPLE-CREAM', 'size', array( '100 ml' ) );
}

/**
 * Two samples on sale, so the Percentage Discount sort has something to order (dev only, never part of a live
 * migration): the rich body lotion at 20% off (a simple product) and the Red body mist at 30% off (one variation of a
 * variable product). Set once: a sale price already there is kept.
 */
function kdar_seed_sales() {
	$gift_id = wc_get_product_id_by_sku( 'KD-SAMPLE-GIFT' );
	$gift    = $gift_id ? wc_get_product( $gift_id ) : null;
	if ( $gift && '' === $gift->get_sale_price() ) {
		$gift->set_sale_price( '1200' );
		$gift->save();
	}
	$mist_id = wc_get_product_id_by_sku( 'KD-SAMPLE-LIPSTICK' );
	$mist    = $mist_id ? wc_get_product( $mist_id ) : null;
	if ( ! $mist || ! $mist->is_type( 'variable' ) ) {
		return;
	}
	foreach ( $mist->get_children() as $variation_id ) {
		$v = wc_get_product( $variation_id );
		if ( $v && 'red' === ( $v->get_attributes()['pa_shade'] ?? '' ) && '' === $v->get_sale_price() ) {
			$v->set_sale_price( '455' );
			$v->save();
		}
	}
	WC_Product_Variable::sync( $mist_id );
}

/**
 * The header menu. On the Arabic site the theme-activation step runs before the language is set, so the menu it made
 * has English labels: this (dev only) makes it again in Arabic.
 */
function kdar_seed_menu() {
	if ( kdar_is_ar() ) {
		$posts = get_posts( array( 'post_type' => 'wp_navigation', 'post_status' => 'any', 'name' => 'kdar-primary-menu', 'numberposts' => 1 ) );
		if ( $posts && false === strpos( $posts[0]->post_content, 'الرئيسية' ) ) {
			wp_delete_post( $posts[0]->ID, true );
			delete_option( 'kdar_primary_menu_created' );
		}
	}
	kdar_create_primary_menu();
}

/**
 * Three photos in the media library for the product-page gallery tests (tests/e2e/product-page.spec.ts attaches them
 * to sample products for its own run and takes them off again). They belong to no product here, so the shop and
 * product tests that expect the brand placeholder are untouched. Titled kdar-seed-photo-1..3; safe to run again.
 */
function kdar_seed_test_photos(): void {
	require_once ABSPATH . 'wp-admin/includes/image.php';
	foreach ( array( 'tile-paper', 'tile-gold', 'tile-glass' ) as $i => $name ) {
		$title = 'kdar-seed-photo-' . ( $i + 1 );
		$found = get_posts( array( 'post_type' => 'attachment', 'post_status' => 'inherit', 'title' => $title, 'numberposts' => 1, 'fields' => 'ids' ) );
		if ( $found ) {
			continue;
		}
		$src = get_theme_file_path( 'assets/images/' . $name . '.webp' );
		if ( ! is_readable( $src ) ) {
			continue;
		}
		$upload = wp_upload_bits( $title . '.webp', null, (string) file_get_contents( $src ) );
		if ( ! empty( $upload['error'] ) ) {
			continue;
		}
		$id = wp_insert_attachment(
			array( 'post_title' => $title, 'post_mime_type' => 'image/webp', 'post_status' => 'inherit' ),
			$upload['file']
		);
		if ( ! $id || is_wp_error( $id ) ) {
			continue;
		}
		update_post_meta( $id, '_wp_attachment_image_alt', 'Sample photo ' . ( $i + 1 ) );
		$meta = wp_generate_attachment_metadata( $id, $upload['file'] );
		if ( empty( $meta['width'] ) ) {
			$size = getimagesize( $upload['file'] );
			$meta = array( 'width' => (int) ( $size[0] ?? 800 ), 'height' => (int) ( $size[1] ?? 800 ), 'file' => _wp_relative_upload_path( $upload['file'] ) );
		}
		wp_update_attachment_metadata( $id, $meta );
	}
}

function kdar_seed(): void {
	// Make sure WooCommerce tables and store pages exist.
	if ( ! get_option( 'woocommerce_shop_page_id' ) ) {
		WC_Install::install();
	}

	// Store settings: Egypt only, EGP, guest checkout, COD only.
	update_option( 'woocommerce_default_country', 'EG' );
	update_option( 'woocommerce_allowed_countries', 'specific' );
	update_option( 'woocommerce_specific_allowed_countries', array( 'EG' ) );
	update_option( 'woocommerce_ship_to_countries', '' );
	update_option( 'woocommerce_currency', 'EGP' );
	// Prices read "EGP 1,100": symbol before, a space, no decimals.
	update_option( 'woocommerce_price_num_decimals', '0' );
	update_option( 'woocommerce_currency_pos', 'left_space' );
	update_option( 'woocommerce_enable_guest_checkout', 'yes' );
	// Sign up (owner 2026-12-13): customers make an account on My account and choose their own password (DW23).
	update_option( 'woocommerce_enable_myaccount_registration', 'yes' );
	update_option( 'woocommerce_registration_generate_password', 'no' );
	// The checkout block asks every shopper for a phone number (delivery is by courier). All three field options are
	// set together: if any is missing, WooCommerce re-reads the checkout block's attributes and resets the phone to optional.
	update_option( 'woocommerce_checkout_phone_field', 'required' );
	update_option( 'woocommerce_checkout_company_field', 'hidden' );
	update_option( 'woocommerce_checkout_address_2_field', 'optional' );
	update_option( 'woocommerce_coming_soon', 'no' );
	update_option( 'woocommerce_store_pages_only', 'no' );
	update_option( 'woocommerce_calc_taxes', 'no' );
	foreach ( array( 'bacs', 'cheque', 'paypal' ) as $gw ) {
		$s            = (array) get_option( 'woocommerce_' . $gw . '_settings', array() );
		$s['enabled'] = 'no';
		update_option( 'woocommerce_' . $gw . '_settings', $s );
	}
	$cod            = (array) get_option( 'woocommerce_cod_settings', array() );
	$cod['enabled'] = 'yes';
	update_option( 'woocommerce_cod_settings', $cod );

	kdar_seed_shipping();

	// The header menu (a wp_navigation post). Created once; the theme front end only reads it.
	kdar_seed_menu();

	// Collections, filter attributes and sample products (the products come before the pages that may link to them).
	kdar_seed_collections();
	kdar_seed_sales();

	kdar_seed_pages();
	kdar_seed_test_photos();
}
