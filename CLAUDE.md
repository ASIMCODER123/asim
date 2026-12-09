# KAMI poster store

An online store for asim's own manga and ink-style motivational quote prints. asim has little IT knowledge, so answer in plain language and pick sensible defaults yourself instead of asking technical questions. Show changes in the preview rather than describing code.

## Rules

- **The store isn't live yet.** The Vercel project `kami-posters` (team `kami-5687`) is paused on purpose. Don't deploy, unpause, link or publish anything until asim clearly says to go live.
- **Stripe and Gelato keys go only in Vercel environment variables.** Never write them into code, files or chat. If asim pastes one, tell them to replace that key in Stripe or Gelato.
- **Artwork:** only asim's own artwork goes on the site. Ask before using any paid image-generation tool.
- **Prices:** one print size, 30 × 30 cm at A$35. Shipping is free in Australia and A$15 to the rest of the world. Change these only when asim asks.

## Preview

- `python3 tools/serve.py` serves `public/` at http://localhost:8000 with caching off, so edits show on reload.
  - `.claude/launch.json` runs the same server for the desktop app's preview.
  - On Windows, use `py tools/serve.py` if `python3` isn't found, and update `launch.json` to match.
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
- **Catalog:** `products.json` is the only place prices live. The pages show it and `api/checkout.js` charges from it. Its `"hero"` list sets which prints the home page sheet turns through.
- **Image files for each poster `<slug>`:**
  - `img/<slug>.webp` (1400 px) and `img/<slug>-sm.webp` (700 px).
  - `img/<slug>-sm.jpg` (600 px), the picture on Stripe's checkout page.
  - `img/<slug>-og.jpg` (1200 × 630), the share picture.
  - `print/327963e66b2dab89/<slug>.jpg`, the full-size file Gelato prints from.
- **Print folder name:** the random name keeps print files hard to guess, and `robots.txt` and `vercel.json` keep them out of search. Keep that name; `api/stripe-webhook.js` uses it.
- **Print files and GitHub:** `.gitignore` keeps `public/print/` out of git while the GitHub repository is public. Deploy from a folder that has them.
- **Links and paths:** poster pages are `poster.html#<slug>` (a hash, not a query string), and every path is relative. That way the site also works as a private preview inside Claude.

### `api/`

Vercel functions in plain Node, with no npm packages:

- `checkout.js` starts a Stripe Checkout session.
- `stripe-webhook.js` turns a paid `checkout.session.completed` event into a Gelato order.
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
- The `"hero"` list holds only sharp prints. When one of the low-res posters below gets its original file, it can join the list.
- `add_poster.py` needs `pip3 install pillow`. Afterwards, `node tools/share_images.js http://localhost:8000` redraws the share pictures.

### Before launch

- **Low-res posters:** these came from phone screenshots about 1170 px wide, with an "iwm10kami" watermark: `never-regret-trying`, `gods-plan`, `one-disciplined-day`, `taking-time`, `over-and-over` and `who-you-have-been`. They're fine on screen but soft at 30 cm. Replace them with asim's original files using `--replace`. Aim for 3543 px (300 dpi).
- **Hidden poster:** `another-day` stays hidden until there's a high-resolution file.
- **Hero picture:** the home page opens with `make-them-different` because the `never-regret-trying` screenshot shows its watermark. Once asim's original is in, set `HERO` in `build_html.py` back (it also sets `og:image`), update the hero's alt text, label and "No." next to it, and put `never-regret-trying` first in the `"hero"` list.
- **White strip:** `make-them-different` has a white strip about 5 mm deep along the bottom of its print file. On the home page sheet it reads as a slightly deeper paper edge at the bottom. Ask asim whether the print should be trimmed.
- **About close-up:** `img/about-detail.webp` is a crop of the full-size `paid-a-price` print file.
- **About text:** the About section (in `build_html.py`) is a stand-in until asim writes two or three sentences about themselves and the art.

## Design: the "Indigo" look

asim asked for a calmer new look with real 3D, and left the design to Claude (December 2026). Keep every change in this style unless asim asks for something else. The idea: the prints hang on an indigo-dyed (aizome) wall under one lamp, like a small gallery in a dojo. The top of `styles.css` sums it up in six lines, followed by the colour, shadow and type settings.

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

## Design options (waiting for asim's pick)

asim wasn't happy with the Indigo look and asked for 3 or 4 completely different websites, heavy on 3D, to choose from (December 2026). Four whole-shop designs live in `public/designs/`, separate from the real pages, which they don't change.

- `designs/index.html` shows the four side by side, with pictures in `designs/previews/`. The private Claude preview "KAMI design options" uses it as its front page.
- The four designs:
  - `gates/` Thousand Gates: a mountain path through vermilion shrine gates.
  - `slash/` Slash: a manga fight where each print is slashed in two.
  - `ink/` Ink: each print breaks into ink drops that swirl into the next one.
  - `crate/` Print Bin: a pine crate of prints to flip through like records.
- Each design has an `index.html`, a `style.css` that opens with a five-line summary of its idea, and a `main.js` with its Three.js scene. They share `shared/store.js` (the catalog, buy box and print panel, which work the same in all four) and `shared/tab.css` (the "All designs" tab back to the picker).
- Three.js 0.187.0 loads from jsDelivr through an import map in each page, so the preview needs internet. A cloud session that can't reach jsDelivr can test by serving the npm package's `build/` files for that address with Playwright's `page.route`.
- Add `?no3d` to a design's address to see its fallback without WebGL.
- When asim picks one, rebuild the real pages (`build_html.py`, `styles.css` and the scripts) in that style and rewrite the design section above to match. Then delete `public/designs/` so it doesn't go live.

## Checks

- **First time:** `cd tools && npm install && npx playwright install chromium`.
- **Automatic checks:** with the preview running, `node tools/site_test.js http://localhost:8000` runs 61 checks. They cover the opening, the 3D sheet and its turns, the shop grid and leaning prints, the poster page, shipping choice, phones, reduced motion, no WebGL, a missing script and script errors. Run them after any design change.
- **Screenshots:** `node tools/screenshots.js http://localhost:8000 shots home=index.html poster=poster.html#feel-it` saves desktop and phone screenshots to `shots/`.

## Going live (only when asim says so)

1. asim creates Stripe and Gelato accounts.
2. Check `size.gelatoUid` in `products.json` against Gelato's product catalog API. It's a best guess.
3. Add the environment variables in Vercel under the `kami-posters` project's Settings, then Environment Variables.
4. Resume the paused project in Vercel, run `vercel link` in this folder to connect it to `kami-posters`, then run `vercel deploy --prod`.
5. In Stripe, add a webhook for `checkout.session.completed` that points to `https://<site>/api/stripe-webhook`. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
6. Place a test order with `GELATO_ORDER_TYPE=draft` and check the draft in Gelato. Then switch the variable to `order`.
