<?php
/**
 * Title: K.DAR home: explore our world
 * Slug: kdar/home-collections
 * Inserter: no
 *
 * Four collection tiles that lead to the collection pages. Perfumes has its own picture (assets/images/banner-perfumes.webp);
 * the others show the brand pattern until imagery is chosen (the theme adds the pattern layer, see functions.php).
 *
 * @package kdar
 */

$kdar_tiles = array(
	array( 'perfumes', kdar_t( 'Perfumes', 'العطور' ), 'banner-perfumes.webp' ),
	array( 'body-mists', kdar_t( 'Body Mists', 'معطرات الجسم' ), '' ),
	array( 'body-lotions', kdar_t( 'Body Lotions', 'لوشن الجسم' ), '' ),
	array( 'personalized-beauty', kdar_t( 'Personalized Beauty', 'العناية المخصصة' ), '' ),
);
?>
<!-- wp:group {"anchor":"collections","tagName":"section","className":"kdar-section kdar-collections"} -->
<section id="collections" class="wp-block-group kdar-section kdar-collections"><!-- wp:heading {"textColor":"ink","className":"kdar-section__title"} -->
<h2 class="wp-block-heading kdar-section__title has-ink-color has-text-color"><?php echo kdar_e( 'Explore Our World', 'اكتشف عالم الدار' ); ?></h2>
<!-- /wp:heading -->

<!-- wp:group {"className":"kdar-collections__grid","layout":{"type":"default"}} -->
<div class="wp-block-group kdar-collections__grid">
<?php
foreach ( $kdar_tiles as $kdar_tile ) :
	$kdar_url   = home_url( '/product-category/' . $kdar_tile[0] . '/' );
	$kdar_img   = $kdar_tile[2] ? get_theme_file_uri( 'assets/images/' . $kdar_tile[2] ) : '';
	$kdar_color = $kdar_img ? 'on-ink' : 'ink';
	$kdar_head  = '<!-- wp:heading {"level":3,"textColor":"' . $kdar_color . '","className":"kdar-tile__title"} -->' . "\n"
		. '<h3 class="wp-block-heading kdar-tile__title has-' . $kdar_color . '-color has-text-color"><a href="' . esc_url( $kdar_url ) . '">' . esc_html( $kdar_tile[1] ) . '</a></h3>' . "\n"
		. '<!-- /wp:heading -->';
	if ( $kdar_img ) :
		?>
<!-- wp:cover {"url":<?php echo wp_json_encode( $kdar_img, JSON_UNESCAPED_SLASHES ); ?>,"alt":"","overlayColor":"ink","dimRatio":40,"minHeight":0,"contentPosition":"bottom left","className":"kdar-tile kdar-tile--photo","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-bottom-left kdar-tile kdar-tile--photo"><span aria-hidden="true" class="wp-block-cover__background has-ink-background-color has-background-dim-40 has-background-dim"></span><img class="wp-block-cover__image-background" alt="" src="<?php echo esc_url( $kdar_img ); ?>" data-object-fit="cover"/><div class="wp-block-cover__inner-container"><?php echo $kdar_head; // phpcs:ignore WordPress.Security.EscapeOutput ?></div></div>
<!-- /wp:cover -->
	<?php else : ?>
<!-- wp:cover {"dimRatio":0,"minHeight":0,"contentPosition":"bottom left","className":"kdar-tile","layout":{"type":"constrained"}} -->
<div class="wp-block-cover has-custom-content-position is-position-bottom-left kdar-tile"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-0 has-background-dim"></span><div class="wp-block-cover__inner-container"><?php echo $kdar_head; // phpcs:ignore WordPress.Security.EscapeOutput ?></div></div>
<!-- /wp:cover -->
		<?php
	endif;
endforeach;
?>
</div>
<!-- /wp:group --></section>
<!-- /wp:group -->
