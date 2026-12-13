<?php
/**
 * Find Your Scent matching: a PHP port of the owner's K. Scent prototype (handoff v2.309, backend/discovery.py and
 * backend/questionnaire.py), minus its embedding model. Spec: docs/superpowers/specs/2026-12-01-find-your-scent-design.md.
 *
 * Score = 0.8 × numeric axis fit + 0.18 × woody bonus + 0.07 × each liked-note match
 *         (+ 0.2 × fingerprint similarity to the favourite perfume, when one is given).
 * Hard filters as in the prototype: occasion context support, excluded / liked notes, weather minimums (50), and the
 * light / not-bold caps. Slider answers are the scoring target as given (prototype); the intensity (Q-0015) and
 * sweetness (Q-0010) sliders are also bucketed (≤33 → 25, ≤66 → 50, else 85) for the caps only, so the prototype's
 * "light" caps apply to a low slider too.
 *
 * @package kdar
 */

const KDAR_SCENT_BATCH = 5;

/** Occasion scopes: key => [en label, ar label, supported context ids] (prototype CONTEXTS + questionnaire update). */
function kdar_scent_contexts() {
	$work = array( 'OCC-0018', 'OCC-0019', 'OCC-0022', 'OCC-0024' );
	$date = array( 'OCC-0032', 'OCC-0033', 'OCC-0035' );
	return array(
		'work'            => array( 'work', 'الشغل', $work ),
		'office'          => array( 'the office', 'المكتب', array( 'OCC-0019' ) ),
		'interview'       => array( 'a job interview', 'مقابلة شغل', array( 'OCC-0024' ) ),
		'meeting'         => array( 'a work meeting', 'اجتماع شغل', array( 'OCC-0022' ) ),
		'daily'           => array( 'everyday wear', 'الاستخدام اليومي', array( 'OCC-0001', 'OCC-0002', 'OCC-0003', 'OCC-0004', 'OCC-0005' ) ),
		'date'            => array( 'a date', 'موعد', $date ),
		'romantic_dinner' => array( 'a romantic dinner', 'عشا رومانسي', array( 'OCC-0035' ) ),
		'night'           => array( 'a night out', 'خروج بالليل', array( 'OCC-0067' ) ),
		'wedding'         => array( 'a wedding guest', 'ضيف في فرح', array( 'OCC-0052' ) ),
		'work_study'      => array( 'work or university', 'الشغل أو الجامعة', array_merge( $work, array( 'OCC-0011' ) ) ),
		'date_outing'     => array( 'a date or an outing', 'موعد أو خروجة', array_merge( $date, array( 'OCC-0067' ) ) ),
		'event'           => array( 'an occasion or a wedding', 'مناسبة أو فرح', array( 'OCC-0051', 'OCC-0052', 'OCC-0056' ) ),
		'university'      => array( 'university', 'الجامعة', array( 'OCC-0011' ) ),
	);
}

/** Axis targets per choice (prototype CHOICE_AXES). */
function kdar_scent_choice_axes() {
	return array(
		'work'     => array( 'professional' => 85 ),
		'daily'    => array( 'versatility' => 85, 'day_fit' => 75 ),
		'date'     => array( 'romance' => 85 ),
		'night'    => array( 'night_fit' => 85 ),
		'wedding'  => array( 'elegance' => 85 ),
		'fresh'    => array( 'freshness' => 85, 'sweetness' => 30 ),
		'sweet'    => array( 'sweetness' => 80, 'warmth' => 75 ),
		'woody'    => array( 'warmth' => 75, 'intensity' => 50 ),
		'dark'     => array( 'darkness' => 85, 'uniqueness' => 75 ),
		'light'    => array( 'intensity' => 25 ),
		'not_bold' => array( 'intensity' => 40 ),
		'balanced' => array( 'intensity' => 50 ),
		'bold'     => array( 'intensity' => 85 ),
		'heat'     => array( 'high_heat_fit' => 85 ),
		'humid'    => array( 'humid_fit' => 85 ),
		'cold'     => array( 'cold_fit' => 85 ),
		'mild'     => array(),
		'summer'   => array( 'summer_fit' => 85 ),
		'winter'   => array( 'winter_fit' => 85 ),
		'dry'      => array( 'sweetness' => 25 ),
		'day'      => array( 'day_fit' => 85 ),
		'any'      => array(),
	);
}

