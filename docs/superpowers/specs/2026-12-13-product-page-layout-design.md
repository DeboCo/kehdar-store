# Product page: Creed-style layout and placeholder descriptions

Date: 2026-12-13. Status: draft for owner approval.

## Intent

When a shopper opens a fragrance, its page should follow the layout of Creed's product page
(https://www.creedfragrance.com/p/creed-iris-debonair/17731653/, captured 2026-12-13 at 1440 and 390 px). Only the
layout is taken. K.DAR keeps its own look (logo, colours, fonts, wording, photos); nothing of Creed's brand, text or
images is used. Each product also gets a description now, written by us as a placeholder; the owner will send real
notes and descriptions for all products later, and those replace ours without a code change.

## Decided with the owner

- Copy Creed's layout; leave out the Klarna instalments box.
- "Ingredients" (the legal INCI list on Creed's page) is not invented: the page shows **Fragrance Notes** instead.
  An Ingredients section appears only if real lists arrive (the theme already supports it, see below).
- We write a description for every product for now, in **English and Arabic** (Arabic in the site's existing tone:
  clear, warm, lightly Egyptian). Tone approved from three samples (Great Way, Delina Exclusif, Ombre Leather).
- Photo area: approach **A**, extend the theme's own photo code (not WooCommerce's Product Gallery block).

## Goals

1. Desktop (over 960 px): two columns.
   - Left: the photo area (one photo at a time, ‹ › arrows, thumbnails under it, a zoom button), and under it the
     detail sections.
   - Right: category link (as now), product name (h1), fragrance family as a subtitle, the one-line tagline, price,
     a thin rule, stock line (as now), quantity, then a full-width Add to Bag under it.
2. Phone and tablet (960 px and under): one column in this order: photo area, thumbnails, name, family, tagline,
   price, quantity, Add to Bag, detail sections.
3. Detail sections, in this order, each a native disclosure (as today), the first one open:
   **Product Overview** (the description, then "How to wear"), **Fragrance Notes** (Top / Heart / Base),
   **Concentration**, then Size / Ingredients / Precautions only when a product has that data (unchanged rule:
   never show empty sections).
4. "You May Also Like" becomes a sliding row with ‹ › and dots (the home page carousel: assets/js/carousel.js and
   the kdar/carousel-controls pattern), up to 8 related products, instead of a fixed row of 4.
5. 150 placeholder descriptions (tagline, overview, how to wear) in English and Arabic, imported by a re-runnable
   script, replaceable by the owner's text later.

## Non-goals

- Klarna or any instalment display; size buttons and Standard/Engraved tabs (every K. Scent product has one size;
  products that do have sizes keep WooCommerce's own selector as today).
- Creed's editorial story blocks (history, name, bottle) and lifestyle images: K.DAR has no such material, and for
  "Inspired by" products those stories would repeat on every page or borrow the original brand's.
- An invented ingredients list.
- Cleaning the concentration values (see Known data issues).

## Anti-goals (failure even if it works)

- The page loads slower: the first photo must stay the eager, high-priority image (shipped 2026-12-13, f37c8fa), and
  thumbnails or hidden photos must not compete with it.
- Layout shift when the gallery script starts.
- Losing keyboard or screen reader access, or breaking right-to-left: in Arabic the arrows mirror and "next" moves
  in reading order.
- Description text that copies or paraphrases the original brand's marketing, or claims to be the original.

## Constraints and what exists today

- Template `templates/single-product.html`: breadcrumbs, then `.kdar-product__grid` with `.kdar-product__media`
  (WooCommerce product-image block) and `.kdar-product__info` (kind, title, price, stock, add-to-cart-with-options,
  `kdar/product-accordion`), then `kdar/product-related`, then `kdar/help-line`.
- Photos: `kdar_product_photos()` in `inc/shop.php` appends each gallery photo after the main one on the product
  page (`.kdar-product__more`), lazy; on phones the column is a swipe row with a named, focusable region (role
  region, label "Product photos"). Every K. Scent product has 2 photos ("Full notes" main, "Bottle and box"); a few
  may have 1; placeholder products have none (`.kdar-slot`).
- Main photo hints (`kdar_photo_hints()`): eager, fetchpriority high, sizes `(max-width: 960px) 100vw, 640px`.
- Sections: `kdar_product_sections()` in `inc/product.php`. Description = the product's post content. Every other
  section reads a product attribute of that name (custom attribute, English or Arabic name; "|" separates values):
  Top Notes, Heart Notes, Base Notes, Size, Concentration, Ingredients, How to Use, Precautions.
- Product data: `dev/data/kscent-products.json` (150 products: name, name_ar, concentration, top/heart/base,
  family/family_ar, occasion/occasion_ar). Imported by `dev/import-kscent-products.php` (WP-CLI eval-file; leaves
  existing SKUs alone). Arabic name lives in meta `_kdar_name_ar`.
- Arabic copy: `kdar_t( en, ar )` / `kdar_is_ar()` pick by site language.
- Testing rule (owner): one focused English run per task, verify on live after deploy, one full English suite at
  the end.

## Approaches considered

- **A. Extend the theme's photo code (chosen).** Keep the server markup from `kdar_product_photos()` (main photo
  plus gallery photos in `.kdar-product__media`); a small script turns it into one-photo-at-a-time with arrows,
  thumbnails and a zoom view. Keeps the white photo tiles, the loading hints and the existing tests. About 100
  lines of our own script.
- **B. WooCommerce's Product Gallery block.** Large image, thumbnails, arrows and full-screen zoom built in, but it
  replaces the theme's photo code and tests, needs its look overridden, and adds another dependency on WooCommerce
  markup (README "Depends on WooCommerce markup"). Not chosen.

## Design

### Photo area

- Markup stays server-rendered: all photos in `.kdar-product__media` as today (main photo first). Without
  JavaScript the photos are a one-photo swipe row at every width (changed during the build, 2026-12-13: a stacked
  desktop column that collapses into one frame when the script starts would shift the page).
- The script (new `assets/js/product-gallery.js`, product pages only, deferred) when there are 2+ photos:
  - shows one photo at a time in the main frame (a horizontal scroll-snap track, so phones keep swiping natively;
    desktop uses the arrows);
  - adds ‹ › buttons ("Previous photo" / "Next photo", Arabic labels), disabled at the ends;
  - adds a thumbnail row of buttons under the frame (each named "Photo N of M", the current one
    `aria-current="true"`), using the same attachment's small size;
  - adds a zoom button (top corner, "Enlarge photo") that opens a native `<dialog>` with the current photo at full
    size; Escape and a close button close it; focus returns to the zoom button;
  - the region keeps role region + "Product photos"; Left/Right arrow keys move between photos when focus is in it
    (mirrored in RTL).
- With 1 photo: no arrows, no thumbnails; zoom button still shown. With none (placeholder slot): unchanged.
- Loading: the main photo keeps eager + high priority; other photos stay lazy; thumbnails use the WooCommerce
  thumbnail size, lazy, with width/height set so nothing shifts. The frame reserves its 1:1 box before the script
  runs (CSS), so enabling the script causes no shift.

### Details column

- Order: category link, h1, family subtitle, tagline, price, rule, stock line, quantity, Add to Bag.
- Family subtitle: the product's Fragrance Family term (`pa_fragrance-family`; Arabic label from the term filter
  already used on the Arabic site), plain text, not a link. Absent when the product has none.
