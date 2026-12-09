"""Writes the store's HTML pages (index, poster, thanks, 404) into the folder given. Look: "Indigo"."""
import os, sys

out = sys.argv[1]

# Runs before first paint: marks JS as on, plays the home page's opening once per visit, notes when a
# page arrives through a view transition, and shows everything anyway if motion.js never loads.
BOOT = """<script>
(function (d) {
  var r = d.documentElement;
  r.classList.add("js");
  try { if (!sessionStorage.getItem("kami-stamp")) { r.classList.add("stamp"); sessionStorage.setItem("kami-stamp", "1"); } } catch (e) {}
  addEventListener("pagereveal", function (e) { if (e.viewTransition) r.classList.add("vt"); });
  setTimeout(function () { if (!window.__kamiMotion) r.classList.add("no-reveal"); }, 2500);
})(document);
</script>"""

# The tab icon: the vermilion seal with 紙 (kami, paper) in it.
ICON = (
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E"
    "%3Crect width='64' height='64' rx='6' fill='%23b8392a'/%3E"
    "%3Ctext x='32' y='45' font-size='38' text-anchor='middle' fill='%23f2eee4' font-family='sans-serif'%3E%E7%B4%99%3C/text%3E%3C/svg%3E"
)

HEAD = f"""<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#1f3157">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Sofia+Sans+Extra+Condensed:wght@600&family=Zen+Kaku+Gothic+New:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="styles.css">
<link rel="icon" href="{ICON}">
""" + BOOT

# Line icons (chevrons), drawn like the rest of the type: thin and plain.
LEFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>'
RIGHT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>'

LOGO = '<a class="logo" href="index.html" aria-label="KAMI home"><b lang="ja" aria-hidden="true">紙</b><span>KAMI</span></a>'
LINKS = '<a href="index.html#shop">Shop</a><a href="index.html#how">How it works</a><a href="index.html#about">About</a><a href="index.html#faq">Shipping and returns</a>'

TOP = f"""<a class="skip" href="#main">Skip to content</a>
<header class="top">
  {LOGO}
  <nav aria-label="Main">{LINKS}</nav>
  <a class="btn ghost" href="index.html#shop">Shop the prints</a>
</header>"""

FOOT = f"""<footer class="foot">
  {LOGO}
  <nav aria-label="Footer">{LINKS}</nav>
  <small>© <span id="yr">2026</span> KAMI. Japanese ink art prints, made to order.</small>
</footer>
<script src="motion.js" defer></script>
<script src="app.js" defer></script>"""


def page(name, title, body, extra_head=""):
    html = f"""<!doctype html>
<html lang="en">
<head>
{HEAD}
<title>{title}</title>
{extra_head}
</head>
<body>
{TOP}
{body}
{FOOT}
</body>
</html>
"""
    open(os.path.join(out, name), "w").write(html)


# The first print on the sheet. It should be one of the sharp prints listed under "hero" in products.json.
HERO = "make-them-different"

page("index.html", "KAMI | Your training arc starts here. Samurai ink art prints", f"""<main id="main">
<section class="hero" aria-labelledby="hero-title">
  <div class="hero-text">
    <h1 id="hero-title">Your training arc starts here</h1>
    <p class="lede">Samurai ink prints with the lines that get you moving. 30 × 30 cm, made to order, free shipping across Australia.</p>
    <p class="cta"><a class="btn big" href="#shop">Shop the prints</a></p>
  </div>
  <div class="hero-stage" data-sheet>
    <div class="scene">
      <a class="fallback" href="poster.html#{HERO}" aria-label="See the print Make Them Different"><img src="img/{HERO}.webp" srcset="img/{HERO}-sm.webp 700w, img/{HERO}.webp 1400w" sizes="(max-width: 900px) 70vw, 34vw" alt="Make Them Different print: a swordsman crouching on a battlefield hillside beside a resting companion" width="1400" height="1400" fetchpriority="high"></a>
      <p class="seal"><b data-price>A$35</b><span>each</span></p>
    </div>
    <div class="sheet-bar">
      <p class="sheet-cap"><a href="poster.html#{HERO}"><span class="no">No. 10</span><span class="t">Make Them Different</span></a></p>
      <div class="turns">
        <button class="turn prev" type="button" aria-label="Previous print">{LEFT}</button>
        <button class="turn next" type="button" aria-label="Next print">{RIGHT}</button>
      </div>
    </div>
  </div>
</section>

<section class="sec" id="shop">
  <div class="head"><h2>Pick your print</h2><p><span data-count>Thirteen</span> prints, 30 × 30 cm, <span data-price>A$35</span> each. Free shipping across Australia, A$15 to the rest of the world.</p></div>
  <ul class="grid" id="grid"></ul>
</section>

<section class="sec" id="how">
  <div class="head"><h2>How it works</h2></div>
  <ol class="steps">
    <li><span class="n" aria-hidden="true">1</span><h3>Pick a print</h3><p>Every print is 30 × 30 cm on 200 gsm matte paper and costs A$35. Checkout is handled by Stripe.</p></li>
    <li><span class="n" aria-hidden="true">2</span><h3>We print it for you</h3><p>Made after you order, by a print partner close to you. Nothing sits in a warehouse.</p></li>
    <li><span class="n" aria-hidden="true">3</span><h3>It lands at your door</h3><p>Free across Australia in 5 to 8 business days. A$15 everywhere else, with tracking.</p></li>
  </ol>
</section>

<section class="sec" id="about">
  <div class="head"><h2>About KAMI</h2></div>
  <div class="about">
    <p class="about-text">KAMI is the Japanese word for paper. Each print pairs Japanese ink art with one line worth reading on the mornings you'd rather not.</p>
    <figure class="detail"><img src="img/about-detail.webp" alt="Close-up of the brushwork on the print Paid a Price" width="1200" height="632" loading="lazy" decoding="async"><figcaption>Paid a Price, up close</figcaption></figure>
  </div>
</section>

<section class="sec" id="faq">
  <div class="head"><h2>Shipping and returns</h2></div>
  <div class="qs">
    <details><summary>How long will my print take?</summary><p>Prints are usually made within 2 to 3 business days of your order. Most arrive within 5 to 8 business days in Australia and 5 to 12 business days elsewhere. You'll get a tracking link by email once it ships.</p></details>
    <details><summary>Where do you ship?</summary><p>Australia, the US, the UK, Canada, New Zealand, most of Europe and much of Asia. Your print is made in or near your country, so it doesn't fly halfway around the world. Shipping is free in Australia and A$15 everywhere else.</p></details>
    <details><summary>What size and paper are the prints?</summary><p>Every print is 30 × 30 cm (12 × 12 in) on 200 gsm matte paper with a soft, non-reflective finish. Prints come unframed and fit a standard 30 × 30 cm square frame.</p></details>
    <details><summary>What if it arrives damaged?</summary><p>Email a photo within 14 days of delivery and we'll print and send a new one at no cost. Because every print is made to order, we can't take returns for a change of mind.</p></details>
  </div>
</section>
</main>""", extra_head=f"""<meta name="claude:search" content="A shop for Japanese samurai ink art prints with motivational quotes, set on a deep indigo wall like a quiet gallery at night. The home page opens on one print drawn as a real sheet of paper in 3D: it leans toward the pointer, bends a little, casts its shadow on the wall and turns over to show the next print. The prints in the shop tilt toward the pointer, and a small vermilion seal carries the price.">
<meta name="description" content="Samurai ink art prints with the lines that get you moving. 30 × 30 cm, made to order, free shipping in Australia.">
<meta property="og:title" content="KAMI | Your training arc starts here">
<meta property="og:description" content="Samurai ink art prints, 30 × 30 cm, made to order. Free shipping in Australia.">
<meta property="og:image" content="img/{HERO}-og.jpg">
<script src="sheet.js" defer></script>""")

