<?php
/**
 * Title: K.DAR utility bar
 * Slug: kdar/utility-bar
 * Inserter: no
 *
 * @package kdar
 */

// The language link is a placeholder that names the other language. Real switching is wired in a later plan.
$kdar_lang_label = is_rtl() ? 'English' : 'العربية';
?>
<!-- wp:group {"className":"kdar-utility"} -->
<div class="wp-block-group kdar-utility"><!-- wp:paragraph {"className":"kdar-lang-slot"} -->
<p class="kdar-lang-slot"><a href="<?php echo esc_url( home_url( is_rtl() ? '/?lang=en' : '/?lang=ar' ) ); ?>" hreflang="<?php echo is_rtl() ? 'en' : 'ar'; ?>" lang="<?php echo is_rtl() ? 'en' : 'ar'; ?>"><?php echo esc_html( $kdar_lang_label ); ?></a></p>
<!-- /wp:paragraph -->

<!-- wp:paragraph {"className":"kdar-store-locator"} -->
<p class="kdar-store-locator"><a href="<?php echo esc_url( home_url( '/store-locator/' ) ); ?>"><?php echo esc_html_x( 'Store locator', 'utility bar link', 'kdar' ); ?></a></p>
<!-- /wp:paragraph --></div>
<!-- /wp:group -->
