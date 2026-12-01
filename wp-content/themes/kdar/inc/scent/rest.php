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
	foreach ( kdar_scent_note_labels() as $id => $label ) {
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

add_action(
	'rest_api_init',
	function () {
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
