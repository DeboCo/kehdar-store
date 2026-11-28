<?php
/**
 * Title: K.DAR delivery note
 * Slug: kdar/delivery-note
 * Inserter: no
 *
 * The free-delivery threshold, stated once above the cart and the checkout. The demo's progress bar is not rebuilt.
 *
 * @package kdar
 */

?>
<!-- wp:paragraph {"className":"kdar-delivery-note"} -->
<p class="kdar-delivery-note"><svg class="kdar-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6h11v10H2zM13 9h4l3 3v4h-7"/><circle cx="6.5" cy="17.5" r="1.7"/><circle cx="16.5" cy="17.5" r="1.7"/></svg><span><?php echo esc_html_x( 'Free delivery across Egypt on orders over EGP 1,500', 'promo message', 'kdar' ); ?></span></p>
<!-- /wp:paragraph -->
