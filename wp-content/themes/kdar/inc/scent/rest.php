<?php
/**
 * Find Your Scent REST routes under /wp-json/kdar/v1/scent/… (spec "Endpoints").
 *
 * @package kdar
 */

/** The question set for a mode, in the site's language. */
function kdar_scent_question_view( $mode ) {
	$def   = kdar_scent_questions();
	$ids   = 'complete' === $mode ? array_merge( $def['quick'], $def['deep'] ) : $def['quick'];
	$lang  = kdar_is_ar() ? 'ar' : 'en';
	$out   = array();
	foreach ( $ids as $id ) {
		if ( empty( $def['questions'][ $id ] ) ) {
			continue;
		}
		$q    = $def['questions'][ $id ];
		$view = array(
			'id'   => $id,
			'type' => $q['type'],
			'text' => $q[ $lang ],
		);
		if ( isset( $q['max'] ) ) {
			$view['max'] = (int) $q['max'];
		}
		if ( isset( $q['ends'] ) ) {
			$view['ends'] = $q['ends'][ $lang ];
		}
		if ( isset( $q['options'] ) ) {
			$view['options'] = array_map(
				static function ( $o ) use ( $lang ) {
					return array(
						'id'   => $o['id'],
						'text' => $o[ $lang ],
					);
				},
				$q['options']
			);
		}
		if ( 'autocomplete' === $q['type'] ) {
			$view['options'] = 'Q-0024' === $id ? kdar_scent_product_choices() : kdar_scent_note_choices( $lang );
		}
		$out[] = $view;
	}
	return $out;
}

/** Store products to pick a favourite from (SKU and display name). */
function kdar_scent_product_choices() {
	$out = array();
	foreach ( kdar_scent_eligible() as $sku => $id ) {
		$name  = kdar_is_ar() ? (string) get_post_meta( $id, '_kdar_name_ar', true ) : '';
		$out[] = array(
			'id'   => $sku,
			'text' => '' !== $name ? $name : get_the_title( $id ),
		);
	}
	usort(
		$out,
		static function ( $a, $b ) {
			return strcasecmp( $a['text'], $b['text'] );
		}
	);
	return $out;
}

/** Notes to pick liked / disliked ones from. */
function kdar_scent_note_choices( $lang ) {
	$out = array();
	foreach ( array_intersect_key( kdar_scent_note_labels(), kdar_scent_used_notes() ) as $id => $label ) {
		$out[] = array(
			'id'   => $id,
			'text' => (string) ( $label[ $lang ] ?? $label['en'] ?? $id ),
		);
	}
	usort(
		$out,
		static function ( $a, $b ) {
			return strcasecmp( $a['text'], $b['text'] );
		}
	);
	return $out;
}

/**
 * A light per-visitor limit on the public Find Your Scent routes: 60 requests a minute per IP (hashed), filterable
 * with kdar_scent_rate_limit. Returns a WP_Error (429) when over the limit.
 */
function kdar_scent_rate_check() {
	$limit = (int) apply_filters( 'kdar_scent_rate_limit', 60 );
	if ( $limit <= 0 ) {
		return true;
	}
	$ip  = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
	$key = 'kdar_scent_rl_' . substr( md5( $ip . '|' . gmdate( 'YmdHi' ) ), 0, 20 );
	$n   = (int) get_transient( $key ) + 1;
	set_transient( $key, $n, 2 * MINUTE_IN_SECONDS );
	return $n > $limit ? new WP_Error( 'kdar_scent_busy', 'Too many requests. Please wait a moment.', array( 'status' => 429 ) ) : true;
}

/** Validates the list of SKUs already shown in this flow. */
function kdar_scent_valid_shown( $shown ) {
	if ( null === $shown ) {
		return array();
	}
	if ( ! is_array( $shown ) || count( $shown ) > 500 ) {
		return new WP_Error( 'kdar_scent_shown', 'Shown must be a list of at most 500 products.', array( 'status' => 400 ) );
	}
	foreach ( $shown as $sku ) {
		if ( ! is_string( $sku ) || ! preg_match( '/^PRD-\d{6}$/', $sku ) ) {
			return new WP_Error( 'kdar_scent_shown', 'Shown holds an invalid product code.', array( 'status' => 400 ) );
		}
	}
	return array_values( array_unique( $shown ) );
}

/** POST /scent/match — questions mode or chat mode. */
function kdar_scent_match( WP_REST_Request $request ) {
	$limit = kdar_scent_rate_check();
	if ( is_wp_error( $limit ) ) {
		return $limit;
	}
	$body  = $request->get_json_params();
	$body  = is_array( $body ) ? $body : array();
	$shown = kdar_scent_valid_shown( $body['shown'] ?? array() );
	if ( is_wp_error( $shown ) ) {
		return $shown;
	}
	$lang = kdar_is_ar() ? 'ar' : 'en';
	$mode = $body['mode'] ?? 'questions';
	if ( 'questions' === $mode ) {
		$quiz = $body['quiz_mode'] ?? 'quick';
		if ( ! in_array( $quiz, array( 'quick', 'complete' ), true ) ) {
			return new WP_Error( 'kdar_scent_mode', 'quiz_mode must be quick or complete.', array( 'status' => 400 ) );
		}
		$answers = $body['answers'] ?? array();
		$valid   = kdar_scent_validate_answers( $answers );
		if ( is_wp_error( $valid ) ) {
			return $valid;
		}
		return rest_ensure_response( kdar_scent_batch( kdar_scent_prefs_from_answers( $answers, $quiz ), $shown, $lang ) );
	}
	if ( 'chat' === $mode ) {
		$message  = $body['message'] ?? null;
		$previous = $body['previous'] ?? array();
		if ( ! is_string( $message ) || '' === trim( $message ) || mb_strlen( $message, 'UTF-8' ) > 500 ) {
			return new WP_Error( 'kdar_scent_message', 'Write between 1 and 500 characters.', array( 'status' => 400 ) );
		}
		if ( ! is_array( $previous ) || count( $previous ) > 3 ) {
			return new WP_Error( 'kdar_scent_previous', 'Previous holds at most 3 messages.', array( 'status' => 400 ) );
		}
		foreach ( $previous as $item ) {
			if ( ! is_string( $item ) || mb_strlen( $item, 'UTF-8' ) > 500 ) {
				return new WP_Error( 'kdar_scent_previous', 'Previous messages must be text of at most 500 characters.', array( 'status' => 400 ) );
			}
		}
		return rest_ensure_response( kdar_scent_chat( array_values( $previous ), $message, $shown, $lang ) );
	}
	return new WP_Error( 'kdar_scent_mode', 'mode must be questions or chat.', array( 'status' => 400 ) );
}

add_action(
	'rest_api_init',
	function () {
		register_rest_route(
			'kdar/v1',
			'/scent/match',
			array(
				'methods'             => 'POST',
				'permission_callback' => '__return_true',
				'callback'            => 'kdar_scent_match',
			)
		);
		register_rest_route(
			'kdar/v1',
			'/scent/questions',
			array(
				'methods'             => 'GET',
				'permission_callback' => '__return_true',
				'args'                => array(
					'mode' => array(
						'type'     => 'string',
						'enum'     => array( 'quick', 'complete' ),
						'default'  => 'quick',
						'required' => false,
					),
				),
				'callback'            => function ( WP_REST_Request $request ) {
					return rest_ensure_response(
						array(
							'mode'         => $request['mode'],
							'questions'    => kdar_scent_question_view( $request['mode'] ),
							'catalog_size' => count( kdar_scent_eligible() ),
						)
					);
				},
			)
		);
	}
);
