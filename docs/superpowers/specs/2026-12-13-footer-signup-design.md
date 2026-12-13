# Footer: sign-up strip, social icons, two link columns, Cookies Policy: design

Date: 2026-12-13 · Status: draft for owner approval · Branch: feat/footer-signup (from main = live 74c0e4c)

## Intent and why

The owner wants the bottom of kehdar.com to work like the footer of a premium perfume house (reference: a screenshot of Creed's footer). That means a sign-up line and button, "Connect with us" with social icons, and headed link columns. It should stay in K.DAR's own logo, fonts and colours; only the arrangement is borrowed. The parts that don't fit K.DAR are left out: The Company, Klarna and International (K.DAR sells only in Egypt for now). The sign-up has no discount offer.

## What the owner decided (2026-12-13, this conversation)

- **Footer content:** sign-up strip + Connect with us + icons; columns **Help & Information** and **Terms & Conditions**. Leave out The Company, Klarna, International.
- **Sign-up line:** no discount part.
- **Sign up = create a K.DAR account** (option C), with a "send me news" box.
- **Sending the news:** through **Hostinger Reach** (already installed on the site).
- **Account page:** customers can change the choice later on their account page; leaving is through the unsubscribe link in every Reach email (option A).
- **Socials:** icons only for now; links come later.
- **Cookies Policy:** written by the agent. **Privacy Policy:** the owner supplies it later.
- **Build:** option A, extend the footer the theme already draws (in code, English and Arabic).

## Approaches considered

- **A. Extend the theme's footer in code (chosen).** Same method as today's footer; both languages; changes go out with a theme deploy.
- **B. Footer columns as menus editable in WordPress admin.** Staff could edit links, but each column needs separate English and Arabic menus, and the README warns that a second published menu can take over the header.
- **C. Reach's own subscription form block.** Ruled out: the owner chose sign-up through an account, and that form only collects an email.

## The design

### Sign-up strip (top of the footer, above the columns)

```
Sign up to receive the latest news from K.DAR and          [ SIGN UP ]        Connect with us   (IG) (FB) (X) (TT)
private early access to new launches.
──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
```

- Line (EN): "Sign up to receive the latest news from K.DAR and private early access to new launches." Arabic first pass alongside it, as every visible line on the site has.
- **Sign up** button → My account (`/my-account/`). For a visitor already signed in, the button goes to their account details, where the news box is.
- **Connect with us** + four icons: Instagram, Facebook, X, TikTok (the platforms in the reference picture). Each icon has an accessible name. While its link is empty it is a plain, non-clickable icon. The links live in one list in the theme, so adding them later is a one-line change.
- Thin lines above and below the strip, as in the reference. On phones the parts stack: line, button, then Connect with us + icons; touch targets ≥ 44 px (DW09).

### Link columns (below the strip; the logo and tagline stay on the left)

| Help & Information | Terms & Conditions |
| --- | --- |
| Contact Us → /contact-us/ | Privacy Policy → /privacy-policy/ (placeholder until the owner's text) |
| Help Centre → /faqs/ | Terms & Conditions → /terms-conditions/ (kept; agent's proposal) |
| Returns Policy → /returns-exchanges/ | User Content Terms → /user-content-terms/ |
| Delivery Information → /shipping-delivery/ | Cookies Policy → /cookies-policy/ |
| Online Benefits → /online-benefits/ | |
| Visit Us → /visit-us/ (kept; agent's proposal) | |

- The two column headings follow the reference. Link labels follow the reference; the help side list on help pages keeps its own labels (out of scope).
- **The pages already exist on live** (online-benefits, user-content-terms, cookies-policy and the rest), each currently a placeholder. Nothing is created on live. The local seed (`dev/seed.php`) gets the same pages, so the dev sites match live.
- "© 2026 K.DAR" stays at the bottom.

### Account creation and the news box

- Turn on **"Allow customers to create an account on the My account page"** (`woocommerce_enable_myaccount_registration = yes`, live and in the seed). It is off on live today, which also means Find Your Scent's "Rate this → create an account" path currently has no register form.
- Register form fields (DW23): **email, password** (switch `woocommerce_registration_generate_password` to `no` so the customer picks a password), **phone (optional)**, and an **unticked** box: "Send me news and early access to new launches from K.DAR."
- **Account details** page: the same box. Ticking it there joins the list. A line under it: "To stop the emails, use the unsubscribe link at the bottom of any K.DAR email." Unticking on the site records the choice but cannot remove anyone from Reach: the Reach plugin can add contacts and has no remove call.
- When the box is ticked (at sign-up or later), the account is marked **opted in** (user meta, with the date), and the contact (email, phone if given) goes to Reach via the plugin's public action `hostinger_reach_submit` (group "K.DAR newsletter").
- **Reach is not connected yet** (no API key on live). Until it is, or when a send fails, the account is marked **waiting**. When Reach connects (`hostinger_reach_site_connected`) and once a day, everyone waiting is sent. The owner connects Reach once: WordPress admin → Hostinger Reach → Connect.

### Cookies Policy (agent writes, EN + Arabic first pass)

Written from what the site really sets (checked 2026-12-13):
- **Needed for the shop:** bag and checkout session (WooCommerce `wp_woocommerce_session_*`, `woocommerce_cart_hash`, `woocommerce_items_in_cart`), sign-in (`wordpress_logged_in_*`, `wordpress_sec_*`), notice dismissed (`store_notice*`).
- **Where a visit came from:** WooCommerce order attribution (`sbjs_*`) records the source of a visit (for example Instagram, a search engine, direct) and saves it with an order; it stays with K.DAR and is not sold or shared.
- **Browser storage (not cookies):** Find Your Scent answers and page-to-page scrolling, cleared when the tab closes.
- **No advertising or analytics trackers.** How to delete or block cookies in the browser; a contact link; "last updated" date.
- Goes into the existing `cookies-policy` page (live: a small migration script like `dev/live-migrate-collections.php`; local: the seed). Marked as a draft for K.DAR to review, as the other help texts are.

## Goals

1. The footer shows the strip, icons and two headed columns on desktop and phone, in English and Arabic.
2. A visitor can press Sign up, create an account with email + password, and choose to get news.
3. Every opted-in account reaches Reach once Reach is connected, with none lost before that.
4. The Cookies Policy describes the cookies the site actually sets.

## Non-goals

- Social links (icons only until the owner sends links).
- Privacy Policy text (owner supplies it later).
- A newsletter box at checkout; a cookie consent banner; Reach's own forms or popups.
- Removing anyone from Reach from the site.
- Arabic site on live (still English only, DW27/DW59).

## Anti-goals

- Making leaving the list hard, or ticking the news box by default.
- Any discount wording.
- Copying Creed's name, logo or typeface.

## Left to the builder

- Icon artwork (simple line icons in the brand's ink colour, inline SVG), spacing and type sizes within DESIGN.md.
- Exact Arabic wording (first pass, flagged for review).
- Test coverage: one e2e spec for the footer (both columns, strip, icons not clickable while empty), register with the box ticked marks the account, account details box; run once in `en` (owner's lighter-testing rule).
- Deploy: theme via `dev/deploy-theme.sh` after merging to main; the two WooCommerce options and the Cookies Policy text via a one-off live script; caches and CDN purge as in the README. The live changes wait for the owner's go-ahead.