/** Axis labels (prototype AXIS_LABELS; English is agent wording). */
function kdar_scent_axis_labels() {
	return array(
		'professional'  => array( 'Suits work', 'الملاءمة للشغل' ),
		'versatility'   => array( 'Versatile', 'تنوع الاستخدام' ),
		'romance'       => array( 'Date-ready', 'ملاءمة المواعيد' ),
		'night_fit'     => array( 'Night out', 'ملاءمة الخروج بالليل' ),
		'elegance'      => array( 'Elegant', 'الطابع الأنيق' ),
		'freshness'     => array( 'Fresh', 'الانتعاش' ),
		'sweetness'     => array( 'Sweet', 'الحلاوة' ),
		'warmth'        => array( 'Warm', 'الدفء' ),
		'darkness'      => array( 'Dark', 'الطابع الداكن' ),
		'intensity'     => array( 'Intensity', 'الكثافة الشمية' ),
		'high_heat_fit' => array( 'Handles heat', 'ملاءمة الحر الشديد' ),
		'humid_fit'     => array( 'Handles humidity', 'ملاءمة الرطوبة' ),
		'cold_fit'      => array( 'Good in the cold', 'ملاءمة البرد' ),
		'spring_fit'    => array( 'Spring', 'ملاءمة الربيع' ),
		'summer_fit'    => array( 'Summer', 'ملاءمة الصيف' ),
		'winter_fit'    => array( 'Winter', 'ملاءمة الشتاء' ),
		'autumn_fit'    => array( 'Autumn', 'ملاءمة الخريف' ),
		'day_fit'       => array( 'Daytime', 'ملاءمة النهار' ),
		'uniqueness'    => array( 'Distinctive', 'التفرّد' ),
	);
}

/** Slider questions => axis (prototype SLIDERS). */
function kdar_scent_sliders() {
	return array( 'Q-0015' => 'intensity', 'Q-0009' => 'freshness', 'Q-0010' => 'sweetness', 'Q-0011' => 'warmth', 'Q-0012' => 'darkness', 'Q-0013' => 'elegance' );
}

/** Option => [axis, score] (prototype CHOICE_SIGNALS). */
function kdar_scent_choice_signals() {
	return array(
		'A-00025' => array( 'spring_fit', 75 ),
		'A-00026' => array( 'summer_fit', 80 ),
		'A-00027' => array( 'autumn_fit', 75 ),
		'A-00028' => array( 'winter_fit', 80 ),
		'A-00030' => array( 'high_heat_fit', 70 ),
		'A-00031' => array( 'humid_fit', 75 ),
		'A-00033' => array( 'cold_fit', 75 ),
		'A-00036' => array( 'day_fit', 75 ),
		'A-00037' => array( 'day_fit', 80 ),
		'A-00038' => array( 'day_fit', 75 ),
		'A-00039' => array( 'night_fit', 75 ),
		'A-00040' => array( 'night_fit', 80 ),
		'A-00048' => array( 'uniqueness', 30 ),
		'A-00049' => array( 'uniqueness', 50 ),
		'A-00050' => array( 'uniqueness', 80 ),
	);
}

/** The questions active for these answers (prototype Questionnaire.questions). */
function kdar_scent_active_questions( array $answers, $mode ) {
	$def    = kdar_scent_questions();
	$active = $def['quick'];
	if ( 'complete' === $mode ) {
		$active = array_merge( $active, $def['deep'] );
		if ( 'A-00009' === kdar_scent_answer( $answers, 'Q-0002' ) ) { // Gift: no venue question.
			$active = array_values( array_diff( $active, array( 'Q-0004' ) ) );
		}
		if ( in_array( kdar_scent_answer( $answers, 'Q-0001' ), array( 'A-00001', 'A-00002' ), true ) ) { // Beginners: no liked-notes question.
			$active = array_values( array_diff( $active, array( 'Q-0022' ) ) );
		}
	}
	return $active;
}

/** An answered value, or null when skipped / absent. */
function kdar_scent_answer( array $answers, $qid ) {
	return ( isset( $answers[ $qid ]['state'] ) && 'answered' === $answers[ $qid ]['state'] ) ? $answers[ $qid ]['value'] : null;
}

/** True when every item of the list is a string (array_unique() would warn on nested arrays). */
function kdar_scent_all_strings( array $list ) {
	foreach ( $list as $item ) {
		if ( ! is_string( $item ) ) {
			return false;
		}
	}
	return true;
}

/**
 * Validates answers against the question definitions. Unknown questions or options, wrong shapes and out-of-range
 * values are errors; known questions that are not active in this path are ignored by the caller.
 *
 * @return true|WP_Error
 */
