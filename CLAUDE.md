# KAMI poster store

An online store for asim's own manga and ink-style motivational quote prints. asim has little IT knowledge, so answer in plain language and pick sensible defaults yourself instead of asking technical questions. Show changes in the preview rather than describing code.

## Rules

- **The store isn't live yet.** The Vercel project `kami-posters` (team `kami-5687`) is paused on purpose. Don't deploy, unpause, link or publish anything until asim clearly says to go live.
- **Stripe and Gelato keys go only in Vercel environment variables.** Never write them into code, files or chat. If asim pastes one, tell them to replace that key in Stripe or Gelato.
- **Artwork:** the prints use manga art that asim says they have permission to sell (10 December 2026, see "Artwork rights" under Before launch). Don't add art from anywhere else without asking asim. Ask before using any paid image-generation tool.
- **Prices:** one print size, 30 × 30 cm at A$35. Shipping is free in Australia and A$15 to the rest of the world, charged once per order however many prints are in it (Claude's default when the basket was added). Change these only when asim asks.
- **Don't advertise the shipping fee.** On 11 December 2026 asim asked for the fee to come off the new site's Shipping and home pages (it was "Free in Australia. A$15 to the world." in huge letters). It still shows where buyers pick shipping: print pages, the basket and Stripe's checkout.
- **No Israel.** asim asked to take Israel off the countries the store ships to (11 December 2026). It's out of the `"world"` zone in `products.json` (so checkout won't offer it) and out of `REGIONS` in `public/new/app.js`. 55 countries are left.

## Where things stand (14 December 2026)

Update this section when any of it changes.

- **Latest work:** the new site in `public/new/` (see "New site" below). asim prefers it to the Indigo look but hasn't yet said to make it the real site, so the real pages still use the Indigo look.
- **Apple version (14 December 2026):** asim turned down the ten shop designs, then picked the Apple-like site (`public/sites/clean/`) out of three full sites "for now" and asked for it to be fully polished: one palette, type, layout and theme everywhere, no Japanese elements at all, and no repeated print counts. Done; see "Three full sites" below. Sites 2 and 3 are parked, not deleted. asim hasn't yet said to make it the real store. Later the same day asim said it looked "too much like a direct copy of Apple's branding" and the home page's poster listing was "cluttered, unattractive and poorly presented", so `clean/` now has KAMI's own look (gallery walls and themes, below).
- **Catalog:** 30 prints. asim's December 2026 upload (`IMG_5689.zip`) added Nos. 15 to 30 and a sharp file for No. 14, Another Day. The six low-res prints were AI-upscaled (see "Low-res posters" under Before launch).
- **Waiting on asim:**
  - A copy of the written permission for the art, kept safe before launch (see "Artwork rights" under Before launch).
  - Whether one shipping fee per order is right, and a contact email for the store.
  - Whether to fix "a expert" on No. 25 (see "Typo" under Before launch).
- **Copies:** GitHub (`ASIMCODER123/asim`) has everything except `public/print/`. The 23 print files made in December 2026 (Nos. 14 to 30 and the six AI-upscaled prints) are in the Claude project's shared files, in `kami-print-files/`. The other seven (`feel-it`, `make-them-different`, `paid-a-price`, `afraid-to-live`, `consistent`, `the-life-you-want`, `do-something`) are only in asim's `kami-store.zip`, which has no git history, so older versions (like the four design options in c5b37db) are only on GitHub.

## Preview

- `python3 tools/serve.py` serves `public/` at http://localhost:8000 with caching off, so edits show on reload.
  - `.claude/launch.json` runs the same server for the desktop app's preview.
  - On Windows, use `py tools/serve.py` if `python3` isn't found, and update `launch.json` to match.
  - The three full sites are at http://localhost:8000/sites/clean/, `/sites/gallery/` and `/sites/sport/`.
- The Buy button can't work locally because it needs Vercel and Stripe. Instead it shows a short message, which is expected.

## How it fits together

### `public/`

The whole site, as plain static files with no framework. Only the HTML has a build step.

