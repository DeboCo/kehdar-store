<?php
/**
 * Title: K.DAR house story
 * Slug: kdar/house-story
 * Categories: featured
 *
 * The owner's story for The House of K.DAR page (owner decisions DW52, 2026-11-29; layout 2026-12-08): the three
 * sections as rows that alternate text and photo, the owner's two closing lines, the "Discover Our Creations" product
 * row (kdar/home-notable), then a Find Your Scent button. The page template (page-house) shows the house banner
 * pattern above it. There is no draft notice: this is the owner's own text.
 *
 * The words are the owner's and are kept exactly as supplied: the Arabic original (owner text) on an Arabic site,
 * the owner-approved English translation on every other site. Customer pages never mix languages, so the English site
 * ends with the owner's English line and carries no Arabic; only the Arabic site has the Arabic tagline (lang/dir marked). They are deliberately not wrapped in translation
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
		'tagline' => '',
	)
	: array(
		'sections' => array(
			array(
				'The story that began twenty-five years ago',
				array(
					'Our story did not begin with the opening of KEHDAR. It began twenty-five years ago, when our journey into the world of fragrance set out, driven by passion, knowledge and a belief in the value of this industry.',
					'Over the years, this journey grew through working with manufacturers, distributors and brand owners, and through building relationships founded on quality, trust and accumulated experience.',
					'The fragrance industry became part of our family\'s history, part of our identity, and part of our vision for the future.',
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
		'arabic'  => '',
		'tagline' => 'KEHDAR — A House of Endless Possibilities.',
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
// One row: the section's text beside a photo. $flip puts the photo first (on the start side); rows alternate. On a phone
// every row stacks photo above text (pages.css). The photos are decorative (alt "").
$kdar_row = static function ( array $section, string $photo, bool $flip ) use ( $kdar_head, $kdar_paras ): string {
	$url   = esc_url( get_theme_file_uri( 'assets/images/' . $photo ) );
	$media = '<!-- wp:column {"verticalAlignment":"center","className":"kdar-house-row__media-col"} -->
<div class="wp-block-column is-vertically-aligned-center kdar-house-row__media-col"><!-- wp:cover {"url":"' . $url . '","alt":"","dimRatio":0,"minHeight":0,"className":"kdar-house-row__media","layout":{"type":"constrained"}} -->
<div class="wp-block-cover kdar-house-row__media"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><img class="wp-block-cover__image-background" alt="" src="' . $url . '" data-object-fit="cover"/><div class="wp-block-cover__inner-container"></div></div>
<!-- /wp:cover --></div>
<!-- /wp:column -->';
	$copy  = '<!-- wp:column {"verticalAlignment":"center"} -->
<div class="wp-block-column is-vertically-aligned-center"><!-- wp:group {"className":"kdar-house-row__copy","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-house-row__copy">' . $kdar_head( $section[0] ) . $kdar_paras( $section[1] ) . '</div>
<!-- /wp:group --></div>
<!-- /wp:column -->';
	$class = 'kdar-house-row' . ( $flip ? ' kdar-house-row--flip' : '' );
	return '<!-- wp:columns {"verticalAlignment":"center","className":"' . $class . '"} -->
<div class="wp-block-columns are-vertically-aligned-center ' . $class . '">' . ( $flip ? $media . "\n\n" . $copy : $copy . "\n\n" . $media ) . '</div>
<!-- /wp:columns -->

';
};

list( $kdar_one, $kdar_two, $kdar_three ) = $kdar_story['sections'];

// The three sections, alternating text and photo.
echo $kdar_row( $kdar_one, 'tile-petals.webp', false ); // phpcs:ignore WordPress.Security.EscapeOutput -- built from escaped parts above.
echo $kdar_row( $kdar_two, 'tile-glass.webp', true ); // phpcs:ignore WordPress.Security.EscapeOutput
echo $kdar_row( $kdar_three, 'story.webp', false ); // phpcs:ignore WordPress.Security.EscapeOutput

// The owner's two closing lines, centred.
echo '<!-- wp:group {"className":"kdar-house-finale","layout":{"type":"constrained"}} -->
<div class="wp-block-group kdar-house-finale"><!-- wp:paragraph {"className":"kdar-house-finale__line"} -->
<p class="kdar-house-finale__line">' . esc_html( $kdar_story['closing'] ) . '</p>
<!-- /wp:paragraph -->

<!-- wp:paragraph {"className":"kdar-house-finale__line"} -->
<p class="kdar-house-finale__line">' . ( '' !== $kdar_story['arabic'] ? 'KEHDAR — <span lang="ar" dir="rtl">' . esc_html( $kdar_story['arabic'] ) . '</span>' : esc_html( $kdar_story['tagline'] ) ) . '</p>
<!-- /wp:paragraph --></div>
<!-- /wp:group -->

<!-- wp:pattern {"slug":"kdar/home-notable"} /-->

<!-- wp:group {"className":"kdar-house-next","layout":{"type":"constrained"}} -->
<div class="wp-block-group kdar-house-next"><!-- wp:buttons {"layout":{"type":"flex","justifyContent":"center"}} -->
<div class="wp-block-buttons"><!-- wp:button {"className":"kdar-btn-ink"} -->
<div class="wp-block-button kdar-btn-ink"><a class="wp-block-button__link wp-element-button" href="' . esc_url( home_url( '/find-your-scent/' ) ) . '">' . kdar_e( 'Find Your Scent', 'اكتشف عطرك' ) . '</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons --></div>
<!-- /wp:group -->
';