function kdar_scent_validate_answers( $answers ) {
	if ( ! is_array( $answers ) || ( $answers && array_values( $answers ) === $answers ) ) {
		return new WP_Error( 'kdar_scent_answers', 'Answers must be an object of question ids.', array( 'status' => 400 ) );
	}
	$def = kdar_scent_questions();
	foreach ( $answers as $qid => $answer ) {
		$q = $def['questions'][ $qid ] ?? null;
		if ( ! $q ) {
			return new WP_Error( 'kdar_scent_question', "Unknown question $qid.", array( 'status' => 400 ) );
		}
		$state = is_array( $answer ) ? ( $answer['state'] ?? '' ) : '';
		if ( 'skipped' === $state ) {
			continue;
		}
		if ( 'answered' !== $state ) {
			return new WP_Error( 'kdar_scent_state', "Answer $qid must be answered or skipped.", array( 'status' => 400 ) );
		}
		$value = $answer['value'] ?? null;
		$bad   = new WP_Error( 'kdar_scent_value', "Invalid answer for $qid.", array( 'status' => 400 ) );
		switch ( $q['type'] ) {
			case 'slider':
				if ( ! is_int( $value ) || $value < 0 || $value > 100 || 0 !== $value % 5 ) {
					return $bad;
				}
				break;
			case 'single_choice':
				if ( ! is_string( $value ) || ! in_array( $value, wp_list_pluck( $q['options'], 'id' ), true ) ) {
					return $bad;
				}
				break;
			case 'multiple_choice':
				if ( ! is_array( $value ) || ! $value || count( $value ) > (int) $q['max'] || ! kdar_scent_all_strings( $value ) || count( array_unique( $value ) ) !== count( $value ) ) {
					return $bad;
				}
				foreach ( $value as $v ) {
					if ( ! is_string( $v ) || ! in_array( $v, wp_list_pluck( $q['options'], 'id' ), true ) ) {
						return $bad;
					}
				}
				if ( count( $value ) > 1 && array_intersect( $value, array( 'A-00029', 'A-00041' ) ) ) { // "All year" / "All day" stand alone.
					return $bad;
				}
				break;
			case 'autocomplete':
				if ( 'Q-0024' === $qid ) {
					if ( ! is_string( $value ) || ! isset( kdar_scent_profiles()[ $value ] ) ) {
						return $bad;
					}
				} else {
					$labels = kdar_scent_note_labels();
					if ( ! is_array( $value ) || ! $value || count( $value ) > 3 || ! kdar_scent_all_strings( $value ) || count( array_unique( $value ) ) !== count( $value ) ) {
						return $bad;
					}
					foreach ( $value as $v ) {
						if ( ! is_string( $v ) || ! isset( $labels[ $v ] ) ) {
							return $bad;
						}
					}
				}
				break;
		}
	}
	return true;
}

/** Buckets a slider value the way the prototype's choice targets are spaced. */
function kdar_scent_bucket( $value ) {
	return $value <= 33 ? 25 : ( $value <= 66 ? 50 : 85 );
}

/** An empty preferences record. */
function kdar_scent_empty_prefs() {
	return array(
		'axes'           => array(),
		'occasion'       => null,
		'notes'          => array(),
		'excluded_notes' => array(),
		'woody'          => false,
		'favourite'      => null,
		'gift'           => false,
		'caps'           => array(), // axis => bucketed slider level, for the light / not-bold caps only
	);
}

/** Preferences from questionnaire answers (prototype Questionnaire.preferences). Answers must be valid. */
function kdar_scent_prefs_from_answers( array $answers, $mode ) {
	$prefs   = kdar_scent_empty_prefs();
	$axes    = kdar_scent_choice_axes();
	$goals   = array( 'A-00005' => 'daily', 'A-00006' => 'work_study', 'A-00007' => 'date_outing', 'A-00008' => 'event' );
	$purpose = kdar_scent_answer( $answers, 'Q-0002' );
	$active  = kdar_scent_active_questions( $answers, $mode );
	$prefs['gift']     = 'A-00009' === $purpose;
	$prefs['occasion'] = $goals[ $purpose ] ?? null;
	if ( 'A-00006' === $purpose && in_array( 'Q-0004', $active, true ) ) {
		$venue             = kdar_scent_answer( $answers, 'Q-0004' );
		$prefs['occasion'] = array( 'A-00011' => 'office', 'A-00012' => 'university' )[ $venue ] ?? $prefs['occasion'];
	}
	if ( isset( $goals[ $purpose ] ) ) {
		$prefs['axes'] = array(
			'work_study'  => $axes['work'],
			'daily'       => $axes['daily'],
			'date_outing' => array(),
			'event'       => $axes['wedding'],
		)[ $goals[ $purpose ] ];
	}
	$sliders = kdar_scent_sliders();
	$signals = kdar_scent_choice_signals();
	foreach ( $active as $qid ) {
		$value = kdar_scent_answer( $answers, $qid );
		if ( null === $value ) {
			continue;
		}
		if ( isset( $sliders[ $qid ] ) ) {
			$prefs['axes'][ $sliders[ $qid ] ] = $value;
			if ( in_array( $qid, array( 'Q-0015', 'Q-0010' ), true ) ) {
				$prefs['caps'][ $sliders[ $qid ] ] = kdar_scent_bucket( $value );
			}
			continue;
		}
		$picks = is_array( $value ) ? $value : array( $value );
		foreach ( $picks as $pick ) {
			if ( is_string( $pick ) && isset( $signals[ $pick ] ) ) {
				$prefs['axes'][ $signals[ $pick ][0] ] = $signals[ $pick ][1];
			}
		}
		if ( 'Q-0022' === $qid ) {
			$prefs['notes'] = array_values( array_unique( array_merge( $prefs['notes'], $picks ) ) );
		} elseif ( 'Q-0023' === $qid ) {
			$prefs['excluded_notes'] = array_values( array_unique( array_merge( $prefs['excluded_notes'], $picks ) ) );
		} elseif ( 'Q-0024' === $qid ) {
			$prefs['favourite'] = $value;
		}
	}
	$prefs['notes'] = array_values( array_diff( $prefs['notes'], $prefs['excluded_notes'] ) );
	return $prefs;
}

