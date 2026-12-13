<?php
/**
 * Title: K.DAR home: K.SCENT intro
 * Slug: kdar/home-ksent
 * Inserter: no
 *
 * The creations intro: our black bottle with its white box (assets/images/creations.webp, made with Higgsfield from the
 * real product photo, chosen 2026-12-13) beside the heading and paragraph.
 * Staff can replace the picture in the editor.
 *
 * @package kdar
 */

$kdar_img = get_theme_file_uri( 'assets/images/creations.webp' );
?>
<!-- wp:columns {"verticalAlignment":"center","className":"kdar-split kdar-ksent"} -->
<div class="wp-block-columns are-vertically-aligned-center kdar-split kdar-ksent"><!-- wp:column {"verticalAlignment":"center"} -->
<div class="wp-block-column is-vertically-aligned-center"><!-- wp:cover {"url":<?php echo wp_json_encode( $kdar_img, JSON_UNESCAPED_SLASHES ); ?>,"alt":"","dimRatio":0,"minHeight":0,"className":"kdar-slot kdar-slot--photo kdar-split__media","layout":{"type":"constrained"}} -->
<div class="wp-block-cover kdar-slot kdar-slot--photo kdar-split__media"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><img class="wp-block-cover__image-background" alt="" src="<?php echo esc_url( $kdar_img ); ?>" data-object-fit="cover"/><div class="wp-block-cover__inner-container"></div></div>
<!-- /wp:cover --></div>
<!-- /wp:column -->

<!-- wp:column {"verticalAlignment":"center"} -->
<div class="wp-block-column is-vertically-aligned-center"><!-- wp:group {"className":"kdar-split__copy","layout":{"type":"flex","orientation":"vertical","justifyContent":"center"}} -->
<div class="wp-block-group kdar-split__copy"><!-- wp:heading {"textAlign":"center","textColor":"ink"} -->
<h2 class="wp-block-heading has-text-align-center has-ink-color has-text-color"><?php echo kdar_e( 'Our Creations. Your Expression.', 'إبداعاتنا، بتفاصيل تشبهك.' ); ?></h2>
<!-- /wp:heading -->

<!-- wp:paragraph {"align":"center"} -->
<p class="has-text-align-center"><?php echo kdar_e( 'Explore our signature collection, developed with attention to fragrance quality, composition and the details of everyday use.', 'اكتشف مجموعتنا الخاصة، التي طوّرناها بعناية لتجمع بين جودة العطر وتوازن التركيبة وجمال تفاصيل الاستخدام.' ); ?></p>
<!-- /wp:paragraph --></div>
<!-- /wp:group --></div>
<!-- /wp:column --></div>
<!-- /wp:columns -->
