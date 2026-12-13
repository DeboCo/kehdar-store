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

$kdar_items = kdar_collection_links(); // All, New & Notable, then the collections (inc/categories.php)
?>
<!-- wp:html -->
<nav class="kdar-colrow" aria-label="<?php echo esc_attr( kdar_by_locale( 'Collections', 'المجموعات' ) ); ?>"><ul class="kdar-colrow__list">
<?php foreach ( $kdar_items as $kdar_item ) : ?>
<li><a class="kdar-colrow__link" href="<?php echo esc_url( $kdar_item[1] ); ?>"<?php echo $kdar_item[2] ? ' aria-current="page"' : ''; ?>><?php echo esc_html( $kdar_item[0] ); ?></a></li>
<?php endforeach; ?>
</ul></nav>
<!-- /wp:html -->