/** All note ids a profile lists (top, heart, base; in order, unique). */
function kdar_scent_profile_notes( array $profile ) {
	return array_values( array_unique( array_merge( $profile['notes']['top'] ?? array(), $profile['notes']['heart'] ?? array(), $profile['notes']['base'] ?? array() ) ) );
}

/** 1 − mean |Δaxis| / 100 over every axis of two profiles. */
function kdar_scent_similarity( array $a, array $b ) {
	$sum = 0;
	$n   = 0;
	foreach ( $a['axes'] as $axis => $value ) {
		if ( isset( $b['axes'][ $axis ] ) ) {
			$sum += abs( $value - $b['axes'][ $axis ] );
			++$n;
		}
	}
	return $n ? 1 - $sum / $n / 100 : 0;
}

/**
 * Ranks the eligible products for these preferences (prototype Discovery.rank, embedding term replaced as above).
 *
 * @param array    $prefs   Preferences.
 * @param string[] $exclude SKUs to leave out (already shown).
 * @return string[] SKUs, best first.
 */
function kdar_scent_rank( array $prefs, array $exclude = array() ) {
	$profiles = kdar_scent_profiles();
	$eligible = kdar_scent_eligible();
	$contexts = kdar_scent_contexts();
	$scope    = $prefs['occasion'] && isset( $contexts[ $prefs['occasion'] ] ) ? $contexts[ $prefs['occasion'] ][2] : null;
	$fav      = $prefs['favourite'] && isset( $profiles[ $prefs['favourite'] ] ) ? $profiles[ $prefs['favourite'] ] : null;
	$exclude  = array_flip( $exclude );
	$scored   = array();
	foreach ( $eligible as $sku => $product_id ) {
		if ( isset( $exclude[ $sku ] ) || $sku === $prefs['favourite'] ) {
			continue;
		}
		$p     = $profiles[ $sku ];
		$axes  = $p['axes'];
		$notes = kdar_scent_profile_notes( $p );
		if ( $scope && ! array_intersect( $scope, $p['contexts'] ) ) {
			continue;
		}
		if ( $prefs['excluded_notes'] && ( ! $notes || array_intersect( $notes, $prefs['excluded_notes'] ) ) ) {
			continue;
		}
		if ( $prefs['notes'] && ! array_intersect( $notes, $prefs['notes'] ) ) {
			continue;
		}
		foreach ( array( 'high_heat_fit', 'humid_fit', 'cold_fit' ) as $weather ) {
			if ( isset( $prefs['axes'][ $weather ] ) && ( $axes[ $weather ] ?? 0 ) < 50 ) {
				continue 2;
			}
		}
		foreach ( array( 'sweetness', 'intensity' ) as $capped ) {
			if ( 25 === ( $prefs['caps'][ $capped ] ?? $prefs['axes'][ $capped ] ?? null ) && ( $axes[ $capped ] ?? 0 ) > 40 ) {
				continue 2;
			}
		}
		if ( 40 === ( $prefs['caps']['intensity'] ?? $prefs['axes']['intensity'] ?? null ) && ( $axes['intensity'] ?? 0 ) > 60 ) {
			continue;
		}
		$fit = 0;
		foreach ( $prefs['axes'] as $axis => $target ) {
			$fit += 1 - abs( ( $axes[ $axis ] ?? 0 ) - $target ) / 100;
		}
		$fit    /= max( 1, count( $prefs['axes'] ) );
		$family  = strtolower( ( $p['family_en'] ?? '' ) . ' ' . ( $p['accord_en'] ?? '' ) );
		$woody   = $prefs['woody'] && false !== strpos( $family, 'wood' ) ? 1 : 0;
		$matches = count( array_intersect( $notes, $prefs['notes'] ) );
		$score   = $fit * 0.8 + $woody * 0.18 + $matches * 0.07 + ( $fav ? 0.2 * kdar_scent_similarity( $p, $fav ) : 0 );
		$scored[ $sku ] = $score;
	}
	// Best first; ties by SKU, highest first (the prototype sorts (score, product_id) descending).
	uksort(
		$scored,
		static function ( $a, $b ) use ( $scored ) {
			return $scored[ $b ] <=> $scored[ $a ] ?: strcmp( $b, $a );
		}
	);
	return array_keys( $scored );
}

/**
 * The one evidenced reason for a result (prototype Discovery.card reasons, first one), or null.
 *
 * @return array{0: ?string, 1: ?string} [reason text, reason key]
 */