- Tagline: the product's short description (post excerpt) in English; in Arabic, meta `_kdar_tagline_ar`. Absent
  when empty.
- Quantity above a full-width Add to Bag (today they sit side by side): CSS only, WooCommerce's block unchanged.
  Products with sizes keep WooCommerce's size selector above the quantity.

### Detail sections

- Move the accordion out of the right column into the left column under the photo area on desktop; on phones it
  follows Add to Bag. One accordion in the markup (no duplicate), placed by the template: the template becomes
  media + sections in one left group and info in the right group; on phones CSS `order`/grid areas put the info
  between the photo area and the sections.
- "Description" is renamed **Product Overview** and opens by default. Its body: the overview paragraphs, then a
  paragraph starting "How to wear:" from the How to Use attribute. The separate "How to Use" section is then not
  shown (it would repeat).
- Arabic: overview from meta `_kdar_overview_ar` and how-to from `_kdar_how_ar` when the site is Arabic; when those
  metas are empty, the Arabic site falls back to its own post content and attribute as today.

### You May Also Like

- `kdar/product-related` keeps its query (related by categories and tags), perPage 8, class `kdar-carousel`
  added, followed by the `kdar/carousel-controls` pattern; carousel.js enqueued on product pages. Card widths and
  `kdar_card_sizes()` follow the home carousel (78% of the width on phones, 2 across on tablets, 4 across on
  desktop).

### Descriptions

- Data file `dev/data/kscent-descriptions.json`:
  `{ "source": "agent placeholder 2026-12-13", "products": { "<SKU>": { "tagline_en", "overview_en": [paragraphs],
  "how_en", "tagline_ar", "overview_ar": [paragraphs], "how_ar" } } }`.
- Writing rules (from the approved samples): tagline one line, under 70 characters; overview 2 to 3 sentences
  built only from the product's own notes, family and occasion; "How to wear" one or two sentences (sprays, where,
  the occasion). No percentages, longevity claims, the original brand's name or its marketing lines. Products with
  no notes (41) are written from family and occasion only. Concentration is not mentioned (the values are unreliable).
- Importer `dev/import-kscent-descriptions.php` (WP-CLI eval-file, like the products importer): for each SKU sets
  the short description (tagline), the post content (overview paragraphs), the custom attribute "How to Use", and
  the Arabic metas. It marks each product with meta `_kdar_copy_source` = the file's source. Re-running changes only
  products still marked with a placeholder source (staff edits are kept); `--replace` overwrites everything (for
  the owner's text). Prints counts of updated / kept / missing SKUs.
- Running it on kehdar.com is a live data change: done only with the owner's go-ahead at deploy time.

## Testing (lean)

- One new spec `tests/e2e/product-page.spec.ts` on the English site: layout order on desktop and phone; arrows,
  thumbnails, keyboard and zoom dialog (open, Escape, focus return) on a product with 2 photos; one-photo and
  no-photo cases; Product Overview open by default with "How to wear"; related row has carousel controls; main photo
  still eager + high priority; no horizontal scroll at 390 / 768 / 1440.
- The seeded test site has no product photos: the spec seeds two images on one sample product (blueprint or seed
  step) so the gallery is tested.
- Update existing specs that assert the stacked photos or the old section names (scent-photos product page test,
  copy.spec product sections).
- Importer: run once against the local site; check a product, re-run (no change), `--replace`.
- After deploy: live HTTP and real-browser check on two products (one with notes, one without).

## Known data issues (outside this work)

- 41 products have no notes; their Fragrance Notes section stays hidden until the owner's notes arrive.
- Some concentration values carry the original perfume's name ("Great Way Eau de Parfum", "Kalemat 100 ml",
  "Parfum (source wording)"); the Concentration section shows them as they are.

## Left to the builder

- Exact spacing, arrow and thumbnail styling within the design system (DESIGN.md), and the zoom dialog's look.
- How the seed adds test photos.
- Writing the remaining 147 descriptions to the rules above.
