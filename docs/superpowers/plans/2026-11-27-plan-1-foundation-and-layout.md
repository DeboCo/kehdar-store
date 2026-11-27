---
id: "kehdar-website-plan-1"
type: "plan"
status: "approved 2026-11-27 — executing (subagent-driven)"
updated: "2026-11-27"
project: "kehdar"
area: "website"
sources: ["DW17", "DW22", "DW26", "DW27", "DW29", "DW30", "DW34", "DW37", "DW38", "WE14"]
---

# Plan 1 — Foundation and layout — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A local WordPress + WooCommerce site running the `kdar` block theme with the demo's layout and button layout in English and Arabic, seeded with clearly-marked sample products, ready for the new logo and pattern to drop in.

**Architecture:** A git repo `kehdar-store` holds the theme (`wp-content/themes/kdar`), a dev seed script and Playwright tests. WordPress Playground CLI (Node, no PHP/Docker install) runs two throwaway local sites from a blueprint: English on port 9400 and Arabic on port 9401. All brand-specific values sit in `theme.json` and `assets/brand/`, so the new brand files replace placeholders in one place.

**Tech Stack:** WordPress (latest) + WooCommerce (latest, blocks), block theme (`theme.json` v3, HTML templates, PHP patterns), `@wp-playground/cli` 3.1.x, Node 26 / npm 11, `@playwright/test` 1.65.x, `@axe-core/playwright`, git (local, no remote).

**Spec:** [[10 Projects/Kehdar Project/03 Website/Real Build Design|Real Build Design]] (approved 2026-11-27). Executors read both.

## Roadmap (only Plan 1 is detailed here)

| Plan | Scope | Starts when |
| --- | --- | --- |
| **1 — Foundation and layout** (this) | Repo, local dev sites, block theme with the demo's layout, WooCommerce shop/product/cart/checkout layout, help pages, RTL, accessibility sweep | Now |
| 2 — Data, accounts and kiosk API | Inspect the owner's existing database and plan the one-time import; `kdar-core` plugin: email-or-phone sign-in, phone uniqueness, incomplete phone-only accounts, lockout after 5 tries, staff roles and PINs, `kdar/v1` REST API for the kiosk (no kiosk app changes, DW38). Choose the PHP test environment | After the owner provides the database |
| 3 — Brand, languages and content | Apply new logo, pattern and brand rules; choose and wire the translation plugin and language switcher; delivery zones and fees; SMTP from a kehdar.com mailbox; Higgsfield banners | Brand files arrive; translation plugin chosen with the owner |
| 4 — Hostinger staging and launch | Staging copy on Hostinger (noindex), deploy method, backups, go-live on kehdar.com with the owner's go-ahead | Plans 1–3 done |

## Global Constraints

- Repo path: `C:\Users\Mohanned\OneDrive\Documents\Claude Code\kehdar-store`; git local only, **no remote, no push** without the owner's go-ahead.
- Theme slug and text domain: `kdar`. Block theme for the Site Editor; **no page builder** (DW30).
- Keep from the demo **only the layout and button layout** (DW17). Demo reference: `KDAR-Website/demo/` section tags `[HTML-nn]`, `[CSS-nn]`, `[JS-nn]`. Do not copy the old K.DAR logo or pattern; use the neutral placeholders in Task 2.
- Languages: **English default**, Arabic right-to-left (DW27). No translation plugin in Plan 1.
- Store: Egypt only, currency **EGP**, **guest checkout on** (DW34), **cash on delivery is the only payment method** (DW26). Delivery fees placeholder (DW29).
- Product images: **blank placeholders** (DW37). All sample products are named `Sample …`; placeholder page text carries the notice **"Draft for K.DAR to review"**.
- Logo rule (WE14): any element with class `kdar-logo` or `kdar-mark` and all its ancestors render at opacity 1 with no `filter`, `mask-image` or gradient over it, at every width.
- Phones (≤ 960 px): every tappable header control ≥ **44 × 44 px** (demo DW09).
- No horizontal scroll at 390, 768 and 1440 px in either language.
- Nothing deployed anywhere in Plan 1. The Vercel demo is never touched (DW33).

