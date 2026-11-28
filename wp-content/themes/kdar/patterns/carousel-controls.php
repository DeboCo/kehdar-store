<?php
/**
 * Title: K.DAR carousel controls
 * Slug: kdar/carousel-controls
 * Inserter: no
 *
 * Dots and previous/next buttons under a carousel; assets/js/carousel.js fills the dots.
 *
 * @package kdar
 */

?>
<!-- wp:html -->
<div class="kdar-carousel-foot" hidden><div class="kdar-carousel-dots" role="group" aria-label="<?php echo esc_attr_x( 'Slides', 'carousel dots', 'kdar' ); ?>" data-label="<?php echo esc_attr_x( 'Go to slide %d', 'carousel dot', 'kdar' ); ?>"></div><div class="kdar-carousel-controls"><button type="button" class="kdar-carousel-prev" aria-label="<?php echo esc_attr_x( 'Previous', 'carousel button', 'kdar' ); ?>"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="kdar-carousel-next" aria-label="<?php echo esc_attr_x( 'Next', 'carousel button', 'kdar' ); ?>"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div></div>
<!-- /wp:html -->
