---
id: "kehdar-website-real-build-design"
type: "design"
status: "approved 2026-11-27"
updated: "2026-11-27"
project: "kehdar"
area: "website"
aliases: ["real website design", "kehdar.com design", "WooCommerce design", "architecture"]
sources: ["DW34", "DW35", "DW36", "DW37", "DW16", "DW17", "DW18", "DW20", "DW21", "DW22", "DW23", "DW24", "DW25", "DW26", "DW27", "DW28", "DW29", "DW30", "DW31", "DW32", "DW33"]
---

# Real website and shared accounts — design

Written 2026-11-27 from a planning conversation with the owner (Mohannad). **Approved by the owner 2026-11-27 (DW38)**, with one scope change: **kiosk app work is later; this build only prepares the API for it.** The agent's calls marked below were confirmed as part of that approval. Each decision cites its row in the [[10 Projects/Kehdar Project/03 Website/Decision Log|Decision Log]]. Lines marked *(agent's call)* are proposals the owner has not chosen; the owner can overrule any of them.

## 1. What and why

K.DAR needs a **real online store** at **kehdar.com** for **perfumes and cosmetics**, replacing the course demo (DW17, DW32). The **in-store kiosk** must use the **same customer accounts**: a customer can sign up or sign in at the kiosk, and that account and its information work on the website, and the other way round (DW17, QW13).

The demo stays only as a reference for **layout and button layout**. The client changed its **logo and pattern**; the owner supplies the new files when building starts (DW16, DW17, DS07).

## 2. Goals, non-goals, anti-goals

**Goals**
1. A bilingual store (English first, Arabic right-to-left) with the demo's layout, the new brand, products, cart, checkout and orders (DW27).
2. One account per customer across website and kiosk; email + password, phone optional; sign in with email or phone (DW23, DW24).
3. K.DAR staff can run the shop (products, orders) and edit banners, promotions and page text without a developer (DW28, DW30).
4. Later additions plug in without restructuring: Paymob, WhatsApp codes, a delivery company, the kiosk's catalogue/quiz (DW25, DW26, DW29).

**Non-goals for the first build**
- Online card payments (Paymob comes later), WhatsApp codes, delivery-company integration (DW25, DW26, DW29).
- The kiosk's scent quiz and recommendations.
- Offline use of the kiosk (DW20).
- Any change to the Vercel demo (DW33).

**Anti-goals (failures even if it "works")**
- Two accounts for the same person, or one person able to take over another's account by typing their phone number.
- Database passwords or WordPress admin credentials inside the kiosk app.
- The brand drifting: logo redrawn, recoloured or effects applied to it (the old demo faded the logo on phones; see WE14). Brand rules come from the new brand files when they arrive.
- Placeholder prices, policies or AI images presented to shoppers as real. AI imagery that misrepresents a product.
- A slow, plugin-heavy site.

## 3. Constraints

| Constraint | Detail | Source |
| --- | --- | --- |
| Host | Hostinger plan named **"Unlimited"** (hPanel → Websites), expires 2027-11-23, setup not finished | Owner screenshot 2026-11-27 (QW11) |
| Plan limits | PHP, MySQL/MariaDB (unlimited databases, 75 connections per user), 120 s per request, no always-on background workers, no inbound WebSockets | Hostinger docs, web search 2026-11-27; not checked in hPanel |
| Platform | **WordPress + WooCommerce** on that plan, using its MySQL | DW22 |
| Kiosk link | Kiosk reaches the data **only through the website's API**; **online only**: when the internet is down it says sign-in is unavailable, ask staff, and retries | DW18, DW20 |
| Database details | Supplied by the owner when needed; Ahmed's data team not involved | DW21 |
| Market | Egypt only, prices in EGP (carried from the demo, DW01) | DW01; not re-asked |

## 4. Approaches considered

**Platform (DW22)**
- **A. WordPress + WooCommerce — chosen by the owner.** Ready shop admin, orders, stock, cash on delivery built in, Paymob plugin available. Costs: phone sign-in and the kiosk API need a custom plugin; the layout is rebuilt as a theme.
- B. Custom Node.js app with MySQL, reusing the kiosk's tested sign-in code — agent's earlier pick; rejected by the owner in favour of WooCommerce's ready shop.
- Custom PHP (Laravel) — dropped: rewrites the kiosk logic in a new language with no gain.

