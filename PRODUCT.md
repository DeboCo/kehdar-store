# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Shoppers in Egypt, in two groups, with new visitors first:

1. **New visitors** who find K.DAR online and have never been to the store. Pages introduce the brand and help them choose without assuming they know it.
2. **Store customers** who have been to the K.DAR store or used its kiosk, and come online to browse, reorder or pick up where they left off. They should get to what they want quickly.

Staff run the shop from WordPress: products, orders, banners, promotions and page text, with no developer needed.

## Product Purpose

kehdar.com is K.DAR's online store for perfumes and cosmetics. It replaced an earlier course demo, keeping only that demo's layout and button layout. Success means a shopper finds a product that suits them and orders it, and one customer account works both on the website and at the in-store kiosk.

## Positioning

K.DAR helps each shopper find what suits them, in two ways depending on what they are shopping for:

- **Perfumes: finding your scent.** Find Your Scent asks a few questions and returns real store perfumes, ranked with the owner's own scent data and rules (axes, occasions, notes, weather and season), each with a reason. Product pages suggest similar scents from the same profiles. Staff and the kiosk guide customers the same way in store.
- **Beauty products: personal beauty.** Shampoo, shower gel, body lotion, lip oil and serum chosen or tailored to the person, with guidance from K.DAR's specialists (Personalized Beauty, still "coming soon").

## Operating Context

- Egypt only, prices in EGP. Cash on delivery at launch; Paymob card payments, WhatsApp codes and a delivery company come later.
- English first, Arabic right to left as a separate site.
- The in-store kiosk (K. Scent, Electron on Windows) will use the same customer accounts through the website's API (kdar-core). Sign-in is email or phone plus password.
- Pre-launch: the site is live but not indexed, and online orders are closed. The WooCommerce store notice is the switch: while it is on, shoppers can browse and fill the bag, and checkout shows "opening soon".

## Capabilities and Constraints

- WordPress + WooCommerce on a Hostinger plan (PHP, MySQL, 120 s per request, no background workers or WebSockets). Block theme `kdar`; staff edit content in the Site Editor. Brand-critical parts (logo, pattern, buttons, colours, type) are locked in the theme.
- Keep it light: no page builders and no plugin-heavy setup.
- Guest checkout allowed. Staff ship by hand for now.
- Find Your Scent runs inside WordPress (PHP + JS), with the owner's scent profiles in its own table. Logged-in customers can rate results 1 to 5; ratings are shown in admin only.
- **Undecided (owner):** the brand name shown to shoppers (K.DAR, KEHDAR, K.SCENT, K.INTELLIGENCE); product sizes, descriptions and naming; filter categories; whether Personalized Beauty stays in the menu; whether Body Lotions is hidden while empty; the shipping label ("Flat rate"); the help line wording; the reasons Find Your Scent gives.

## Brand Commitments

- Logo and pattern are the client's new brand files. They are never redrawn, recoloured, faded or given effects.
- Lockup line: "House of Senses". Footer tagline: "Fragrance. Beauty. Individuality."

## Evidence on Hand

- **Real product photos:** in the owner's Google Drive (one folder per perfume, named after the original perfume: "Full notes", "Simple" and "Bottle and box"). They are imported by `dev/import-product-images.php` from `dev/data/product-images.json`, which covers 133 perfumes. Perfumes without a folder keep the branded placeholder. 11 folders have no product yet: Musk Al Haram, Musk Al Khitam, Musk Mutasallik, Sheikh Al Oud White, Dehen Oud Sioufi, Wild Madagascar Vanilla, Sea Salt Caramel, Secret Charm, Starlight, Into the Night and Homme Perfume Extract.
- The bottle reads **K.SCENT** ("Embrace your Senses") and the box carries the K.DAR logo and "100 ml / 3.4 fl.oz".
- **Banner and campaign imagery** may be AI-made (Higgsfield), but never as an AI-invented product or one that misrepresents a product.
- **Not available, so never invent:** customer reviews or testimonials; store, team or campaign photography; final shipping, returns, contact and FAQ text (the help pages still hold placeholder text); placeholder prices or policies presented as real.

## Product Principles

1. Help people choose. Every perfume page should lead towards a scent that suits the shopper, and every beauty page towards a product suited to them.
2. Only real products and real facts. Results, suggestions and claims come from the store's own catalogue and the owner's data.
3. Two languages, equal care. Every shopper-facing word has English and Arabic, and right-to-left layout is checked like left-to-right.
4. Staff can run it without a developer, but cannot break the brand.
5. Light and quick on a phone in Egypt.

## Accessibility & Inclusion

The theme is held to WCAG 2.x AA in practice: automated axe checks with no serious or critical violations, controls at least 44 × 44 px on phones, visible focus, keyboard support (drawer focus return, radio-style chips), and support for reduced motion. All of this is covered by the Playwright suite.
