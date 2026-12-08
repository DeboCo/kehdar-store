<?php
/**
 * Title: K.DAR shop banner
 * Slug: kdar/shop-banner
 * Inserter: no
 *
 * The banner of the shop page: "Shop Our Collections" and its line, from the owner's copy document.
 * Other product archives that share the shop template (a tag, for example) keep their own title.
 *
 * @package kdar
 */

$kdar_intro = kdar_e( 'Discover products that fit your taste and routine.', 'اكتشف منتجات تناسب ذوقك وروتينك اليومي.' );
?>
<!-- wp:cover {"dimRatio":0,"minHeight":0,"contentPosition":"center left","className":"kdar-banner","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-center-left kdar-banner"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><div class="wp-block-cover__inner-container">
<?php if ( is_shop() ) : ?>
<!-- wp:heading {"level":1,"textColor":"on-ink","className":"kdar-banner__title"} -->
<h1 class="wp-block-heading kdar-banner__title has-on-ink-color has-text-color"><?php echo kdar_e( 'Explore Our Collections', 'استكشف مجموعاتنا' ); ?></h1>
<!-- /wp:heading -->
<?php else : ?>
<!-- wp:query-title {"type":"archive","showPrefix":false,"level":1,"textColor":"on-ink","className":"kdar-banner__title"} /-->
<?php endif; ?>

<!-- wp:paragraph {"textColor":"on-ink","className":"kdar-banner__intro"} -->
<p class="kdar-banner__intro has-on-ink-color has-text-color"><?php echo $kdar_intro; // phpcs:ignore WordPress.Security.EscapeOutput ?></p>
<!-- /wp:paragraph --></div></div>
<!-- /wp:cover -->
