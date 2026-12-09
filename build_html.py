"""Writes the store's HTML pages (index, poster, thanks, 404) into the folder given. Look: "Manga"."""
import os, sys

out = sys.argv[1]

# Runs before first paint: marks JS as on (so panels can start hidden), plays the opening once
# per visit, notes when a page arrives through a view transition, and shows everything anyway
# if motion.js never loads.
BOOT = """<script>
(function (d) {
  var r = d.documentElement;
  r.classList.add("js");
  try { if (!sessionStorage.getItem("kami-stamp")) { r.classList.add("stamp"); sessionStorage.setItem("kami-stamp", "1"); } } catch (e) {}
  addEventListener("pagereveal", function (e) { if (e.viewTransition) r.classList.add("vt"); });
  setTimeout(function () { if (!window.__kamiMotion) r.classList.add("no-reveal"); }, 2500);
})(document);
</script>"""

HEAD = """<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#ffffff">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Zen+Kaku+Gothic+New:wght@500;700;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="styles.css">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23000'/%3E%3Ctext x='32' y='45' font-size='38' font-weight='900' text-anchor='middle' fill='%23ffd60a' font-family='sans-serif'%3E%E7%B4%99%3C/text%3E%3C/svg%3E">
""" + BOOT

TOP = """<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="logo" href="index.html" aria-label="KAMI home"><b lang="ja" aria-hidden="true">紙</b>KAMI</a>
  <nav aria-label="Main"><a href="index.html#shop">Shop</a><a href="index.html#how">How it works</a><a href="index.html#about">About</a><a href="index.html#faq">Shipping and returns</a></nav>
  <a class="btn" href="index.html#shop">Shop the prints</a>
</header>"""

FOOT = """<footer class="foot">
  <div class="end"><b lang="ja">つづく</b><span>To be continued on your wall</span></div>
  <nav aria-label="Footer"><a href="index.html#shop">Shop</a><a href="index.html#how">How it works</a><a href="index.html#about">About</a><a href="index.html#faq">Shipping and returns</a></nav>
  <small>© <span id="yr">2026</span> KAMI. Prints made to order.</small>
</footer>
<script src="motion.js" defer></script>
<script src="app.js" defer></script>"""

TAIL = '<span class="tail" aria-hidden="true"></span>'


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


