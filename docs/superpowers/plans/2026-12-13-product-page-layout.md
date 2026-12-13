# Product page layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Product pages follow Creed's layout (one-photo gallery with arrows, thumbnails and zoom; details beside; sections under the photo; sliding related row), and every K. Scent product gets a placeholder tagline, overview and "How to wear" in English and Arabic.

**Architecture:** Block template change plus server-side render filters in the theme (`inc/product.php`), one small deferred script for the gallery, the existing carousel script for related products, and a WP-CLI importer that writes the placeholder copy from a JSON data file.

**Tech Stack:** WordPress 7.1.5 block theme `kdar`, WooCommerce 11.3.1 blocks, vanilla JS (no build step), Playwright e2e on WordPress Playground (`node dev/run-e2e.mjs en <spec>`).

**Spec:** `docs/superpowers/specs/2026-12-13-product-page-layout-design.md`

## Global Constraints

- Layout only from Creed; no Creed text, images, branding; no Klarna, no size buttons, no engraving tabs.
- Breakpoint: phone/tablet layout at `max-width: 960px` (as in `assets/css/product.css`).
- Main photo stays `loading="eager"`, `fetchpriority="high"`, `sizes="(max-width: 960px) 100vw, 640px"` (`kdar_photo_hints()`); every other photo and thumbnail lazy.
- No layout shift when scripts start: anything a script adds sits in space CSS reserved beforehand.
- Every new label goes through `kdar_t( en, ar )` / `kdar_e()`; RTL mirrors arrows and arrow keys.
- Sections never render empty (existing rule in `kdar_product_sections()`).
- Copy rules: tagline one line under 70 characters; overview 2–3 sentences from the product's own notes, family and occasion only; "How to wear" 1–2 sentences; never the original brand's name or marketing lines, no percentages, no longevity claims, no concentration.
- Testing (owner rule): each task runs only its own spec once on `en`; one full `en` suite at the end; verify on live after deploy.

## Review Focus

- A product with exactly 1 photo: no arrows, no thumbnails, zoom still works (Task 2 test `one photo`).
- A placeholder product with no photo: page unchanged from today, no gallery controls (Task 2 test `no photo`).
- Arabic/RTL: "next" moves in reading order and the arrow icons mirror (Task 2 test `rtl keys` runs the key handler with `dir=rtl` forced).
- A product with How to Use but no description still shows Product Overview with the how-to paragraph (Task 1 test `overview from how-to only`).
- Re-running the importer after staff edited a product's description must not overwrite it (Task 4 importer check `kept`).

---

### Task 1: Layout, lede and Product Overview

**Files:**
- Modify: `wp-content/themes/kdar/templates/single-product.html`
- Modify: `wp-content/themes/kdar/inc/product.php` (`kdar_product_sections()`, new lede filter)
- Modify: `wp-content/themes/kdar/assets/css/product.css`
- Test: `tests/e2e/product-page.spec.ts` (new); update `tests/e2e/copy.spec.ts:174-212`, `tests/e2e/buy.spec.ts:70-90`

**Interfaces:**
- Produces: grid children of `.kdar-product__grid` in this order: `.kdar-product__gallery` (wraps `.kdar-product__media`), `.kdar-product__info`, `.kdar-product__accordion`; grid areas `gallery`, `info`, `details`.
- Produces: `kdar_product_lede( WC_Product $product ): string` returns `<p class="kdar-product__family">…</p><p class="kdar-product__tagline">…</p>` (each only when it has text).
- Produces: `kdar_product_copy( WC_Product $product ): array{tagline:string, overview:string, how:string}` (plain text; Arabic metas `_kdar_tagline_ar`, `_kdar_overview_ar`, `_kdar_how_ar` when `kdar_is_ar()` and non-empty, else excerpt / post content / "How to Use" attribute).