- **Generated pages:** `index.html`, `poster.html`, `thanks.html` and `404.html` come from `build_html.py`. Edit `build_html.py`, then run `python3 build_html.py public`. Direct edits to those four files get overwritten.
- **Edit these directly:**
  - `styles.css`: all styling.
  - `app.js`: shop grid, poster page, shipping choice, checkout call.
  - `motion.js`: shop prints leaning toward the pointer, the poster-page zoom, page transitions.
  - `sheet.js`: the turning 3D sheet at the top of the home page.
- **Catalog:** `products.json` is the only place prices live. The pages show it and `api/checkout.js` charges from it. Its `"hero"` list sets which prints the old home page's sheet turns through (and which prints come first in the new site's order), and its `"featured"` list sets the six prints the new home page's grid shows big (and the prints in How it works and on the Shipping page's trip).
- **Image files for each poster `<slug>`:**
  - `img/<slug>.webp` (1400 px) and `img/<slug>-sm.webp` (700 px).
  - `img/<slug>-sm.jpg` (600 px), the picture on Stripe's checkout page.
  - `img/<slug>-og.jpg` (1200 × 630), the share picture.
  - `print/327963e66b2dab89/<slug>.jpg`, the full-size file Gelato prints from.
- **Print folder name:** the random name keeps print files hard to guess, and `robots.txt` and `vercel.json` keep them out of search. Keep that name; `api/stripe-webhook.js` uses it.
- **Print files and GitHub:** `.gitignore` keeps `public/print/` out of git while the GitHub repository is public. Deploy from a folder that has all 30: `kami-print-files/` in the Claude project's shared files plus the seven older ones from `kami-store.zip` (see "Copies" above).
- **Links and paths:** poster pages are `poster.html#<slug>` (a hash, not a query string), and every path is relative. That way the site also works as a private preview inside Claude.

### `api/`

Vercel functions in plain Node, with no npm packages:

- `checkout.js` starts a Stripe Checkout session, for a basket (`{ items: [{ slug, qty }], ship }`, from the new site) or one print (`{ slug, ship }`, from "Buy now" and the old pages). An order holds up to 10 of each print and pays one shipping fee. The list of prints is saved with the payment as `metadata[items]`, like `feel-it:2,paid-a-price:1`.
- `stripe-webhook.js` turns a paid `checkout.session.completed` event into one Gelato order, with an item for each print. It reads `metadata[items]`, or `metadata[slug]` from a checkout started before baskets existed.
- `_shared.js` reads the catalog.

### Environment variables

These are set in Vercel only:

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `GELATO_API_KEY`
- `GELATO_ORDER_TYPE`: `draft` until a test order has been checked, then `order`.
- `SITE_URL` (optional)

## Catalog and posters

- Each poster in `products.json` has a `slug`, a `no` ("01", "02" and so on), a `title` and a `quote`. `"hidden": true` keeps a poster off the site.
- To add a poster: `python3 tools/add_poster.py <picture> --title "…" --quote "…"`.
- To swap in a better picture: `python3 tools/add_poster.py <picture> --slug <slug> --replace`.
- To make a small picture (a screenshot, a phone-size post) big enough to print: `python3 tools/upscale.py <picture>`, then use the `-4x.png` it writes with `add_poster.py`. It's Real-ESRGAN's free x4plus model, run on this computer (needs `pip3 install pillow numpy onnx onnxruntime`; the model downloads once into `tools/.models/`). It takes a few minutes per picture.
- Pictures that come with a white margin or a watermark need a square crop and cleaning first. In December 2026 Claude centred the square crop (moving it where words came within 1 cm of an edge), cut off thin black lines left along the edges by screenshots, and removed the faint @IWM10KAMI watermark by turning its light-grey marks white.
- The `"hero"` and `"featured"` lists hold only sharp prints. When one of the low-res posters below gets its original file, it can join them. Keep No. 25 out of `"featured"` while its lettering says "a expert".
- `add_poster.py` needs `pip3 install pillow`. Afterwards, `node tools/share_images.js http://localhost:8000` redraws the share pictures.

### Before launch

