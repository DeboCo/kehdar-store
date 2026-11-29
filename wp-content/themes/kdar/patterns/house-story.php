<?php
/**
 * Title: K.DAR house story
 * Slug: kdar/house-story
 * Categories: featured
 *
 * The owner's "Our Story" for the House of K.DAR page (owner decisions DW52, 2026-11-29): three sections, the
 * brand illustration (decorative, drawn by CSS) beside the first, a photo beside the second, then the closing lines.
 * Put the house banner pattern above it. There is no draft notice: this is the owner's own text.
 *
 * The words are the owner's and are kept exactly as supplied: the Arabic original (owner text) on an Arabic site,
 * the owner-approved English translation on every other site. They are deliberately not wrapped in translation
 * functions, so no translation file can reword them. Do not edit them without the owner's approval.
 *
 * @package kdar
 */

$kdar_story = ( 0 === strpos( get_locale(), 'ar' ) )
	? array(
		'sections' => array(
			array(
				'الحكاية التي بدأت قبل خمسة وعشرين عامًا',
				array(
					'لم تبدأ حكايتنا مع افتتاح KEHDAR، بل بدأت قبل خمسة وعشرين عامًا، حين انطلقت رحلتنا في عالم العطور، مدفوعة بالشغف والمعرفة والإيمان بقيمة هذه الصناعة.',
					'وعلى مدار السنوات، تطورت هذه الرحلة من خلال العمل مع المصنعين والموزعين وأصحاب العلامات التجارية، وبناء علاقات قائمة على الجودة والثقة والخبرة المتراكمة.',
					'أصبحت صناعة العطور جزءًا من تاريخ عائلتنا، ومن هويتنا، ومن رؤيتنا للمستقبل.',
				),
			),
			array(
				'جيل جديد يحمل رؤية مختلفة',
				array(
					'اليوم، يحمل الجيل الثاني هذا الإرث، ليس فقط لاستكمال ما بدأه الجيل الأول، بل لإعادة تصور الإمكانات التي يمكن أن تقدمها هذه الصناعة.',
					'من خلال الهندسة والعلوم والتكنولوجيا، ومن خلال تصميم المنتجات وتجربة المستخدم، اجتمعت رؤيتان مختلفتان يجمعهما شغف واحد: تطوير الطريقة التي يكتشف بها الإنسان العطور والجمال ويتفاعل معهما.',
					'بالنسبة إلينا، لم تكن هذه الرحلة مجرد عمل عائلي، بل كانت جزءًا من حياتنا ودراستنا وشخصياتنا وطموحاتنا.',
				),
			),
			array(
				'ومن هنا وُلدت KEHDAR',
				array(
					'أردنا أن نبني دارًا تتجاوز مفهوم متجر العطور التقليدي.',
					'دارًا تجمع الخبرة الصناعية بالإبداع، والعلم بالفن، والتكنولوجيا بالاحتياجات الإنسانية.',
					'دارًا تخدم من يصنع العطر، ومن يبتكر الجمال، ومن يبحث عن تجربة تعبر عنه.',
					'نحن لا نبدأ حكاية جديدة من الصفر، بل نكتب فصلًا جديدًا من حكاية امتدت لأكثر من جيل.',
				),
			),
		),
		'closing' => '25 Years in the Making. A New Chapter Begins.',
		'arabic'  => 'دار لكل ما يشبهك.',
		'gloss'   => '',
	)
	: array(
		'sections' => array(
			array(
				'The story that began twenty-five years ago',
				array(
					'Our story did not begin with the opening of KEHDAR. It began twenty-five years ago, when our journey into the world of fragrance set out, driven by passion, knowledge and a belief in the value of this industry.',
					'Over the years, this journey grew through working with manufacturers, distributors and brand owners, and through building relationships founded on quality, trust and accumulated experience.',
					'The fragrance industry became part of our family's history, part of our identity, and part of our vision for the future.',
				),
			),
			array(
				'A new generation with a different vision',
				array(
					'Today, the second generation carries this legacy, not only to continue what the first generation began, but to reimagine what this industry can offer.',
					'Through engineering, science and technology, and through product design and user experience, two different visions came together, united by one passion: improving the way people discover and engage with fragrance and beauty.',
					'For us, this journey was never just a family business. It has been part of our lives, our studies, our characters and our ambitions.',
				),
			),
			array(
				'And so KEHDAR was born',
				array(
					'We wanted to build a house that goes beyond the idea of a traditional perfume shop.',
					'A house that brings together industrial expertise and creativity, science and art, technology and human needs.',
					'A house that serves those who make fragrance, those who create beauty, and those looking for an experience that expresses who they are.',
					'We are not starting a new story from scratch; we are writing a new chapter in a story that has spanned more than one generation.',
				),
			),
		),
		'closing' => '25 Years in the Making. A New Chapter Begins.',
		'arabic'  => 'دار لكل ما يشبهك.',
		'gloss'   => '(A house for everything that reflects you.)',
	);

