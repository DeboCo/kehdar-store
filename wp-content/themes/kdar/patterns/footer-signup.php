<?php
/**
 * Title: K.DAR footer sign-up strip
 * Slug: kdar/footer-signup
 * Inserter: no
 *
 * The strip above the footer columns (owner 2026-12-13): the sign-up line, a Sign up button to My account (Account
 * details when signed in, where the news box is) and Connect with us with the social icons (kdar_social_links()).
 * No discount wording.
 *
 * @package kdar
 */

$kdar_signup_url = function_exists( 'wc_get_page_permalink' ) ? wc_get_page_permalink( 'myaccount' ) : home_url( '/my-account/' );
if ( is_user_logged_in() && function_exists( 'wc_customer_edit_account_url' ) ) {
	$kdar_signup_url = wc_customer_edit_account_url();
}
?>
<!-- wp:group {"className":"kdar-signup"} -->
<div class="wp-block-group kdar-signup"><!-- wp:paragraph {"className":"kdar-signup__text"} -->
<p class="kdar-signup__text"><?php echo kdar_e( 'Sign up to receive the latest news from K.DAR and private early access to new launches.', 'اشترك لتصلك أحدث أخبار K.DAR ووصول خاص مبكر إلى الإصدارات الجديدة.' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:buttons {"className":"kdar-signup__buttons"} -->
<div class="wp-block-buttons kdar-signup__buttons"><!-- wp:button {"className":"kdar-btn-ink kdar-signup__button"} -->
<div class="wp-block-button kdar-btn-ink kdar-signup__button"><a class="wp-block-button__link wp-element-button" href="<?php echo esc_url( $kdar_signup_url ); ?>"><?php echo kdar_e( 'Sign up', 'اشترك' ); ?></a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons -->

<!-- wp:html -->
<div class="kdar-social"><p class="kdar-social__label"><?php echo kdar_e( 'Connect with us', 'تابعنا' ); ?></p><ul class="kdar-social__list">
<?php foreach ( kdar_social_links() as $kdar_social ) : ?>
<li><?php if ( '' !== $kdar_social['url'] ) : ?><a class="kdar-social__icon" href="<?php echo esc_url( $kdar_social['url'] ); ?>" aria-label="<?php echo esc_attr( $kdar_social['label'] ); ?>" rel="noopener" target="_blank"><?php echo kdar_social_icon( $kdar_social['key'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- fixed SVG. ?></a><?php else : ?><span class="kdar-social__icon" role="img" aria-label="<?php echo esc_attr( $kdar_social['label'] ); ?>"><?php echo kdar_social_icon( $kdar_social['key'] ); // phpcs:ignore WordPress.Security.EscapeOutput -- fixed SVG. ?></span><?php endif; ?></li>
<?php endforeach; ?>
</ul></div>
<!-- /wp:html --></div>
<!-- /wp:group -->
