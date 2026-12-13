<?php
/**
 * Title: K.DAR home: K.INTELLIGENCE
 * Slug: kdar/home-kintelligence
 * Inserter: no
 *
 * The house's main difference, shown rather than told (layout chosen 2026-12-13): a dark band with the owner's heading
 * and line, three steps that say what the advisor really does, and a preview of its real first question. The
 * question and its answers come from the advisor's own question bank (inc/scent/questions.json), so the preview never
 * drifts from the page. Each answer is a link to Find Your Scent; assets/js/home-advisor.js saves the choice first,
 * so the advisor opens on question 2 (without JavaScript the link simply starts at question 1).
 *
 * One HTML block: the steps and the card are built from data, so staff edit the words here, not in the editor.
 *
 * Every step is a fact about the advisor (spec docs/superpowers/specs/2026-12-01-find-your-scent-design.md): Quick asks
 * 5 questions, More detail asks more, results are up to 5 store products each with a reason from its own data, and
 * "Show me others" gives new ones without repeats.
 *
 * @package kdar
 */

$kdar_bank  = json_decode( (string) file_get_contents( get_theme_file_path( 'inc/scent/questions.json' ) ), true );
$kdar_quick = is_array( $kdar_bank['quick'] ?? null ) ? $kdar_bank['quick'] : array();
$kdar_qid   = $kdar_quick[0] ?? '';
$kdar_q     = $kdar_bank['questions'][ $kdar_qid ] ?? null;
$kdar_url   = home_url( '/find-your-scent/' );
$kdar_steps = array(
	array( kdar_t( 'Answer 5 quick questions', 'جاوب على ٥ أسئلة سريعة' ), kdar_t( 'Or choose More detail for a closer match.', 'أو اختار «تفاصيل أكتر» لترشيح أدق.' ) ),
	array( kdar_t( 'Get 5 picks from our collection', 'خُد ٥ ترشيحات من مجموعتنا' ), kdar_t( 'Each one with the reason it suits you.', 'ومع كل ترشيح السبب اللي يخليه مناسب ليك.' ) ),
	array( kdar_t( 'Add your favourite to the bag', 'ضيف المفضّل ليك للسلة' ), kdar_t( 'Or ask for others, with no repeats.', 'أو اطلب ترشيحات تانية من غير تكرار.' ) ),
);
?>
<!-- wp:html -->
<section class="kdar-ki" aria-labelledby="kdar-ki-title"><div class="kdar-ki__inner">
<div class="kdar-ki__copy">
<h2 class="kdar-ki__title" id="kdar-ki-title"><?php echo kdar_e( 'Not sure which fragrance to choose?', 'مش عارف تختار عطرك؟' ); ?></h2>
<p class="kdar-ki__text"><?php echo kdar_e( 'Discover scents that match your taste with K.INTELLIGENCE.', 'اكتشف الروائح التي تناسب ذوقك مع K.INTELLIGENCE.' ); ?></p>
<ol class="kdar-ki__steps">
<?php foreach ( $kdar_steps as $kdar_i => $kdar_step ) : ?>
<li class="kdar-ki__step"><span class="kdar-ki__num" aria-hidden="true"><?php echo esc_html( kdar_t( (string) ( $kdar_i + 1 ), array( '١', '٢', '٣' )[ $kdar_i ] ) ); ?></span><span class="kdar-ki__step-text"><strong><?php echo esc_html( $kdar_step[0] ); ?></strong> <?php echo esc_html( $kdar_step[1] ); ?></span></li>
<?php endforeach; ?>
</ol>
<div class="wp-block-buttons"><div class="wp-block-button kdar-btn-light kdar-btn-light--solid"><a class="wp-block-button__link wp-element-button" href="<?php echo esc_url( $kdar_url ); ?>"><?php echo kdar_e( 'Find Your Scent', 'اكتشف عطرك' ); ?></a></div></div>
</div>
<?php if ( $kdar_q && ! empty( $kdar_q['options'] ) ) : ?>
<div class="kdar-ki__card" data-kdar-ki data-question="<?php echo esc_attr( $kdar_qid ); ?>">
<p class="kdar-ki__card-step"><?php echo esc_html( sprintf( kdar_t( 'Question %1$s of %2$s', 'سؤال %1$s من %2$s' ), 1, count( $kdar_quick ) ) ); ?></p>
<div class="kdar-ki__bar" aria-hidden="true"><span style="width:<?php echo esc_attr( (string) round( 100 / max( 1, count( $kdar_quick ) ) ) ); ?>%"></span></div>
<h3 class="kdar-ki__question" id="kdar-ki-question"><?php echo esc_html( kdar_t( (string) $kdar_q['en'], (string) $kdar_q['ar'] ) ); ?></h3>
<ul class="kdar-ki__options" aria-labelledby="kdar-ki-question">
<?php foreach ( $kdar_q['options'] as $kdar_opt ) : ?>
<li><a class="kdar-ki__option" href="<?php echo esc_url( $kdar_url ); ?>" data-answer="<?php echo esc_attr( (string) $kdar_opt['id'] ); ?>"><?php echo esc_html( kdar_t( (string) $kdar_opt['en'], (string) $kdar_opt['ar'] ) ); ?></a></li>
<?php endforeach; ?>
</ul>
</div>
<?php endif; ?>
</div></section>
<!-- /wp:html -->
