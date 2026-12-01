<?php
/**
 * Title: K.DAR help line
 * Slug: kdar/help-line
 * Inserter: no
 *
 * "Need help choosing?" with a link to the Contact Us page (owner's copy document).
 *
 * @package kdar
 */

?>
<!-- wp:paragraph {"align":"center","className":"kdar-helpline"} -->
<p class="has-text-align-center kdar-helpline"><?php echo kdar_e( 'Need help choosing?', 'تحتاج مساعدة في الاختيار؟' ); ?> <a href="<?php echo esc_url( home_url( '/contact-us/' ) ); ?>"><?php echo kdar_e( 'Contact Us', 'تواصل معنا' ); ?></a></p>
<!-- /wp:paragraph -->
