<?php
/**
 * Title: K.DAR help page
 * Slug: kdar/help-page
 * Categories: text
 *
 * A page banner, a side list of the help links, and the page body. The side list is a labelled navigation;
 * the theme marks the link of the page being viewed (aria-current) when the page is shown.
 *
 * @package kdar
 */

?>
<!-- wp:pattern {"slug":"kdar/page-banner"} /-->

<!-- wp:group {"className":"kdar-help","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-help"><!-- wp:group {"tagName":"nav","className":"kdar-help__nav","layout":{"type":"default"}} -->
<nav class="wp-block-group kdar-help__nav"><!-- wp:list {"className":"kdar-help__list"} -->
<ul class="wp-block-list kdar-help__list"><!-- wp:list-item -->
<li><a href="<?php echo esc_url( kdar_site_link( '/contact-us/' ) ); ?>"><?php echo esc_html( kdar_help_links()['contact-us'] ); ?></a></li>
<!-- /wp:list-item -->

<!-- wp:list-item -->
<li><a href="<?php echo esc_url( kdar_site_link( '/faqs/' ) ); ?>"><?php echo esc_html( kdar_help_links()['faqs'] ); ?></a></li>
<!-- /wp:list-item -->

<!-- wp:list-item -->
<li><a href="<?php echo esc_url( kdar_site_link( '/shipping-delivery/' ) ); ?>"><?php echo esc_html( kdar_help_links()['shipping-delivery'] ); ?></a></li>
<!-- /wp:list-item -->

<!-- wp:list-item -->
<li><a href="<?php echo esc_url( kdar_site_link( '/returns-exchanges/' ) ); ?>"><?php echo esc_html( kdar_help_links()['returns-exchanges'] ); ?></a></li>
<!-- /wp:list-item -->

<!-- wp:list-item -->
<li><a href="<?php echo esc_url( kdar_site_link( '/visit-us/' ) ); ?>"><?php echo esc_html( kdar_help_links()['visit-us'] ); ?></a></li>
<!-- /wp:list-item --></ul>
<!-- /wp:list --></nav>
<!-- /wp:group -->

<!-- wp:group {"className":"kdar-help__body","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-help__body"><!-- wp:heading {"level":2} -->
<h2 class="wp-block-heading"><?php echo esc_html_x( 'Section heading', 'help page heading', 'kdar' ); ?></h2>
<!-- /wp:heading -->

<!-- wp:paragraph -->
<p><?php echo esc_html_x( 'The page text will be added here.', 'help page text', 'kdar' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:pattern {"slug":"kdar/draft-notice"} /--></div>
<!-- /wp:group --></div>
<!-- /wp:group -->