function kdar_scent_reason( array $profile, array $prefs, $lang ) {
	$ar = 'ar' === $lang;
	if ( $prefs['occasion'] ) {
		$ctx  = kdar_scent_contexts()[ $prefs['occasion'] ] ?? null;
		$hits = $ctx ? array_values( array_intersect( $ctx[2], $profile['evidence']['contexts'] ?? array() ) ) : array();
		sort( $hits );
		if ( $hits ) {
			return array( $ar ? 'السياق الموثّق للإصدار ده هو ' . $ctx[1] . '.' : 'Suits ' . $ctx[0], $hits[0] );
		}
	}
	$requested = array_values( array_intersect( kdar_scent_profile_notes( $profile ), $prefs['notes'] ) );
	if ( $requested && ! empty( $profile['evidence']['notes'] ) ) {
		$labels = kdar_scent_note_labels();
		$names  = array_map(
			static function ( $id ) use ( $labels, $lang ) {
				return $labels[ $id ][ $lang ] ?? $labels[ $id ]['en'] ?? $id;
			},
			$requested
		);
		return array( $ar ? 'من النوتات الموجودة في بيانات الإصدار ' . implode( '، ', $names ) : 'Has the notes you like: ' . implode( ', ', $names ), 'notes' );
	}
	$axes    = $profile['axes'];
	$targets = $prefs['axes'];
	uksort(
		$targets,
		static function ( $a, $b ) use ( $axes, $targets ) {
			return abs( ( $axes[ $a ] ?? 0 ) - $targets[ $a ] ) <=> abs( ( $axes[ $b ] ?? 0 ) - $targets[ $b ] ) ?: strcmp( $a, $b );
		}
	);
	$labels = kdar_scent_axis_labels();
	foreach ( $targets as $axis => $target ) {
		$value = $axes[ $axis ] ?? 0;
		if ( abs( $value - $target ) > 25 ) {
			break;
		}
		if ( ! in_array( $axis, $profile['evidence']['axes'] ?? array(), true ) || ( $prefs['occasion'] && in_array( $axis, array( 'professional', 'romance', 'night_fit' ), true ) ) || ! isset( $labels[ $axis ] ) ) {
			continue;
		}
		if ( 'intensity' === $axis ) {
			$text = $value <= 35 ? ( $ar ? 'طابع الريحة خفيف.' : 'A light scent' ) : ( $value <= 65 ? ( $ar ? 'طابع الريحة متوازن.' : 'A balanced scent' ) : ( $ar ? 'طابع الريحة واضح.' : 'A noticeable scent' ) );
		} elseif ( 'sweetness' === $axis ) {
			$text = $value <= 35 ? ( $ar ? 'الحلاوة هادية.' : 'Gently sweet' ) : ( $value > 65 ? ( $ar ? 'الحلاوة واضحة في البصمة.' : 'Clearly sweet' ) : ( $ar ? 'الحلاوة متوازنة.' : 'Balanced sweetness' ) );
		} else {
			$text = $ar ? 'درجة ' . $labels[ $axis ][1] . " في بيانات الإصدار $value من 100." : $labels[ $axis ][0] . " ($value/100)";
		}
		return array( $text, $axis );
	}
	return array( null, null );
}

/** One result card: only what the page shows (never the full profile). */
function kdar_scent_card( $sku, array $prefs, $lang ) {
	$profiles = kdar_scent_profiles();
	$eligible = kdar_scent_eligible();
	$product  = wc_get_product( $eligible[ $sku ] ?? 0 );
	if ( ! $product ) {
		return null;
	}
	$profile = $profiles[ $sku ];
	$labels  = kdar_scent_note_labels();
	$ordered = kdar_scent_profile_notes( $profile );
	$first   = array_values( array_intersect( $ordered, $prefs['notes'] ) );
	$notes   = array();
	foreach ( array_unique( array_merge( $first, $ordered ) ) as $id ) {
		if ( isset( $labels[ $id ] ) ) {
			$notes[] = $labels[ $id ][ $lang ] ?? $labels[ $id ]['en'];
		}
		if ( count( $notes ) >= 3 ) {
			break;
		}
	}
	$name = 'ar' === $lang ? (string) $product->get_meta( '_kdar_name_ar' ) : '';
	list( $reason, $key ) = kdar_scent_reason( $profile, $prefs, $lang );
	return array(
		'id'         => $product->get_id(),
		'sku'        => $sku,
		'name'       => '' !== $name ? $name : $product->get_name(),
		'url'        => get_permalink( $product->get_id() ),
		'price_html' => $product->get_price_html(),
		// The first pick is drawn large (about 40% of the page on a computer, full width on a phone), the others smaller:
		// one sizes value covering both lets the browser pick a sharp enough copy from the srcset.
		'image_html' => $product->get_image_id() ? $product->get_image( 'woocommerce_single', array( 'sizes' => '(max-width: 600px) 92vw, (max-width: 960px) 45vw, 40vw' ) ) : '', // no photo yet: the page shows the brand pattern
		'notes'      => $notes,
		'reason'     => $reason,
		'reason_key' => $key,
	);
}

