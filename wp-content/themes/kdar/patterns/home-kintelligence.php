<?php
/**
 * Title: K.DAR home: K.INTELLIGENCE teaser
 * Slug: kdar/home-kintelligence
 * Inserter: no
 *
 * A dark band that leads to the Find Your Scent page.
 *
 * @package kdar
 */

?>
<!-- wp:group {"tagName":"section","className":"kdar-band kdar-band--ink","layout":{"type":"constrained"}} -->
<section class="wp-block-group kdar-band kdar-band--ink"><!-- wp:heading {"textAlign":"center","textColor":"on-ink","className":"kdar-band__title"} -->
<h2 class="wp-block-heading has-text-align-center kdar-band__title has-on-ink-color has-text-color"><?php echo kdar_e( 'Not sure which fragrance to choose?', 'مش عارف تختار عطرك؟' ); ?></h2>
<!-- /wp:heading -->

<!-- wp:paragraph {"align":"center","textColor":"on-ink","className":"kdar-band__text"} -->
<p class="has-text-align-center kdar-band__text has-on-ink-color has-text-color"><?php echo kdar_e( 'Discover scents that match your taste with K.INTELLIGENCE.', 'اكتشف الروائح التي تناسب ذوقك مع K.INTELLIGENCE.' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:buttons {"layout":{"type":"flex","justifyContent":"center"}} -->
<div class="wp-block-buttons"><!-- wp:button {"className":"kdar-btn-light"} -->
<div class="wp-block-button kdar-btn-light"><a class="wp-block-button__link wp-element-button" href="<?php echo esc_url( home_url( '/find-your-scent/' ) ); ?>"><?php echo kdar_e( 'Find Your Scent', 'اكتشف عطرك' ); ?></a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons --></section>
<!-- /wp:group -->