- **Artwork rights:** almost every print is a panel from Takehiko Inoue's manga (*Vagabond*, *Slam Dunk* and *Real*) with asim's quote added. Selling prints of someone else's art needs their written licence, and Stripe and Gelato both require the seller to hold the rights. On 10 December 2026 asim said they have that permission, so Claude added the December upload (`IMG_5689.zip`). Before going live, check that asim has the written permission to hand, since Stripe or Gelato can ask for it.
- **Low-res posters:** `never-regret-trying`, `gods-plan`, `one-disciplined-day`, `taking-time`, `over-and-over` and `who-you-have-been` came from phone screenshots about 1170 px wide, with an "iwm10kami" watermark. In December 2026 Claude removed the watermarks and AI-upscaled them (`tools/upscale.py`) from their 1400 px site pictures to 4096 px print files. They print much sharper now, but the fine detail is the AI's reconstruction, so asim's original files would still be better. Any replacement art should be at least 3543 px (300 dpi).
- **Hero picture:** the home page opens with `make-them-different`, first because the `never-regret-trying` screenshot showed its watermark and now because its picture is an AI upscale. Once asim's original is in, set `HERO` in `build_html.py` back (it also sets `og:image`), update the hero's alt text, label and "No." next to it, and put `never-regret-trying` first in the `"hero"` list.
- **Typo:** No. 25, `like-a-beginner`, says "a expert" in the lettering on the print. The site's text says "an expert". Ask asim whether to fix the lettering.
- **White strip:** `make-them-different` has a white strip about 5 mm deep along the bottom of its print file. On the home page sheet it reads as a slightly deeper paper edge at the bottom. Ask asim whether the print should be trimmed.
- **About close-up:** `img/about-detail.webp` is a crop of the full-size `paid-a-price` print file.
- **About text:** asim found the earlier About line ("one hard truth ... before the excuses start") and the "training arc" headlines cringe (11 December 2026), so the new site now says it plainly: "Every KAMI print is a piece of Japanese ink art with one short line to keep you going." It's in `aboutHTML` in `public/new/app.js`; asim can change it. Keep the copy plain, with no slogans. The old pages (in `build_html.py`) still say "Your training arc starts here" and have a stand-in About section.
- **Contact email:** the store has none yet. Until it does, the new site's shipping page asks buyers to send photos of damaged prints to @iwm10kami_ on Instagram. Add an email there, and to the footer, once asim has one for the store.

## Design: the "Indigo" look

asim asked for a calmer new look with real 3D, and left the design to Claude (December 2026). The real pages still use this look, but asim found it too quiet: the new site in `public/new/` (next section) is meant to replace it once asim says yes. Until then, keep changes to the real pages in this style. The idea: the prints hang on an indigo-dyed (aizome) wall under one lamp, like a small gallery in a dojo. The top of `styles.css` sums it up in six lines, followed by the colour, shadow and type settings.

- **Colours:**
  - Indigo wall `#1f3157`, with `#192a4b` and `#283c6a` for slightly darker and lighter surfaces.
  - Text in kinari (unbleached cotton) `#f2eee4`, then `#b3bdd2` and `#8d9abb` for quieter text. Prints sit on paper white `#fbfaf6`. Lines are kinari at 14% or 32%.
  - One vermilion, `#b8392a`, used only as a seal: the logo mark and favicon, the price seal on the home page sheet, the share pictures and the 済 stamp on the thanks page.
  - No gradients and no glows.
- **Light and shadow:** one lamp up on the left, so every shadow falls down and to the right, in deep indigo, never black. `--lamp` is the shadow of a print at rest, `--lamp-lift` of a lifted one.
- **Type:** Sofia Sans Extra Condensed 600 for headings, titles and big numbers. Zen Kaku Gothic New 400 for text, 500 for labels, links and buttons. Sentence case, no all-capitals labels, no italics.
- **Shapes:** buttons, shipping choices and messages have 6 px corners, seals 3 to 4 px, the arrow buttons are circles, and prints have square corners. The main button is kinari with indigo text; the second kind is an outline.
- **3D:**
  - Home page: `sheet.js` draws one print as a real sheet of paper with WebGL. It hangs a little off the wall, casts its shadow on it, sways very slightly and leans toward the pointer. Every 7 seconds it turns over to the next print in the `"hero"` list. The arrows under it turn it by hand, a swipe turns it on phones, and a click opens that print.
  - If WebGL can't run, the same picture shows at the same angle (`.fallback` in `styles.css`) and the arrows still work.
  - Shop: each print leans toward the pointer, up to 7°, and lifts a little (`motion.js`).
  - Poster page: the print leans on the wall at rest, then turns to face you and zooms 2.2× under the pointer.
