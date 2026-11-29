# K.DAR store

WordPress + WooCommerce store for K.DAR (perfumes and cosmetics, Egypt). Block theme: `wp-content/themes/kdar`.

## Local sites (WordPress Playground, no PHP/Docker needed)

- `npm run dev:en` serves the English site at http://127.0.0.1:9400
- `npm run dev:ar` serves the Arabic (RTL) site at http://127.0.0.1:9401
- `npm run dev:en:admin` is the English site with auto-login as admin (manual use only)

Run once (or after bumping versions): `node dev/fetch-cache.mjs` (downloads WooCommerce and the Arabic language files into the git-ignored `dev/cache/`, and WordPress 7.1.5 into Playground's own cache; the sites then boot without contacting wordpress.org).

First boot downloads WordPress and takes 1 to 3 minutes. Wait for the line `Ready! WordPress is running`. Data is rebuilt from `dev/blueprint.*.json` and `dev/seed.php` on every start.

## Tests

`npm run test:e2e` starts both sites and runs the Playwright projects `en` and `ar` (about 5 minutes cold). Stop any manually started server on ports 9400/9401 first.

Specs and the plan live in `docs/superpowers/`.

## Releasing

Bump the `Version` in `wp-content/themes/kdar/style.css` on each release (WordPress caches theme patterns by version on live sites; the local Playground sites run in development mode so they do not).

## Editing the menu

The header menu is one navigation menu named "K.DAR primary menu", created when the theme is activated. Edit it under Appearance > Editor > Navigation > "K.DAR primary menu"; the phone overlay and the desktop menu row both show it. Its "Account" item is hidden on desktop by design (the header already has an Account link there) and appears in the phone menu. Edit the existing K.DAR primary menu; don't publish a second menu — the header shows the newest published menu.

## Depends on WooCommerce markup

The theme dresses a few WooCommerce pieces by their markup or attributes. After a WooCommerce update, run `npx playwright test tests/e2e/buy.spec.ts` (it fails loudly if one of these changes):

- Mini-cart drawer: printed from `wp_footer` with class `wc-block-mini-cart__drawer`; `inc/product.php` adds its `aria-label` there and `assets/js/cart.js` sets it again client-side (name read from `.wp-block-woocommerce-mini-cart-title-label-block`) and returns focus on close.
- Button labels: block attributes `startShoppingButtonLabel` (mini-cart shopping button) and `cartButtonLabel` (mini-cart cart button), set in `inc/product.php` through `render_block_data`.
- Add to cart with options block: `.wc-block-product-filter-chips__item[role=radio]` (chips) and `.single_add_to_cart_button.disabled`, used by `cart.js` for arrow keys and `aria-disabled`.
- Cart item picture placeholder `img[src*="woocommerce-placeholder"]` (cart.css) and card picture link (`inc/shop.php`).
- Store setting `woocommerce_checkout_phone_field` (set together with the company and address 2 options; see `dev/seed.php`).
