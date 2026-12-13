<?php
/**
 * Title: K.DAR footer links
 * Slug: kdar/footer-links
 * Inserter: no
 *
 * Two headed columns (owner 2026-12-13, labels as in the reference footer): Help & Information and Terms &
 * Conditions. Visit Us and Terms & Conditions stay from the earlier footer. The pages are created by the seed
 * (live already has them).
 *
 * @package kdar
 */

$kdar_columns = array(
	array(
		kdar_t( 'Help & Information', 'المساعدة والمعلومات' ),
		array(
			array( 'contact-us', kdar_t( 'Contact Us', 'تواصل معنا' ) ),
			array( 'faqs', kdar_t( 'Help Centre', 'مركز المساعدة' ) ),
			array( 'returns-exchanges', kdar_t( 'Returns Policy', 'سياسة الاسترجاع' ) ),
			array( 'shipping-delivery', kdar_t( 'Delivery Information', 'معلومات التوصيل' ) ),
			array( 'online-benefits', kdar_t( 'Online Benefits', 'مزايا التسوق عبر الإنترنت' ) ),
			array( 'visit-us', kdar_t( 'Visit Us', 'زرنا' ) ),
		),
	),
	array(
		kdar_t( 'Terms & Conditions', 'الشروط والأحكام' ),
		array(
			array( 'privacy-policy', kdar_t( 'Privacy Policy', 'سياسة الخصوصية' ) ),
			array( 'terms-conditions', kdar_t( 'Terms & Conditions', 'الشروط والأحكام' ) ),
			array( 'user-content-terms', kdar_t( 'User Content Terms', 'شروط محتوى المستخدم' ) ),
			array( 'cookies-policy', kdar_t( 'Cookies Policy', 'سياسة ملفات تعريف الارتباط' ) ),
		),
	),
);
foreach ( $kdar_columns as $kdar_column ) :
	?>
<!-- wp:group {"tagName":"nav","className":"kdar-footer-col"} -->
<nav class="wp-block-group kdar-footer-col" aria-label="<?php echo esc_attr( $kdar_column[0] ); ?>"><!-- wp:heading {"level":2,"className":"kdar-footer-heading"} -->
<h2 class="wp-block-heading kdar-footer-heading"><?php echo esc_html( $kdar_column[0] ); ?></h2>
<!-- /wp:heading -->

<!-- wp:list {"className":"kdar-footer-links"} -->
<ul class="wp-block-list kdar-footer-links">
	<?php foreach ( $kdar_column[1] as $kdar_link ) : ?>
<!-- wp:list-item -->
<li><a href="<?php echo esc_url( kdar_site_link( '/' . $kdar_link[0] . '/' ) ); ?>"><?php echo esc_html( $kdar_link[1] ); ?></a></li>
<!-- /wp:list-item -->
	<?php endforeach; ?>
</ul>
<!-- /wp:list --></nav>
<!-- /wp:group -->
<?php endforeach; ?>
