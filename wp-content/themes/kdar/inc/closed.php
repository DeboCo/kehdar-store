<?php
/**
 * Orders closed (pre-launch): the shop can be browsed and the bag filled, but nothing can be ordered yet.
 *
 * The switch is WooCommerce's own store notice setting (Appearance > Customize > WooCommerce > Store Notice, option
 * woocommerce_demo_store): while the notice is on, orders are closed. Turning the notice off opens the checkout again
 * with no code change. While closed:
 * - the notice is a static bar at the top of the page (WooCommerce prints it fixed over the content at the bottom);
 * - the bag and the mini-cart show a short note in place of "Proceed to Checkout";
 * - the checkout page shows a calm "opening soon" message instead of a form that cannot be sent.
 *
 * @package kdar
 */

/** True while online orders are closed. */
function kdar_orders_closed() {
	return (bool) apply_filters( 'kdar_orders_closed', 'yes' === get_option( 'woocommerce_demo_store' ) );
}

// The notice goes first in the page (after the skip link, which is added in the browser), in the normal flow.
add_action(
	'wp',
	function () {
		if ( function_exists( 'woocommerce_demo_store' ) && has_action( 'wp_footer', 'woocommerce_demo_store' ) ) {
			remove_action( 'wp_footer', 'woocommerce_demo_store' );
			add_action( 'wp_body_open', 'woocommerce_demo_store', 5 );
		}
	}
);

/*
 * The notice is drawn shown, not hidden until WooCommerce's script shows it: showing it late pushed the whole page
 * down after the first paint (layout shift on every page). A visitor who dismissed it has WooCommerce's cookie
 * store_notice<id>=hidden, where <id> is the md5 of the notice text (as woocommerce_demo_store() computes it); a line
 * in the head reads the cookie of the current notice only, before the page is drawn, and the CSS hides the bar. A
 * changed notice has a new id, so a visitor who dismissed an earlier one still sees it.
 */
function kdar_store_notice_id() {
	$notice = get_option( 'woocommerce_demo_store_notice' );
	if ( empty( $notice ) ) {
		$notice = __( 'This is a demo store for testing purposes &mdash; no orders shall be fulfilled.', 'woocommerce' );
	}
	return md5( $notice );
}
add_filter(
	'woocommerce_demo_store',
	function ( $html ) {
		return preg_replace( '/\sstyle="display:\s*none;?"/', '', $html, 1 );
	}
);
add_action(
	'wp_head',
	function () {
		if ( ! function_exists( 'is_store_notice_showing' ) || ! is_store_notice_showing() ) {
			return;
		}
		echo "<script>if(/(?:^|; )store_notice" . esc_js( kdar_store_notice_id() ) . "=hidden(?:;|$)/.test(document.cookie))document.documentElement.classList.add('kdar-notice-hidden');</script>\n";
	},
	1
);

// Dismiss, where WooCommerce's own script is not loaded (see inc/speed.php): sets the same cookie and hides the bar.
add_action(
	'wp_footer',
	function () {
		if ( ! function_exists( 'is_store_notice_showing' ) || ! is_store_notice_showing() || wp_script_is( 'woocommerce', 'done' ) ) {
			return;
		}
		?>
<script>
(function () {
	var bar = document.querySelector('.woocommerce-store-notice');
	var link = bar && bar.querySelector('.woocommerce-store-notice__dismiss-link');
	if (!link) return;
	function dismiss(e) {
		e.preventDefault();
		document.cookie = 'store_notice' + (bar.getAttribute('data-notice-id') || '') + '=hidden; path=/; SameSite=Lax';
		bar.style.display = 'none';
	}
	link.addEventListener('click', dismiss);
	link.addEventListener('keydown', function (e) { if (e.key === ' ') dismiss(e); });
})();
</script>
		<?php
	},
	99
);

add_filter(
	'body_class',
	function ( $classes ) {
		if ( kdar_orders_closed() ) {
			$classes[] = 'kdar-orders-closed';
		}
		return $classes;
	}
);

/** The note shown in the bag and the mini-cart in place of "Proceed to Checkout". */
function kdar_closed_note_text() {
	return kdar_t( 'Online orders open soon. Your bag stays here until then.', 'الطلب أونلاين متاح قريبًا. حقيبتك محفوظة لحد ما نفتح.' );
}

// The cart and mini-cart are drawn in the browser, so the note travels as a template that cart.js places.
add_action(
	'wp_footer',
	function () {
		if ( ! kdar_orders_closed() ) {
			return;
		}
		echo '<template id="kdar-closed-note"><p class="kdar-closed-note" role="note">' . esc_html( kdar_closed_note_text() ) . '</p></template>' . "\n";
	}
);

// The checkout page: a message in place of the checkout form while orders are closed.
add_filter(
	'render_block_woocommerce/checkout',
	function ( $content ) {
		if ( ! kdar_orders_closed() ) {
			return $content;
		}
		$cart  = function_exists( 'wc_get_cart_url' ) ? wc_get_cart_url() : home_url( '/cart/' );
		$html  = '<section class="kdar-closed">';
		$html .= '<h2 class="kdar-closed__title">' . kdar_e( 'Online orders open soon', 'الطلب أونلاين متاح قريبًا' ) . '</h2>';
		$html .= '<p class="kdar-closed__text">' . kdar_e( 'We are getting our online store ready. Your bag stays here until then, and you are always welcome to visit us in store.', 'بنجهّز متجرنا الأونلاين. حقيبتك محفوظة لحد ما نفتح، ونتشرف بزيارتك في المتجر في أي وقت.' ) . '</p>';
		$html .= '<p class="kdar-closed__actions">';
		$html .= '<a class="kdar-closed__primary" href="' . esc_url( $cart ) . '">' . kdar_e( 'Back to Your Bag', 'ارجع لحقيبتك' ) . '</a>';
		$html .= '<a class="kdar-closed__secondary" href="' . esc_url( home_url( '/visit-us/' ) ) . '">' . kdar_e( 'Visit Us', 'زرنا' ) . '</a>';
		$html .= '</p></section>';
		return $html;
	}
);

/*
 * The same rule where orders are made, not only on the page: while orders are closed, placing an order through the
 * Store API (the checkout block posts to /wc/store/v1/checkout, also inside a batch request) or the classic checkout
 * form is refused with the same message. Browsing and the bag (the cart routes) are untouched.
 */
add_filter(
	'rest_pre_dispatch',
	function ( $result, $server, $request ) {
		if ( null !== $result || ! kdar_orders_closed() || 'POST' !== $request->get_method() ) {
			return $result;
		}
		if ( ! preg_match( '#^/wc/store(?:/v\d+)?/checkout(?:/|$)#', $request->get_route() ) ) {
			return $result;
		}
		return new WP_Error( 'kdar_orders_closed', kdar_closed_note_text(), array( 'status' => 403 ) );
	},
	10,
	3
);
add_action(
	'woocommerce_after_checkout_validation',
	function ( $data, $errors ) {
		if ( kdar_orders_closed() ) {
			$errors->add( 'kdar_orders_closed', esc_html( kdar_closed_note_text() ) );
		}
	},
	10,
	2
);