/**
 * The next batch: up to 5 unseen results, with whether more exist and a note for short or empty batches.
 *
 * @return array{products: array, can_request_more: bool, note?: string}
 */
function kdar_scent_batch( array $prefs, array $shown, $lang ) {
	if ( ! $prefs['axes'] && ! $prefs['occasion'] && ! $prefs['notes'] && ! $prefs['favourite'] ) {
		$prefs['axes']['versatility'] = 85; // Sparse answers: a flexible starting point (prototype).
	}
	$remaining = kdar_scent_rank( $prefs, $shown );
	$cards     = array();
	foreach ( array_slice( $remaining, 0, KDAR_SCENT_BATCH ) as $sku ) {
		$card = kdar_scent_card( $sku, $prefs, $lang );
		if ( $card ) {
			$cards[] = $card;
		}
	}
	$out = array(
		'products'         => $cards,
		'can_request_more' => count( $remaining ) > KDAR_SCENT_BATCH,
	);
	if ( ! $cards ) {
		$out['note'] = $shown ? 'exhausted' : 'none';
	} elseif ( count( $cards ) < KDAR_SCENT_BATCH ) {
		$out['note'] = 'short';
	}
	return $out;
}

/*
 * ---- Chat ("Or describe what you like"): keyword matching, a port of Discovery.from_text / suggest without the
 * embedding fallback. Aliases are the prototype's (Egyptian Arabic + English); the English additions marked
 * "agent" are agent wording for the English site.
 */

/** Keyword aliases per signal. */
function kdar_scent_chat_aliases() {
	return array(
		'interview'       => array( 'انترفيو', 'انترفيو شغل', 'مقابله شغل', 'job interview', 'interview' ),
		'meeting'         => array( 'اجتماع شغل', 'ميتنج', 'meeting' ),
		'office'          => array( 'في المكتب', 'للمكتب', 'مكتب', 'office' ),
		'work'            => array( 'شغل', 'للشغل', 'الدوام', 'دوام', 'للدوام', 'في الشغل', 'work' ),
		'daily'           => array( 'يومي', 'يوميه', 'كل يوم', 'مشاوير', 'استخدام يومي', 'everyday', 'every day', 'daily' ),
		'romantic_dinner' => array( 'عشا رومانسي', 'عشاء رومانسي', 'romantic dinner' ),
		'date'            => array( 'ديت', 'رومانسي', 'موعد', 'date night', 'date', 'romantic' ),
		'night'           => array( 'خروج بالليل', 'بالليل', 'سهره', 'خروجه بالليل', 'سهرة', 'night out', 'evening', 'night' ),
		'wedding'         => array( 'ضيف في فرح', 'كضيف', 'ضيف في زفاف', 'wedding guest' ),
		'fresh'           => array( 'فريش', 'منعش', 'انتعاش', 'نضيف', 'نضيفه', 'نظيف', 'صابوني', 'fresh', 'clean' ),
		'sweet'           => array( 'مسكر', 'مسكره', 'حلوه', 'حلوة', 'سكر', 'جورماند', 'sweet', 'gourmand' ),
		'dry'             => array( 'مش مسكر', 'مش مسكره', 'مش سكري', 'مش مسكر اوي', 'من غير حلاوه', 'مش حلو', 'بدون حلاوه', 'not sweet' ),
		'woody'           => array( 'خشبي', 'خشبيه', 'اخشاب', 'woody' ),
		'dark'            => array( 'غامق', 'غامقه', 'دارك', 'dark' ),
		'light'           => array( 'خفيف', 'خفيفه', 'هادي', 'هاديه', 'soft', 'subtle', 'light' ),
		'not_bold'        => array( 'مش تقيل', 'مش تقيله', 'مش مزعج', 'not too strong', 'not strong' ),
		'balanced'        => array( 'متوازن', 'متوازنه', 'متوسط', 'balanced' ),
		'bold'            => array( 'تقيل', 'قوي', 'ملفت', 'جريء', 'bold', 'strong' ),
		'heat'            => array( 'حر', 'حر شديد', 'الحر', 'جو حار', 'الجو حار', 'hot weather', 'hot' ),
		'humid'           => array( 'رطوبه', 'الرطوبه', 'رطب', 'humid' ),
		'cold'            => array( 'برد', 'بارد', 'سقعه', 'cold' ),
		'summer'          => array( 'صيف', 'الصيف', 'للصيف', 'summer' ),
		'winter'          => array( 'شتا', 'شتاء', 'الشتا', 'للشتا', 'winter' ),
		'day'             => array( 'نهار', 'النهار', 'بالنهار', 'الصبح', 'daytime' ),
	);
}

