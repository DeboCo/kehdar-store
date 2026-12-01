<?php
/**
 * Title: K.DAR collection buttons
 * Slug: kdar/collection-row
 * Inserter: no
 *
 * A row of buttons at the top of the Shop and of each collection page (owner decision 2026-12-01): All, then the four
 * collections in house order. Each opens its page; the page being viewed is marked (aria-current). On phones the row
 * scrolls sideways.
 *
 * @package kdar
 */

$kdar_items = array(
	array( kdar_by_locale( 'All', 'الكل' ), wc_get_page_permalink( 'shop' ), function_exists( 'is_shop' ) && is_shop() ),
);
foreach ( kdar_ordered_categories() as $kdar_term ) {
	$kdar_url = get_term_link( $kdar_term );
	if ( ! is_wp_error( $kdar_url ) ) {
		$kdar_items[] = array( kdar_category_label( $kdar_term->slug, $kdar_term->name ), $kdar_url, is_tax( 'product_cat', $kdar_term->term_id ) );
	}
}
?>
<!-- wp:html -->
<nav class="kdar-collections" aria-label="<?php echo esc_attr( kdar_by_locale( 'Collections', 'المجموعات' ) ); ?>"><ul class="kdar-collections__list">
<?php foreach ( $kdar_items as $kdar_item ) : ?>
<li><a class="kdar-collections__link" href="<?php echo esc_url( $kdar_item[1] ); ?>"<?php echo $kdar_item[2] ? ' aria-current="page"' : ''; ?>><?php echo esc_html( $kdar_item[0] ); ?></a></li>
<?php endforeach; ?>
</ul></nav>
<!-- /wp:html -->
