# K.DAR store

WordPress + WooCommerce store for K.DAR (perfumes and cosmetics, Egypt). Block theme: `wp-content/themes/kdar`.

## Local sites (WordPress Playground, no PHP/Docker needed)

- `npm run dev:en` serves the English site at http://127.0.0.1:9400
- `npm run dev:ar` serves the Arabic (RTL) site at http://127.0.0.1:9401
- `npm run dev:en:admin` is the English site with auto-login as admin (manual use only)

First boot downloads WordPress and WooCommerce and takes 1 to 3 minutes. Wait for the line `Ready! WordPress is running`. Data is rebuilt from `dev/blueprint.*.json` and `dev/seed.php` on every start.

## Tests

`npm run test:e2e` starts both sites and runs the Playwright projects `en` and `ar` (about 5 minutes cold). Stop any manually started server on ports 9400/9401 first.

Specs and the plan live in `docs/superpowers/`.

## Releasing

Bump the `Version` in `wp-content/themes/kdar/style.css` on each release (WordPress caches theme patterns by version on live sites; the local Playground sites run in development mode so they do not).

## Editing the menu

The header menu is one navigation menu named "K.DAR primary menu", created when the theme is activated. Edit it under Appearance > Editor > Navigation > "K.DAR primary menu"; the phone overlay and the desktop menu row both show it. Its "Account" item is hidden on desktop by design (the header already has an Account link there) and appears in the phone menu. Edit the existing K.DAR primary menu; don't publish a second menu — the header shows the newest published menu.