/** Prototype normalized(): casefold, strip marks and tatweel, unify alef / taa marbuta / alef maqsura, word tokens. */
function kdar_scent_normalize( $text ) {
	$text = mb_strtolower( (string) $text, 'UTF-8' );
	$text = preg_replace( "/n['\x{2019}]t\b/u", ' not', $text ); // "don't" -> "do not", so the negation is seen
	if ( class_exists( 'Normalizer' ) ) {
		$text = (string) Normalizer::normalize( $text, Normalizer::FORM_KD );
	}
	$text = preg_replace( '/\p{Mn}|\x{0640}/u', '', $text );
	$text = strtr( $text, array( 'أ' => 'ا', 'إ' => 'ا', 'آ' => 'ا', 'ٱ' => 'ا', 'ة' => 'ه', 'ى' => 'ي' ) );
	preg_match_all( '/\w+/u', $text, $m );
	return implode( ' ', $m[0] );
}

/** Whether the normalized text contains the phrase as whole words. */
function kdar_scent_has_phrase( $text, $phrase ) {
	$token = kdar_scent_normalize( $phrase );
	return '' !== $token && false !== strpos( " $text ", " $token " );
}

/** Whether the phrase occurs without a negation in the two words before it. */
function kdar_scent_positive_phrase( $text, $phrase ) {
	$token = kdar_scent_normalize( $phrase );
	if ( '' === $token || ! preg_match_all( '/(?<!\w)' . preg_quote( $token, '/' ) . '(?!\w)/u', $text, $m, PREG_OFFSET_CAPTURE ) ) {
		return false;
	}
	// "no" and "dont" are agent additions for the English site.
	$negations = array( 'مش', 'بدون', 'غير', 'بلاش', 'مبحبش', 'without', 'avoid', 'not', 'no', 'dont' );
	foreach ( $m[0] as $hit ) {
		$before = array_slice( preg_split( '/\s+/u', trim( substr( $text, 0, $hit[1] ) ), -1, PREG_SPLIT_NO_EMPTY ), -2 );
		if ( ! array_intersect( $before, $negations ) ) {
			return true;
		}
	}
	return false;
}

/** Note ids that at least one profile lists (the prototype offers and searches only these). */
function kdar_scent_used_notes() {
	static $used = null;
	if ( null === $used ) {
		$used = array();
		foreach ( kdar_scent_profiles() as $profile ) {
			foreach ( kdar_scent_profile_notes( $profile ) as $id ) {
				$used[ $id ] = true;
			}
		}
	}
	return $used;
}

/** Note search terms (normalized term => note ids), from the note labels plus the prototype's synonyms. */
function kdar_scent_note_search() {
	static $search = null;
	if ( null === $search ) {
		$search  = array();
		$labels  = array_intersect_key( kdar_scent_note_labels(), kdar_scent_used_notes() );
		$aliases = array();
		foreach ( kdar_scent_chat_aliases() as $terms ) {
			foreach ( $terms as $term ) {
				$aliases[ kdar_scent_normalize( $term ) ] = true;
			}
		}
		foreach ( $labels as $id => $label ) {
			foreach ( array_merge( array( $label['ar'] ?? '', $label['en'] ?? '' ), (array) ( $label['aliases_ar'] ?? array() ) ) as $name ) {
				$term = kdar_scent_normalize( $name );
				// A note named like an occasion or style word ("Date") must not turn "for a date" into a note filter.
				if ( mb_strlen( $term, 'UTF-8' ) >= 3 && ! isset( $aliases[ $term ] ) ) {
					$search[ $term ][ $id ] = true;
				}
			}
		}
		foreach ( array( 'فانيلا' => 'Vanilla', 'مسكي' => 'Musk', 'ورد' => 'Rose', 'جوز هند' => 'Coconut' ) as $alias => $english ) {
			foreach ( $labels as $id => $label ) {
				if ( ( $label['en'] ?? '' ) === $english ) {
					$search[ kdar_scent_normalize( $alias ) ][ $id ] = true;
				}
			}
		}
	}
	return $search;
}

