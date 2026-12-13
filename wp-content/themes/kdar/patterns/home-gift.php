<?php
/**
 * Title: K.DAR home: gift box
 * Slug: kdar/home-gift
 * Inserter: no
 *
 * The K.DAR gift box, under the creations intro and mirrored: text first, photo at the end (right on the English site).
 * The photo (assets/images/gift-box.webp) was made with Higgsfield from photos of the real box (chosen 2026-12-13).
 * Copy chosen by the business 2026-12-13. Staff can replace the picture in the editor.
 *
 * @package kdar
 */

$kdar_img = get_theme_file_uri( 'assets/images/gift-box.webp' );
$kdar_alt = kdar_t( 'The K.DAR gift box, open, with two perfume bottles', 'علبة هدايا K.DAR مفتوحة وفيها زجاجتان عطر' );
?>
<!-- wp:columns {"verticalAlignment":"center","className":"kdar-split kdar-gift"} -->
<div class="wp-block-columns are-vertically-aligned-center kdar-split kdar-gift"><!-- wp:column {"verticalAlignment":"center"} -->
<div class="wp-block-column is-vertically-aligned-center"><!-- wp:group {"className":"kdar-split__copy","layout":{"type":"flex","orientation":"vertical","justifyContent":"center"}} -->
<div class="wp-block-group kdar-split__copy"><!-- wp:heading {"textAlign":"center","textColor":"ink"} -->
<h2 class="wp-block-heading has-text-align-center has-ink-color has-text-color"><?php echo kdar_e( 'A Gift From the House.', 'هدية من الدار.' ); ?></h2>
<!-- /wp:heading -->

<!-- wp:paragraph {"align":"center"} -->
<p class="has-text-align-center"><?php echo kdar_e( 'Our fragrances, presented in the K.DAR gift box, for the people who matter to you.', 'عطورنا في علبة هدايا K.DAR، للناس اللي تهمّك.' ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:buttons {"layout":{"type":"flex","justifyContent":"center"}} -->
<div class="wp-block-buttons"><!-- wp:button {"className":"kdar-btn-ink"} -->
<div class="wp-block-button kdar-btn-ink"><a class="wp-block-button__link wp-element-button" href="<?php echo esc_url( home_url( '/product-category/perfumes/' ) ); ?>"><?php echo kdar_e( 'Explore Fragrances', 'استكشف العطور' ); ?></a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons --></div>
<!-- /wp:group --></div>
<!-- /wp:column -->

<!-- wp:column {"verticalAlignment":"center","className":"kdar-split__media-col"} -->
<div class="wp-block-column is-vertically-aligned-center kdar-split__media-col"><!-- wp:cover {"url":<?php echo wp_json_encode( $kdar_img, JSON_UNESCAPED_SLASHES ); ?>,"alt":<?php echo wp_json_encode( $kdar_alt, JSON_UNESCAPED_UNICODE ); ?>,"dimRatio":0,"minHeight":0,"className":"kdar-slot kdar-slot--photo kdar-split__media","layout":{"type":"constrained"}} -->
<div class="wp-block-cover kdar-slot kdar-slot--photo kdar-split__media"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><img class="wp-block-cover__image-background" alt="<?php echo esc_attr( $kdar_alt ); ?>" src="<?php echo esc_url( $kdar_img ); ?>" data-object-fit="cover"/><div class="wp-block-cover__inner-container"></div></div>
<!-- /wp:cover --></div>
<!-- /wp:column --></div>
<!-- /wp:columns -->
