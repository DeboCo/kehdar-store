<?php
/**
 * Title: K.DAR Find Your Scent
 * Slug: kdar/find-your-scent
 * Inserter: no
 *
 * The Find Your Scent page (K.INTELLIGENCE): the copy document's lead line, then the advisor, which
 * assets/js/find-your-scent.js builds inside .kdar-scent (questions one at a time, results, Show me others, the
 * "describe what you like" box). The page title is the template's. Nothing per visitor is saved in the page content
 * (the page is cached): language, addresses and labels come from the script's settings.
 *
 * @package kdar
 */

$kdar_lead = kdar_by_locale( 'Tell us what you like. Discover fragrance recommendations based on your preferences, lifestyle and occasion.', 'عرّفنا بذوقك، واكتشف ترشيحات عطرية تناسب تفضيلاتك وأسلوب حياتك والمناسبة التي تستعد لها.' );
$kdar_nojs = kdar_by_locale( 'Find Your Scent needs JavaScript. You can still browse all perfumes in the shop.', 'اكتشف عطرك يحتاج تشغيل JavaScript. ممكن تتصفح كل العطور في المتجر.' );
?>
<!-- wp:group {"className":"kdar-scent-page","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-scent-page"><!-- wp:paragraph {"className":"kdar-scent__lead"} -->
<p class="kdar-scent__lead"><?php echo esc_html( $kdar_lead ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:html -->
<div class="kdar-scent" data-kdar-scent><noscript><p><?php echo esc_html( $kdar_nojs ); ?> <a href="<?php echo esc_url( kdar_site_link( '/shop/' ) ); ?>"><?php echo esc_html( kdar_by_locale( 'Explore', 'استكشف' ) ); ?></a></p></noscript></div>
<!-- /wp:html --></div>
<!-- /wp:group -->