## Review Focus

1. **Logo under masks or effects at any width** (the demo's phone bug, WE14): the logo must be fully opaque everywhere → Task 4 test `logo is never faded`.
2. **Phone header tap targets** (demo measured 26×20 cart): ≥ 44 px → Task 3 test `phone header controls are at least 44px`.
3. **Long Arabic and English product names and prices** wrapping inside cards without sideways scroll → seed product `Sample long name…` (Task 1) + Task 9 test `ar: no horizontal scroll on shop with long names`.
4. **Grid button states**: simple in stock = "Add to cart", variable = "Select options", out of stock = "Sold out" and disabled → Task 6 test `card buttons follow stock and type`.
5. **Empty states**: filters with zero results show a message and "Clear all"; empty mini-cart shows a "continue shopping" button → Task 6 `zero results state` and Task 7 `empty mini-cart`.

---

### Task 1: Repo, local sites and seed data

**Files:**
- Create: `kehdar-store/package.json`, `.gitignore`, `README.md`
- Create: `dev/blueprint.en.json`, `dev/blueprint.ar.json`, `dev/seed.php`
- Create: `wp-content/themes/kdar/style.css`, `theme.json`, `templates/index.html`, `functions.php`
- Create: `playwright.config.ts`, `tests/e2e/smoke.spec.ts`
- Copy: the approved design and this plan into `docs/`

**Interfaces:**
- Produces: npm scripts `dev:en` (port 9400), `dev:ar` (port 9401), `test:e2e`; Playwright projects `en` (`baseURL http://127.0.0.1:9400`) and `ar` (`http://127.0.0.1:9401`); seed function `kdar_seed(): void`.
- Produces seed data used by later tasks: product categories `perfumes`, `cosmetics` (top level), `gifts`; attributes `pa_size` (50 ml, 100 ml), `pa_shade` (Rose, Nude, Red), `pa_gender` (Women, Men, Unisex), `pa_skin-type` (Dry, Oily, All); products: `Sample perfume variable` (sizes, EGP 2,850 / 3,950), `Sample perfume simple` (EGP 1,200), `Sample lipstick` (shades, EGP 650), `Sample cream` (EGP 900), `Sample sold out` (out of stock), `Sample long name that wraps across several lines to test the product card layout` with Arabic title `منتج تجريبي باسم طويل جداً يمتد على عدة أسطر لاختبار بطاقة المنتج`, all tagged `new` for New & notable; pages listed in Task 8; WooCommerce settings: country `EG`, currency `EGP`, guest checkout yes, COD enabled, all other gateways off, free shipping over EGP 1,500 and flat rate EGP 75 in an "Egypt" zone (placeholders).

- [ ] **Step 1:** `git init` in `kehdar-store`, add `.gitignore` (`node_modules/`, `test-results/`, `playwright-report/`), `npm init -y`, install dev deps `@wp-playground/cli@3.1 @playwright/test@1.65 @axe-core/playwright`, run `npx playwright install chromium`.
- [ ] **Step 2: Write the failing smoke test** `tests/e2e/smoke.spec.ts`:

```ts
test('home loads on the kdar theme with no console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  const res = await page.goto('/');
  expect(res?.status()).toBe(200);
  await expect(page.locator('link[href*="/themes/kdar/"]').first()).toBeAttached();
  expect(errors).toEqual([]);
});
test('ar site is right-to-left', async ({ page }, info) => {
  test.skip(info.project.name !== 'ar');
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});
test('seed: shop lists the six sample products', async ({ page }) => {
  await page.goto('/shop/');
  await expect(page.locator('li.wc-block-product, li.product')).toHaveCount(6);
});
```

- [ ] **Step 3:** Run `npm run test:e2e` → FAIL (no servers / no theme).
- [ ] **Step 4:** Write the blueprints: install and activate WooCommerce from wordpress.org, activate theme `kdar`, set permalinks `/%postname%/`, `blueprint.ar.json` adds `setSiteLanguage: ar`, both run `dev/seed.php` via a `runPHP` step that requires `wp-load.php` and calls `kdar_seed()`. Scripts: `dev:en` = `wp-playground-cli server --port=9400 --mount=./wp-content/themes/kdar:/wordpress/wp-content/themes/kdar --mount=./dev:/kehdar-dev --blueprint=dev/blueprint.en.json --login`; `dev:ar` same with 9401 and the ar blueprint. Playwright `webServer` starts both with `timeout: 240_000`, `reuseExistingServer: true`.
- [ ] **Step 5:** Implement `kdar_seed()` in `dev/seed.php` with WooCommerce CRUD (`WC_Product_Simple`, `WC_Product_Variable`, `WC_Product_Variation`, `WC_Shipping_Zone`, `update_option`), idempotent (skips existing SKUs). Minimal theme: `style.css` header (`Theme Name: K.DAR`, `Text Domain: kdar`, `Requires at least` current WP), `theme.json` version 3, `templates/index.html` with header/footer parts placeholders and `core/post-content`.
- [ ] **Step 6:** Run `npm run test:e2e` → PASS in both projects.
- [ ] **Step 7:** Commit `chore: repo, local Playground sites, seed data, theme skeleton`.

### Task 2: Design tokens, fonts and brand placeholders

**Files:**
- Modify: `wp-content/themes/kdar/theme.json`
- Create: `assets/fonts/*.woff2` (copy the demo's Montserrat 300–800 and IBM Plex Sans Arabic 300–700; placeholders until the new brand says otherwise), `assets/brand/logo.svg`, `assets/brand/logo-mark.svg`, `assets/brand/pattern-tile.svg`, `assets/brand/README.md`
- Test: `tests/e2e/tokens.spec.ts`

**Interfaces:**
- Produces color preset slugs (values copied from demo `[CSS-02]` as placeholders): `ink #231f20`, `ink-soft #3a3536`, `text #4f4c4d`, `muted #656263`, `on-ink #ffffff`, `surface #ffffff`, `paper #faf9f8`, `mist #f6f4f1`, `canvas #f3f1ec`, `stage #eeebe5`, `line #e8e2da`, `border #dcd4c7`, `accent #8a7045`, `accent-light #d0c6b5`. Font family slugs `body-en`, `body-ar`. Spacing: `wrap 1440px`, `gutter clamp(16px, 4.5vw, 64px)`, `section clamp(64px, 8vw, 112px)`.
- Produces brand file paths every later task references; logo placeholders are plain neutral SVGs reading "LOGO" / "MARK" (never the old K.DAR artwork); `pattern-tile.svg` is a neutral geometric placeholder. CSS custom property `--kdar-pattern` points at the tile.

- [ ] **Step 1: Failing test** `tokens.spec.ts`: on `/`, `getComputedStyle(document.body)` has `--wp--preset--color--ink` = `#231f20` and `--wp--preset--color--accent` = `#8a7045`; `document.fonts.check('16px "Montserrat"')` true on `en`, `'16px "IBM Plex Sans Arabic"'` true on `ar`; body background equals the `paper` color; requests to `fonts.googleapis.com` = 0.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Fill `theme.json` (palette, `fontFace` for self-hosted woff2, typography, spacing, `styles.color.background = paper`, Arabic font via `:root[dir=rtl]` rule in `style.css`), add brand placeholders and `assets/brand/README.md` listing each file and "replace with the new brand files in Plan 3".
- [ ] **Step 4:** Run → PASS. **Step 5:** Commit `feat(theme): design tokens, self-hosted fonts, brand placeholders`.

### Task 3: Header (utility bar, header row, menu, promo strip)

**Files:**
- Create: `parts/header.html`, `patterns/promo-strip.php`, `assets/css/header.css` (enqueued in `functions.php`)
- Test: `tests/e2e/header.spec.ts`
- Reference: demo `[CSS-08]`–`[CSS-11]`, `[CSS-25]`, `[CSS-26]`

**Interfaces:**
- Consumes: Task 2 tokens and `assets/brand/*`.
- Produces class hooks: `.kdar-utility`, `.kdar-header`, `.kdar-logo` (full logo), `.kdar-mark` (phone mark), `.kdar-menu`, `.kdar-promo`; template part slug `header`; a language-switch slot `.kdar-lang-slot` (empty placeholder link "العربية"/"English" wired in Plan 3).

Layout: desktop — utility bar (language slot at the start, "Store locator" at the end); header row of three columns: product search (`core/search`, product variation) at the start, full logo centred linking home, "Account" (`woocommerce/customer-account`) and cart (`woocommerce/mini-cart`, drawer, opens on add to cart) at the end; centred menu row (`core/navigation`, items: New & notable, Perfumes, Cosmetics, Gifts, House of K.DAR — placeholders editable in Site Editor); promo strip with two editable messages (free delivery threshold, newsletter). ≤ 960 px — mark alone, menu button (navigation overlay with search at its top), cart; one promo line.

- [ ] **Step 1: Failing tests** `header.spec.ts`:
  - `desktop: logo is centred` — at 1440, `.kdar-logo` box centre within 2 px of the viewport centre.
  - `desktop: search start, account and cart end` — search box x < logo x < account x < cart x on `en`; mirrored on `ar`.
  - `phone: mark only` — at 390, `.kdar-mark` visible, `.kdar-logo` hidden.
  - `phone header controls are at least 44px` — at 390, every visible `a, button` inside `.kdar-utility, .kdar-header` has width and height ≥ 44.
  - `menu links go to category pages` — clicking "Perfumes" lands on `/product-category/perfumes/` with status 200.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Build `parts/header.html`, the promo pattern and `header.css`. **Step 4:** Run → PASS (both projects). **Step 5:** Commit `feat(theme): header, menu and promo strip`.

### Task 4: Footer, newsletter band and page banner

**Files:**
- Create: `parts/footer.html`, `patterns/newsletter-band.php`, `patterns/page-banner.php`, `patterns/draft-notice.php`, `assets/css/footer.css`, `assets/css/banner.css`
- Test: `tests/e2e/footer-banner.spec.ts`
- Reference: demo `[CSS-16]`, `[CSS-18]`, `[CSS-24]`

**Interfaces:**
- Produces pattern slugs `kdar/newsletter-band`, `kdar/page-banner` (dark band: heading, one-line intro, art area showing `--kdar-pattern`, all editable), `kdar/draft-notice` (renders the exact text "Draft for K.DAR to review"); class `.kdar-banner`.
- Footer: newsletter text + "Sign up" button + social icons; three columns "Help and information" (Contact us, Help centre, Returns policy, Delivery information, Online benefits), "The company" (The story of K.DAR, Store locator, Careers), "Terms and conditions" (Privacy policy, User content terms, Cookies policy, Terms of sale); bottom row "© 2026 K.DAR" and payment row showing **only "Cash on delivery"** (DW26).

- [ ] **Step 1: Failing tests:** `footer has three link columns` (headings exact); `payment row shows only cash on delivery` (text contains "Cash on delivery", not "Visa"/"Mastercard"); `logo is never faded` — at widths 390, 768, 1440 on `/` and `/product-category/perfumes/`, for each `.kdar-logo, .kdar-mark` walk up to `html`: computed `opacity` = `1`, `filter` = `none`, `mask-image` = `none`; banner art never contains `.kdar-logo`/`.kdar-mark`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Build parts and patterns; the banner fade (if any) applies only to the pattern layer `.kdar-banner__art`, which holds no logo. **Step 4:** Run → PASS. **Step 5:** Commit `feat(theme): footer, newsletter band, page banner, draft notice`.

### Task 5: Home page

**Files:**
- Create: `templates/front-page.html`, `patterns/hero.php`, `patterns/editorial-split.php`, `patterns/details-tiles.php`, `assets/css/home.css`
- Test: `tests/e2e/home.spec.ts`
- Reference: demo `[CSS-12]`–`[CSS-16]`

**Interfaces:** Consumes Tasks 3–4. Produces patterns `kdar/hero` (heading, text, two buttons "Shop now" → `/shop/`, "Our story" → `/the-story-of-k-dar/`, media slot "Video goes here"), `kdar/editorial-split`, `kdar/details-tiles`.

Order top to bottom: hero; "New & notable" carousel (`woocommerce/product-collection`, tag `new`, carousel layout with dots); shop section (same product grid and filters as Task 6, anchored `#shop`); editorial split; details tiles; newsletter band; footer.

- [ ] **Step 1: Failing tests:** `hero buttons link correctly`; `new & notable shows the six sample products`; `#shop anchor exists and lists products`; `no horizontal scroll at 390, 768, 1440`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Build. **Step 4:** Run → PASS. **Step 5:** Commit `feat(theme): home page layout`.

### Task 6: Shop and category pages (filters, sort, grid, cards)

**Files:**
- Create: `templates/archive-product.html`, `templates/taxonomy-product_cat.html`, `templates/product-search-results.html`, `patterns/next-band.php`, `assets/css/shop.css`
- Test: `tests/e2e/shop.spec.ts`
- Reference: demo `[CSS-14]`, `[CSS-20]`, `[CSS-25]` (phone filter panel)

**Interfaces:** Consumes the seed attributes. Produces class hooks `.kdar-filters`, `.kdar-card`; pattern `kdar/next-band` ("Next in the house" band linking to another category, editable).

Layout: page banner; filter bar of dropdown filters in this order — Gender (`pa_gender`), Price, Shade (`pa_shade`), Size (`pa_size`), Category — with Sort at the end (WooCommerce Product Filters blocks and `woocommerce/catalog-sorting`; confirm block names in the installed WooCommerce), removable chips with "Clear all", result count; 4-column grid (2 on phone). Card: image slot (blank placeholder, DW37), attribute tag, product type line, name, price in EGP, button. ≤ 960 px: filters fold into a "Filter" button opening a panel.

- [ ] **Step 1: Failing tests:**
  - `filter by shade narrows results and shows a chip` — choose Shade "Rose" → count drops, chip "Rose" visible; "Clear all" restores 6.
  - `zero results state` — combine filters that match nothing → message visible and "Clear all" button present.
  - `card buttons follow stock and type` — `Sample perfume simple` card button "Add to cart"; `Sample perfume variable` "Select options"; `Sample sold out` shows "Sold out" and no enabled add button.
  - `prices show EGP` — first card price matches `/EGP\s?[\d,]+/` (en) and contains `ج.م` (ar).
  - `phone filter button opens the panel` — at 390.
  - `search "lipstick" finds Sample lipstick`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Build. **Step 4:** Run → PASS. **Step 5:** Commit `feat(theme): shop, category and search layouts`.

### Task 7: Product page, mini-cart, cart and checkout

**Files:**
- Create: `templates/single-product.html`, `templates/page-cart.html`, `templates/page-checkout.html`, `templates/order-confirmation.html`, `assets/css/product.css`, `assets/css/cart.css`
- Test: `tests/e2e/buy.spec.ts`
- Reference: demo `[CSS-21]`, `[CSS-23]`

**Interfaces:** Consumes seed settings (COD only, guest checkout, Egypt zone). Produces nothing new for later Plan-1 tasks.

Layout: product page — gallery slot left (blank placeholder), details right: category line, name, price, variation selector (size or shade), quantity, "Add to cart", accordion (Description, Ingredients, Delivery and returns). Mini-cart drawer: line items with quantity and remove, subtotal, "Checkout" and "View cart" buttons, empty state with "Continue shopping". Checkout: WooCommerce checkout block, Egypt only, governorate (state) required, phone required, guest allowed, only "Cash on delivery". Decision (agent's call, flag to owner): the demo's free-delivery progress bar is **not** rebuilt in Plan 1; the promo strip and checkout shipping line state the threshold.

- [ ] **Step 1: Failing tests:**
  - `variable product: choosing a size updates the price` — select 100 ml → price shows EGP 3,950.
  - `add to cart opens the drawer with count 1`.
  - `empty mini-cart` — on a fresh context the drawer shows "Continue shopping".
  - `guest can place a cash-on-delivery order` — add `Sample perfume simple`, checkout as guest with name, phone `01012345678`, governorate Cairo, address → order-received page shows an order number and "Cash on delivery".
  - `checkout offers only cash on delivery`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Build. **Step 4:** Run → PASS. **Step 5:** Commit `feat(theme): product page, mini-cart, cart and checkout`.

### Task 8: Content pages and the House page

**Files:**
- Create: `templates/page.html`, `templates/page-house.html`, `patterns/help-page.php`; extend `dev/seed.php` with pages
- Test: `tests/e2e/pages.spec.ts`
- Reference: demo `[CSS-19]`, `[CSS-22]`

**Interfaces:** Seed pages (slugs): `contact-us`, `help-centre`, `returns-policy`, `delivery-information`, `online-benefits`, `the-story-of-k-dar` (uses `page-house`), `store-locator`, `careers`, `privacy-policy`, `user-content-terms`, `cookies-policy`, `terms-of-sale`. Each help page uses `kdar/help-page` (banner + side list of help links + body) and contains `kdar/draft-notice`.

- [ ] **Step 1: Failing tests:** `every footer link returns 200 and shows a heading`; `help pages show the draft notice` (exact text "Draft for K.DAR to review"); `house page has banner and story sections`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Build. **Step 4:** Run → PASS. **Step 5:** Commit `feat(theme): help pages and House of K.DAR page`.

### Task 9: Arabic, responsive and accessibility sweep

**Files:**
- Create: `tests/e2e/sweep.spec.ts`, `assets/css/rtl.css` (only if fixes are needed)
- Modify: any theme CSS the sweep proves broken

**Interfaces:** Consumes every route above.

- [ ] **Step 1: Failing tests** over routes `/`, `/shop/`, `/product-category/perfumes/`, `/product-category/cosmetics/`, the variable product page, `/cart/`, `/checkout/`, `/help-centre/`, `/the-story-of-k-dar/`:
  - `no horizontal scroll` at 390, 768, 1440 in `en` and `ar` (includes `ar: no horizontal scroll on shop with long names`).
  - `no serious or critical axe violations` (`@axe-core/playwright`, tags wcag2a, wcag2aa).
  - `reduced motion shows finished designs` — with `reducedMotion: 'reduce'`, no element has a running CSS animation (`document.getAnimations().filter(a => a.playState === 'running').length === 0`).
  - `no console errors` on every route.
- [ ] **Step 2:** Run → note failures. **Step 3:** Fix in the owning CSS file; mirrored spacing uses logical properties (`margin-inline-start`, `inset-inline-end`). **Step 4:** Run full suite → PASS in both projects. **Step 5:** Commit `fix(theme): rtl, responsive and accessibility sweep`.
- [ ] **Step 6:** Update the vault: Website `Current State.md` (what Plan 1 built, test count, what is placeholder), Evidence Ledger row, and mark this plan done.

## Self-review notes (2026-11-27)

- Spec coverage for Plan 1 scope: layout and buttons (Tasks 3–8), bilingual RTL (Tasks 1, 9), guest checkout and COD (Task 7), placeholder images and draft content (Tasks 1, 6, 8), staff-editable banners via patterns and Site Editor (Tasks 3–5), logo rule (Task 4). Accounts, kiosk API, translation plugin, brand files, delivery zones, SMTP and hosting are Plans 2–4 by design.
- Decisions this plan makes that the owner should check: placeholder menu items (New & notable, Perfumes, Cosmetics, Gifts, House of K.DAR); filter set (Gender, Price, Shade, Size, Category); demo fonts kept as placeholders; the free-delivery progress bar not rebuilt yet; mini-cart drawer opens on add to cart instead of the demo's toast; local sites run in WordPress Playground (in-memory, reseeded each start).
