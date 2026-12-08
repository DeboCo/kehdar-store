---
name: K.DAR
description: A quiet fragrance house online. Warm paper, ink type, gold used sparingly.
colors:
  ink: "#231f20"
  ink-soft: "#3a3536"
  house-gold: "#8a7045"
  pale-gold: "#d0c6b5"
  body-text: "#4f4c4d"
  muted: "#656263"
  on-ink: "#ffffff"
  surface: "#ffffff"
  paper: "#faf9f8"
  mist: "#f6f4f1"
  canvas: "#f3f1ec"
  stage: "#eeebe5"
  line: "#e8e2da"
  border: "#dcd4c7"
typography:
  display:
    fontFamily: "Marcellus, IBM Plex Sans Arabic, Georgia, serif"
    fontSize: "clamp(2.125rem, 4vw, 3.5rem)"
    fontWeight: 400
    lineHeight: 1.08
  headline:
    fontFamily: "Marcellus, IBM Plex Sans Arabic, Georgia, serif"
    fontSize: "clamp(1.75rem, 2.8vw, 2.5rem)"
    fontWeight: 400
    lineHeight: 1.1
  title:
    fontFamily: "Montserrat, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.4
  body:
    fontFamily: "Montserrat, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  body-ar:
    fontFamily: "IBM Plex Sans Arabic, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Montserrat, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    letterSpacing: "0.04em"
rounded:
  none: "0"
  full: "50%"
spacing:
  gutter: "clamp(16px, 4.5vw, 64px)"
  section: "clamp(64px, 8vw, 112px)"
  wrap: "1440px"
  content: "720px"
  wide: "1200px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.ink-soft}"
    textColor: "{colors.on-ink}"
  button-light:
    backgroundColor: "transparent"
    textColor: "{colors.on-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 28px"
    height: "44px"
  button-light-solid:
    backgroundColor: "{colors.on-ink}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 28px"
    height: "44px"
  button-light-solid-hover:
    backgroundColor: "{colors.pale-gold}"
    textColor: "{colors.ink}"
  button-soldout:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.none}"
    height: "44px"
  chip-filter:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 2px 0 10px"
    height: "32px"
  note:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "12px 16px"
---

# Design System: K.DAR

## Overview

**Creative North Star: "The House of Senses"**

kehdar.com should feel like walking into a quiet fragrance house. The page is warm paper, the type is ink, and gold appears only where something is marked or chosen. Products sit on calm, pale stages, the way bottles sit on a shelf, and the brand pattern stays in the background like the texture of the walls. Nothing competes with the product or with the shopper's choice.

Density is calm, not sparse. Shopping pages (the grid, filters, bag and checkout) follow patterns shoppers already know, with precise spacing and square edges. Brand pages (home, The House of K.DAR, Find Your Scent) give the display serif room to breathe. English and Arabic get the same care, and the layout mirrors through logical properties, never through a separate design.

The logo and pattern are the client's brand files. They are never redrawn, recoloured, faded or given effects.

**Key Characteristics:**
- Square corners everywhere. Only true dots are round.
- Marcellus serif for headings, Montserrat for everything you read or press, IBM Plex Sans Arabic for Arabic.
- Ink and warm neutrals do the work. Gold is a marker, not a fill.
- Flat surfaces. Depth comes from tone (paper, mist, stage) and hairlines, with shadows only on things that float above the page.
- 44 px minimum for anything pressed on a phone.

## Colors

A warm, low-chroma palette: near-black ink on off-white paper, a ladder of stone neutrals, and one antique gold.

