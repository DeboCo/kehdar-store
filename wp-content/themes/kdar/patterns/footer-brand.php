<?php
/**
 * Title: K.DAR footer logo and short line
 * Slug: kdar/footer-brand
 * Inserter: no
 *
 * @package kdar
 */

?>
<!-- wp:group {"className":"kdar-footer-brand"} -->
<div class="wp-block-group kdar-footer-brand"><!-- wp:html -->
<a href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="<?php echo kdar_attr( 'K.DAR home', 'K.DAR الرئيسية' ); ?>"><img class="kdar-logo kdar-footer-logo" src="<?php echo esc_url( get_theme_file_uri( 'assets/brand/logo.svg' ) ); ?>" alt="K.DAR" width="178" height="100"></a>
<!-- /wp:html -->

<!-- wp:paragraph {"className":"kdar-footer-tagline"} -->
<p class="kdar-footer-tagline"><?php echo kdar_e( 'Fragrance. Beauty. Individuality.', 'العطور. الجمال. التفرد.' ); ?></p>
<!-- /wp:paragraph --></div>
<!-- /wp:group -->
