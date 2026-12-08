<?php
/**
 * Title: K.DAR home: heritage strip
 * Slug: kdar/home-heritage
 * Inserter: no
 *
 * A short strip: the house's years of expertise and a link to the story.
 *
 * @package kdar
 */

?>
<!-- wp:group {"tagName":"section","className":"kdar-heritage","layout":{"type":"constrained"}} -->
<section class="wp-block-group kdar-heritage"><!-- wp:paragraph {"align":"center","className":"kdar-heritage__text"} -->
<p class="has-text-align-center kdar-heritage__text"><?php echo kdar_e( '25 years of fragrance expertise. A new chapter begins.', '٢٥ عامًا من الخبرة في عالم العطور، وفصل جديد يبدأ الآن.' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:paragraph {"align":"center","className":"kdar-heritage__link"} -->
<p class="has-text-align-center kdar-heritage__link"><a href="<?php echo esc_url( home_url( '/the-story-of-k-dar/' ) ); ?>"><?php echo kdar_e( 'The House of K.DAR', 'دار K.DAR' ); ?></a></p>
<!-- /wp:paragraph --></section>
<!-- /wp:group -->
