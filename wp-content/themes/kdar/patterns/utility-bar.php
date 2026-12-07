<?php
/**
 * Title: K.DAR utility bar
 * Slug: kdar/utility-bar
 * Inserter: no
 *
 * @package kdar
 */

// The language link names the other language. It shows only once that site is live: its address is saved in the
// option kdar_other_language_url (e.g. wp option update kdar_other_language_url https://kehdar.com/ar/). Until then
// a link that reloads the same English page would be a dead end, so the slot stays empty.
$kdar_lang_url   = (string) get_option( 'kdar_other_language_url', '' );
$kdar_lang_label = is_rtl() ? 'English' : 'العربية';
$kdar_lang_code  = is_rtl() ? 'en' : 'ar';
?>
<!-- wp:group {"className":"kdar-utility"} -->
<div class="wp-block-group kdar-utility"><!-- wp:paragraph {"className":"kdar-lang-slot"} -->
<p class="kdar-lang-slot"><?php if ( '' !== $kdar_lang_url ) : ?><a href="<?php echo esc_url( $kdar_lang_url ); ?>" hreflang="<?php echo esc_attr( $kdar_lang_code ); ?>" lang="<?php echo esc_attr( $kdar_lang_code ); ?>"><?php echo esc_html( $kdar_lang_label ); ?></a><?php endif; ?></p>
<!-- /wp:paragraph -->

<!-- wp:paragraph {"className":"kdar-store-locator"} -->
<p class="kdar-store-locator"><a href="<?php echo esc_url( home_url( '/visit-us/' ) ); ?>"><?php echo kdar_e( 'Visit Us', 'زرنا' ); ?></a></p>
<!-- /wp:paragraph --></div>
<!-- /wp:group -->
