# K.DAR store

WordPress + WooCommerce store for K.DAR (perfumes and cosmetics, Egypt). Block theme: `wp-content/themes/kdar`.

## [Browse the store source code](wp-content/themes/kdar/)

| Feature | Open the source |
| --- | --- |
| **HTML** | [Homepage](wp-content/themes/kdar/templates/front-page.html) · [All templates](wp-content/themes/kdar/templates/) |
| **CSS** | [Stylesheet](wp-content/themes/kdar/style.css) · [Selectors and combinators](wp-content/themes/kdar/assets/css/scent.css#L57-L71) · [Responsive layouts](wp-content/themes/kdar/assets/css/scent.css#L41-L50) · [All CSS](wp-content/themes/kdar/assets/css/) |
| **JavaScript** | [Reusable element helper](wp-content/themes/kdar/assets/js/find-your-scent.js#L59-L85) · [Function calls](wp-content/themes/kdar/assets/js/find-your-scent.js#L110-L124) · [Cart](wp-content/themes/kdar/assets/js/cart.js) · [All scripts](wp-content/themes/kdar/assets/js/) |
| **Validation** | [JS rating check and message](wp-content/themes/kdar/assets/js/find-your-scent.js#L730-L738) · [PHP rating check](wp-content/themes/kdar/inc/scent/ratings.php#L61-L70) · [Phone regex](wp-content/themes/kdar/inc/checkout.php#L41-L63) · [Product code errors](wp-content/themes/kdar/inc/scent/rest.php#L103-L116) |
| **XML or JSON-based AJAX** | [JSON questions](wp-content/themes/kdar/inc/scent/questions.json) · [Serialize and send](wp-content/themes/kdar/assets/js/find-your-scent.js#L410-L420) · [Fetch and parse JSON](wp-content/themes/kdar/assets/js/find-your-scent.js#L87-L101) · [PHP endpoints](wp-content/themes/kdar/inc/scent/rest.php#L166-L189) |
| **Server-side PHP** | [Theme setup](wp-content/themes/kdar/functions.php) · [Answer validation](wp-content/themes/kdar/inc/scent/engine.php#L155-L180) · [Matching logic](wp-content/themes/kdar/inc/scent/engine.php) · [Checkout](wp-content/themes/kdar/inc/checkout.php) |
| **Database** | [Orders and SQL](#order-database) · [Profile and rating tables](wp-content/themes/kdar/inc/scent/schema.php#L18-L39) · [Save ratings](wp-content/themes/kdar/inc/scent/ratings.php#L74-L85) · [Read averages](wp-content/themes/kdar/inc/scent/ratings.php#L17-L30) · [Product price query](wp-content/themes/kdar/inc/shop.php#L271-L289) |
| **Functionality and features** | [Catalog filters](wp-content/themes/kdar/inc/shop.php) · [Product and cart](wp-content/themes/kdar/inc/product.php) · [Scent advisor](wp-content/themes/kdar/assets/js/find-your-scent.js) · [Feature tests](tests/e2e/scent-api.spec.ts#L13-L68) |
| **UX and design** | [Menu focus](wp-content/themes/kdar/assets/js/menu.js) · [Mobile layout](wp-content/themes/kdar/assets/css/scent.css#L41-L50) · [Motion preferences](wp-content/themes/kdar/assets/css/scent.css#L61-L71) · [Theme settings](wp-content/themes/kdar/theme.json) |
| **Documentation** | [Goals](docs/superpowers/specs/2026-12-01-find-your-scent-design.md#L22-L29) · [Constraints](docs/superpowers/specs/2026-12-01-find-your-scent-design.md#L52-L60) · [Design specification](docs/superpowers/specs/2026-12-01-find-your-scent-design.md) · [Project docs](docs/superpowers/) |

## Order database

Open **WooCommerce → Orders** in the **same site's** WordPress dashboard. Refresh after checkout and compare the order number, status and total with the confirmation. A saved order can still be unpaid. The [pre-launch setting](wp-content/themes/kdar/inc/closed.php) can close checkout. The local Playground sites use separate databases and the default demo rebuilds on startup.

<details>
<summary>Read-only SQL for the latest 20 orders</summary>

Use the active storage mode under WooCommerce → Settings → Advanced → Features. Replace `wp_` with the site's table prefix. Keep results private.

**High-performance order storage (HPOS)**

```sql
SELECT id, date_created_gmt, status, total_amount, currency
FROM wp_wc_orders
WHERE type = 'shop_order'
  AND status NOT IN ('wc-checkout-draft', 'auto-draft', 'trash')
ORDER BY date_created_gmt DESC, id DESC
LIMIT 20;
```

**Legacy WordPress storage**

```sql
SELECT p.ID, p.post_date_gmt, p.post_status,
       MAX(CASE WHEN m.meta_key = '_order_total' THEN m.meta_value END) AS total_amount,
       MAX(CASE WHEN m.meta_key = '_order_currency' THEN m.meta_value END) AS currency
FROM wp_posts p
LEFT JOIN wp_postmeta m ON m.post_id = p.ID
  AND m.meta_key IN ('_order_total', '_order_currency')
WHERE p.post_type = 'shop_order'
  AND p.post_status NOT IN ('wc-checkout-draft', 'auto-draft', 'trash')
GROUP BY p.ID, p.post_date_gmt, p.post_status
ORDER BY p.post_date_gmt DESC, p.ID DESC
LIMIT 20;
```

</details>

## Local sites (WordPress Playground, no PHP/Docker needed)

- `npm run dev:en` serves the English site at http://127.0.0.1:9400
- `npm run dev:ar` serves the Arabic (RTL) site at http://127.0.0.1:9401
- `npm run dev:en:admin` is the English site with auto-login as admin (manual use only)

Run once (or after bumping versions): `node dev/fetch-cache.mjs` (downloads WooCommerce and the Arabic language files into the git-ignored `dev/cache/`, and WordPress 7.1.5 into Playground's own cache; the sites then boot without contacting wordpress.org).

First boot downloads WordPress and takes 1 to 3 minutes. Wait for the line `Ready! WordPress is running`. Data is rebuilt from `dev/blueprint.*.json` and `dev/seed.php` on every start.

## Tests

`npm run test:e2e` runs the Playwright projects `en` and `ar` one after the other, each in its own process with only its own site started (`npm run test:e2e:en`, `npm run test:e2e:ar` run one; they can also run side by side). Why: in one long process holding both Playground sites, the Arabic site once began answering HTTP 500 on archive pages; a fresh process per site was clean every time. Before starting, `dev/run-e2e.mjs` checks that at least 4 GB is free where Playground writes its temporary sites. Stop any manually started server on ports 9400/9401 first.

`node dev/fetch-cache.mjs` pins every download by sha256 and fails loudly on a mismatch. A file already in place that matches its pin is kept, not downloaded again (wordpress.org rebuilds translation zips from time to time, and the newer zip no longer matches the reviewed pin). Its post-check confirms that `dev/serve.mjs` and the three blueprints boot the pinned WordPress URL. Note that it writes one file outside the repo: WordPress 7.1.5 goes to `~/.wordpress-playground/custom-<hash>.zip` (Playground's own cache).

Specs and the plan live in `docs/superpowers/`.

## Releasing

Bump the `Version` in `wp-content/themes/kdar/style.css` on each release (WordPress caches theme patterns by version on live sites; the local Playground sites run in development mode so they do not).

## Deploying to kehdar.com

`dev/deploy-theme.sh [ref] [--dry-run]` (ref defaults to `HEAD`; refuses to run with uncommitted changes). It sends `git archive <ref>:wp-content/themes/kdar` over SSH (host alias `kehdar-hostinger`) into `.kdar-incoming`, swaps it in as `kdar` keeping the old one as `kdar.prev`, writes `kdar/.deployed-commit`, clears the caches and smoke-tests `/`, `/shop/` and `/product-category/perfumes/` (fails on a missing marker or "Fatal error"). To roll back, swap `kdar` and `kdar.prev` back.

WordPress caches theme patterns keyed by the theme Version in `style.css`, and only the local dev sites run in development mode. A new or changed pattern can therefore render nothing on the live site until caches are cleared. The script runs `wp transient delete --all && wp cache flush` after every swap; if you deploy by any other route, do the same or bump `Version`.

After every deploy, also purge Hostinger's CDN and server cache (hPanel > Websites > kehdar.com > Cache Manager > Clear, or the Hostinger API `hosting_cache_clear` with scope all); otherwise pages stay cached for up to 7 days. The script prints this reminder at the end.

## Product copy (placeholders)

Until the owner sends the real descriptions, each K. Scent product carries placeholder copy from `dev/data/kscent-descriptions.json`: a tagline (short description), an overview (description), "How to wear" (the "How to Use" attribute) and the Arabic versions (metas `_kdar_tagline_ar`, `_kdar_overview_ar`, `_kdar_how_ar`). Load it with `wp eval-file dev/import-kscent-descriptions.php` (copy the script and the JSON to the server first). Running it again updates only products still carrying untouched placeholder copy: a product whose short description, description or How to Use staff changed in wp-admin is kept (the script stores a fingerprint of what it wrote in `_kdar_copy_hash`), and so is one that had its own copy before the first run. Add the word `replace` after the file path to overwrite everything. Check the script locally with `MSYS_NO_PATHCONV=1 npx wp-playground-cli run-blueprint --wp=https://wordpress.org/wordpress-7.1.5.zip --mount=./dev:/kehdar-dev --blueprint=dev/blueprint.check-descriptions.json`, which writes `dev/data/check-import-descriptions.log`. The local scent site (`npm run dev:scent`) loads the copy at start.

## Editing the menu

The header menu is one navigation menu named "K.DAR primary menu", created when the theme is activated. Edit it under Appearance > Editor > Navigation > "K.DAR primary menu"; the phone overlay and the desktop menu row both show it. Its "Account" item is hidden on desktop by design (the header already has an Account link there) and appears in the phone menu. Edit the existing K.DAR primary menu; don't publish a second menu — the header shows the newest published menu.

## Footer sign-up and K.DAR news

The footer's Sign up button opens My account, where customers create an account (email, password, optional phone) and may tick "Send me news and early access to new launches from K.DAR" (`inc/news.php`). A ticked box goes to **Hostinger Reach** (group "K.DAR newsletter") through the Reach plugin's `hostinger_reach_submit` action. Until Reach is connected (WordPress admin > Hostinger Reach > Connect) those accounts wait; they are sent when Reach connects and by a daily retry. Each user's status is on their admin profile under "K.DAR news". Leaving the list is through the unsubscribe link in Reach's emails: the plugin cannot remove contacts, so unticking on the site only stops a waiting account from being sent.

The social icons (Instagram, Facebook, X, TikTok) are not clickable until their addresses are filled in `kdar_social_links()` in `inc/pages.php`.

On live, `dev/live-footer-signup.php` (one-off, WP-CLI) turns on account creation and writes the Cookies Policy into the `cookies-policy` page while it still holds its placeholder.

## Depends on WooCommerce markup

The theme dresses a few WooCommerce pieces by their markup or attributes. After a WooCommerce update, run `npx playwright test tests/e2e/buy.spec.ts` (it fails loudly if one of these changes):

- Mini-cart drawer: printed from `wp_footer` with class `wc-block-mini-cart__drawer`; `inc/product.php` adds its `aria-label` there and `assets/js/cart.js` sets it again client-side (name read from `.wp-block-woocommerce-mini-cart-title-label-block`) and returns focus on close.
- Button labels: block attributes `startShoppingButtonLabel` (mini-cart shopping button) and `cartButtonLabel` (mini-cart cart button), set in `inc/product.php` through `render_block_data`.
- Add to cart with options block: `.wc-block-product-filter-chips__item[role=radio]` (chips) and `.single_add_to_cart_button.disabled`, used by `cart.js` for arrow keys and `aria-disabled`.
- Cart item picture placeholder `img[src*="woocommerce-placeholder"]` (cart.css) and card picture link (`inc/shop.php`).
- Store setting `woocommerce_checkout_phone_field` (set together with the company and address 2 options; see `dev/seed.php`).
