<?php
/**
 * Title: K.DAR header logo
 * Slug: kdar/header-brand
 * Inserter: no
 *
 * @package kdar
 */

?>
<!-- wp:group {"className":"kdar-brand"} -->
<div class="wp-block-group kdar-brand"><!-- wp:html -->
<a class="kdar-brand-link" href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="<?php echo esc_attr_x( 'K.DAR home', 'logo link label', 'kdar' ); ?>"><img class="kdar-logo" src="<?php echo esc_url( get_theme_file_uri( 'assets/brand/logo.svg' ) ); ?>" alt="K.DAR" width="178" height="100"><img class="kdar-mark" src="<?php echo esc_url( get_theme_file_uri( 'assets/brand/logo-mark.svg' ) ); ?>" alt="K.DAR" width="40" height="43"></a>
<!-- /wp:html --></div>
<!-- /wp:group -->
