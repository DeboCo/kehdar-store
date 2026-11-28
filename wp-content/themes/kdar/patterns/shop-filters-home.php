<?php
/**
 * Title: K.DAR shop filter bar (home)
 * Slug: kdar/shop-filters-home
 * Inserter: no
 *
 * The same filter bar as the shop pages, without sort and result count (those read the main query,
 * and the home page's grid is its own collection).
 *
 * @package kdar
 */

echo kdar_shop_filters_markup( false ); // phpcs:ignore WordPress.Security.EscapeOutput
