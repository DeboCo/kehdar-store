<?php
/**
 * Title: K.DAR footer links
 * Slug: kdar/footer-links
 * Inserter: no
 *
 * The footer's seven links, from the owner's copy document, in three columns (reach us, orders, legal).
 * The pages are created by the seed and the live migration (contact-us, visit-us, faqs, shipping-delivery,
 * returns-exchanges, privacy-policy, terms-conditions).
 *
 * @package kdar
 */

$kdar_columns = array(
	array(
		array( 'contact-us', kdar_t( 'Contact Us', 'تواصل معنا' ) ),
		array( 'visit-us', kdar_t( 'Visit Us', 'زرنا' ) ),
		array( 'faqs', kdar_t( 'FAQs', 'الأسئلة الشائعة' ) ),
	),
	array(
		array( 'shipping-delivery', kdar_t( 'Shipping & Delivery', 'الشحن والتوصيل' ) ),
		array( 'returns-exchanges', kdar_t( 'Returns & Exchanges', 'الاسترجاع والاستبدال' ) ),
	),
	array(
		array( 'privacy-policy', kdar_t( 'Privacy Policy', 'سياسة الخصوصية' ) ),
		array( 'terms-conditions', kdar_t( 'Terms & Conditions', 'الشروط والأحكام' ) ),
	),
);
foreach ( $kdar_columns as $kdar_links ) :
	?>
<!-- wp:group {"className":"kdar-footer-col"} -->
<div class="wp-block-group kdar-footer-col"><!-- wp:list {"className":"kdar-footer-links"} -->
<ul class="wp-block-list kdar-footer-links">
	<?php foreach ( $kdar_links as $kdar_link ) : ?>
<!-- wp:list-item -->
<li><a href="<?php echo esc_url( home_url( '/' . $kdar_link[0] . '/' ) ); ?>"><?php echo esc_html( $kdar_link[1] ); ?></a></li>
<!-- /wp:list-item -->
	<?php endforeach; ?>
</ul>
<!-- /wp:list --></div>
<!-- /wp:group -->
<?php endforeach; ?>
