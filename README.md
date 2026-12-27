# Himani Villa PG & Homestay

A single page showcase site for Himani Villa PG & Homestay, Rajeshwar Nagar Phase 2, Sahastradhara Road, Dehradun. Built with Vite, vanilla JavaScript, GSAP (ScrollTrigger, SplitText), Lenis smooth scrolling and self-hosted fonts. WhatsApp click-to-chat is the only conversion channel.

## Quick start

```bash
npm install
npm run dev      # local dev server on http://127.0.0.1:5173
npm run build    # production build into dist/
npm run preview  # preview the production build
```

Requires Node 20 or newer.

## Before launch (important)

1. **WhatsApp number.** Open `src/js/config.js` and replace `whatsappNumber` with the owner-confirmed number in international format (country code + number, digits only, for example `9198XXXXXXXX`). The value currently in the file (`918105045478`) was taken from a public Justdial listing and has **not** been confirmed by the owner. Every WhatsApp link, message preset and the floating button are generated from this one file.
2. **Facts and pricing.** All copy in `index.html` comes from the details supplied by the owner: address, PG double and triple sharing rates, deposits and refund periods, homestay daily rates, food notes and the eight facilities. Re-read it once more against the latest rates before going live.
3. **Photographs.** The photos in `public/images/` are open-licence Pexels placeholders, not real photos of the property. The page says so in the gallery and in several captions. Replace them with real photos of Himani Villa and then remove or adjust that wording (search `indicative` in `index.html`).
4. **Social preview.** `public/og-cover.jpg` is generated from `scripts/og-card.html` via `npm run og`. Regenerate it if the brand or photos change.

## Project structure

```
index.html                 All page content and inline SVG artwork
public/
  favicon.svg
  og-cover.jpg             Social share card (1200 x 630)
  images/                  Responsive WebP photos (800 / 1300 / 2000 wide) + credits.json
src/
  main.js                  Boot sequence and module wiring
  style.css                Imports the four stylesheets
  js/
    config.js              WhatsApp number and message presets (edit this)
    whatsapp.js            Fills every [data-whatsapp] link from config
    preloader.js           Line-art preloader, counter, curtain exit
    hero.js                Hero word reveal, art line drawing, scroll depth
    nav.js                 Sticky header, scroll progress, active link, scrollable mobile menu
    transition.js          Branded curtain entrance played by every in-page navigation link
    reveals.js             Fade-ups, SplitText line masks, parallax, counters, footer wordmark
    why.js                 Pinned visual swap for the "Why Himani Villa" list (desktop, tablet, phone)
    stay.js                PG Double / Triple tabs with keyboard support
    facilities.js          Pinned horizontal facilities track on all screens; native scroll for reduced motion
    gallery.js             Accessible lightbox with keyboard, swipe and focus return
    faq.js                 Single-open accordion
    cookies.js             Session cookie notice and footer cookie settings
    interactions.js        Scroll-velocity ticker and magnetic buttons
    images.js              Blur-up placeholders and image fade-in
    smooth.js              Lenis wired into the GSAP ticker
    image-manifest.js      Generated blur-up data (do not edit by hand)
  styles/
    base.css               Tokens, reset, typography, header, menu, preloader, section veil, lightbox
    sections.css           Hero, ticker, about, why, PG
    sections-b.css         Homestay, facilities, gallery, location, FAQ, CTA, footer
    responsive.css         Breakpoints and prefers-reduced-motion rules
scripts/
  prepare-assets.mjs       Downloads and optimises photos, writes the blur-up manifest
  qa-shots.mjs             Screenshot pass across desktop, tablet, mobile and reduced motion
  qa-interactions.mjs      Functional checks for tabs, menu, lightbox, FAQ, deep links and overflow
  og-card.html             Source layout for the social share card
  make-og.mjs              Renders og-card.html to public/og-cover.jpg
```

## Editing content

- **Text, prices, FAQs, links:** edit `index.html`. Sections are labelled with comments.
- **WhatsApp message presets:** edit `src/js/config.js`. Link presets via `data-whatsapp="general"`, `pgDouble`, `pgTriple`, `homestay`, `directions` or `photos`.
- **Colours and type:** CSS custom properties at the top of `src/styles/base.css` (blush `#FDEDF0`, forest `#355342`, deep green `#203228`, wine `#753F49`, rose `#D87A8B`, brick `#B85568`; Cormorant Garamond for display, Manrope for body).
- **Anchor ids used by the navigation:** `home`, `about`, `pg`, `homestay`, `facilities`, `gallery`, `location`, `faq`.

## Replacing photos

Each photo has three WebP sizes in `public/images/` (`name-800.webp`, `name-1300.webp`, `name-2000.webp`), with matching `srcset` entries and `data-lqip="name"` in `index.html`. If you keep the same file names, just overwrite the files. If you change the photo set, update `scripts/prepare-assets.mjs` (Pexels IDs) or adapt it to read local originals, then run:

```bash
npm run assets
```

This regenerates the WebP variants, `public/images/credits.json` and `src/js/image-manifest.js` (blur-up previews, ratios, alt text). Update the `srcset`, `alt`, `width`, `height` and `data-lqip` values in `index.html` to match.

## Motion and accessibility

- Every in-page navigation link (header, brand, hero, mobile menu, footer, scroll cue) plays a short branded curtain entrance: the veil rises with the destination name, the page jumps behind it, then the veil lifts while the destination heading rises into place and receives focus. Links pressed while the curtain is moving are ignored, and the address hash still updates so the section can be shared.
- The pinned "Why" photo swap and the pinned horizontal facilities track run on desktop, tablet and phone. The mobile menu panel scrolls natively when its links do not fit on short or landscape screens (`data-lenis-prevent` lets it bypass stopped Lenis).
- Lenis inertial scrolling is disabled for visitors who prefer reduced motion, along with the preloader, curtain veil, SplitText line masks, parallax and the pinned horizontal track (which becomes a native swipe carousel). On phones and tablets with reduced motion, the "Why" section shows a plain vertical list with each point's own photo instead of a sticky swap.
- Tabs, accordion, mobile menu and lightbox support keyboard use, visible focus states and focus return.
- The cookie notice stores only a first-party session cookie; reopen its details or clear the saved choice from the footer's Cookie settings.
- A `<noscript>` block hides the preloader and shows all content when JavaScript is unavailable.
- No booking engine, accounts, payments or backend are included.

## Deploying

The site is fully static and builds to `dist/`.

- **Vercel:** import the repository, framework preset Vite, build command `npm run build`, output directory `dist`.
- **Netlify:** import the repository; `netlify.toml` already sets the build command, publish directory and cache headers.

## Optional QA scripts

These need Google Chrome at the path set near the top of each script (`CHROME_PATH` overrides it) and a running dev server for the interaction checks.

```bash
npm run qa:interactions   # 39 functional checks: links, tabs, menu, lightbox, FAQ, deep links, reduced motion, overflow
npm run qa:shots          # screenshot pass across desktop, tablet, mobile and reduced motion
npm run og                # regenerate the social share card
```
