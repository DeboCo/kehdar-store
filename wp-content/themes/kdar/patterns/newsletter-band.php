<?php
/**
 * Title: K.DAR newsletter band
 * Slug: kdar/newsletter-band
 * Categories: call-to-action
 *
 * @package kdar
 */

?>
<!-- wp:group {"anchor":"newsletter","className":"kdar-newsletter"} -->
<div id="newsletter" class="wp-block-group kdar-newsletter"><!-- wp:paragraph {"className":"kdar-newsletter__text"} -->
<p class="kdar-newsletter__text"><?php echo esc_html_x( 'Sign up for news from the House of K.DAR.', 'newsletter text', 'kdar' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:group {"className":"kdar-newsletter__cta"} -->
<div class="wp-block-group kdar-newsletter__cta"><!-- wp:buttons -->
<div class="wp-block-buttons"><!-- wp:button {"className":"kdar-btn-ink"} -->
<div class="wp-block-button kdar-btn-ink"><a class="wp-block-button__link wp-element-button"><?php echo esc_html_x( 'Sign up', 'newsletter button', 'kdar' ); ?></a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons -->

<!-- wp:pattern {"slug":"kdar/draft-notice"} /--></div>
<!-- /wp:group -->

<!-- wp:group {"className":"kdar-social"} -->
<div class="wp-block-group kdar-social"><!-- wp:paragraph -->
<p><?php echo esc_html_x( 'Connect with us', 'social label', 'kdar' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:social-links {"openInNewTab":true,"className":"is-style-logos-only kdar-social-links"} -->
<ul class="wp-block-social-links is-style-logos-only kdar-social-links"><!-- wp:social-link {"url":"https://www.instagram.com/","service":"instagram","label":"Instagram"} /-->

<!-- wp:social-link {"url":"https://www.facebook.com/","service":"facebook","label":"Facebook"} /-->

<!-- wp:social-link {"url":"https://x.com/","service":"x","label":"X"} /-->

<!-- wp:social-link {"url":"https://www.tiktok.com/","service":"tiktok","label":"TikTok"} /--></ul>
<!-- /wp:social-links --></div>
<!-- /wp:group --></div>
<!-- /wp:group -->
