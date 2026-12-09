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
  - `motion.js`: ink-in on scroll, zoom, page transitions.
- **Catalog:** `products.json` is the only place prices live. The pages show it and `api/checkout.js` charges from it.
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
- `add_poster.py` needs `pip3 install pillow`. Afterwards, `node tools/share_images.js http://localhost:8000` redraws the share pictures.

### Before launch

- **Low-res posters:** these came from phone screenshots about 1170 px wide, with an "iwm10kami" watermark: `never-regret-trying`, `gods-plan`, `one-disciplined-day`, `taking-time`, `over-and-over` and `who-you-have-been`. They're fine on screen but soft at 30 cm. Replace them with asim's original files using `--replace`. Aim for 3543 px (300 dpi).
- **Hidden poster:** `another-day` stays hidden until there's a high-resolution file.
- **Hero picture:** the home page opens with `make-them-different` because the `never-regret-trying` screenshot shows its watermark. Once asim's original is in, switch the `.p1` link, its image and `og:image` in `build_html.py` back.
- **White strip:** `make-them-different` has a white strip about 5 mm deep along the bottom of its print file. The hero hides it with a 2% zoom on `.p1 img`. Ask asim whether the print should be trimmed.
- **About close-up:** `img/about-detail.webp` is a crop of the full-size `paid-a-price` print file.
- **About text:** the About section (in `build_html.py`) is a stand-in until asim writes two or three sentences about themselves and the art.

## Design: the "Manga" look

asim chose this look. Keep every change in this style.

- **Colours:** a comic page with white paper, black ink and one yellow, `#ffd60a`. No other colours, no gradients, and no soft or blurred shadows. Shadows are hard black offsets only.
- **Yellow means price or buying:** the price burst, the hero and Buy buttons, the chosen shipping option, plus the logo tile and focus ring. The header button, hovers, bullets and FAQ circles stay black and white.
- **Weights:** body text and paragraphs 500, labels and links 700, headings and buttons 900.
- **Panels:** black borders 3 px, gutters 14 px. The home page opens with a slanted three-panel page.
- **Type:** Dela Gothic One for headlines and sound effects (ドン, シーン, つづく). Zen Kaku Gothic New 500/700/900 for everything else. Sentence case.
- **Comic devices**, each with one job:
  - Speech bubbles hold quotes.
  - Narration boxes hold titles.
  - The yellow star burst holds the price.
  - Dot screentone and speed lines add depth and react on hover.
- **Motion:**
  - An opening that inks in once per visit.
  - Panels ink in as they scroll into view.
  - 2.2× zoom under the pointer on the poster page.
  - Transitions between pages.
  - Respect `prefers-reduced-motion`. If `motion.js` fails, everything still shows.
- **Breakpoints:** 900 px (panels stack) and 600 px (phones). Check both.

## Checks

- **First time:** `cd tools && npm install && npx playwright install chromium`.
- **Automatic checks:** with the preview running, `node tools/manga_test.js http://localhost:8000` runs 48 checks. They cover the opening, grid, poster page, shipping choice, phones, reduced motion and script errors. Run them after any design change.
- **Screenshots:** `node tools/screenshots.js http://localhost:8000 shots home=index.html poster=poster.html#feel-it` saves desktop and phone screenshots to `shots/`.

## Going live (only when asim says so)

1. asim creates Stripe and Gelato accounts.
2. Check `size.gelatoUid` in `products.json` against Gelato's product catalog API. It's a best guess.
3. Add the environment variables in Vercel under the `kami-posters` project's Settings, then Environment Variables.
4. Resume the paused project in Vercel, run `vercel link` in this folder to connect it to `kami-posters`, then run `vercel deploy --prod`.
5. In Stripe, add a webhook for `checkout.session.completed` that points to `https://<site>/api/stripe-webhook`. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
6. Place a test order with `GELATO_ORDER_TYPE=draft` and check the draft in Gelato. Then switch the variable to `order`.