**Look and editing (DW30)**
- A. Hand-coded classic theme — exact match, but every banner change needs a developer.
- **B. Block theme for the WordPress Site Editor — chosen.** Built once from the demo; staff edit banners and text themselves; no extra licences.
- C. Page builder (Elementor) — rejected: heavier, paid for full WooCommerce features, easy to break brand rules.

## 5. Architecture

```
 Customers (phone / laptop)            In-store kiosk (Electron app, Windows)
            │ HTTPS                               │ HTTPS, online only
            ▼                                     ▼
 ┌─────────────── Hostinger "Unlimited" — kehdar.com ────────────────┐
 │ WordPress + WooCommerce                                           │
 │  • kdar block theme — demo layout, new logo + pattern, EN/AR RTL  │
 │  • kdar-core plugin — phone sign-in, kiosk REST API, staff PINs,  │
 │    lockouts, roles, audit log                                     │
 │  • translation plugin (to choose)                                 │
 │                       │                                           │
 │               MySQL (one database)                                │
 └───────────────────────────────────────────────────────────────────┘
 Later: Paymob · WhatsApp codes · delivery company · kiosk catalogue/quiz
```

### 5.1 Store (WooCommerce)
- Products: **perfumes and cosmetics** (QW14), as two top-level sections with their own filters *(agent's call)*: perfumes keep the demo's gender, ingredients, occasion, price; cosmetics get type, skin type, shade, price. Sizes and shades as WooCommerce variations where needed. The exact menu and filters wait for K.DAR's range.
- **Guest checkout allowed** (DW34), with an offer to create an account after ordering.
- Payments: **cash on delivery** at launch; **Paymob later** (DW26).
- Delivery: fees charged at checkout, **staff ship by hand**; a **delivery company connected later** (DW29). Fees by governorate plus a free-delivery threshold, placeholder amounts until K.DAR confirms *(agent's call)*.
- Order and account emails sent from a kehdar.com mailbox on Hostinger over SMTP *(agent's call)*.

### 5.2 Look (block theme)
- Keep from the demo **only the layout and button layout** (DW17): utility bar (language, store locator), header (search, logo, account, cart), menu row, promo line, page banners, filter bar with chips and sort, product grid cards, product page, cart drawer, newsletter band, footer with help pages, phone layout with the mark alone in the header.
- New **logo and pattern** from the owner at build time; the theme waits for them and uses neutral placeholders until then.
- Staff-editable: banners, promotions, page text, help pages (DW30). Brand-critical parts (logo, pattern, buttons, colours, type) are locked in the theme *(agent's call)*.
- **English first, Arabic right-to-left** (DW27). Translation plugin to be chosen with the owner (WPML, Polylang + its WooCommerce add-on, TranslatePress compared on WooCommerce support, RTL and yearly cost).
- Imagery made with **Higgsfield** for banners, campaign and mood images (DW31, DW37); never an AI-invented product. **Product images stay blank placeholders** until the owner says how to handle them (DW37).

### 5.3 Accounts
| Rule | Detail | Source |
| --- | --- | --- |
| One account, both channels | WooCommerce customer accounts are the single source; the kiosk reads and writes them through the API | DW17, DW18 |
| Fields | **Email + password required; phone optional**. Email unique (WordPress); phone unique, stored in Egyptian format `+201XXXXXXXXX` *(agent's call, the kiosk's existing format)* | DW23 |
| Sign-in | **Email or phone + password**, the same on website and kiosk | DW24 |
| Phone-only accounts | May come from an **optional imported customer list** (numbers only). Such an account is **incomplete**: on first use the customer adds an email and sets a password | DW24, QW16 |
| Proving ownership on first use | **WhatsApp code later** (DW25). Until then *(agent's call)*: claimable **only in the store with a staff PIN approval** (the kiosk's existing flow); the website tells the customer to finish setup in store, and blocks a new sign-up that uses that phone | DW25 |
| Lockout | After 5 wrong passwords the account locks until staff unlock it *(agent's call, the kiosk's existing rule)* | Kiosk DK53 |
| Password reset online | By email link (every complete account has an email) *(agent's call)* | — |

### 5.4 Staff
- **One set of staff accounts in WordPress** with roles (DW28) *(role names are the agent's call)*: **Store staff** (signs in at the kiosk, approves first-use with a PIN, finds customers), **Shop manager** (also products, orders, page content online), **Administrator**.
- Staff PINs stored hashed by kdar-core; the kiosk's staff rules (PIN format, single-use approvals expiring after 2 minutes, append-only audit log) carry over *(agent's call)*.

### 5.5 Kiosk changes (later phase, DW38)
This build **only prepares the kdar-core API** the kiosk will use. The kiosk app itself is changed in a later phase, as below.

- The kiosk keeps its touchscreen app and screens. Its **local API and SQLite database are retired for accounts**; sign-in, sign-up, first-use and staff actions call the **kdar-core REST API** on kehdar.com (DW18).
- The kiosk authenticates as a registered device with its own revocable key; it never holds database or admin credentials *(agent's call)*.
- Sign-in screen follows the website: email or phone + password (DW24); the phone keypad remains for phone entry *(agent's call)*.
- **Admin mode shrinks** (DW35): managing staff, PIN/password resets, customer lists and the activity log move to WordPress admin; the kiosk keeps staff sign-in, PIN approval of first use, find a customer, unlock.
- When kehdar.com cannot be reached: "Sign-in is unavailable right now, please ask staff", automatic retry (DW20).
- Customer kiosk sessions keep the 2-minute idle expiry *(agent's call, existing rule)*.

### 5.6 kdar-core plugin (agent's call)
A small custom plugin, versioned in git, holding what WordPress lacks: phone sign-in, phone uniqueness, incomplete-account handling, kiosk REST namespace (`kdar/v1`), device keys, staff PINs and approvals, lockouts, roles, audit log, and the customer-list import. The kiosk's current API (`/v1/customer/*`, `/v1/staff/*`) is the blueprint for the endpoints.

## 6. Ways of working (agent's call)
1. Build on the owner's PC in a local WordPress under **git**, outside OneDrive's live sync for the database.
2. Test on a **staging copy** on Hostinger, hidden from search.
3. Go live on kehdar.com only with the owner's go-ahead. Hostinger backups plus git history.
4. Order of work, following the owner's sequence: **layout and theme first**, then database details from the owner, then accounts plugin, then kiosk connection, then content.

## 7. Left to the builder
Choice of local WordPress tool; theme file structure and block patterns; exact REST endpoint shapes; caching and image-optimisation plugins (few, light); how placeholders are marked.

## 8. Open items
| Item | State |
| --- | --- |
| Questions from the builder check (below) | All answered 2026-11-27; the existing database still to be inspected when the owner provides it |
| Product images | Blank placeholders; owner decides later (DW37) |
| New logo, pattern and brand rules | Owner supplies at build time (DS07) |
| Translation plugin | To compare and choose with the owner |
| kehdar.com registrar and DNS | Unknown (DW32) |
| Real range, prices, policies, Arabic review | K.DAR (QW04, QW05, QW08) |
| Delivery fees and company; Paymob account | Later (DW26, DW29) |

### Builder-check questions for the owner (2026-11-27)
1. **"Database information"**: is it the Hostinger MySQL login, or an existing database or table design with data in it? WordPress creates its own tables, so an existing design changes the plan. **Answer 2026-11-27: B, an existing database or table design (possibly with data).** Contents, location and whether anything else still uses it: **the owner will provide the database for the agent to inspect** (2026-11-27). Until then the plan assumes a one-time import into WooCommerce; if another system keeps writing to it, a sync design is needed and this document must be revised.
2. **Guest checkout**: may customers order without an account? **Answer: yes (DW34)**; offer to save as an account after ordering.
3. **Kiosk admin screens**: **Answer: move management to WordPress admin (DW35)**; the kiosk keeps staff sign-in, PIN approval, find customer, unlock.
4. **Existing kiosk accounts**: **Answer: test data only (DW36)**; start fresh, no migration.
5. **Higgsfield scope**: **Answer: banners and mood imagery; product images blank for now (DW37).**
