<?php
/**
 * Find Your Scent ratings (spec "Ratings and admin"): 1–5 stars and an optional comment from logged-in customers,
 * one per account and product (rating again updates it). The average per product is kept in product meta
 * (_kdar_rating_avg, _kdar_rating_count) for the admin "Rating" column; Products → Scent ratings lists them all.
 * Comments are admin-only. Ratings go with the account when it is deleted, and with a product that is deleted for good.
 *
 * @package kdar
 */

/** The ratings table name. */
function kdar_scent_ratings_table() {
	global $wpdb;
	return $wpdb->prefix . 'kdar_scent_ratings';
}

/** Recomputes a product's average and count into its meta. */
function kdar_scent_refresh_stats( $product_id ) {
	global $wpdb;
	$table = kdar_scent_ratings_table();
	$row   = $wpdb->get_row( $wpdb->prepare( "SELECT AVG(stars) AS avg_stars, COUNT(*) AS n FROM $table WHERE product_id = %d", $product_id ), ARRAY_A ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
	$count = (int) ( $row['n'] ?? 0 );
	if ( $count ) {
		update_post_meta( $product_id, '_kdar_rating_avg', round( (float) $row['avg_stars'], 2 ) );
		update_post_meta( $product_id, '_kdar_rating_count', $count );
	} else {
		delete_post_meta( $product_id, '_kdar_rating_avg' );
		delete_post_meta( $product_id, '_kdar_rating_count' );
	}
}

/**
 * A product's rating average and count.
 *
 * @return array{avg: float, count: int}
 */
function kdar_scent_rating_stats( $product_id ) {
	return array(
		'avg'   => (float) get_post_meta( $product_id, '_kdar_rating_avg', true ),
		'count' => (int) get_post_meta( $product_id, '_kdar_rating_count', true ),
	);
}

/** The product id for one of the 150 Find Your Scent SKUs, or 0. */
function kdar_scent_product_for_sku( $sku ) {
	if ( ! is_string( $sku ) || ! isset( kdar_scent_profiles()[ $sku ] ) ) {
		return 0;
	}
	return (int) wc_get_product_id_by_sku( $sku );
}

/** POST /scent/rating: saves (or updates) the current account's rating. */
function kdar_scent_save_rating( WP_REST_Request $request ) {
	global $wpdb;
	$body    = $request->get_json_params();
	$body    = is_array( $body ) ? $body : array();
	$product = kdar_scent_product_for_sku( $body['sku'] ?? null );
	if ( ! $product ) {
		return new WP_Error( 'kdar_scent_product', 'Unknown product.', array( 'status' => 404 ) );
	}
	$stars = $body['stars'] ?? null;
	if ( ! is_int( $stars ) || $stars < 1 || $stars > 5 ) {
		return new WP_Error( 'kdar_scent_stars', 'Stars must be a whole number from 1 to 5.', array( 'status' => 400 ) );
	}
	$comment = $body['comment'] ?? '';
	if ( null === $comment ) {
		$comment = '';
	}
	if ( ! is_string( $comment ) || mb_strlen( $comment, 'UTF-8' ) > 1000 ) {
		return new WP_Error( 'kdar_scent_comment', 'The comment can be at most 1,000 characters.', array( 'status' => 400 ) );
	}
	$comment = sanitize_textarea_field( $comment );
	$now     = current_time( 'mysql', true );
	$table   = kdar_scent_ratings_table();
	$saved = $wpdb->query(
		$wpdb->prepare(
			"INSERT INTO $table (user_id, product_id, stars, comment, created_at, updated_at) VALUES (%d, %d, %d, %s, %s, %s)
			 ON DUPLICATE KEY UPDATE stars = VALUES(stars), comment = VALUES(comment), updated_at = VALUES(updated_at)", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
			get_current_user_id(),
			$product,
			$stars,
			$comment,
			$now,
			$now
		)
	);
	if ( false === $saved ) {
		return new WP_Error( 'kdar_scent_rating_db', 'The rating could not be saved. Please try again.', array( 'status' => 500 ) );
	}
	kdar_scent_refresh_stats( $product );
	return rest_ensure_response(
		array(
			'stars'   => $stars,
			'comment' => $comment,
		)
	);
}

/** GET /scent/rating?sku=: the current account's rating ({stars: null} when there is none yet). */
function kdar_scent_get_rating( WP_REST_Request $request ) {
	global $wpdb;
	$product = kdar_scent_product_for_sku( $request['sku'] );
	if ( ! $product ) {
		return new WP_Error( 'kdar_scent_product', 'Unknown product.', array( 'status' => 404 ) );
	}
	$table = kdar_scent_ratings_table();
	$row   = $wpdb->get_row( $wpdb->prepare( "SELECT stars, comment FROM $table WHERE user_id = %d AND product_id = %d", get_current_user_id(), $product ), ARRAY_A ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
	return rest_ensure_response(
		array(
			'stars'   => $row ? (int) $row['stars'] : null,
			'comment' => $row ? (string) $row['comment'] : '',
		)
	);
}

add_action(
	'rest_api_init',
	function () {
		$logged_in = static function () {
			return is_user_logged_in() ? true : new WP_Error( 'kdar_scent_login', 'Log in to rate.', array( 'status' => 401 ) );
		};
		register_rest_route(
			'kdar/v1',
			'/scent/rating',
			array(
				array(
					'methods'             => 'POST',
					'permission_callback' => $logged_in,
					'callback'            => 'kdar_scent_save_rating',
				),
				array(
					'methods'             => 'GET',
					'permission_callback' => $logged_in,
					'callback'            => 'kdar_scent_get_rating',
					'args'                => array(
						'sku' => array(
							'type'     => 'string',
							'required' => true,
						),
					),
				),
			)
		);
	}
);

/*
 * After logging in or registering on My account from Find Your Scent's "Rate this", go back to the advisor
 * (the link carries ?kdar_return=/find-your-scent/; only that page is accepted).
 */
function kdar_scent_return_target() {
	$referer = wp_get_raw_referer();
	if ( ! $referer ) {
		return '';
	}
	$query = (string) wp_parse_url( $referer, PHP_URL_QUERY );
	parse_str( $query, $args );
	return ( isset( $args['kdar_return'] ) && '/find-your-scent/' === $args['kdar_return'] ) ? home_url( '/find-your-scent/' ) : '';
}
foreach ( array( 'woocommerce_login_redirect', 'woocommerce_registration_redirect' ) as $kdar_hook ) {
	add_filter(
		$kdar_hook,
		function ( $redirect ) {
			$target = kdar_scent_return_target();
			return $target ? $target : $redirect;
		},
		20
	);
}

/* ---- Admin: "Rating" column on Products, and Products → Scent ratings ---- */
add_filter(
	'manage_edit-product_columns',
	function ( $columns ) {
		$columns['kdar_rating'] = esc_html__( 'Rating', 'kdar' );
		return $columns;
	}
);
add_action(
	'manage_product_posts_custom_column',
	function ( $column, $post_id ) {
		if ( 'kdar_rating' !== $column ) {
			return;
		}
		$stats = kdar_scent_rating_stats( $post_id );
		echo $stats['count'] ? esc_html( number_format( $stats['avg'], 1 ) . ' ★ (' . $stats['count'] . ')' ) : '—';
	},
	10,
	2
);
add_filter(
	'manage_edit-product_sortable_columns',
	function ( $columns ) {
		$columns['kdar_rating'] = 'kdar_rating';
		return $columns;
	}
);
add_action(
	'pre_get_posts',
	function ( $query ) {
		if ( is_admin() && $query->is_main_query() && 'kdar_rating' === $query->get( 'orderby' ) ) {
			$query->set( 'meta_key', '_kdar_rating_avg' ); // Unrated products are left out while sorting by rating.
			$query->set( 'orderby', 'meta_value_num' );
		}
	}
);

add_action(
	'admin_menu',
	function () {
		add_submenu_page( 'edit.php?post_type=product', __( 'Scent ratings', 'kdar' ), __( 'Scent ratings', 'kdar' ), 'manage_woocommerce', 'kdar-scent-ratings', 'kdar_scent_ratings_screen' );
	}
);

/** Products → Scent ratings: every rating, newest first, filterable by product. */
function kdar_scent_ratings_screen() {
	global $wpdb;
	if ( ! current_user_can( 'manage_woocommerce' ) ) {
		return;
	}
	$table   = kdar_scent_ratings_table();
	$sku     = isset( $_GET['sku'] ) ? sanitize_text_field( wp_unslash( $_GET['sku'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
	$product = $sku ? kdar_scent_product_for_sku( $sku ) : 0;
	$where   = $product ? $wpdb->prepare( 'WHERE r.product_id = %d', $product ) : '';
	$rows    = $wpdb->get_results( "SELECT r.*, u.display_name, u.user_email FROM $table r LEFT JOIN {$wpdb->users} u ON u.ID = r.user_id $where ORDER BY r.updated_at DESC LIMIT 500", ARRAY_A ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
	$rated   = $wpdb->get_col( "SELECT DISTINCT product_id FROM $table" ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
	echo '<div class="wrap"><h1>' . esc_html__( 'Scent ratings', 'kdar' ) . '</h1>';
	echo '<form method="get"><input type="hidden" name="post_type" value="product"><input type="hidden" name="page" value="kdar-scent-ratings"><label for="kdar-ratings-sku">' . esc_html__( 'Product', 'kdar' ) . '</label> <select id="kdar-ratings-sku" name="sku"><option value="">' . esc_html__( 'All products', 'kdar' ) . '</option>';
	foreach ( $rated as $id ) {
		$p = wc_get_product( (int) $id );
		if ( $p ) {
			echo '<option value="' . esc_attr( $p->get_sku() ) . '"' . selected( $sku, $p->get_sku(), false ) . '>' . esc_html( $p->get_name() ) . '</option>';
		}
	}
	echo '</select> <button class="button">' . esc_html__( 'Filter', 'kdar' ) . '</button></form>';
	echo '<table class="widefat striped kdar-ratings"><thead><tr><th>' . esc_html__( 'Product', 'kdar' ) . '</th><th>' . esc_html__( 'Customer', 'kdar' ) . '</th><th>' . esc_html__( 'Stars', 'kdar' ) . '</th><th>' . esc_html__( 'Comment', 'kdar' ) . '</th><th>' . esc_html__( 'Date', 'kdar' ) . '</th></tr></thead><tbody>';
	foreach ( $rows as $r ) {
		$p = wc_get_product( (int) $r['product_id'] );
		echo '<tr><td>' . ( $p ? '<a href="' . esc_url( get_edit_post_link( $p->get_id() ) ) . '">' . esc_html( $p->get_name() ) . '</a>' : '—' ) . '</td>';
		echo '<td>' . esc_html( trim( (string) $r['display_name'] . ' ' . ( $r['user_email'] ? '<' . $r['user_email'] . '>' : '' ) ) ) . '</td>';
		echo '<td>' . esc_html( str_repeat( '★', (int) $r['stars'] ) . str_repeat( '☆', 5 - (int) $r['stars'] ) ) . '</td>';
		echo '<td>' . esc_html( (string) $r['comment'] ) . '</td>';
		echo '<td>' . esc_html( get_date_from_gmt( $r['updated_at'], get_option( 'date_format' ) . ' ' . get_option( 'time_format' ) ) ) . '</td></tr>';
	}
	if ( ! $rows ) {
		echo '<tr><td colspan="5">' . esc_html__( 'No ratings yet.', 'kdar' ) . '</td></tr>';
	}
	echo '</tbody></table></div>';
}

/* ---- Clean-up ---- */
add_action(
	'delete_user',
	function ( $user_id ) {
		global $wpdb;
		$table    = kdar_scent_ratings_table();
		$products = $wpdb->get_col( $wpdb->prepare( "SELECT product_id FROM $table WHERE user_id = %d", $user_id ) ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$wpdb->delete( $table, array( 'user_id' => (int) $user_id ) );
		foreach ( $products as $product_id ) {
			kdar_scent_refresh_stats( (int) $product_id );
		}
	}
);
add_action(
	'before_delete_post',
	function ( $post_id ) {
		global $wpdb;
		if ( 'product' !== get_post_type( $post_id ) ) {
			return;
		}
		$wpdb->delete( kdar_scent_ratings_table(), array( 'product_id' => (int) $post_id ) );
		delete_post_meta( $post_id, '_kdar_rating_avg' );
		delete_post_meta( $post_id, '_kdar_rating_count' );
	}
);