page("index.html", "KAMI | Your training arc starts here. Samurai ink art prints", """<main id="main">
<div class="page">
  <a class="p1" href="poster.html#make-them-different" aria-label="See the print Make Them Different"><img src="img/make-them-different.webp" srcset="img/make-them-different-sm.webp 700w, img/make-them-different.webp 1400w" sizes="(max-width: 900px) 100vw, 50vw" alt="Make Them Different print: a swordsman crouching on a battlefield hillside beside a resting companion" width="1400" height="1400" fetchpriority="high"></a>
  <div class="right">
    <div class="layer p2"><div class="in">
      <div class="say-head"><div class="narr"><h1>Your training arc starts here</h1>
      <p class="lede">Samurai ink prints with the lines that get you moving. 30 × 30 cm, made to order, free shipping across Australia.</p></div></div>
    </div></div>
    <div class="layer p3"><div class="in">
      <div class="lines" aria-hidden="true"></div>
      <div class="burst"><span><b data-price>A$35</b><small>each</small></span></div>
      <div class="sfx" lang="ja" aria-hidden="true">ドン</div>
      <div class="cta"><a class="btn big" href="#shop">Shop the prints</a></div>
    </div></div>
  </div>
</div>

<section id="shop">
  <div class="title"><h2>Pick your panel</h2><p><span data-count>Thirteen</span> prints, 30 × 30 cm, A$35 each. Free shipping across Australia, A$15 to the rest of the world.</p></div>
  <ul class="grid" id="grid"></ul>
</section>

<section id="how">
  <div class="title"><h2>How it works</h2></div>
  <div class="strip ink">
    <div class="layer k1"><div class="in"></div></div>
    <div class="layer k2"><div class="in"></div></div>
    <div class="layer k3"><div class="in"><div class="lines" aria-hidden="true"></div></div></div>
    <div class="step s1"><span class="n">1</span><div class="txt"><h3>Pick a print</h3><p>Every print is 30 × 30 cm on 200 gsm matte paper and costs A$35. Checkout is handled by Stripe.</p></div></div>
    <div class="step s2"><span class="n">2</span><div class="txt"><h3>We print it for you</h3><p>Made after you order, by a print partner close to you. Nothing sits in a warehouse.</p></div></div>
    <div class="step s3"><span class="n">3</span><div class="txt"><h3>It lands at your door</h3><p>Free across Australia in 5 to 8 business days. A$15 everywhere else, with tracking.</p></div></div>
  </div>
</section>

<section id="about">
  <div class="title"><h2>About KAMI</h2></div>
  <div class="duo ink">
    <div class="pnl tone"><div class="narr"><p>KAMI is the Japanese word for paper. Each print pairs Japanese ink art with one line worth reading on the mornings you'd rather not.</p></div></div>
    <div class="pnl detail" role="img" aria-label="Close-up of the ink on Paid a Price"></div>
  </div>
</section>

<section id="faq">
  <div class="title"><h2>Shipping and returns</h2></div>
  <div class="qs">
    <details><summary>How long will my print take?</summary><p>Prints are usually made within 2 to 3 business days of your order. Most arrive within 5 to 8 business days in Australia and 5 to 12 business days elsewhere. You'll get a tracking link by email once it ships.</p></details>
    <details><summary>Where do you ship?</summary><p>Australia, the US, the UK, Canada, New Zealand, most of Europe and much of Asia. Your print is made in or near your country, so it doesn't fly halfway around the world. Shipping is free in Australia and A$15 everywhere else.</p></details>
    <details><summary>What size and paper are the prints?</summary><p>Every print is 30 × 30 cm (12 × 12 in) on 200 gsm matte paper with a soft, non-reflective finish. Prints come unframed and fit a standard 30 × 30 cm square frame.</p></details>
    <details><summary>What if it arrives damaged?</summary><p>Email a photo within 14 days of delivery and we'll print and send a new one at no cost. Because every print is made to order, we can't take returns for a change of mind.</p></details>
  </div>
</section>
</main>""", extra_head="""<meta name="claude:search" content="A shop for Japanese samurai ink art prints with motivational quotes, laid out like a page of black and white manga: thick black panel borders with white gutters and a slanted gutter, dot screentone shading, speed lines, a narration box headline, speech bubbles holding the quotes, a yellow starburst price sticker, a big ドン sound effect and a つづく (to be continued) footer.">
<meta name="description" content="Samurai ink art prints with the lines that get you moving. 30 × 30 cm, made to order, free shipping in Australia.">
<meta property="og:title" content="KAMI | Your training arc starts here">
<meta property="og:description" content="Samurai ink art prints, 30 × 30 cm, made to order. Free shipping in Australia.">
<meta property="og:image" content="img/make-them-different-og.jpg">""")

page("poster.html", "Print | KAMI", """<main class="product" id="main">
  <div class="pwrap" id="product">
    <div class="art-col">
      <div class="art" id="stage"><img id="p-img" alt="" width="1400" height="1400"></div>
      <div class="burst" aria-hidden="true"><span><b data-price>A$35</b><small>30 × 30 cm</small></span></div>
      <p class="hint" aria-hidden="true">Point at the print to see the ink up close</p>
    </div>
    <script>(function(){var s=location.hash.slice(1).replace(/[^a-z-]/g,"");if(s)document.getElementById("p-img").src="img/"+s+"-sm.webp";})();</script>
    <div class="buy-col enter" id="buy-col">
      <a class="back" href="index.html#shop">All prints</a>
      <div class="narr title-box"><p class="pno" id="p-no"></p><h1 id="p-title"></h1></div>
      <div class="bubble big"><p id="p-quote"></p>""" + TAIL + """</div>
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
  <section class="more">
    <div class="title"><h2>More prints</h2><a class="link" href="index.html#shop">See all prints</a></div>
    <ul class="grid four" id="more"></ul>
  </section>
</main>""")

page("thanks.html", "Thank you | KAMI", """<main class="center" id="main">
  <div class="splash">
    <div class="lines" aria-hidden="true"></div>
    <div class="burst" aria-hidden="true"><span><b>Thank you</b></span></div>
    <div class="narr"><h1>Order received</h1><p>Your receipt is on its way to your inbox, and you'll get a tracking link as soon as your print ships.</p></div>
    <a class="btn big" href="index.html#shop">Back to the prints</a>
  </div>
</main>""", extra_head='<meta name="robots" content="noindex">')

page("404.html", "Page not found | KAMI", """<main class="center" id="main">
  <div class="splash tone">
    <div class="sfx quiet" lang="ja" aria-hidden="true">シーン</div>
    <div class="narr"><h1>Page not found</h1><p>This page doesn't exist, but the prints do.</p></div>
    <a class="btn big" href="index.html#shop">See the prints</a>
  </div>
</main>""", extra_head='<meta name="robots" content="noindex">')

print("pages written")
