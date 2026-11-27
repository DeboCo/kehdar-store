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
<div class="wp-block-group kdar-newsletter__cta"><!-- wp:html -->
<div class="wp-block-buttons"><div class="wp-block-button kdar-btn-ink"><button type="button" class="wp-block-button__link wp-element-button" aria-disabled="true" aria-describedby="kdar-newsletter-draft"><?php echo esc_html_x( 'Sign up', 'newsletter button', 'kdar' ); ?></button></div></div>
<!-- /wp:html -->

<!-- wp:paragraph {"anchor":"kdar-newsletter-draft","className":"kdar-draft-notice"} -->
<p id="kdar-newsletter-draft" class="kdar-draft-notice"><?php echo esc_html_x( 'Draft for K.DAR to review', 'draft notice', 'kdar' ); ?></p>
<!-- /wp:paragraph --></div>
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