page("poster.html", "Print | KAMI", f"""<main class="product" id="main">
  <div class="pwrap" id="product">
    <a class="back" href="index.html#shop">{LEFT}All prints</a>
    <div class="art-col">
      <div class="art" id="stage"><div class="leaf"><img id="p-img" alt="" width="1400" height="1400"></div></div>
      <p class="hint" aria-hidden="true">Point at the print to see the ink up close</p>
    </div>
    <script>(function(){{var s=location.hash.slice(1).replace(/[^a-z-]/g,"");if(s)document.getElementById("p-img").src="img/"+s+"-sm.webp";}})();</script>
    <div class="buy-col enter" id="buy-col">
      <p class="pno num" id="p-no"></p>
      <h1 id="p-title"></h1>
      <p class="quote" id="p-quote"></p>
      <div class="field"><span class="field-label">Size</span><p class="one-size" id="p-size"></p></div>
      <div class="field"><span class="field-label" id="ship-label">Ship to</span><div class="options" id="p-ship" role="radiogroup" aria-labelledby="ship-label"></div></div>
      <button class="btn big buy" id="p-buy" type="button"><span class="spin" aria-hidden="true"></span><span class="idle">Buy for&nbsp;<span class="num" id="p-price"></span></span><span class="busy">Opening checkout</span></button>
      <p class="msg" id="p-msg" role="status"></p>
      <ul class="notes">
        <li>200 gsm matte paper, sent unframed</li>
        <li>Fits a standard 30 × 30 cm frame</li>
        <li>Made when you order it, close to where you live</li>
        <li>Arrived damaged? We'll send a new one</li>
      </ul>
    </div>
  </div>
  <section class="sec more">
    <div class="head"><h2>More prints</h2><a class="link" href="index.html#shop">See all prints</a></div>
    <ul class="grid four" id="more"></ul>
  </section>
</main>""")

# Thank-you: a sheet of paper on the wall with the red 済 ("done") stamp used on paid receipts in Japan.
page("thanks.html", "Thank you | KAMI", """<main class="note" id="main">
  <div class="note-in">
    <div class="slip" aria-hidden="true"><span class="stamp-mark" lang="ja">済</span></div>
    <div class="note-text">
      <h1>Order received</h1>
      <p>Your receipt is on its way to your inbox, and you'll get a tracking link as soon as your print ships.</p>
      <a class="btn big" href="index.html#shop">Back to the prints</a>
    </div>
  </div>
</main>""", extra_head='<meta name="robots" content="noindex">')

# Not found: a blank sheet hangs where a print should be.
page("404.html", "Page not found | KAMI", """<main class="note" id="main">
  <div class="note-in">
    <div class="slip blank" aria-hidden="true"></div>
    <div class="note-text">
      <h1>Page not found</h1>
      <p>This page doesn't exist, but the prints do.</p>
      <a class="btn big" href="index.html#shop">See the prints</a>
    </div>
  </div>
</main>""", extra_head='<meta name="robots" content="noindex">')

print("pages written")