/** Preferences from chat messages (prototype Discovery.from_text, without the embedding guess). */
function kdar_scent_prefs_from_text( array $previous, $message ) {
	$prefs   = kdar_scent_empty_prefs();
	$axes    = kdar_scent_choice_axes();
	$aliases = kdar_scent_chat_aliases();
	$signals = array();
	$groups  = array( 'interview', 'meeting', 'romantic_dinner', 'office', 'work', 'date', 'night', 'wedding', 'daily' );
	foreach ( array_merge( $previous, array( $message ) ) as $text ) {
		$text  = kdar_scent_normalize( $text );
		$found = array();
		foreach ( $aliases as $key => $terms ) {
			foreach ( $terms as $term ) {
				if ( kdar_scent_positive_phrase( $text, $term ) ) {
					$found[ $key ] = true;
					break;
				}
			}
		}
		if ( isset( $found['dry'] ) ) {
			unset( $found['sweet'] );
		}
		if ( isset( $found['light'] ) || isset( $found['not_bold'] ) ) {
			unset( $found['bold'] );
		}
		foreach ( $groups as $occasion ) {
			if ( isset( $found[ $occasion ] ) ) {
				$prefs['occasion'] = $occasion;
				$prefs['axes']     = array_merge( $prefs['axes'], $axes[ $occasion ] ?? ( in_array( $occasion, array( 'interview', 'meeting', 'office' ), true ) ? $axes['work'] : $axes['date'] ) );
				break;
			}
		}
		foreach ( array( 'fresh', 'sweet', 'dry', 'woody', 'dark', 'heat', 'humid', 'cold', 'summer', 'winter', 'day', 'night', 'not_bold', 'light', 'balanced', 'bold' ) as $key ) {
			if ( isset( $found[ $key ] ) ) {
				$prefs['axes'] = array_merge( $prefs['axes'], $axes[ $key ] );
			}
		}
		$prefs['woody'] = $prefs['woody'] || isset( $found['woody'] );
		foreach ( kdar_scent_note_search() as $term => $ids ) {
			if ( kdar_scent_has_phrase( $text, $term ) ) {
				$ids = array_keys( $ids );
				if ( kdar_scent_positive_phrase( $text, $term ) ) {
					$prefs['notes']          = array_values( array_unique( array_merge( $prefs['notes'], $ids ) ) );
					$prefs['excluded_notes'] = array_values( array_diff( $prefs['excluded_notes'], $ids ) );
				} else {
					$prefs['excluded_notes'] = array_values( array_unique( array_merge( $prefs['excluded_notes'], $ids ) ) );
					$prefs['notes']          = array_values( array_diff( $prefs['notes'], $ids ) );
				}
			}
		}
		$signals = array_merge( $signals, array_keys( $found ) );
	}
	$prefs['signals'] = array_values( array_unique( $signals ) );
	return $prefs;
}

/** A follow-up question instead of results. */
function kdar_scent_ask( $text, array $suggestions ) {
	return array(
		'ask'         => $text,
		'suggestions' => $suggestions,
		'products'    => array(),
	);
}

/**
 * The chat answer: a follow-up question, or a batch (prototype Discovery.suggest, chat branch).
 * The English questions and suggestions are agent wording; the Arabic ones are the prototype's.
 */
function kdar_scent_chat( array $previous, $message, array $shown, $lang ) {
	$ar    = 'ar' === $lang;
	$prefs = kdar_scent_prefs_from_text( $previous, $message );
	$text  = kdar_scent_normalize( $message );
	$prior = kdar_scent_normalize( implode( ' ', $previous ) );
	foreach ( array( 'فرح', 'زفاف', 'wedding' ) as $word ) {
		if ( kdar_scent_has_phrase( $text, $word ) && 'wedding' !== $prefs['occasion'] && ! kdar_scent_has_phrase( $prior, 'كضيف' ) && ! kdar_scent_has_phrase( $prior, 'guest' ) ) {
			return $ar
				? kdar_scent_ask( 'هتروح الفرح كضيف، ولا بتختار عطر ليك في فرحك؟', array( 'ضيف في فرح', 'عايز عطر أنيق لخروجة بالليل' ) )
				: kdar_scent_ask( 'Are you going to the wedding as a guest, or choosing a scent for your own wedding?', array( 'As a wedding guest', 'Something elegant for a night out' ) );
		}
	}
	$now = kdar_scent_prefs_from_text( array(), $message ); // earlier dislikes still filter; only a new one gets the reply
	if ( $now['excluded_notes'] ) {
		return $ar
			? kdar_scent_ask( 'عندي النوتات المنشورة للعطور. لو عايز تتجنب مكوّن بعينه، محتاجين نراجع المكونات الكاملة قبل ترشيح عطر على الأساس ده.', array( 'رشّح لي عطر خفيف للشغل' ) )
			: kdar_scent_ask( 'We only have the published notes of each perfume. To avoid a specific ingredient we would need the full ingredient list first, so we can\'t suggest on that basis yet.', array( 'A light scent for work' ) );
	}
	if ( ! $prefs['axes'] && ! $prefs['occasion'] && ! $prefs['notes'] ) {
		return $ar
			? kdar_scent_ask( 'خلّيني أضيّق الاختيارات. هتلبس العطر في الشغل، يوم عادي، ولا خروجة؟', array( 'عطر خفيف للشغل', 'حاجة فريش لكل يوم', 'عطر دافي لخروجة بالليل' ) )
			: kdar_scent_ask( 'Let me narrow it down. Is it for work, an ordinary day, or an evening out?', array( 'A light scent for work', 'Something fresh for every day', 'A warm scent for a night out' ) );
	}
	unset( $prefs['signals'] );
	// As in the prototype, a disliked note only ever draws the reply above: note absence cannot be verified from
	// published notes, so an earlier dislike is not turned into a filter that could empty the follow-up.
	$prefs['excluded_notes'] = array();
	return kdar_scent_batch( $prefs, $shown, $lang );
}
