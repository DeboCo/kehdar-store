<?php
/**
 * Title: K.DAR continue shopping
 * Slug: kdar/continue-shopping
 * Inserter: no
 *
 * The "Continue Shopping" link under the bag (owner's copy document).
 *
 * @package kdar
 */

?>
<!-- wp:paragraph {"className":"kdar-continue"} -->
<p class="kdar-continue"><a href="<?php echo esc_url( home_url( '/shop/' ) ); ?>"><?php echo kdar_e( 'Continue Shopping', 'تابع التسوق' ); ?></a></p>
<!-- /wp:paragraph -->