- [ ] **Step 1: Write the failing tests** in `tests/e2e/product-page.spec.ts` (setup: log in as admin, PUT `KD-SAMPLE-PERFUME` via `/wp-json/wc/v3/products` with `short_description: 'A calm woody signature.'`, `description: '<p>Soft cedar and warm musk.</p>'`, attribute `How to Use: ['Two sprays on the neck.']`, `Top Notes: ['Bergamot']`; restore in `afterAll`, as `copy.spec.ts` does):
  - `desktop order`: at 1440, `.kdar-product__gallery` box is left of `.kdar-product__info` and `.kdar-product__accordion` top is below the gallery bottom and left of info; info contains in order h1, `.kdar-product__family` ("Woody"), `.kdar-product__tagline` ("A calm woody signature."), price, quantity, Add to Bag; Add to Bag width equals the quantity row's container width.
  - `phone order`: at 390, vertical order gallery < info < accordion; no horizontal scroll.
  - `overview`: summaries equal `['Product Overview', 'Fragrance Notes', 'Size']`; first open; its body contains "Soft cedar and warm musk." then a paragraph "How to wear: Two sprays on the neck."; no summary "How to Use".
  - `overview from how-to only`: with description emptied, summaries start with "Product Overview" and its body is "How to wear: Two sprays on the neck.".
- [ ] **Step 2: Run** `node dev/run-e2e.mjs en tests/e2e/product-page.spec.ts` — expect FAIL (no `.kdar-product__gallery`, summary "Description").
- [ ] **Step 3: Template.** Wrap the media group in a group `kdar-product__gallery`; move `<!-- wp:pattern {"slug":"kdar/product-accordion"} /-->` out of `.kdar-product__info` to the end of `.kdar-product__grid`; after the post-title block add an empty group `{"className":"kdar-product__lede"}`.
- [ ] **Step 4: PHP.** Implement `kdar_product_copy()` and `kdar_product_lede()`; a `render_block_core/group` filter fills `.kdar-product__lede` (returns '' when empty). In `kdar_product_sections()`: title `kdar_t( 'Product Overview', 'نظرة عامة' )`; body = overview paragraphs + `<p class="kdar-product__how">` + `kdar_t( 'How to wear:', 'طريقة الاستخدام:' )` + how; present when either exists; drop the separate How to Use section. Family = `wc_get_product_terms( $id, 'pa_fragrance-family', ['fields'=>'names'] )` joined with ", ".
- [ ] **Step 5: CSS.** `.kdar-product__grid` desktop: `grid-template-areas: "gallery info" "details info"; grid-template-rows: auto 1fr;` (the info column spans both rows so it never pushes the sections down); at `max-width: 960px`: one column, areas `gallery` / `info` / `details`. Family 13px muted, tagline 15px ink, a 1px border rule under the price. Quantity row stacks above a full-width Add to Bag (`.wc-block-add-to-cart-with-options` group: `flex-direction: column; align-items: stretch`).
- [ ] **Step 6: Update existing tests.** `copy.spec.ts`: selector `.kdar-product .kdar-accordion`, expected heads `['Product Overview', 'Fragrance Notes', 'Size', 'Concentration']` (ar `['نظرة عامة', 'النوتات العطرية', 'الحجم', 'التركيز']`), and assert the overview body ends with "How to wear: Spray on pulse points.". `buy.spec.ts` layout test: compare `.kdar-product__gallery` instead of `.kdar-product__media` boxes.
- [ ] **Step 7: Run** `node dev/run-e2e.mjs en tests/e2e/product-page.spec.ts tests/e2e/copy.spec.ts tests/e2e/buy.spec.ts` — expect PASS.
- [ ] **Step 8: Commit** `Product page: Creed-style columns, family and tagline, Product Overview`.

### Task 2: Photo gallery

**Files:**
- Modify: `dev/seed.php` (new `kdar_seed_test_photos()` called from `kdar_seed()`)
- Create: `wp-content/themes/kdar/assets/js/product-gallery.js`
- Modify: `wp-content/themes/kdar/functions.php` (enqueue on `is_product()`, deferred, with labels via `wp_localize_script` as `kdarGallery`)
- Modify: `wp-content/themes/kdar/assets/css/product.css`
- Test: `tests/e2e/product-page.spec.ts`; update `tests/e2e/scent-photos.spec.ts:55-90` only if a selector moved