### Primary
- **Ink** (#231f20): headings, product names, primary buttons, the current page in pagination, the header search underline. The darkest value on the page and the colour of action.
- **Ink Soft** (#3a3536): checkbox borders and secondary dark strokes, where full ink would be too heavy.

### Secondary
- **House Gold** (#8a7045): the underline under the current menu item, focus outlines, the "coming soon" dot and small markers. It is never used as a background or as body text.
- **Pale Gold** (#d0c6b5): text selection, the hover fill of light buttons on dark bands, and the brand pattern drawn on dark banners.

### Neutral
- **Body Text** (#4f4c4d): running text and intros. Headings use Ink, not this.
- **Muted** (#656263): placeholders, sold-out labels and secondary details. It still meets AA on Paper.
- **Paper** (#faf9f8): the page background.
- **Surface** (#ffffff): notes and inputs that sit on Paper.
- **Mist** (#f6f4f1), **Canvas** (#f3f1ec), **Stage** (#eeebe5): the tonal ladder for bands and product stages, lightest to deepest. Product images and the placeholder sit on Stage.
- **Line** (#e8e2da): hairline dividers and popover borders.
- **Border** (#dcd4c7): control borders such as chips, sold-out buttons and hover underlines.
- **On Ink** (#ffffff): text and outlines on Ink or on dark banners.

### Named Rules
**The Gold Marker Rule.** House Gold marks: the current item, focus, a status dot. If gold fills an area larger than a line or a dot, it is wrong.

**The Ink Heading Rule.** Headings are Ink. Body Text grey on a heading makes the page look unfinished. (The palette slug for Body Text is `body`, not `text`, because WordPress forces a `text` slug onto headings.)

## Typography

**Display Font:** Marcellus (with IBM Plex Sans Arabic, then Georgia)
**Body Font:** Montserrat (with system-ui)
**Arabic Font:** IBM Plex Sans Arabic (used for all text on the Arabic site, headings included)

**Character:** Marcellus is a flared, inscriptional serif with one weight. It carries the "house" voice in headings without needing bold. Montserrat is geometric and clear at small sizes, so the interface stays legible and modern beneath it.

### Hierarchy
- **Display** (400, clamp(2.125rem, 4vw, 3.5rem), 1.08): page titles and hero titles; one per page.
- **Headline** (400, clamp(1.75rem, 2.8vw, 2.5rem), 1.1): section titles on home and brand pages, the empty and "opening soon" states.
- **Title** (500, 15px, 1.4): product names on cards. Underlined on hover.
- **Body** (400, 16 to 17px, 1.6): running text. Intros are capped at 40rem wide.
- **Label** (600, 13px, 0.04em): buttons, menu items (14px, weight 500) and small labels. Uppercase only for the "coming soon" status label.

### Named Rules
**The One Weight Rule.** Marcellus is used only at 400. Faux bold is switched off (`font-synthesis-weight: none`); emphasis comes from size, not weight.

**The No Tracking In Arabic Rule.** Every letter-spacing returns to 0 under `dir="rtl"`. Tracking breaks Arabic letter joins.

## Layout

- **Container:** content up to 1440px wide, with a fluid side gutter of clamp(16px, 4.5vw, 64px). Text-only content stays within 720px, and wide blocks within 1200px.
- **Section rhythm:** clamp(64px, 8vw, 112px) above and below each section. When two sections follow each other, the second drops its top padding, so the gap is never doubled.
- **Header:** three columns (search, logo, account and bag) above a centred menu row. On phones it becomes menu, logo mark and bag.
- **Product grid:** 24px between columns and 48px between rows. Above it, the filter bar: one row of equal 1px Ink boxes (Sort first, then the filters) on a Canvas band, each opening a white popover menu; the result count ("89 Results"), chips and Clear all sit under the band. On phones the same row scrolls sideways (its shape is set before scripts run, so the grid never jumps) and an open menu is placed inside the screen.
- **Breakpoints:** 960px (phone layout for header, footer and filters), with smaller adjustments at 600px and 520px.
- **Direction:** all spacing uses logical properties (inline and block), so the Arabic site mirrors by itself.

## Elevation & Depth

Flat by default. Depth comes from the tonal ladder (Paper → Mist → Canvas → Stage) and from 1px hairlines in Line or Border. Only two things float, and only they cast a shadow.

### Shadow Vocabulary
- **Popover** (`box-shadow: 0 24px 40px -28px rgba(35, 31, 32, 0.45)`): dropdowns such as the sort menu. A short, low shadow that lifts the panel just off the page.
- **Drawer** (`box-shadow: 0 0 48px rgba(35, 31, 32, 0.25)`): the mini-cart drawer and the phone menu drawer that slide over the page.

### Named Rules
**The Flat House Rule.** Cards, buttons, notes and banners have no shadow. If it does not float over the page, it does not cast one.

## Shapes

Square-cornered throughout (0 radius) on buttons, inputs, chips, notes, cards, the drawer and pagination boxes. The only circles are genuinely round marks: status dots and the carousel dots. Borders are 1px hairlines. Inputs in the header have no box at all, only a 1px Ink line underneath. The brand pattern is a repeating tile (126.7 × 136.4px) used as a mask, so it can take any palette colour without being redrawn.

## Components

### Buttons
Square, confident and quiet.
- **Shape:** square corners (0), at least 44px tall.
- **Primary:** an Ink fill with On Ink text, a Label in 13px weight 600 with 0.04em tracking, and 20px of side padding. Used for Add to Bag and main actions. On the product page, hover turns it Ink Soft.
- **Light (on dark bands and the hero):** a 1px On Ink outline that fills On Ink on hover. The **solid** variant starts filled and turns Pale Gold on hover. The hero has one solid button and one outline button.
- **Sold out:** transparent, with a Border outline and Muted text. It reads as a label, not an action.
- **Focus:** a 2px House Gold outline, offset 2px (On Ink on dark bands).

### Chips
- **Style:** filter chips have a 1px Border outline, no fill, Ink text at 12px and a 32px height. The remove (×) target is 44 × 44px even though the chip is smaller.
- **Size and shade chips** on product pages act like a radio group: the arrow keys move between them.

### Cards / Containers
- **Product card:** no box. The image sits on a Stage background with the title, price and button below. Square corners and no shadow.
- **Note** (the bag's closed-store note and similar): a Surface fill, a 1px Line border, 12px × 16px padding and Ink text at 14px.

### Inputs / Fields
- **Header search:** no box, only a 1px Ink underline. The placeholder is in Muted.
- **Form fields** (WooCommerce): square corners and Border strokes. Placeholders use Muted at full opacity.
- **Focus:** a 2px House Gold outline. A focus ring is never removed without a replacement.

### Navigation
- **Menu row:** Montserrat at 14px, weight 500, with 0.04em tracking, and a 2px underline. The underline is transparent at rest, Border on hover, and House Gold for the current page. Shop also counts as current on its collection, product and search pages.
- **Phone:** a drawer, 85% of the screen wide (at most 400px), that slides in from the inline start (left; right on Arabic) over the page dimmed with Ink at 40%, in 0.3s with a strong ease-out, and slides back out on close. Tapping the dimmed page, the close button or Escape closes it. It opens with focus on its close button and the search field first. With reduced motion it appears and goes at once, with no slide.
- **Help pages:** a side list with a 2px gold bar on the current page.

### Product Photos
The owner's product photos have pure white backgrounds and are shown exactly as supplied.
- **Main photo:** "Full notes", the black bottle among its notes. **Second photo:** "Bottle and box".
- **Tile:** wherever a real photo shows (cards, product page, bag), the picture area turns Surface white and the whole photo is shown, never cropped. Products without a photo keep the Stage placeholder with the brand pattern.
- **Card hover:** on mouse devices, Bottle and box crossfades in over 0.5s while zooming slowly to 104% over 1.2s, and back on leave. With reduced motion the swap is instant, with no zoom. Phones show the main photo only and never load the second.
- **Product page:** photos stacked in square tiles 12px apart. On phones they form a swipe row (86% wide, snapping, the next photo peeking in), which is a named, focusable region.

### Page Header
The plain text title used where a page has no photo banner: a Display heading in Ink on Paper, with an optional 17px Body Text intro below it.

### Status Label
"Coming soon" and similar: 13px uppercase Label in Muted, with a 6px House Gold dot before it. No box.

## Do's and Don'ts

### Do:
- **Do** keep every corner square (0 radius). Only true circles are round.
- **Do** set headings in Marcellus at 400 in Ink, and everything else in Montserrat (IBM Plex Sans Arabic on the Arabic site).
- **Do** use House Gold (#8a7045) only for markers: the current item, focus and status dots.
- **Do** make anything pressed on a phone at least 44 × 44px.
- **Do** use logical properties and reset letter-spacing to 0 in RTL.
- **Do** keep the brand pattern as a background mask and the logo files exactly as supplied.
- **Do** show product photos whole on a white tile; never crop them or tint their white.
- **Do** show staff-only scaffolding (placeholder signs, crop marks, draft notices) to logged-in staff only.

### Don't:
- **Don't** redraw, recolour, fade or add effects to the logo or pattern.
- **Don't** add shadows to cards, buttons or banners. Only popovers and the drawer float.
- **Don't** use Body Text grey (#4f4c4d) for headings.
- **Don't** bold or fake-bold Marcellus.
- **Don't** use AI imagery that invents or misrepresents a product.
- **Don't** add rounded "pill" buttons or gradient fills.