- **Motion:** one short opening per visit, and page transitions that carry the chosen print onto its page. `prefers-reduced-motion` turns off the opening, the automatic turns, the sway, the leaning, the zoom and the page transitions. If `motion.js` or `sheet.js` fails, everything still shows.
- **Breakpoints:** 900 px (one column, the sheet goes under the words) and 600 px (phones). Check both.

## New site: paper and wet ink (waiting for asim's OK)

asim turned down the Indigo look and four 3D design options as "not eye catching" and asked for one impressive, multi-page site (December 2026). Claude built it in `public/new/`. It doesn't change the real pages. The four rejected options were removed; they're in commit c5b37db if anyone wants them back.

- **Idea:** a sheet of paper and a pool of wet sumi ink. The art smears under the pointer, ink floods the screen between pages, and the shop is a wall of prints you drag around. The top of `new/index.html`'s `<style>` sums it up in six lines.
- **Colours:** paper `#efeeea`, white sheet `#fff`, ink `#000`, with `#4a4a46` and `#a9a9a3` for quieter text. One red, `#d7261e`, used only as a seal: the 紙 mark, the price stamp and the 済 on the thanks page.
- **Dark mode** (asim asked for a light and dark switch, animated, 11 December 2026): an inkstone. The page turns slate `#1b1b19` and the words turn to paper; the prints keep their white sheet and the bands of ink (`.band`) stay black. Art printed straight onto the page (the Shipping page's ink art) turns to pale ink (`uNeg` in `ink.js`; `filter: invert` without WebGL). Colours come from `--bg`, `--fg`, `--fg-2`, `--line` and `--shadow` in `style.css`, so use those rather than fixed colours. The switch in the header is a sun that turns into a moon; switching spills the new look out from it like a drop of ink with a ragged edge (a view transition masked by `--blot`, drawn by `blot()` in `app.js`). Reduced motion, and browsers without view transitions, switch at once. The visitor's choice is kept (`kami-theme`); until they choose, the site follows their device.
- **Type:** Anton for big headings (in capitals, like the lettering on the prints), Archivo 400 and 500 for text, and Yuji Boku for the two seal characters only.
- **Pages:** one document with hash routes: home (`#home` or none), `#shop`, `#<slug>` for each print, `#basket`, `#about`, `#shipping`, `#thanks`, and a not-found page for anything else (hidden posters included).
- **Basket:** each print page has "Add to basket" and "Buy now" (just that print). `#basket` lists the prints with − and + (up to 10 of each) beside a plain order summary: Prints, "Shipping to [country]" with the fee, Total, a delivery estimate and "Go to checkout". asim asked for the "Ship to" boxes to go from the basket (11 December 2026); the country is a select in the shipping line instead. Stripe's hosted checkout can't price shipping by address, so the basket still has to know the zone before checkout. The country comes from `kami-country`, then the browser's language, then Australia; if a print page's shipping choice (`kami-ship`) has since changed to a zone that country isn't in, Australia is used for "Australia" and the visitor has to pick a country for "Rest of the world" (checkout waits until they do). Print pages keep their "Ship to" boxes. The header shows "Basket (n)" once something's in it, and the thanks page empties it.
- **Print page extras:** "On your wall" is a drawing to scale of the print above a 75 cm sideboard (an SVG measured in centimetres, `roomHTML` in `app.js`). "More prints" shows the next three by No.
- **About's "How it works"** (`howHTML` in `app.js`, redesigned December 2026): a band of ink with four steps, Pick, Print, Ship and Hang, each with a line drawing in the same hand as "On your wall" (`howArt`). As it scrolls into view a rail runs under the drawings and each drawing draws itself in turn: the prints fan out, a print slides out of the printer, a parcel arrives on a dashed route, a frame swings on its nail. The prints in the drawings come from the `"featured"` list.
- **Home page** (`homeHTML` in `app.js`, redone again 11 December 2026): asim missed the wet ink from the first home page and found the stack of tilted prints untidy, so it's now straight. "Japanese ink art prints" in huge lettering on the left, a short line and "Shop all 30 prints" and "About KAMI" on the right, then No. 10's ink art (`media/hero-field.webp`) right across the page, cropped to the samurai by its CSS `object-position` and faded into the paper top and bottom. The art is wet ink: the pointer (or a finger) smears it and it settles back. Then the gallery grid (below; No. 10 is the last of its big cards, since the art above is No. 10's), then "Printed when you order it": a print hanging as a 3D sheet beside four facts in big numbers. (The stack, `mountDeck`, was removed; it's in commit 4738292. The strip of facts that ran sideways under the art was taken out in the unslop pass, since it looped and only repeated facts the page already gives.)
- **About page** (`aboutHTML` and `mountAbout`; asim turned down two top halves on 11 December 2026: a text-heavy one, then a sum of three sheets, "ink art + line = print", as cringe): two straight columns. On the left "About KAMI", the About line, one plain paragraph (Kami means paper, size, paper, made to order) and "Shop all 30 prints" with the Instagram link. On the right the walker from No. 12 (`media/about-walker.webp`) runs to the edge of the page in wet ink. How it works follows.
- **Shipping page** (`shippingHTML` and `mountShipping` in `app.js`, redesigned in December 2026; asim turned down a shipping label with a stamp and postmark, then the fee in huge letters): it opens like the home page used to, with "Printed near you / Tracked to your door" in huge lettering over ink art (`media/shot-back.webp`, wet ink under the pointer) and three short facts. Then "when will it arrive" on a band of ink: "Sending to [country]" is a sentence with the country picker in it, the dates show huge, and one of the `"featured"` prints travels along four stops (ordered, printed, on its way, at your door) with dates under them, setting off again for each new country. Dates count business days from the zone's note in `products.json` ("5 to 8 business days"), with printing taking 2 to 3 (`MAKE`), and say they're estimates. The country is guessed from the browser's language (en-AU is Australia), and picking one also sets the shipping choice on print pages and the basket. Then the damaged-print promise, kept plain after asim didn't like a drawing of a torn print: "Arrived damaged?" and three numbered steps; then the countries by region (`REGIONS`; a new country shows under "Elsewhere" until it's added there) and numbered questions that open smoothly where the browser can. asim liked that bottom half, so keep it.
- **Unslop pass (11 December 2026):** asim asked Claude to run the unslop skill on the new site. It found a mostly designed site and polished it: no looping strip of facts, no repeated facts in the copy, no periods at the end of headlines and short captions, hovers that move a few pixels at most and don't grow, and a basket count that nudges instead of bouncing. Keep to that: plain copy that says each fact once, motion only in answer to the visitor (plus the designed opening, page changes and wet ink).
- **Video design tips (13 December 2026):** asim sent a video of "17 design polish tips" and asked for all of them on the new site, using the ui-ux-pro-max skill. Keep to them: header items line up with the page edge (their padding hangs past it); fades on the ink art are eased (many stops, no hard line); lines, shadows and dark pills use the paper's warm hue, never neutral grey or black (`--line`, `--shadow`, and the WebGL shadow and wet ink in `ink.js`); overlapping prints in How it works fade in as one group; no text under 14 px; sizes tied to screen height use `svh`; the print page's line is a `<q>` with its opening mark hung in the margin; on phones up to 400 px the word KAMI makes room when the basket shows, so the header stays on one line. The share picture is `media/share.jpg` (1200 × 630, drawn from `hero-field`), with PNG icons in `media/` (48, 192, and 180 for iPhones). Tips that already held: focus rings everywhere, nothing scrolls sideways, warnings said in words, smooth animation. Slashed zeros don't apply (the site shows no codes).
- **Footer and Instagram:** the giant KAMI footer is on the home page only; other pages get a small one. Its note says just "© 2026 KAMI" (asim had "Japanese ink art prints, made to order." taken out). @iwm10kami_ is linked in the footer, the menu and the About page.
- **Files:**
  - `index.html`: the frame (header, footer, menu, the opening, the ink layers).
  - `style.css`: all styling.
  - `app.js`: catalog, pages, router, page changes, buy box, menu.
  - `ink.js`: everything WebGL (wet ink, prints drawn as 3D sheets, the shop wall, the flights between pages, the ink flood).
  - `media/`: crops of the full-size print files for the About page, the Shipping page and the opening. `hero-field` is No. 10 with its lettering painted out and the white strip cut off (the home page); `about-walker` is from No. 12 (the About page).
- **`kami-base`:** a meta tag in `index.html` saying where `img/`, `products.json` and `api/` are: `../` in `public/new/`, `./` when the site sits at the top.
- **What moves:**
  - A short opening on the first visit of each session: five cuts with the line from No. 07, then the 紙 KAMI seal. Any click, key, scroll or touch skips it.
  - Page changes: ink floods out from the click, the next page's name shows, then the ink drains with drips. Clicking a print flies its picture in 3D onto the print's page.
  - Home: the ink art under the headline is wet (see "Home page" above). A gallery grid of every print follows (below).
  - About: the walker beside the words is wet ink too.
  - Shop: a wall of all the prints you drag around, bending into a sphere while you drag. "Grid" (it was "List" until asim asked for the posters instead of their titles, December 2026) shows every print as itself, three across (four on very wide screens, two on phones), with only its No. and price under it; rows rise out of the ink as they scroll in, and pointing at a print lifts it while the others dim. The choice is remembered. Without WebGL the shop opens on the grid.
  - Print page: the print hangs as a 3D sheet that leans toward the pointer, with a close-up loupe.
- **Designs from 21st.dev (December 2026):** asim connected the 21st.dev connector and asked for these three. 21st's components are React, so each was rebuilt in the site's own HTML, CSS and WebGL, in its colours and type.
  - Home grid (`gridHTML` in `app.js`), after Shadcn Studio's Gallery Component: four columns (two on phones), and in each five prints one big print (two columns by two rows, with its line under it) beside four small ones, on the left, then on the right. The big ones come from the catalog's `"featured"` list. Cards use a srcset, so the 1400 px file loads only where a card is big or the screen is 2x.
  - Card hover, after Aceternity's Focus Cards and Motion Primitives' Tilt: pointing at a card, or tabbing to it, lifts it with a shadow and tilts the side under the pointer in (up to about 7°), while the other cards in that grid soak back into the paper (`lead` in `ink.js`'s render; `uSoak` and `uBlur` in the plane shader). CSS dims the other captions, and blurs the other pictures without WebGL. Touch screens get no hover.
  - Buy buttons ("Add to basket", "Buy now", "Go to checkout"), after the Liquid Button: the other tone rises in the button with two rolling waves when you point, focus or press, and stays up, bobbing, while checkout opens. The label is drawn in `mix-blend-mode: difference`, so it reads on both tones.
  - The free 21st plan gives 2 code fetches a day; searching is free.
- **Fallbacks:**
  - Without WebGL (test with `?nogl` in the address), a plain black cover does the page changes, the shop is a grid, and the flights still run.
  - Reduced motion turns off the opening, the ink and the page-change effects.
  - If the scripts fail, the screen clears after 4 seconds, and after 10 seconds a "Reload" note shows.
- **Smooth scrolling and pictures (December 2026):**
  - The smooth mouse-wheel glide (`smooth` in `app.js`) eases by time, and while WebGL runs it takes its step inside `ink.js`'s frame (`beforeFrame`), so pictures drawn in WebGL never trail the words. Keep it that way: a separate loop puts them a frame behind.
  - On touch screens the small cards stay plain `<img>` tags (no WebGL), because native touch scrolling runs ahead of WebGL.
  - WebGL waits for each `<img>` to load and uses the file its srcset picked, so nothing downloads twice. Pictures are sampled with a small sharpening bias (`-0.6`), and multisampling is off on 2x screens.
  - The opening's five pictures load only when the opening plays.
- **Saved in the browser:** light or dark (`kami-theme`), the basket (`kami-bag`), the shipping choice (`kami-ship`), the country picked on the shipping page or in the basket (`kami-country`), wall or grid (`kami-view`, still saved as `list` for the grid) and whether the opening played (`kami-edit`, this session only).
- **Breakpoints:** 900 px, 720 px and 600 px (phones). Check all three.
- **Preview:** `python3 tools/serve.py`, then http://localhost:8000/new/. The private Claude preview "KAMI ink prints" is a copy of `public/new/` with `products.json` and the `img/` pictures next to it, and `kami-base` set to `./`.
- **Checks:** `tools/site_test.js` only covers the real pages. The new site was checked by hand in a browser: desktop, tablet, phone, touch, keyboard, reduced motion, no WebGL, and light and dark. `tools/api_test.js` covers its basket checkout.
- **When asim says yes:**
  1. Make it the real site: move `public/new/` to the top of `public/` with `kami-base` set to `./`, and retire `build_html.py`, `styles.css`, `motion.js` and `sheet.js`.
  2. Stripe sends buyers back to `thanks.html`, `poster.html#<slug>` and, from a basket, `/#basket` (set in `api/checkout.js`; `/#basket` only works once the new site is at the top). Keep `thanks.html` and `poster.html` as tiny pages that forward to `/#thanks` (which empties the basket) and `/#<slug>`, and make `404.html` forward to the not-found page.
  3. Redraw the share pictures (`img/<slug>-og.jpg`, made by `tools/share_images.js`) in the new look.
  4. Rewrite `tools/site_test.js` for the new pages, and rewrite this file's design sections to match.
  5. Group chats only show a share picture from a full address: put the store's address in front of `media/share.jpg` in `og:image`, and add an `og:url`.

## Three full sites (waiting for asim to pick)

asim turned down the ten one-page shop designs (14 December 2026) as "horrible": they wanted proper websites with multiple pages and sections that look professional, "like an apple website". On the decision card asim chose three full sites, the Apple-like one first. They live in `public/sites/` and don't touch the real pages or `public/new/`. The ten rejected designs are still in `public/new/options/` (commit 84085a1); delete that folder once asim picks a site.

- **Pages in every site:** `index.html` (home with real sections), `shop.html`, `print.html#<slug>`, `bag.html`, `about.html`, `shipping.html`, `thanks.html`, plus a not-found state for unknown prints. Each page is a thin shell (`<body data-page="…"><main id="main">`); the site's `site.js` adds the header and footer and draws the page once the catalog loads.
- **Shared logic, `public/sites/core.js` (`window.KAMI`):** catalog from `products.json`, the bag (`kami-bag`, up to 10 of each print), shipping zones, countries and delivery estimates (`kami-ship`, `kami-country`), checkout (`api/checkout`, the same `{items, ship}` / `{slug, ship}` calls as the new site), picture srcsets, questions and answers, scroll and reveal helpers. `kami-base` is `../../` in the repo.
- **Site 1, `clean/` (KAMI's own look, 14 December 2026):** asim first asked for the Apple-like site to be polished (one palette, type and layout everywhere, no Japanese-inspired elements, styling, text or references, no repeated mentions of how many prints there are), then said the result looked like a copy of Apple and asked for an original, premium identity and a rethought home page. Keep both sets of rules. The idea: a print studio's own gallery. Prints hang as white sheets on painted walls, each theme has its own wall colour, and every print has a small white wall label under it. The top of `site.css` sums it up.
  - Palette: paper `#f4f3f0` and white `#fff` sections, ink `#1a1a18` and `#5f5d58`, hairlines at 14%, and a deep gallery green `#2e463c` for the home hero and the footer. Theme walls: Discipline `#aeb7ba`, Courage `#d3b6a5`, Keep going `#b5bea7`, Take action `#d9c79f`, Self-worth `#c6b8c4`. The main button is ink; on green it's paper. No blue, no red, no gradients.
  - Type: Schibsted Grotesk (400 to 700) for everything, Newsreader 400 only for the line on each print (`.line-q`) and the step numbers. Sentence case, no all-capitals labels.
  - Shapes: walls and prints are square, controls have 6 px corners. The logo is a small square with a filled square inside (a sheet on a wall) next to KAMI; the favicon is the same mark.
  - Themes (`THEMES` in `site.js`, not in `products.json`): Claude grouped the 30 prints by what their line is about. Each theme has a note, a wall colour, three sharp prints it leads with (`show`) and its full list (`slugs`). A new print needs adding to one, or it falls back to Discipline. Keep `like-a-beginner` and the six upscaled prints out of `show`.
  - Home: green hero with "Art prints with a line to keep you going" and one print hung with its label; "The collection, by theme" (pick a theme on the left and the wall changes colour and shows its three prints); "See it on your wall" (the room drawn to scale, with wall colours and a print picker); "What you get" (a close-up beside the specs). No shelf or list of every print on the home page.
  - Shop: theme chips (`shop.html#<theme>` opens one), search, Featured or A to Z, and a grid of prints each on its theme's wall. Print page: the print on its theme's wall with Print, On a wall and Close-up views, the line in Newsreader, then What you get, Questions and "More in <theme>". About: a wall of three prints, "Made when you order it", How it works, Follow KAMI.
  - Gone for good: the 紙 seal, Yuji Boku, "Japanese ink art", "manga", "Kami means paper", the red accent, "No." labels, print counts, and the Apple-like blue buttons, pills, rounded tiles and system font.
- **Site 2, `gallery/` (dark gallery):** black, Shippori Mincho and Hanken Grotesk, white square buttons, red only in the seal. Home: six prints lit one at a time like an exhibition, "From the collection", a verse with No. 10's art, steps, a night room, the print's specs, questions. Shop has Grid and Large views.
- **Site 3, `sport/` (bold sports-brand style):** white with grey product tiles, Big Shoulders Display capitals and Barlow, black pill buttons, a strip on top, a header that hides on scroll down, a quick "Add to bag" on each card and an "Added to bag" toast. Shop filters by style: `COLOUR` in `site.js` lists the 7 colour prints (measured from the pictures); the other 23 are "Black ink". Size guide draws the print to scale beside an A4 sheet and a record sleeve.
- **Rules kept in all three:** no shipping fee on the home or shipping pages (only on print pages and in the bag), no Israel, plain copy with no slogans, no manga titles or artist named, @iwm10kami_ for damaged prints until there's an email.
- **Checks:** a Playwright script (kept outside the repo) ran 46 checks per site: every page at desktop, tablet and phone with no sideways scroll or script errors, add to bag, quantities and totals, the A$15 fee for the UK, country required for the rest of the world, search, sort, shipping country, thanks empties the bag, the phone menu, reduced motion. All three passed 46 of 46, and scrolling held 16.7 ms frames (60fps) with no long tasks on every page measured.
- **Previews (private, owner only):** "KAMI store" (site 1, slug f10c5ec9-987a-4b8e-80a0-777fdd47bab1), "KAMI site 2: gallery" (843c6091-1145-418e-8d1a-f0ff6af4d6ce), "KAMI site 3: sport" (c72c2359-383b-4979-a931-90cdaad594ec). Each is the site's folder flattened with `core.js` beside it, `kami-base` set to `./`, `products.json`, the `img/<slug>.webp` and `-sm.webp` pictures and the `new/media/` crops it uses. Republish changed files with `publish_files`.
- **When asim picks one:** move that folder (and `core.js`) to the top of `public/` with `kami-base` set to `./`, retire `build_html.py`, `styles.css`, `motion.js`, `sheet.js` and `public/new/`, keep `thanks.html` and `poster.html` working for Stripe's return links (`poster.html#<slug>` should forward to `print.html#<slug>`), point `api/checkout.js`'s basket return at `bag.html`, redraw the share pictures, rewrite `tools/site_test.js`, and delete the other two sites.

## Checks

- **First time:** `cd tools && npm install && npx playwright install chromium`.
- **Automatic checks:** with the preview running, `node tools/site_test.js http://localhost:8000` runs 61 checks. They cover the opening, the 3D sheet and its turns, the shop grid and leaning prints, the poster page, shipping choice, phones, reduced motion, no WebGL, a missing script and script errors. Run them after any design change.
- **Payment code:** `node tools/api_test.js` runs 39 checks on `api/checkout.js` and `api/stripe-webhook.js` with made-up requests. It needs no keys, no network and no npm packages. Run it after any change in `api/`, or to prices and shipping in `products.json`.
- **Screenshots:** `node tools/screenshots.js http://localhost:8000 shots home=index.html poster=poster.html#feel-it` saves desktop and phone screenshots to `shots/`.

## Going live (only when asim says so)

1. asim creates Stripe and Gelato accounts.
2. Check `size.gelatoUid` in `products.json` against Gelato's product catalog API. It's a best guess.
3. Add the environment variables in Vercel under the `kami-posters` project's Settings, then Environment Variables.
4. Resume the paused project in Vercel, run `vercel link` in this folder to connect it to `kami-posters`, then run `vercel deploy --prod`.
5. In Stripe, add a webhook for `checkout.session.completed` that points to `https://<site>/api/stripe-webhook`. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
6. Place a test order with `GELATO_ORDER_TYPE=draft` and check the draft in Gelato. Then switch the variable to `order`.