**Interfaces:**
- Consumes: `.kdar-product__gallery > .kdar-product__media` (Task 1); photos are `.kdar-product__media > .wc-block-components-product-image img` then `.kdar-product__more img` (`kdar_product_photos()`).
- Produces: buttons `.kdar-gallery__prev`, `.kdar-gallery__next`, `.kdar-gallery__zoom`; `.kdar-gallery__thumbs` holding `button.kdar-gallery__thumb` (`aria-current="true"` on the shown one); `dialog.kdar-gallery__dialog`.
- `kdarGallery` labels: `prev` "Previous photo"/"الصورة السابقة", `next` "Next photo"/"الصورة التالية", `zoom` "Enlarge photo"/"تكبير الصورة", `close` "Close"/"إغلاق", `photoOf` "Photo %1$s of %2$s"/"صورة %1$s من %2$s".

- [ ] **Step 1: Seed.** `kdar_seed_test_photos()`: idempotent; imports `wp-content/themes/kdar/assets/images/tile-paper.webp`, `tile-gold.webp`, `tile-glass.webp` as media-library attachments titled `kdar-seed-photo-1..3` (found again by title; not attached to any product, so `shop.spec.ts:101` and `buy.spec.ts:76`, which expect placeholder art, are untouched).
- [ ] **Step 2: Write the failing tests** (`product-page.spec.ts`; a `describe.serial` block that logs in, gets the REST nonce like `copy.spec.ts:173-178`, looks the attachments up via `GET /wp-json/wp/v2/media?search=kdar-seed-photo`, PUTs `images: [{id:1st},{id:2nd}]` on `KD-SAMPLE-SOLDOUT` and `images: [{id:3rd}]` on `KD-SAMPLE-LIPSTICK`, and PUTs `images: []` back on both in `afterAll`; `playwright.config` runs `workers: 1`, so no other spec sees them):
  - `two photos` (`/product/sample-sold-out/`, 1440): one photo visible in the frame; Next shows photo 2 and becomes disabled; thumbnail 2 has `aria-current="true"`; clicking thumbnail 1 returns; the region has role region and a name; ArrowRight while focus is in the region moves next.
  - `zoom`: Enlarge opens `dialog[open]` showing the current photo; Escape closes it; focus is back on the zoom button.
  - `one photo` (`/product/sample-body-mist/`): no `.kdar-gallery__prev/next/thumbs`; zoom present.
  - `no photo` (`/product/sample-perfume-simple/`): no gallery controls; `.kdar-slot__art` present.
  - `rtl keys`: on the two-photo page set `document.documentElement.dir = 'rtl'` before the script runs (`page.addInitScript`), ArrowLeft moves to photo 2.
  - `no shift`: CLS from a `PerformanceObserver('layout-shift')` stays under 0.01 over load + 1 s at 1440 and 390; main photo keeps `loading="eager"` and `fetchpriority="high"`.
- [ ] **Step 3: Run** the spec — expect FAIL (no controls).
- [ ] **Step 4: CSS.** On all widths, `.kdar-product__media:has(.kdar-product__more)` is the one-photo track (grid-auto-flow column, `grid-auto-columns: 100%`, `overflow-x: auto`, scroll-snap, hidden scrollbar) — replacing today's desktop stack and the phone-only swipe row; `.kdar-product__gallery:has(.kdar-product__more)` reserves `padding-block-end` for the thumbnail row (72px thumbs + 12px gap) so adding thumbnails shifts nothing; arrows absolutely positioned at the frame's vertical middle, 44px targets; zoom button top inline-end corner; dialog full-viewport with the photo contained.
- [ ] **Step 5: Script** `product-gallery.js`: an IIFE that, for `.kdar-product__gallery` with ≥1 photo, adds the zoom button; with ≥2 photos also arrows and thumbnails (thumbnail `img` cloned from each photo with `sizes="72px"`, `loading="lazy"`, `alt=""`; button named by `photoOf`); the current photo is derived from the track's `scrollLeft` on `scroll` (rAF-throttled, `Math.abs` for RTL); moving uses `scrollTo({ left, behavior })` with `behavior: 'auto'` under reduced motion; ArrowLeft/ArrowRight on the region move by one, swapped when `dir=rtl`. Zoom: `dialog.showModal()` with a clone of the current photo (`sizes="100vw"`), a close button, `close` event returns focus.
- [ ] **Step 6: Enqueue** in `functions.php` next to the carousel enqueue: only `is_product()`.
- [ ] **Step 7: Run** `node dev/run-e2e.mjs en tests/e2e/product-page.spec.ts` — expect PASS.
- [ ] **Step 8: Commit** `Product page: one-photo gallery with arrows, thumbnails and zoom`.