$kdar_paras = static function ( array $paras ): string {
	$out = '';
	foreach ( $paras as $text ) {
		$out .= "<!-- wp:paragraph -->\n<p>" . esc_html( $text ) . "</p>\n<!-- /wp:paragraph -->\n\n";
	}
	return $out;
};
$kdar_head = static function ( string $text ): string {
	return "<!-- wp:heading {\"level\":2,\"textColor\":\"ink\"} -->\n<h2 class=\"wp-block-heading has-ink-color has-text-color\">" . esc_html( $text ) . "</h2>\n<!-- /wp:heading -->\n\n";
};
list( $kdar_one, $kdar_two, $kdar_three ) = $kdar_story['sections'];
$kdar_photo = esc_url( get_theme_file_uri( 'assets/images/story.webp' ) );

// Section one: text beside the decorative illustration.
echo '<!-- wp:columns {"verticalAlignment":"center","className":"kdar-house-block"} -->
<div class="wp-block-columns are-vertically-aligned-center kdar-house-block"><!-- wp:column {"verticalAlignment":"center"} -->
<div class="wp-block-column is-vertically-aligned-center"><!-- wp:group {"className":"kdar-house-block__copy","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-house-block__copy">' . $kdar_head( $kdar_one[0] ) . $kdar_paras( $kdar_one[1] ) . '</div>
<!-- /wp:group --></div>
<!-- /wp:column -->

<!-- wp:column {"verticalAlignment":"center"} -->
<div class="wp-block-column is-vertically-aligned-center"><!-- wp:group {"className":"kdar-house-art","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-house-art"></div>
<!-- /wp:group --></div>
<!-- /wp:column --></div>
<!-- /wp:columns -->

<!-- wp:columns {"verticalAlignment":"center","className":"kdar-split"} -->
<div class="wp-block-columns are-vertically-aligned-center kdar-split"><!-- wp:column {"verticalAlignment":"center"} -->
<div class="wp-block-column is-vertically-aligned-center"><!-- wp:cover {"url":"' . $kdar_photo . '","alt":"","dimRatio":0,"minHeight":0,"className":"kdar-slot kdar-slot--photo kdar-split__media","layout":{"type":"constrained"}} -->
<div class="wp-block-cover kdar-slot kdar-slot--photo kdar-split__media"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><img class="wp-block-cover__image-background" alt="" src="' . $kdar_photo . '" data-object-fit="cover"/><div class="wp-block-cover__inner-container"></div></div>
<!-- /wp:cover --></div>
<!-- /wp:column -->

<!-- wp:column {"verticalAlignment":"center"} -->
<div class="wp-block-column is-vertically-aligned-center"><!-- wp:group {"className":"kdar-house-block__copy","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-house-block__copy">' . $kdar_head( $kdar_two[0] ) . $kdar_paras( $kdar_two[1] ) . '</div>
<!-- /wp:group --></div>
<!-- /wp:column --></div>
<!-- /wp:columns -->

<!-- wp:group {"className":"kdar-house-finale","layout":{"type":"constrained"}} -->
<div class="wp-block-group kdar-house-finale">' . $kdar_head( $kdar_three[0] ) . $kdar_paras( $kdar_three[1] ) . '<!-- wp:paragraph {"className":"kdar-house-finale__line"} -->
<p class="kdar-house-finale__line"><strong>' . esc_html( $kdar_story['closing'] ) . '</strong></p>
<!-- /wp:paragraph -->

<!-- wp:paragraph {"className":"kdar-house-finale__line"} -->
<p class="kdar-house-finale__line"><strong>KEHDAR — <span lang="ar" dir="rtl">' . esc_html( $kdar_story['arabic'] ) . '</span></strong></p>
<!-- /wp:paragraph -->' . ( '' !== $kdar_story['gloss'] ? '

<!-- wp:paragraph {"className":"kdar-house-finale__line"} -->
<p class="kdar-house-finale__line"><em><span lang="en">' . esc_html( $kdar_story['gloss'] ) . '</span></em></p>
<!-- /wp:paragraph -->' : '' ) . '</div>
<!-- /wp:group -->
';
