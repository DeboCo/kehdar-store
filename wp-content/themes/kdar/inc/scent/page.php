<?php
/**
 * Find Your Scent page assets: the advisor script and styles, loaded on the find-your-scent page only, with its
 * settings and labels. Labels come from the owner's prototype (Arabic) where it has them; the English ones and the
 * rest are agent wording for owner confirmation (spec: "Left to the builder").
 *
 * @package kdar
 */

/** The advisor's labels in the site's language. */
function kdar_scent_labels() {
	$t = static function ( $en, $ar ) {
		return kdar_t( $en, $ar );
	};
	return array(
		'quick'        => $t( 'Quick', 'ترشيح سريع' ),
		'complete'     => $t( 'More detail', 'تفاصيل أكتر' ),
		'modes'        => $t( 'How many questions', 'عدد الأسئلة' ),
		'questionOf'   => $t( 'Question %1$s of %2$s', 'سؤال %1$s من %2$s' ),
		'back'         => $t( 'Back', 'السابق' ),
		'skip'         => $t( 'Skip', 'تخطّي' ),
		'next'         => $t( 'Next', 'التالي' ),
		'showNow'      => $t( 'Show my results now', 'اعرض الترشيحات الآن' ),
		'pickUpTo'     => $t( 'Pick up to %s', 'اختار لحد %s' ),
		'giftHint'     => $t( 'Answer about the taste of the person you are buying for.', 'جاوب عن ذوق الشخص اللي هتجيب له الهدية.' ),
		'search'       => $t( 'Type to search', 'اكتب للبحث' ),
		'pickOne'      => $t( 'Pick one', 'اختار واحد' ),
		'notStocked'   => $t( "We don't have that one yet", 'العطر ده مش عندنا لسه' ),
		'basedOn'      => $t( 'Based on: %s', 'حسب: %s' ),
		'without'      => $t( 'no %s', 'من غير %s' ),
		'remove'       => $t( 'Remove %s', 'شيل %s' ),
		'resultsTitle' => $t( 'Your scents', 'العطور الأقرب لطلبك' ),
		'change'       => $t( 'Change my answers', 'عدّل إجاباتك' ),
		'startOver'    => $t( 'Start over', 'ابدأ جلسة جديدة' ),
		'more'         => $t( 'Show me others', 'رشّح لي غيرهم' ),
		'moreShown'    => $t( 'More scents for you', 'عطور تانية مناسبة ليك' ),
		'balanced'     => $t( 'Balanced', 'متوسط' ),
		'short'        => $t( 'These are all the close matches for now.', 'ده كل اللي متاح حسب الاختيارات الحالية.' ),
		'exhausted'    => $t( 'That is every perfume that matches. Change your answers or start over.', 'عرضنا كل العطور المناسبة لاختياراتك. ممكن تعدّل إجاباتك أو تبدأ جلسة جديدة.' ),
		'none'         => $t( 'No perfume matches all of that. Try changing an answer.', 'مافيش عطور مطابقة للشروط دي. ممكن تعدّل إجابة وترجع تطلب الترشيحات.' ),
		'describe'     => $t( 'Or describe what you like', 'أو اكتب إيه الريحة اللي في بالك' ),
		'placeholder'  => $t( 'fresh for work, not too strong…', 'مثلاً: حاجة فريش للشغل مش تقيلة' ),
		'go'           => $t( 'Go', 'إرسال' ),
		'addToBag'     => $t( 'Add to Bag', 'أضف إلى الحقيبة' ),
		'added'        => $t( 'Added to your bag', 'اتضاف للحقيبة' ),
		'error'        => $t( 'Something went wrong. Please try again.', 'حصلت مشكلة. جرّب تاني.' ),
		'busy'         => $t( 'Too many requests. Please wait a moment.', 'طلبات كتير. استنى لحظة.' ),
		'loading'      => $t( 'Finding your scents…', 'بندوّر على العطور المناسبة…' ),
		'rate'         => $t( 'Rate this', 'قيّم العطر' ),
		'rateTitle'    => $t( 'Rate %s', 'قيّم %s' ),
		'stars'        => $t( 'Your rating', 'تقييمك' ),
		'star1'        => $t( '1 star', 'نجمة واحدة' ),
		'starN'        => $t( '%s stars', '%s نجوم' ),
		'comment'      => $t( 'Comment (optional)', 'تعليق (اختياري)' ),
		'save'         => $t( 'Save rating', 'احفظ التقييم' ),
		'cancel'       => $t( 'Cancel', 'إلغاء' ),
		'saved'        => $t( 'Thanks, your rating is saved.', 'شكرًا، اتحفظ تقييمك.' ),
		'pickStars'    => $t( 'Choose from 1 to 5 stars.', 'اختار من نجمة لخمس نجوم.' ),
	);
}

// The advisor page is drawn dark from the header to the footer (scent.css).
add_filter(
	'body_class',
	function ( $classes ) {
		if ( is_page( 'find-your-scent' ) ) {
			$classes[] = 'kdar-scent-body';
		}
		return $classes;
	}
);

add_action(
	'wp_enqueue_scripts',
	function () {
		if ( ! is_page( 'find-your-scent' ) ) {
			return;
		}
		$ver = static function ( $rel ) {
			return (string) filemtime( get_theme_file_path( $rel ) );
		};
		wp_enqueue_style( 'kdar-scent', get_theme_file_uri( 'assets/css/scent.css' ), array( 'kdar-style' ), $ver( 'assets/css/scent.css' ) );
		wp_enqueue_script( 'kdar-scent', get_theme_file_uri( 'assets/js/find-your-scent.js' ), array(), $ver( 'assets/js/find-your-scent.js' ), array( 'strategy' => 'defer' ) );
		$settings = array(
			'rest'     => esc_url_raw( rest_url( 'kdar/v1/scent/' ) ),
			'store'    => esc_url_raw( rest_url( 'wc/store/v1/' ) ),
			'lang'     => kdar_is_ar() ? 'ar' : 'en',
			'ajax'     => esc_url_raw( admin_url( 'admin-ajax.php' ) ),
			'account'  => esc_url_raw( add_query_arg( 'kdar_return', '/find-your-scent/', wc_get_page_permalink( 'myaccount' ) ) ),
			'labels'   => kdar_scent_labels(),
		);
		wp_add_inline_script( 'kdar-scent', 'window.kdarScent = ' . wp_json_encode( $settings, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES ) . ';', 'before' );
	}
);