### Task 3: You May Also Like as a sliding row

**Files:**
- Modify: `wp-content/themes/kdar/patterns/product-related.php`
- Modify: `wp-content/themes/kdar/functions.php` (carousel enqueue condition adds `is_product()`)
- Modify: `wp-content/themes/kdar/inc/shop.php` (`kdar_card_sizes()`: queryId 4 uses the carousel sizes)
- Modify: `wp-content/themes/kdar/assets/css/home.css` or `shop.css` (related carousel widths: 4 across over 960px)
- Test: `tests/e2e/product-page.spec.ts`

**Interfaces:**
- Consumes: `assets/js/carousel.js` finds `.kdar-carousel .wc-block-product-template` and the sibling `.kdar-carousel-foot` from `kdar/carousel-controls`.

- [ ] **Step 1: Failing test** `related row`: on `/product/sample-perfume-simple/` at 390, `.kdar-related.kdar-carousel` exists, `.kdar-carousel-foot` is visible with a Next button, and the list scrolls sideways (`scrollWidth > clientWidth`); at 1440 the first four cards share one row.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement**: perPage 8, add class `kdar-carousel` to the collection, wrap collection + `<!-- wp:pattern {"slug":"kdar/carousel-controls"} /-->` in a group `kdar-related-wrap` (carousel.js looks for the foot in the collection's parent); CSS grid-auto-columns `calc((100% - 3 * 24px) / 4)` over 960px, the home carousel's values below.
- [ ] **Step 4: Run** — expect PASS. **Step 5: Commit** `Product page: You May Also Like slides`.

### Task 4: Placeholder copy importer

**Files:**
- Create: `dev/import-kscent-descriptions.php`
- Create: `dev/data/kscent-descriptions.json` (Task 5 fills it; this task ships the three approved samples)
- Modify: `README.md` (one paragraph: how to run it, `--replace`)

**Interfaces:**
- Data: `{ "source": "agent placeholder 2026-12-13", "products": { "<SKU>": { "tagline_en": string, "overview_en": string[], "how_en": string, "tagline_ar": string, "overview_ar": string[], "how_ar": string } } }`.
- Writes per product: excerpt = `tagline_en`; post content = `overview_en` as `<p>` paragraphs; custom attribute "How to Use" = `[how_en]` (visible, not for variations; replaces an existing one of that name); metas `_kdar_tagline_ar`, `_kdar_overview_ar` (paragraphs joined by a blank line), `_kdar_how_ar`, `_kdar_copy_source` = file `source`.
- Run: `wp eval-file dev/import-kscent-descriptions.php [file] [--replace]`.

- [ ] **Step 1: Write** the three approved samples (PRD SKUs of Great Way, Delina Exclusif, Ombre Leather, from `dev/data/kscent-products.json`) into the JSON exactly as the owner approved them (look the SKUs up by `name`):

```json
"Great Way": {
  "tagline_en": "Warm spice and soft oud, made for everyday warmth.",
  "overview_en": ["It opens with heat: cardamom, ginger and saffron lifted by a bright crack of Sichuan pepper. At the heart, creamy magnolia meets the honeyed richness of date, softening the spice into something smooth and inviting. As it settles, sandalwood, ambroxan and oud leave a warm, lingering trail."],
  "how_en": "Two or three sprays on the neck and wrists. Easy enough for a casual day out, rich enough to carry into the evening.",
  "tagline_ar": "دفا التوابل مع نعومة العود، لكل يوم.",
  "overview_ar": ["يبدأ بحرارة الهيل والزنجبيل والزعفران، مع لمسة منعشة من فلفل سيشوان. في القلب، زهرة الماغنوليا الكريمية مع حلاوة التمر تهدّي التوابل وتخليها أنعم. ومع الوقت، خشب الصندل والأمبروكسان والعود بيسيبوا أثر دافي يفضل معاك."],
  "how_ar": "رشتين أو تلاتة على الرقبة والمعصمين. مناسب لخروجة عادية، وكمان يكمل معاك لآخر اليوم."
},
"Delina Exclusif": {
  "tagline_en": "Juicy fruit and Damask rose, wrapped in vanilla.",
  "overview_en": ["Sparkling bergamot opens onto ripe pear and lychee, fresh and a little playful. Then Damask rose takes centre stage, full and romantic. Vanilla and tonka bean warm the base, giving the rose a soft, sweet glow that lasts into the night."],
  "how_en": "Spray on pulse points before you head out. Made for a night out, when you want to be remembered.",
  "tagline_ar": "فواكه منعشة مع الورد الدمشقي، ولمسة فانيليا.",
  "overview_ar": ["يفتح بالبرجموت مع الكمثرى والليتشي، منعش وفيه دلع. بعدها الورد الدمشقي بياخد مكانه، غني ورومانسي. وفي القاعدة، الفانيليا وحبوب التونكا بيدّوا الورد دفا وحلاوة يفضلوا معاك طول السهرة."],
  "how_ar": "رشّه على نقاط النبض قبل ما تخرج. معمول لخروجة بالليل لما تحب تفضل في البال."
},
"Ombre Leather": {
  "tagline_en": "Supple leather with a soft floral edge.",
  "overview_en": ["A floral leather scent: the smooth, worn-in warmth of leather softened by a delicate floral thread. Bold without being heavy, it feels close and personal, with a quiet confidence that lasts."],
  "how_en": "A couple of sprays on the neck. A scent for Valentine's Day and the moments that matter.",
  "tagline_ar": "جلد ناعم بلمسة زهور رقيقة.",
  "overview_ar": ["عطر جلدي زهري: دفا الجلد الناعم مع خيط رقيق من الزهور. جريء من غير ما يكون تقيل، قريب منك وشخصي، وفيه ثقة هادية بتدوم."],
  "how_ar": "رشتين على الرقبة. عطر لعيد الحب واللحظات المهمة."
}
```
- [ ] **Step 2: Implement** the importer: skip a product whose `_kdar_copy_source` is set and does not start with `agent placeholder` unless `--replace`; a product with no `_kdar_copy_source` but a non-empty description is also kept (staff text) unless `--replace`; log `updated / kept / missing SKU` counts.
- [ ] **Step 3: Check locally** on the scent site (`npm run dev:scent`, it has the 150 products): run it via Playground's WP-CLI, open the Great Way product page and see tagline, Product Overview with "How to wear:", run again → expect `updated 3` (they are still placeholders); edit one product's description in wp-admin with `_kdar_copy_source` removed, run → that one `kept`; `--replace` → `updated 3`.
- [ ] **Step 4: Commit** `Placeholder product copy: importer and the three approved samples`.

### Task 5: Write the 147 remaining descriptions

**Files:**
- Modify: `dev/data/kscent-descriptions.json`

- [ ] **Step 1:** Write the entries in batches of about 25 SKUs (in `kscent-products.json` order), following Global Constraints' copy rules and the tone of the three samples; Arabic note names in common Arabic perfumery use (برجموت، هيل، عود…); the 41 products without notes written from family and occasion only.
- [ ] **Step 2: Check** with a short Python script: 150 SKUs, all six fields non-empty, every tagline under 70 characters, no entry contains its `reference.brand` or `reference.name`, no "%" and no concentration word list (`Eau de`, `Extrait`, `Parfum` as concentration).
- [ ] **Step 3: Commit** `Placeholder product copy for all 150 K. Scent products`.

### Task 6: Finish

- [ ] **Step 1:** Update the spec's photo-area note: without JavaScript the photos are a one-photo swipe row at every width (a stacked desktop column collapsing when the script starts would shift the layout).
- [ ] **Step 2:** Bump `Version` in `style.css` to 0.3.0.
- [ ] **Step 3:** One full English suite `node dev/run-e2e.mjs en`; any failure that is not a Playground timeout is fixed; timeouts are rerun once per spec file.
- [ ] **Step 4:** Ask the owner before: merging into `main`, pushing, deploying (`dev/deploy-theme.sh`, then `hosting_cache_clear`), and running the importer on kehdar.com.
- [ ] **Step 5:** After deploy: live check of two products (one with notes, one without) at 390 and 1440: gallery, zoom, sections, tagline, related row; screenshots.
