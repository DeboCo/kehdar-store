<?php
/**
 * Title: K.DAR Perfumes category banner
 * Slug: kdar/category-banner-perfumes
 * Inserter: no
 *
 * The banner of the Perfumes category page, with its own image (assets/images/banner-perfumes.webp). It is used by the
 * taxonomy-product_cat-perfumes template; staff can replace the image in the Site Editor. It ends with the owner copy
 * document's K.INTELLIGENCE line, leading undecided customers to Find Your Scent.
 *
 * @package kdar
 */

$kdar_slug  = is_tax( 'product_cat' ) ? get_queried_object()->slug : '';
$kdar_intro = kdar_category_intro( $kdar_slug ); // empty when the owner's document has no line for this page: no intro is shown
?>
<!-- wp:cover {"url":"<?php echo esc_url( get_theme_file_uri( 'assets/images/banner-perfumes.webp' ) ); ?>","alt":"","overlayColor":"ink","dimRatio":40,"minHeight":0,"contentPosition":"center left","className":"kdar-banner","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-center-left kdar-banner"><span aria-hidden="true" class="wp-block-cover__background has-ink-background-color has-background-dim-40 has-background-dim"></span><img class="wp-block-cover__image-background" alt="" src="<?php echo esc_url( get_theme_file_uri( 'assets/images/banner-perfumes.webp' ) ); ?>" data-object-fit="cover"/><div class="wp-block-cover__inner-container"><!-- wp:query-title {"type":"archive","showPrefix":false,"level":1,"textColor":"on-ink","className":"kdar-banner__title"} /-->

<?php if ( '' !== $kdar_intro ) : ?>
<!-- wp:paragraph {"textColor":"on-ink","className":"kdar-banner__intro"} -->
<p class="kdar-banner__intro has-on-ink-color has-text-color"><?php echo esc_html( $kdar_intro ); ?></p>
<!-- /wp:paragraph -->
<?php endif; ?>
<!-- wp:paragraph {"textColor":"on-ink","className":"kdar-banner__cta"} -->
<p class="kdar-banner__cta has-on-ink-color has-text-color"><?php echo kdar_e( 'Not sure which fragrance to choose?', 'مش عارف تختار عطرك؟' ); ?> <a href="<?php echo esc_url( kdar_site_link( '/find-your-scent/' ) ); ?>"><?php echo kdar_e( 'Find Your Scent', 'اكتشف عطرك' ); ?></a></p>
<!-- /wp:paragraph --></div></div>
<!-- /wp:cover -->
