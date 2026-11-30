<?php
/**
 * Title: K.DAR category banner
 * Slug: kdar/category-banner
 * Inserter: no
 *
 * The banner of a collection page that has no banner image of its own (every collection except Perfumes): the page title is the category name, over the brand pattern. The introduction is the collection's
 * line from the owner's copy document (no intro for any other page); staff can edit it, or give the category its own template with an image, in the Site Editor.
 *
 * @package kdar
 */

$kdar_slug  = is_tax( 'product_cat' ) ? get_queried_object()->slug : '';
$kdar_intro = kdar_category_intro( $kdar_slug ); // empty when the owner's document has no line for this page: no intro is shown
?>
<!-- wp:cover {"dimRatio":0,"minHeight":0,"contentPosition":"center left","className":"kdar-banner","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-center-left kdar-banner"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><div class="wp-block-cover__inner-container"><!-- wp:query-title {"type":"archive","showPrefix":false,"level":1,"textColor":"on-ink","className":"kdar-banner__title"} /-->

<?php if ( '' !== $kdar_intro ) : ?>
<!-- wp:paragraph {"textColor":"on-ink","className":"kdar-banner__intro"} -->
<p class="kdar-banner__intro has-on-ink-color has-text-color"><?php echo esc_html( $kdar_intro ); ?></p>
<!-- /wp:paragraph -->
<?php endif; ?></div></div>
<!-- /wp:cover -->
