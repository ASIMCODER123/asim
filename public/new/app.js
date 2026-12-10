// KAMI: the pages, the routes between them, the shop and the buy box.
// Every page lives in this one document under a plain #name (#shop, #about, #shipping, #<print-slug>),
// so the WebGL ink in ink.js can carry a print from one page to the next. Without ink.js everything
// still works: the plain pictures show, and the ink between pages becomes a CSS wipe.

const doc = document;
const root = doc.documentElement;
const base = doc.querySelector('meta[name="kami-base"]')?.content ?? "../";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(pointer: fine)").matches;
const $ = (s, el = doc) => el.querySelector(s);
const $$ = (s, el = doc) => [...el.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
const say = (n) => WORDS[n] || String(n);
const IG = { handle: "@iwm10kami_", url: "https://www.instagram.com/iwm10kami_/" };
const igLink = (text, cls = "link") => `<a class="${cls}" href="${IG.url}" target="_blank" rel="noopener">${text}</a>`;

window.__kami = true;

const view = $("#view");
const cover = $("#cover");
const card = $("#card");
const menu = $("#menu");
const menuBtn = $(".menu-btn");

// ---------- The catalog ----------
let cat, posters, bySlug, order;
const price = () => cat.size.price;
const money = (n) => (n ? `A$${n}` : "Free");
const pic = (slug, small) => `${base}img/${slug}${small ? "-sm" : ""}.webp`;
const zone = (id) => cat.shipping.find((z) => z.id === id);
const prints = (n) => `${n} ${n === 1 ? "print" : "prints"}`;
// ---------- The basket, kept in this browser ----------
// One shipping fee covers the whole order, so several prints cost the same to send as one.
const MAX_QTY = 10;
const bag = {
  items() {
    let v = [];
    try { v = JSON.parse(store.get("kami-bag") || "[]"); } catch {}
    if (!Array.isArray(v) || !bySlug) return [];
    const seen = new Set();
    return v
      .filter((x) => x && bySlug.has(x.slug) && !seen.has(x.slug) && seen.add(x.slug))
      .map((x) => ({ slug: x.slug, qty: clamp(Math.round(Number(x.qty)) || 1, 1, MAX_QTY) }));
  },
  save(list) { store.set("kami-bag", JSON.stringify(list)); paintBag(); },
  qty(slug) { return bag.items().find((x) => x.slug === slug)?.qty || 0; },
  add(slug) {
    const list = bag.items();
    const it = list.find((x) => x.slug === slug);
    if (it) it.qty = Math.min(MAX_QTY, it.qty + 1);
    else list.push({ slug, qty: 1 });
    bag.save(list);
  },
  set(slug, qty) {
    bag.save(bag.items().map((x) => (x.slug === slug ? { slug, qty: clamp(qty, 0, MAX_QTY) } : x)).filter((x) => x.qty > 0));
  },
  clear() { bag.save([]); },
  count() { return bag.items().reduce((s, x) => s + x.qty, 0); },
};
// The "Basket" links in the header and the menu show only once something is in it.
function paintBag(bump) {
  const n = bag.count();
  for (const a of $$("[data-bag]")) {
    a.hidden = !n;
    $("[data-bag-n]", a).textContent = String(n);
    a.setAttribute("aria-label", `Basket, ${prints(n)}`);
    if (bump && !reduce) { a.classList.remove("bump"); void a.offsetWidth; a.classList.add("bump"); }
  }
}

const shipHTML = () => `<fieldset class="ship">
  <legend>Ship to</legend>
  <div class="opts">
    ${cat.shipping.map((z) => `<label class="opt"><input type="radio" name="ship" value="${esc(z.id)}"><b>${esc(z.label)}</b><span>${z.price ? money(z.price) : "Free"}, ${esc(z.note)}</span></label>`).join("")}
  </div>
</fieldset>`;
// Ticks the shipping choice this browser made last time (or the first one).
function pickShip(el) {
  const radios = $$('input[name="ship"]', el);
  const saved = store.get("kami-ship");
  const r = radios.find((x) => x.value === saved) || radios[0];
  if (r) r.checked = true;
  return () => zone($('input[name="ship"]:checked', el)?.value) || cat.shipping[0];
}

// Asks the server for a Stripe checkout page. Locally (and until payments are set up) there is no server,
// so it answers with a short note instead.
async function checkout(body) {
  let text = "Checkout isn't switched on yet. It goes live once payments are set up.";
  try {
    const r = await fetch(base + "api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.url) return { url: j.url };
    if ([400, 502, 503].includes(r.status) && typeof j.error === "string") text = j.error;
  } catch {}
  return { text };
}
const setBusy = (btn, on) => {
  if (on) btn.setAttribute("aria-busy", "true"); else btn.removeAttribute("aria-busy");
  $("[data-idle]", btn).hidden = on;
  $("[data-busy]", btn).hidden = !on;
};

async function load() {
  const r = await fetch(base + "products.json");
  if (!r.ok) throw new Error("catalog " + r.status);
  cat = await r.json();
  posters = cat.posters.filter((p) => !p.hidden);
  bySlug = new Map(posters.map((p) => [p.slug, p]));
  const hero = (cat.hero || []).filter((s) => bySlug.has(s));
  order = [...hero.map((s) => bySlug.get(s)), ...posters.filter((p) => !hero.includes(p.slug))];
}

// ---------- Pages ----------
// A print in a grid. A big one spans two columns and two rows, with its line under it.
// sizes says how wide the card shows, so phones and 2x screens get the 1400 px file only where it's needed.
const cardHTML = (p, { big = false, sizes = "(max-width: 600px) 46vw, 23vw" } = {}) => `<li class="card${big ? " card-big" : ""}"><a href="#${esc(p.slug)}" data-fly="${esc(p.slug)}">
  <span class="card-img"><img srcset="${pic(p.slug, true)} 700w, ${pic(p.slug)} 1400w" sizes="${big ? "(max-width: 600px) 92vw, 46vw" : sizes}" src="${pic(p.slug, true)}" data-gl="card" alt="${esc(p.title)}: ${esc(p.quote)}" width="700" height="700" loading="lazy" decoding="async"></span>
  <span class="card-meta"><span class="card-t">${esc(p.title)}</span><span class="card-no num">No. ${esc(p.no)}</span>${big ? `<span class="card-q">${esc(p.quote)}</span>` : ""}</span>
</a></li>`;

// All the prints on the home page, laid out like the gallery grid on 21st.dev: each five prints make a block
// of one big print beside four small ones, the big one on the left, then on the right. The big ones are the
// catalog's "featured" prints; the rest follow in the usual order. (On phones a block is the big print
// across the screen with two rows of two, above or below it.)
function gridHTML() {
  const feat = (cat.featured || []).map((s) => bySlug.get(s)).filter(Boolean);
  const rest = order.filter((p) => !feat.includes(p));
  return posters.map((_, i) => {
    const whole = Math.floor(i / 5) * 5 + 5 <= posters.length;
    const big = whole && (Math.floor(i / 5) % 2 ? i % 5 === 2 : i % 5 === 0);
    const p = (big ? feat.shift() : rest.shift()) || feat.shift() || rest.shift();
    return cardHTML(p, { big });
  }).join("");
}

// The buy buttons fill with liquid when you point at them, press them or while checkout opens: ink rising in
// an outlined button, paper rising in a black one (adapted from 21st.dev's Liquid Button).
const LIQ = `<span class="liq" aria-hidden="true"></span>`;
const ARROW = `<svg class="arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>`;

// The featured prints first, then the rest by No.
const featured = () => [...new Set([...(cat.featured || []).filter((x) => bySlug.has(x)).map((x) => bySlug.get(x)), ...order])];

// Where each print in the stack lies, from the top one down: how far it's pushed (% of a print) and turned
const PILE = [[0, 0, -2], [3, -2.5, 3], [-3.5, 1.5, -5], [2.5, 3, 6.5], [-2, -3, -8], [4, 1.5, 9]];

function homeHTML() {
  const n = posters.length;
  const deck = featured().slice(0, 6);
  const first = deck[0];
  const sheet = bySlug.get("the-life-you-want") || order[0];
  const facts = ["Made to order", esc(cat.size.label), "200 gsm matte paper", "Printed near you", "Tracked to your door", `${n} prints`];
  return `
<section class="dh" aria-labelledby="home-t">
  <div class="dh-head">
    <p class="dh-kicker">${n} Japanese ink prints</p>
    <h1 class="dh-title d" id="home-t" tabindex="-1">Prints for your training arc</h1>
  </div>
  <div class="deck" data-deck>
    <ol class="deck-cards" aria-label="Featured prints">
      ${deck.map((p, i) => `<li class="deck-card" style="--d:${deck.length - 1 - i}"><a href="#${esc(p.slug)}" data-fly="${esc(p.slug)}" draggable="false"><img srcset="${pic(p.slug, true)} 700w, ${pic(p.slug)} 1400w" sizes="(max-width: 900px) 92vw, min(46vw, 64vh, 620px)" src="${pic(p.slug, true)}" alt="${esc(p.title)}: ${esc(p.quote)}" width="700" height="700" ${i > 1 ? `loading="lazy" ` : ""}decoding="async" draggable="false"></a></li>`).join("")}
    </ol>
    <div class="deck-ctl">
      <button class="deck-arrow" type="button" data-prev aria-label="Previous print">${ARROW}</button>
      <span class="deck-count num"><span data-k>01</span> / ${String(deck.length).padStart(2, "0")}</span>
      <span class="deck-bar" aria-hidden="true"><i></i></span>
      <button class="deck-arrow" type="button" data-next aria-label="Next print">${ARROW}</button>
    </div>
  </div>
  <div class="dh-foot">
    <div class="dh-now" aria-live="polite">
      <p class="dh-no"><span data-no>No. ${esc(first.no)}</span> <span data-t>${esc(first.title)}</span></p>
      <p class="dh-q" data-q>${esc(first.quote)}</p>
    </div>
    <div class="dh-btns"><a class="btn" href="#shop">Shop all ${n} prints</a><a class="btn btn-line" href="#${esc(first.slug)}" data-fly="${esc(first.slug)}" data-see>See this print</a></div>
  </div>
</section>

<section class="ticker band" aria-label="Every print">
  <p class="sr">Every print is made to order, ${esc(cat.size.label)} on 200 gsm matte paper, printed near you and tracked to your door.</p>
  <div class="ticker-run" aria-hidden="true"><div class="ticker-track">${[...facts, ...facts].map((f) => `<span>${f}</span>`).join("")}</div></div>
</section>

<section class="all" aria-labelledby="all-t">
  <div class="all-head">
    <h2 class="d" id="all-t">${say(n)} prints</h2>
    <p class="quiet">Each one ${esc(cat.size.label)} on 200 gsm matte paper, ${money(price())}, printed when you order it.</p>
  </div>
  <ol class="all-list">${gridHTML()}</ol>
  <a class="btn" href="#shop">Open the shop</a>
</section>

<section class="made" aria-labelledby="made-t">
  <div class="made-art"><div class="sheet-box"><img src="${pic(sheet.slug)}" data-gl="sheet" data-low="${pic(sheet.slug, true)}" alt="The print ${esc(sheet.title)}: ${esc(sheet.quote)}" width="1400" height="1400" loading="lazy" decoding="async"></div></div>
  <div class="made-text">
    <h2 class="d" id="made-t">Printed when you order it</h2>
    <dl class="facts">
      <div><dt>Size</dt><dd class="big">${esc(cat.size.label)}</dd><dd>Fits a standard square frame. Sent unframed.</dd></div>
      <div><dt>Paper</dt><dd class="big">200 gsm</dd><dd>Matte, with a soft, non-reflective finish.</dd></div>
      <div><dt>Made</dt><dd class="big">2 to 3 days</dd><dd>Printed after you order, by a print partner close to you.</dd></div>
      <div><dt>Sent</dt><dd class="big">Tracked</dd><dd>You get a tracking link by email when it ships.</dd></div>
    </dl>
    <a class="btn" href="#shop">Pick your print</a>
  </div>
</section>`;
}

function shopHTML() {
  const n = posters.length;
  const tip = finePointer ? "Drag to look around. Click a print to open it." : "Drag to look around. Tap a print to open it.";
  return `
<section class="shop">
  <div class="shop-bar">
    <h1 tabindex="-1">${say(n)} prints, ${money(price())} each</h1>
    <div class="views" role="group" aria-label="Show the prints as">
      <button type="button" data-view="wall" aria-pressed="true">Wall</button>
      <button type="button" data-view="list" aria-pressed="false">Grid</button>
    </div>
  </div>
  <div class="wall" tabindex="0" role="region" aria-label="Wall of prints. Use the arrow keys to look around, or Tab to go through the prints.">
    <p class="wall-hint" aria-hidden="true">${tip}</p>
    <ul class="wall-links sr">
      ${posters.map((p) => `<li><a href="#${esc(p.slug)}" data-fly="${esc(p.slug)}" data-slug="${esc(p.slug)}"><img src="${pic(p.slug, true)}" alt="" width="700" height="700" loading="lazy" decoding="async"><b>${esc(p.title)}</b><span class="quiet">No. ${esc(p.no)}, ${money(price())}</span></a></li>`).join("")}
    </ul>
  </div>
  <ol class="list" aria-label="All prints">
    ${posters.map((p) => `<li><a href="#${esc(p.slug)}" data-fly="${esc(p.slug)}">
      <span class="pl-img"><img srcset="${pic(p.slug, true)} 700w, ${pic(p.slug)} 1400w" sizes="(max-width: 600px) 46vw, (max-width: 1599px) 30vw, 23vw" src="${pic(p.slug, true)}" alt="${esc(p.title)}: ${esc(p.quote)}" width="700" height="700" loading="lazy" decoding="async"></span>
      <span class="pl-meta"><span class="num">No. ${esc(p.no)}</span><span class="num">${money(price())}</span></span>
    </a></li>`).join("")}
  </ol>
  <div class="wall-label" aria-hidden="true"><b></b><span></span></div>
  <div class="wall-ring" aria-hidden="true"></div>
</section>`;
}

// The print on a wall, drawn to scale in centimetres: viewBox units are cm, y = 0 is 150 cm above the floor.
// The sideboard is 75 cm high and the print hangs 25 cm above it. Things on the sideboard sit in front of
// the wall, so they shift a little against it as the pointer moves (.room-near).
const roomHTML = (p) => `<section class="room" aria-labelledby="room-t">
  <div class="room-head">
    <h2 class="d" id="room-t">On your wall</h2>
    <p>Drawn to scale: ${esc(cat.size.label)}, hung above a sideboard 75 cm high.</p>
  </div>
  <figure class="room-view" data-room>
    <svg class="room-svg" viewBox="-80 0 160 90" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Line drawing of ${esc(p.title)} hung on a wall above a sideboard with a lamp, two books and a vase of blossom, to scale">
      <g class="room-far">
        <rect x="-13.6" y="21.4" width="30" height="30" fill="#000" opacity=".1"/>
        <rect x="-15.2" y="19.8" width="30.4" height="30.4" fill="#fff"/>
        <image href="${pic(p.slug, true)}" x="-15" y="20" width="30" height="30" preserveAspectRatio="xMidYMid slice"/>
        <path class="l dim" d="M-18.5 20H-20.5M-19.5 20V50M-18.5 50H-20.5"/>
      </g>
      <g class="room-near">
        <rect x="-61" y="74.6" width="122" height="2.6" fill="currentColor"/>
        <path class="l" d="M-59 77.2V92M59 77.2V92M-20 77.2V92M20 77.2V92M-23.5 80.5v5M16.5 80.5v5M23.5 80.5v5"/>
        <path fill="currentColor" d="M-41 74.6C-43.6 70.6-43 65-39 61.6H-35C-31 65-30.4 70.6-33 74.6Z"/>
        <path class="l" d="M-37 61.6V52"/>
        <path class="l s" d="M-42.5 37.5H-31.5L-28 52H-46Z"/>
        <path class="l s" d="M6 74.6V71.4H27V74.6ZM8.5 71.4V68.9H25V71.4Z"/>
        <ellipse cx="17" cy="67.6" rx="3" ry="1.3" fill="currentColor"/>
        <path fill="currentColor" d="M31.2 74.6C29.6 69 30.2 61.8 33.6 58.2V53.4H36.4V58.2C39.8 61.8 40.4 69 38.8 74.6Z"/>
        <path class="l t" d="M35 53.4C34.2 46 31.8 39.5 26.5 33.6M32.2 43.2C35.6 39.6 39.6 37.6 44 36.8M28.6 36C27.4 32.4 27.2 29.4 28 26.4M39.4 38.2C40.8 35 42.8 32.8 45.4 31.6"/>
        <g fill="currentColor"><circle cx="26.5" cy="33.6" r=".9"/><circle cx="28" cy="26.4" r=".8"/><circle cx="44" cy="36.8" r=".9"/><circle cx="45.4" cy="31.6" r=".75"/><circle cx="30.2" cy="38.6" r=".6"/><circle cx="41.6" cy="34.4" r=".6"/></g>
      </g>
    </svg>
    <figcaption class="room-dim num">${esc(cat.size.label)}</figcaption>
  </figure>
</section>`;

function printHTML(p) {
  const n = posters.length, i = posters.indexOf(p);
  const more = [...new Set([1, 2, 3].map((k) => posters[(i + k) % n]))].filter((q) => q !== p);
  const tip = finePointer ? "Point at the print to see the ink up close" : "";
  return `
<article class="print">
  <div class="print-art">
    <div class="sheet-box"><img src="${pic(p.slug)}" data-gl="sheet" data-low="${pic(p.slug, true)}" data-loupe alt="${esc(p.title)} print: ${esc(p.quote)}" width="1400" height="1400" decoding="async"></div>
    ${tip ? `<p class="print-hint" data-gl-only data-arrive>${tip}</p>` : ""}
  </div>
  <div class="print-info" data-arrive>
    <p class="print-no">No. ${esc(p.no)} of ${n}</p>
    <h1 class="print-t d" tabindex="-1">${esc(p.title)}</h1>
    <p class="print-q">${esc(p.quote)}</p>
    <div class="buy">
      <div class="buy-row"><p class="size">${esc(cat.size.label)}<span>${esc(cat.size.note)}</span></p><span class="stamp num">${money(price())}</span></div>
      ${shipHTML()}
      <p class="total"><span data-total-note></span><span class="num" data-total></span></p>
      <div class="buy-btns">
        <button class="btn buy-btn" type="button" data-add>${LIQ}<span class="lbl">Add to basket</span></button>
        <button class="btn btn-line buy-btn" type="button" data-buy>${LIQ}<span class="lbl"><span data-idle>Buy now</span><span data-busy hidden>Opening checkout</span>${ARROW}</span></button>
      </div>
      <p class="msg" role="status" data-msg></p>
    </div>
    <ul class="notes">
      <li>200 gsm matte paper, sent unframed</li>
      <li>Fits a standard ${esc(cat.size.label)} frame</li>
      <li>Made when you order it, close to where you live</li>
      <li>One shipping fee per order, however many prints</li>
      <li>Arrived damaged? We'll send a new one</li>
    </ul>
  </div>
</article>
${roomHTML(p)}
<nav class="more" aria-labelledby="more-t">
  <div class="more-head"><h2 class="d" id="more-t">More prints</h2><a class="link" href="#shop">See all ${n}</a></div>
  <ol class="more-list">${more.map((q) => cardHTML(q, { sizes: "(max-width: 600px) 30vw, 31vw" })).join("")}</ol>
</nav>`;
}

function basketHTML() {
  return `
<section class="bag-page">
  <h1 class="d" tabindex="-1">Your basket</h1>
  <div class="bag-box"></div>
</section>`;
}

const bagItemHTML = (p, qty) => `<li class="bag-item" data-slug="${esc(p.slug)}">
  <a class="bag-img" href="#${esc(p.slug)}" data-fly="${esc(p.slug)}" tabindex="-1" aria-hidden="true"><img src="${pic(p.slug, true)}" alt="" width="700" height="700" loading="lazy" decoding="async"></a>
  <div class="bag-info">
    <p class="bag-no">No. ${esc(p.no)}</p>
    <a class="bag-t d" href="#${esc(p.slug)}" data-fly="${esc(p.slug)}">${esc(p.title)}</a>
    <p class="bag-size">${esc(cat.size.label)}, ${money(price())} each</p>
    <div class="bag-ctl">
      <div class="qty" role="group" aria-label="How many ${esc(p.title)} prints">
        <button type="button" data-step="-1" aria-label="One fewer"${qty <= 1 ? " disabled" : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button>
        <output class="num" aria-live="polite">${qty}</output>
        <button type="button" data-step="1" aria-label="One more"${qty >= MAX_QTY ? " disabled" : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg></button>
      </div>
      <button type="button" class="bag-x" data-remove>Remove</button>
    </div>
  </div>
  <p class="bag-p num" data-line>${money(price() * qty)}</p>
</li>`;

// What a KAMI print is, as a sum: No. 10's ink art (its lettering painted out), plus its line, makes the print.
function aboutHTML() {
  const p = bySlug.get("make-them-different");
  return `
<section class="ab" aria-labelledby="ab-t">
  <div class="ab-head">
    <div>
      <p class="ab-kicker"><span lang="ja" aria-hidden="true">紙</span>KAMI is the Japanese word for paper</p>
      <h1 class="d" id="ab-t" tabindex="-1">Ink art plus one hard truth</h1>
    </div>
    <div class="ab-lead">
      <p class="lead">Every KAMI print pairs Japanese ink art with one hard truth, so the push you need is on your wall before the excuses start.</p>
      <p>${igLink(`Follow ${IG.handle} on Instagram`)}</p>
    </div>
  </div>
  ${p ? `<div class="eq" data-eq>
    <figure class="eq-tile eq-art"><span class="eq-sheet"><img src="media/hero-field-sm.webp" alt="The ink art on its own: a samurai crouched in a field" width="1200" height="890" loading="lazy" decoding="async"></span><figcaption><b>The ink art</b></figcaption></figure>
    <span class="eq-op eq-plus" aria-hidden="true">+</span>
    <figure class="eq-tile eq-line"><span class="eq-sheet"><span class="eq-words d">${esc(p.quote.replace(/\.$/, ""))}</span></span><figcaption><b>One hard truth</b></figcaption></figure>
    <span class="eq-op eq-equals" aria-hidden="true">=</span>
    <figure class="eq-tile eq-print"><a class="eq-sheet" href="#${esc(p.slug)}" data-fly="${esc(p.slug)}"><img src="${pic(p.slug)}" alt="The print ${esc(p.title)}" width="1400" height="1400" loading="lazy" decoding="async"></a><figcaption><b>The print</b>, No. ${esc(p.no)}, ${esc(p.title)}</figcaption></figure>
  </div>` : ""}
</section>
${howHTML()}`;
}

// ---------- How it works ----------
// Four steps on a band of ink, each with a line drawing in the same hand as "On your wall": the prints
// fanned out to pick from, a print coming out of the printer, a parcel on its way to a pin, a frame on a
// nail. As the band scrolls into view the lines draw themselves one step after another, the prints fade
// in, the sheet slides out, the parcel arrives and the frame swings to rest (.how.rise.in in style.css).
// Every drawing is 160 × 120 units; class dr lines draw in (pathLength 1), pop parts fade in.
const MAKE_DAYS = "2 to 3 business days";
const howArt = {
  pick: (a, b, c) => `
    <g class="fan fan-l"><rect class="pop" x="55" y="30" width="50" height="50" fill="#fff"/><image class="pop" href="${pic(a.slug, true)}" x="55" y="30" width="50" height="50"/></g>
    <g class="fan fan-r"><rect class="pop" x="55" y="30" width="50" height="50" fill="#fff"/><image class="pop" href="${pic(c.slug, true)}" x="55" y="30" width="50" height="50"/></g>
    <g class="fan fan-m"><rect class="pop" x="55" y="30" width="50" height="50" fill="#fff"/><image class="pop" href="${pic(b.slug, true)}" x="55" y="30" width="50" height="50"/></g>
    <path class="dr" pathLength="1" d="M66 14l-3-6M80 11V4M94 14l3-6"/>
    <path class="pop cursor" d="M90 58v17l4.6-4.2 3.2 6.8 3-1.3-3.1-6.6h6.3Z"/>`,
  print: (a) => `
    <path class="dr" pathLength="1" d="M48 30L55 12H105L112 30"/>
    <g clip-path="url(#how-slot)"><g class="sheet"><rect x="52" y="54" width="56" height="56" fill="#fff"/><image class="pop" href="${pic(a.slug, true)}" x="55" y="57" width="50" height="50"/></g></g>
    <path class="dr body" pathLength="1" d="M26 30H134A6 6 0 0 1 140 36V52A6 6 0 0 1 134 58H26A6 6 0 0 1 20 52V36A6 6 0 0 1 26 30Z"/>
    <path class="dr" pathLength="1" d="M46 58H114M112 41H126"/>
    <circle class="pop dot" cx="32" cy="41" r="2.4"/>
    <defs><clipPath id="how-slot"><rect x="0" y="58" width="160" height="62"/></clipPath></defs>`,
  ship: () => `
    <path class="route" d="M10 100C34 100 40 80 64 80S110 60 132 40"/>
    <g class="parcel"><path class="dr body" pathLength="1" d="M52 74H80V98H52ZM52 74L61 66H89L80 74M80 98L89 90V66"/><path class="dr" pathLength="1" d="M66 74L75 66M34 80H44M30 88H42M34 96H44"/></g>
    <path class="dr" pathLength="1" d="M132 42C126 34 123 29 123 25A9 9 0 0 1 141 25C141 29 138 34 132 42Z"/>
    <circle class="pop dot" cx="132" cy="25" r="3"/>`,
  hang: (a) => `
    <path class="dr dim" pathLength="1" d="M14 112H146"/>
    <path class="dr dim" pathLength="1" d="M38 40H34M36 40V98M38 98H34"/>
    <circle class="pop dot" cx="80" cy="14" r="2.6"/>
    <g class="frame"><path class="dr" pathLength="1" d="M80 14L54 40M80 14L106 40"/><path class="dr thick" pathLength="1" d="M48 40H112V100H48Z"/><rect class="pop" x="52" y="44" width="56" height="52" fill="#fff"/><image class="pop" href="${pic(a.slug, true)}" x="57" y="47" width="46" height="46"/></g>`,
};

function howHTML() {
  const au = zone("au"), world = zone("world");
  const feat = [...(cat.featured || []).filter((s) => bySlug.has(s)).map((s) => bySlug.get(s)), ...order];
  const [a, b, c, d, e] = feat;
  const steps = [
    ["Pick", "Choose your print.", `Every one is <span class="num">${esc(cat.size.label)}</span> on 200 gsm matte paper, ${money(price())}. Checkout is handled by Stripe.`, howArt.pick(b, a, c)],
    ["Print", "We make it for you.", `A print partner near you prints it after you order, usually within ${MAKE_DAYS}. Nothing sits in a warehouse.`, howArt.print(d)],
    ["Ship", "It comes to your door.", [au && `Free across ${esc(au.label)} in ${esc(au.note)}.`, world && `Everywhere else it's ${money(world.price)} and ${esc(world.note)}.`, "You get a tracking link by email."].filter(Boolean).join(" "), howArt.ship()],
    ["Hang", "Put it where you'll see it.", `It comes unframed and fits a standard <span class="num">${esc(cat.size.label)}</span> frame.`, howArt.hang(e)],
  ];
  return `
<section class="how band" aria-labelledby="how-t">
  <div class="how-head">
    <h2 class="d" id="how-t">How it works</h2>
    <p>Nothing is printed until you order it. Then it's made near you and sent to your door.</p>
  </div>
  <ol class="how-steps">
    ${steps.map(([word, head, body, art], i) => `<li class="how-step" style="--n:${i}">
      <svg class="how-art" viewBox="0 0 160 120" aria-hidden="true" focusable="false">${art}</svg>
      <div class="how-txt">
        <span class="how-n num">${String(i + 1).padStart(2, "0")}</span>
        <h3 class="d">${word}</h3>
        <p><b>${head}</b> ${body}</p>
      </div>
    </li>`).join("")}
  </ol>
  <div class="how-cta"><a class="btn" href="#shop">Shop the prints</a><a class="link" href="#shipping">Shipping and returns</a></div>
</section>
`;
}

const regionName = (() => {
  try {
    const d = new Intl.DisplayNames(["en"], { type: "region" });
    return (c) => d.of(c) || c;
  } catch { return (c) => c; }
})();

// ---------- Shipping and returns ----------
// Leads with how it's made and sent, in the prints' own lettering over a piece of ink art. (asim asked
// for the fee to stay off this page: it shows where buyers pick shipping, on print pages and the basket.)
// Then "when will it arrive": pick a country in a sentence and a print travels the four stops to your
// door with the dates under them, on a band of ink. Then the promise, the countries by region, and the
// questions.
const REGIONS = [
  ["Oceania", ["AU", "NZ"]],
  ["Asia", ["JP", "KR", "SG", "HK", "TW", "MY", "TH", "PH", "ID", "VN", "IN"]],
  ["The Americas", ["US", "CA", "MX", "BR", "AR", "CL", "CO"]],
  ["Middle East and Africa", ["AE", "SA", "QA", "ZA"]],
  ["Europe", ["GB", "IE", "FR", "DE", "NL", "BE", "LU", "AT", "CH", "IT", "ES", "PT", "DK", "SE", "NO", "FI", "IS", "PL", "CZ", "SK", "HU", "SI", "HR", "RO", "BG", "GR", "EE", "LV", "LT", "MT", "CY"]],
];
const zoneOf = (code) => cat.shipping.find((z) => z.countries.includes(code));
// "5 to 8 business days" -> [5, 8]
const daysIn = (note) => { const m = /(\d+)\s*(?:to|-|–)\s*(\d+)/.exec(note || ""); return m ? [+m[1], +m[2]] : null; };
const MAKE = [2, 3];
const addBiz = (from, n) => {
  const d = new Date(from);
  while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; }
  return d;
};
const dayParts = (() => {
  let f = null;
  try { f = new Intl.DateTimeFormat("en-AU", { weekday: "short", day: "numeric", month: "short" }); } catch {}
  return (d) => {
    const o = {};
    if (f) for (const x of f.formatToParts(d)) o[x.type] = x.value;
    return { w: o.weekday || "", d: o.day || String(d.getDate()), m: o.month || "" };
  };
})();
const day = (d) => { const p = dayParts(d); return `${p.w} ${p.d} ${p.m}`.trim(); };
const dayRange = (a, b) => {
  const p = dayParts(a), q = dayParts(b);
  return p.m === q.m ? `${p.w} ${p.d} – ${day(b)}` : `${day(a)} – ${day(b)}`;
};
// A ragged tear across the top right corner of a print, as two clip-paths: what's left, and the bit that
// came off. The same every time (a fixed seed).
const CHEV = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function shippingHTML() {
  const lead = featured()[0];
  const codes = [...new Set(cat.shipping.flatMap((z) => z.countries))];
  const named = codes.map((c) => [c, regionName(c)]).sort((a, b) => a[1].localeCompare(b[1]));
  const seen = new Set(REGIONS.flatMap(([, l]) => l));
  const groups = [...REGIONS.map(([name, l]) => [name, l.filter((c) => codes.includes(c))]), ["Elsewhere", codes.filter((c) => !seen.has(c))]]
    .filter(([, l]) => l.length)
    .map(([name, l]) => [name, l.map((c) => [c, regionName(c)]).sort((a, b) => a[1].localeCompare(b[1]))]);
  const faq = [
    ["How long will my print take?", `Prints are usually made within ${MAKE_DAYS} of your order. Most arrive within 5 to 8 business days in Australia and 5 to 12 business days elsewhere. You'll get a tracking link by email once it ships.`],
    ["Where do you ship?", "Australia, the US, the UK, Canada, New Zealand, most of Europe and much of Asia. Your print is made in or near your country, so it doesn't fly halfway around the world."],
    ["What size and paper are the prints?", "Every print is 30 × 30 cm (12 × 12 in) on 200 gsm matte paper with a soft, non-reflective finish. Prints come unframed and fit a standard 30 × 30 cm square frame."],
    ["Can I order more than one print?", "Yes. Add as many as you like to your basket and check out once. Each print may come in its own tube."],
    ["What if it arrives damaged?", `Send a photo to ${IG.handle} on Instagram within 14 days of delivery and we'll print and send a new one at no cost. Because every print is made to order, we can't take returns for a change of mind.`],
  ];
  return `
<section class="sh-hero" data-wet>
  <div class="sh-words">
    <p class="sh-kicker">Shipping and returns</p>
    <h1 class="d" tabindex="-1"><span>Printed near you.</span><span class="sh-out">Tracked to your door.</span></h1>
    <ul class="sh-facts">
      <li><b>Printed in ${MAKE_DAYS}</b> after you order</li>
      <li><b>Sent to ${codes.length} countries</b>, from a printer in or near yours</li>
      <li><b>Arrived damaged?</b> We'll send a new one</li>
    </ul>
  </div>
  <figure class="sh-art"><img src="media/shot-back.webp" data-gl="art" data-fade="0.42,0.2,0,0" alt="" width="1600" height="996" decoding="async"></figure>
</section>
<section class="when band" aria-labelledby="when-t">
  <h2 class="sr" id="when-t">When it arrives</h2>
  <p class="when-q d"><label for="ship-to">Sending to</label> <span class="when-pick"><select id="ship-to">${named.map(([c, n]) => `<option value="${esc(c)}">${esc(n)}</option>`).join("")}</select>${CHEV}</span></p>
  <div class="when-a" aria-live="polite">
    <p class="when-k">Usually at your door</p>
    <p class="when-d d" data-eta></p>
    <p class="when-note" data-eta-note></p>
  </div>
  <div class="trip" data-trip>
    <div class="trip-line" aria-hidden="true"><span class="trip-fill"></span><span class="trip-print"><img src="${pic(lead.slug, true)}" alt="" width="700" height="700" decoding="async"></span></div>
    <ol class="trip-stops">
      <li><b>Ordered</b><span>Today</span></li>
      <li><b>Printed</b><span data-t1></span></li>
      <li><b>On its way</b><span>Tracking link by email</span></li>
      <li><b>At your door</b><span data-t2></span></li>
    </ol>
  </div>
  <p class="when-fine">Dates are estimates in business days. Public holidays can add a day or two.</p>
</section>
<section class="mend" aria-labelledby="mend-t">
  <div class="mend-head">
    <h2 class="d" id="mend-t">Arrived damaged?</h2>
    <p>We'll print you a new one, at no cost to you.</p>
  </div>
  <ol class="mend-steps">
    <li><span class="mend-n d" aria-hidden="true">1</span><b>Take a photo</b><span>of the damage within 14 days of delivery.</span></li>
    <li><span class="mend-n d" aria-hidden="true">2</span><b>Send it to us</b><span>on Instagram at ${igLink(IG.handle)}.</span></li>
    <li><span class="mend-n d" aria-hidden="true">3</span><b>Get a new print</b><span>We print it and send it to you again.</span></li>
  </ol>
  <p class="mend-note">Every print is made to order, so we can't take returns for a change of mind.</p>
</section>
<section class="where" aria-labelledby="where-t">
  <div class="where-head">
    <h2 class="d" id="where-t">Where we ship</h2>
    <p>${codes.length} countries. Your print is made in or near your country, so it doesn't fly halfway around the world.</p>
  </div>
  <div class="regions">
    ${groups.map(([name, l]) => `<section class="region${l.length > 12 ? " region-big" : ""}">
      <h3><span class="d">${esc(name)}</span><span class="num">${l.length}</span></h3>
      <ul>${l.map(([, n]) => `<li>${esc(n)}</li>`).join("")}</ul>
    </section>`).join("")}
  </div>
</section>
<section class="faq" aria-labelledby="faq-t">
  <h2 class="d" id="faq-t">Questions</h2>
  <div class="faq-list">${faq.map(([q, a]) => `<details><summary><span>${esc(q)}</span></summary><p>${esc(a)}</p></details>`).join("")}</div>
</section>`;
}

// Fills in "when it arrives" for the chosen country, then sends the print along the four stops. The
// guess comes from the last country picked here, then the browser's language (en-AU means Australia),
// then Australia. Picking one also sets the shipping choice the print pages and the basket start with.
function mountShipping(el) {
  const { on, off } = listen();
  const sel = $("#ship-to", el), trip = $("[data-trip]", el);
  if (!sel) return off;
  const has = (c) => !!c && !!sel.querySelector(`option[value="${c}"]`);
  const langs = navigator.languages || [navigator.language || ""];
  const fromLang = langs.map((l) => (/-([A-Z]{2})\b/i.exec(l) || [])[1]).map((c) => c && c.toUpperCase()).find(has);
  sel.value = [store.get("kami-country"), fromLang, "AU"].find(has) || sel.options[0].value;
  const set = (txt, q) => { const n = $(q, el); if (n) n.textContent = txt; };
  const today = new Date();
  const fill = () => {
    const z = zoneOf(sel.value);
    if (!z) return;
    const days = daysIn(z.note);
    const when = days ? dayRange(addBiz(today, days[0]), addBiz(today, days[1])) : z.note;
    set(when, "[data-eta]");
    set(`Usually ${z.note} from your order, with tracking.`, "[data-eta-note]");
    set(`By ${day(addBiz(today, MAKE[1]))}`, "[data-t1]");
    set(when, "[data-t2]");
  };
  // the print sets off when the stops scroll into view, and again from the start for each new country
  const go = () => { trip.classList.remove("go"); void trip.offsetWidth; trip.classList.add("go"); };
  fill();
  on(sel, "change", () => {
    store.set("kami-country", sel.value);
    const z = zoneOf(sel.value);
    if (z) store.set("kami-ship", z.id);
    fill();
    if (trip.classList.contains("in")) go();
  });
  let io = null;
  if (reduce || !("IntersectionObserver" in window)) trip.classList.add("go", "in");
  else {
    trip.classList.add("rise");
    io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { trip.classList.add("in"); go(); io.disconnect(); }
    }, { rootMargin: "0px 0px -20% 0px" });
    io.observe(trip);
  }
  return () => { off(); if (io) io.disconnect(); };
}

const thanksHTML = () => `
<section class="note">
  <span class="paid" lang="ja" aria-hidden="true">済</span>
  <h1 class="d" tabindex="-1">Order received</h1>
  <p>Your receipt is on its way to your inbox, and you'll get a tracking link as soon as your print ships.</p>
  <a class="btn" href="#shop">Back to the prints</a>
</section>`;

const missingHTML = () => `
<section class="note">
  <h1 class="d" tabindex="-1">Page not found</h1>
  <p>This page doesn't exist, but the prints do.</p>
  <a class="btn" href="#shop">See the prints</a>
</section>`;

// ---------- What each page does once it is on screen ----------
function listen() {
  const offs = [];
  const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); };
  return { on, off: () => offs.forEach((f) => f()) };
}

// The stack of prints on the home page. The top print's line shows beside it. Flick the top print away
// (drag or swipe it sideways, press an arrow, or let the bar fill) and it slides back under the stack while
// the next one comes up; the bar waits while you point at the stack or it's off screen. A click opens it.
function mountDeck(el, on) {
  const deck = $("[data-deck]", el);
  if (!deck) return () => {};
  const cards = $$(".deck-card", deck);
  const list = cards.map((c) => bySlug.get($("a", c).dataset.fly));
  const n = cards.length;
  const foot = $(".dh-foot", el), now = $(".dh-now", el), see = $("[data-see]", el);
  let top = 0, busy = 0, timer = 0;
  const place = () => {
    cards.forEach((c, i) => {
      const k = (i - top + n) % n;
      const [x, y, r] = PILE[Math.min(k, PILE.length - 1)];
      c.style.setProperty("--k", k);
      c.style.setProperty("--x", `${x}%`);
      c.style.setProperty("--y", `${y}%`);
      c.style.setProperty("--r", `${r}deg`);
      c.classList.toggle("is-top", k === 0);
      const a = $("a", c);
      // only the top print is a link you can reach; the ones under it are pictures
      if (k === 0) { a.removeAttribute("tabindex"); a.removeAttribute("aria-hidden"); } else { a.tabIndex = -1; a.setAttribute("aria-hidden", "true"); }
    });
  };
  const words = () => {
    const p = list[top];
    $("[data-k]", deck).textContent = String(top + 1).padStart(2, "0");
    const fill = () => {
      $("[data-no]", foot).textContent = `No. ${p.no}`;
      $("[data-t]", foot).textContent = p.title;
      $("[data-q]", foot).textContent = p.quote;
      see.href = `#${p.slug}`;
      see.dataset.fly = p.slug;
      now.classList.remove("swap");
    };
    if (reduce) return fill();
    now.classList.add("swap");
    clearTimeout(timer);
    timer = setTimeout(fill, 200);
  };
  // the bar fills for six seconds, then the next print comes up
  const bar = () => {
    if (reduce) return;
    deck.classList.remove("run");
    void deck.offsetWidth;
    deck.classList.add("run");
  };
  const step = (dir, side = -1) => {
    if (busy > performance.now()) return;
    busy = performance.now() + 380;
    if (dir > 0) {
      // the top print flies off to one side, then slides back in under the stack
      const c = cards[top];
      c.classList.remove("held");
      c.style.setProperty("--tx", `${side * 125}%`);
      c.style.setProperty("--tr", `${side * 24}deg`);
      c.classList.add("thrown");
      top = (top + 1) % n;
      setTimeout(() => { c.classList.remove("thrown"); place(); }, reduce ? 0 : 480);
      place();
      c.style.setProperty("--k", 0);
    } else {
      // the bottom print comes back from the left onto the top
      top = (top - 1 + n) % n;
      const c = cards[top];
      c.style.setProperty("--tx", "-125%");
      c.style.setProperty("--tr", "-24deg");
      c.classList.add("in-from");
      void c.offsetWidth;
      c.classList.remove("in-from");
      place();
    }
    words();
    bar();
  };
  place();
  on($("[data-next]", deck), "click", () => step(1, -1));
  on($("[data-prev]", deck), "click", () => step(-1));
  on($(".deck-bar i", deck), "animationend", () => step(1, -1));
  on(deck, "keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1, -1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  });

  // drag or swipe the top print: far enough and it goes, otherwise it springs back; a drag never opens it
  let drag = null, moved = false;
  on(deck, "pointerdown", (e) => {
    const c = e.target.closest(".deck-card.is-top");
    if (!c || e.button) return;
    drag = { c, x: e.clientX, y: e.clientY, dx: 0, id: e.pointerId, on: false };
    moved = false;
  });
  on(window, "pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) { if (Math.abs(dy) > 10) drag = null; return; }
      drag.on = moved = true;
      drag.c.classList.add("held");
      try { drag.c.setPointerCapture(e.pointerId); } catch {}
    }
    drag.dx = dx;
    drag.c.style.transform = `translate(${dx}px, ${dy * 0.25}px) rotate(${-2 + dx / 16}deg)`;
  });
  const letGo = () => {
    if (!drag) return;
    const { c, dx, on: was } = drag;
    drag = null;
    if (!was) return;
    c.style.transform = "";
    c.classList.remove("held");
    if (Math.abs(dx) > Math.min(120, c.offsetWidth * 0.22)) step(1, Math.sign(dx));
  };
  on(window, "pointerup", letGo);
  on(window, "pointercancel", letGo);
  on(deck, "click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; flight = origin = null; } }, true);
  on(deck, "dragstart", (e) => e.preventDefault());

  // the top print turns a little toward the pointer
  if (finePointer && !reduce) {
    on(deck, "pointermove", (e) => {
      const c = cards[top];
      if (drag && drag.on) return;
      const r = c.getBoundingClientRect();
      const px = clamp((e.clientX - r.left) / r.width, 0, 1) - 0.5, py = clamp((e.clientY - r.top) / r.height, 0, 1) - 0.5;
      const a = $("a", c);
      a.style.setProperty("--ry", `${(px * 12).toFixed(2)}deg`);
      a.style.setProperty("--rx", `${(-py * 12).toFixed(2)}deg`);
    });
    on(deck, "pointerleave", () => cards.forEach((c) => { const a = $("a", c); a.style.removeProperty("--rx"); a.style.removeProperty("--ry"); }));
  }

  // the stack deals itself as the page opens, and only runs while it's on screen
  let io = null;
  if (!reduce) {
    deck.classList.add("deal");
    requestAnimationFrame(() => requestAnimationFrame(() => {
      deck.classList.add("dealt");
      deck.classList.remove("deal");
      setTimeout(() => deck.classList.remove("dealt"), 1800);
    }));
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver((es) => deck.classList.toggle("paused", !es[0].isIntersecting));
      io.observe(deck);
    }
    bar();
  }
  return () => { clearTimeout(timer); if (io) io.disconnect(); };
}

// Marks each of `sel` inside `box` with .in once it scrolls into view, so CSS can bring it in.
// Nothing is hidden unless this runs (box gets .rise first), and reduced motion skips it.
function rise(box, sel, margin = "0px 0px -8% 0px") {
  if (!box || reduce || !("IntersectionObserver" in window)) return () => {};
  const items = sel ? $$(sel, box) : [box];
  const io = new IntersectionObserver((es) => {
    // the ones that come in together (a row) follow each other by a beat: --k is their place in the batch
    es.filter((e) => e.isIntersecting).forEach((e, k) => {
      e.target.style.setProperty("--k", k);
      e.target.classList.add("in");
      io.unobserve(e.target);
    });
  }, { rootMargin: margin });
  box.classList.add("rise");
  items.forEach((i) => io.observe(i));
  return () => io.disconnect();
}

function mountHome(el) {
  const { on, off } = listen();
  const stop = mountDeck(el, on);
  return () => { off(); stop(); };
}

function mountAbout(el) {
  const a = rise($(".eq", el), null, "0px 0px -12% 0px");
  const b = rise($(".how", el), null, "0px 0px -25% 0px");
  return () => { a(); b(); };
}

function mountShop(el) {
  const { on, off } = listen();
  const shop = $(".shop", el), wall = $(".wall", el), label = $(".wall-label", el), ring = $(".wall-ring", el);
  const hint = $(".wall-hint", el);
  const buttons = $$(".views button", el);
  // Without WebGL there's no wall to drag, so the grid shows
  let mode = !ink || store.get("kami-view") === "list" ? "list" : "wall";
  const startWall = () => {
    ink.wall.start({
      host: wall, label, ring, hint,
      posters: posters.map((p) => ({ slug: p.slug, no: p.no, title: p.title, price: money(price()) })),
      src: (slug) => pic(slug, true),
      onOpen(slug, rect, url) {
        flight = { slug, rect, src: url };
        origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        location.hash = slug;
      },
    });
  };
  const set = (m) => {
    mode = m;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === m)));
    shop.classList.toggle("listing", m === "list");
    root.classList.toggle("wallmode", m === "wall" && !!ink);
    if (ink) { if (m === "wall") startWall(); else ink.wall.stop(); }
    smooth.jump(0);
  };
  for (const b of buttons) on(b, "click", () => { store.set("kami-view", b.dataset.view); set(b.dataset.view); });
  set(mode);

  // Keyboard on the wall: each print is a real link; focusing one glides the wall to it.
  for (const a of $$(".wall-links a", el)) {
    on(a, "focus", () => {
      if (!ink || mode !== "wall") return;
      ink.wall.focus(a.dataset.slug);
      const p = bySlug.get(a.dataset.slug);
      $("b", label).textContent = p.title;
      $("span", label).textContent = `No. ${p.no}, ${money(price())}. Press Enter to open`;
      label.style.transform = `translate(${Math.max(16, innerWidth / 2 - 180)}px, ${innerHeight - 140}px)`;
      label.classList.add("on");
    });
    on(a, "blur", () => { if (ink) ink.wall.focus(null); label.classList.remove("on"); });
  }

  // The grid: each row of prints rises out of the ink as it scrolls into view
  const stopRise = rise($(".list", el), "li");
  return () => {
    off();
    stopRise();
    if (ink) ink.wall.stop();
    root.classList.remove("wallmode");
  };
}

function mountPrint(el, p) {
  const { on, off } = listen();
  const chosen = pickShip(el);
  const total = $("[data-total]", el), note = $("[data-total-note]", el);
  const msg = $("[data-msg]", el), buy = $("[data-buy]", el), add = $("[data-add]", el);
  const sync = () => {
    const z = chosen();
    total.textContent = `A$${price() + z.price}`;
    note.textContent = z.price ? `${money(price())} print + ${money(z.price)} shipping` : `${money(price())} print, free shipping`;
  };
  for (const r of $$('input[name="ship"]', el)) on(r, "change", () => { store.set("kami-ship", r.value); sync(); msg.classList.remove("show"); });
  sync();

  on(add, "click", () => {
    const had = bag.qty(p.slug);
    bag.add(p.slug);
    const q = bag.qty(p.slug);
    const said = q === had ? `That's ${MAX_QTY} of this print, the most one order can take.` : q > 1 ? `Added. You have ${q} of this print in your basket.` : "Added to your basket.";
    msg.innerHTML = `${esc(said)} <a class="link" href="#basket">View basket (${prints(bag.count())})</a>`;
    msg.classList.add("show");
    paintBag(true);
  });

  let busy = false;
  on(buy, "click", async () => {
    if (busy) return;
    busy = true;
    setBusy(buy, true);
    msg.classList.remove("show");
    const res = await checkout({ slug: p.slug, ship: chosen().id });
    if (res.url) { location.href = res.url; return; }
    msg.textContent = res.text;
    msg.classList.add("show");
    busy = false;
    setBusy(buy, false);
  });
  // Coming back from Stripe with the back button: the button should be ready again.
  on(window, "pageshow", (e) => { if (e.persisted) { busy = false; setBusy(buy, false); } });

  // On the wall: the things on the sideboard stand in front of the wall, so they shift a little as you move.
  const room = $("[data-room]", el), near = room && $(".room-near", room);
  if (near && finePointer && !reduce) {
    on(room, "pointermove", (e) => {
      const r = room.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      near.style.transform = `translate(${(-x * 2.6).toFixed(2)}px, ${(-y * 0.9).toFixed(2)}px)`;
    });
    on(room, "pointerleave", () => { near.style.transform = ""; });
  }
  return off;
}

function mountBasket(el) {
  const { on, off } = listen();
  const box = $(".bag-box", el), h1 = $("h1", el);
  let chosen = () => cat.shipping[0];
  let busy = false;
  const put = (sel, v) => { const e = $(sel, box); if (e) e.textContent = v; };
  const totals = () => {
    const count = bag.count(), sub = count * price(), z = chosen();
    put("[data-sub-l]", `Prints (${count})`);
    put("[data-sub]", `A$${sub}`);
    put("[data-fee]", z.price ? money(z.price) : "Free");
    put("[data-sum]", `A$${sub + z.price}`);
  };
  const draw = () => {
    const items = bag.items();
    if (!items.length) {
      box.innerHTML = `<div class="bag-empty"><p class="lead">Your basket is empty. Every print is ${esc(cat.size.label)} and ${money(price())}.</p><a class="btn" href="#shop">See the prints</a></div>`;
      return;
    }
    box.innerHTML = `<div class="bag-grid">
  <ol class="bag-list">${items.map((it) => bagItemHTML(bySlug.get(it.slug), it.qty)).join("")}</ol>
  <aside class="bag-sum" aria-label="Order summary">
    ${shipHTML()}
    <dl class="sum">
      <div><dt data-sub-l></dt><dd class="num" data-sub></dd></div>
      <div><dt>Shipping</dt><dd class="num" data-fee></dd></div>
      <div class="sum-total"><dt>Total</dt><dd class="num" data-sum></dd></div>
    </dl>
    <p class="sum-note">One shipping fee for the whole order, however many prints.</p>
    <button class="btn buy-btn" type="button" data-buy>${LIQ}<span class="lbl"><span data-idle>Go to checkout</span><span data-busy hidden>Opening checkout</span>${ARROW}</span></button>
    <p class="msg" role="status" data-msg></p>
  </aside>
</div>`;
    chosen = pickShip(box);
    totals();
  };
  const hideMsg = () => { const m = $("[data-msg]", box); if (m) m.classList.remove("show"); };

  on(box, "change", (e) => {
    if (e.target.name !== "ship") return;
    store.set("kami-ship", e.target.value);
    totals();
    hideMsg();
  });
  on(box, "click", async (e) => {
    const li = e.target.closest(".bag-item");
    const step = e.target.closest("[data-step]");
    if (step && li) {
      const q = clamp(bag.qty(li.dataset.slug) + Number(step.dataset.step), 1, MAX_QTY);
      bag.set(li.dataset.slug, q);
      $("output", li).textContent = String(q);
      $("[data-line]", li).textContent = money(q * price());
      $('[data-step="-1"]', li).disabled = q <= 1;
      $('[data-step="1"]', li).disabled = q >= MAX_QTY;
      if (step.disabled) $("[data-step]:not(:disabled)", li)?.focus();
      totals();
      hideMsg();
      return;
    }
    if (e.target.closest("[data-remove]") && li) {
      bag.set(li.dataset.slug, 0);
      const next = li.nextElementSibling || li.previousElementSibling;
      li.remove();
      if (!bag.count()) { draw(); h1.focus(); return; }
      totals();
      hideMsg();
      ($("[data-remove]", next) || h1).focus();
      return;
    }
    const buy = e.target.closest("[data-buy]");
    if (!buy || busy) return;
    busy = true;
    setBusy(buy, true);
    hideMsg();
    const res = await checkout({ items: bag.items().map(({ slug, qty }) => ({ slug, qty })), ship: chosen().id });
    if (res.url) { location.href = res.url; return; }
    const m = $("[data-msg]", box);
    m.textContent = res.text;
    m.classList.add("show");
    busy = false;
    setBusy(buy, false);
  });
  on(window, "pageshow", (e) => {
    if (!e.persisted) return;
    busy = false;
    const b = $("[data-buy]", box);
    if (b) setBusy(b, false);
  });
  draw();
  return off;
}

// ---------- Routes ----------
function parse() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (!h || h === "home") return { key: "home", name: "home" };
  if (["shop", "about", "shipping", "thanks", "basket"].includes(h)) return { key: h, name: h };
  if (bySlug.has(h)) return { key: h, name: "print", poster: bySlug.get(h) };
  return { key: "missing", name: "missing" };
}

function pageFor(r) {
  switch (r.name) {
    case "home": return { tone: "paper", title: "KAMI | Prints for your training arc", label: "KAMI", html: homeHTML(), mount: mountHome };
    case "shop": return { tone: "ink", title: "Shop all prints | KAMI", label: "Shop", html: shopHTML(), mount: mountShop };
    case "print": return { tone: "paper", title: `${r.poster.title} | KAMI`, label: r.poster.title, html: printHTML(r.poster), mount: (el) => mountPrint(el, r.poster) };
    case "about": return { tone: "paper", title: "About | KAMI", label: "About", html: aboutHTML(), mount: mountAbout };
    case "shipping": return { tone: "paper", title: "Shipping and returns | KAMI", label: "Shipping", html: shippingHTML(), mount: mountShipping };
    case "basket": return { tone: "paper", title: "Your basket | KAMI", label: "Basket", html: basketHTML(), mount: mountBasket };
    // Stripe sends buyers here once they have paid, so the basket starts empty again.
    case "thanks": return { tone: "paper", title: "Thank you | KAMI", label: "Thank you", html: thanksHTML(), mount: () => { bag.clear(); } };
    default: return { tone: "ink", title: "Page not found | KAMI", label: "Not found", html: missingHTML() };
  }
}

let ink = null;
let here = null;
let busy = false;
let again = false;
let flight = null;
let origin = null;

function markNav(r) {
  const key = r.name === "print" ? "shop" : r.name;
  for (const a of $$(".nav a, .menu a, .foot-nav a")) {
    if (a.getAttribute("href") === `#${key}`) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
}

function swap(r, opts = {}) {
  if (here && here.cleanup) here.cleanup();
  closeMenu(true);
  if (ink) ink.clear();
  const pg = pageFor(r);
  root.dataset.tone = pg.tone;
  root.dataset.route = r.name;
  doc.title = pg.title;
  if (ink) ink.setTone(pg.tone);
  const el = doc.createElement("div");
  el.className = "page" + (opts.arriving ? " arriving" : "");
  el.innerHTML = pg.html;
  view.replaceChildren(el);
  smooth.jump(0);
  markNav(r);
  const cleanup = pg.mount ? pg.mount(el) : null;
  here = { key: r.key, name: r.name, cleanup };
  if (ink) { ink.scan(el); ink.settle(); }
  if (!opts.first) {
    const h = $("h1", el);
    if (h) h.focus({ preventScroll: true });
  }
  return el;
}

const labelOf = (r) => pageFor(r).label;

async function navigate() {
  if (!cat) return;
  if (busy) { again = true; return; }
  const r = parse();
  if (here && here.key === r.key) { closeMenu(); return; }
  busy = true;
  try {
    if (!here) {
      swap(r, { first: true });
      if (root.classList.contains("edit")) await playEdit();
      await reveal();
    } else if (flight && flight.slug === r.key && r.name === "print" && !reduce) {
      await flyTo(r);
    } else {
      await floodTo(r);
    }
  } catch (e) {
    console.error(e);
    if (!here || here.key !== r.key) swap(r);
    root.classList.remove("inked", "edit");
  }
  flight = null;
  origin = null;
  busy = false;
  if (again) { again = false; navigate(); }
}

// Ink floods in from where you clicked, the next page's name shows on it, then the ink falls away.
async function floodTo(r) {
  if (reduce) { swap(r); return; }
  const o = origin || { x: innerWidth / 2, y: innerHeight / 2 };
  const name = labelOf(r);
  $("span", card).textContent = name;
  card.classList.toggle("long", name.length > 10);
  if (ink) await ink.cover(o.x, o.y); else await pourCSS(o.x, o.y);
  card.classList.add("show");
  swap(r);
  await wait(380);
  card.classList.remove("show");
  if (ink) await ink.uncover(); else await drainCSS();
}

// A print lifts off its card and lands on its own page while the rest of the old page fades away.
async function flyTo(r) {
  const f = flight;
  const old = view.firstElementChild;
  const h = ink ? ink.fly.start(f.rect, f.src) : null;
  // with WebGL on but the picture not loaded as a texture yet, ink is the cleaner way over
  if (ink && !h) return floodTo(r);
  const clone = h ? null : domFlyStart(f);
  if (!h && !clone) return floodTo(r);
  old.classList.add("leaving");
  if (ink) ink.fadeOut(220);
  await wait(220);
  const el = swap(r, { arriving: true });
  const target = $(".sheet-box img", el);
  const landed = h ? h.to(target) : domFlyTo(clone, target);
  await wait(480);
  el.classList.add("arrived");
  await landed;
  await wait(300);
  el.classList.remove("arriving", "arrived");
}

function domFlyStart(f) {
  if (!f.rect || f.rect.width < 4) return null;
  const c = new Image();
  c.src = f.src;
  c.alt = "";
  c.className = "flyer";
  Object.assign(c.style, { position: "fixed", left: `${f.rect.left}px`, top: `${f.rect.top}px`, width: `${f.rect.width}px`, height: `${f.rect.height}px`, zIndex: 60, objectFit: "cover", margin: 0, transformOrigin: "0 0", background: "#fff" });
  doc.body.appendChild(c);
  return c;
}
async function domFlyTo(c, target) {
  if (!target) { c.remove(); return; }
  target.style.visibility = "hidden";
  const to = target.getBoundingClientRect(), from = c.getBoundingClientRect();
  await frame();
  c.style.transition = "transform .8s cubic-bezier(.65,0,.35,1)";
  c.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`;
  await wait(820);
  target.style.visibility = "";
  c.remove();
}

// The CSS version of the ink, for browsers without WebGL.
const transitionDone = (el, ms) => new Promise((res) => {
  let t = 0;
  const done = () => { clearTimeout(t); el.removeEventListener("transitionend", done); res(); };
  el.addEventListener("transitionend", done);
  t = setTimeout(done, ms);
});
async function pourCSS(x, y) {
  cover.style.transition = "none";
  cover.style.clipPath = `circle(0px at ${x}px ${y}px)`;
  root.classList.add("inked");
  await frame(); await frame();
  cover.style.transition = "clip-path .5s cubic-bezier(.5,0,.2,1)";
  cover.style.clipPath = `circle(${Math.ceil(Math.hypot(innerWidth, innerHeight))}px at ${x}px ${y}px)`;
  await transitionDone(cover, 560);
}
async function drainCSS() {
  cover.style.transition = "none";
  cover.style.clipPath = "inset(0 0 0 0)";
  await frame();
  cover.style.transition = "clip-path .6s cubic-bezier(.6,0,.4,1)";
  cover.style.clipPath = "inset(100% 0 0 0)";
  await transitionDone(cover, 660);
  root.classList.remove("inked");
  cover.style.transition = "none";
  cover.style.clipPath = "";
}

// The first page arrives under ink; drain it away once the page is in place.
async function reveal() {
  if (!root.classList.contains("inked")) return;
  if (ink) {
    ink.hold();
    root.classList.remove("inked");
    await frame();
    await ink.uncover();
  } else {
    await drainCSS();
  }
}

// ---------- The opening: five cuts, one line, the seal ----------
async function playEdit() {
  const ed = $("#edit");
  const shots = $$("figure", ed), seal = $(".edit-seal", ed);
  let skipped = false, poke = null;
  const skip = () => { skipped = true; if (poke) poke(); };
  const pause = (ms) => new Promise((res) => { poke = res; setTimeout(res, ms); });
  const ready = Promise.all([
    ...shots.map((f) => $("img", f).decode().catch(() => {})),
    doc.fonts ? doc.fonts.load('400 100px "Anton"').catch(() => {}) : null,
  ]);
  const ok = await Promise.race([ready.then(() => true), wait(2600).then(() => false)]);
  if (!ok) { root.classList.remove("edit"); return; }
  const evs = ["pointerdown", "keydown", "wheel", "touchstart"];
  evs.forEach((ev) => addEventListener(ev, skip, { passive: true, capture: true }));
  for (let i = 0; i < shots.length && !skipped; i++) {
    shots.forEach((f, j) => f.classList.toggle("on", i === j));
    await pause(i === 0 ? 720 : 580);
  }
  shots.forEach((f) => f.classList.remove("on"));
  if (!skipped) { seal.classList.add("on"); await pause(1000); }
  evs.forEach((ev) => removeEventListener(ev, skip, { capture: true }));
  seal.classList.remove("on");
  root.classList.remove("edit");
}

// ---------- Menu (narrow screens) ----------
function openMenu() {
  menu.hidden = false;
  void menu.offsetWidth;
  menu.classList.add("open");
  menuBtn.setAttribute("aria-expanded", "true");
  root.classList.add("menu-open");
  $("a", menu).focus();
}
function closeMenu(instant) {
  if (menu.hidden) return;
  menu.classList.remove("open");
  menuBtn.setAttribute("aria-expanded", "false");
  root.classList.remove("menu-open");
  if (instant || reduce) menu.hidden = true;
  else { setTimeout(() => { if (!menu.classList.contains("open")) menu.hidden = true; }, 560); menuBtn.focus(); }
}
menuBtn.addEventListener("click", openMenu);
$(".menu-close").addEventListener("click", () => closeMenu());
menu.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeMenu(); return; }
  if (e.key !== "Tab") return;
  const items = $$("a, button", menu);
  const first = items[0], last = items[items.length - 1];
  if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
});

// ---------- Smooth wheel scrolling (mouse and trackpad only) ----------
// The page glides toward where the wheel sent it. Two things keep it smooth:
// - it eases by time, not by frame, so it feels the same at 60, 120 or 144 frames a second and
//   doesn't stutter when a frame comes late;
// - while the WebGL ink runs, each step happens inside ink.js's own frame, just before it measures
//   the page, so the pictures drawn in WebGL and the words in the page always move together.
//   (With a separate loop the pictures trailed the words by a frame.)
const smooth = (() => {
  let target = 0, cur = 0, active = false, last = 0, tau = 0.11, max = 0, own = 0, pad = 0;
  const enabled = finePointer && !reduce;
  const measure = () => { max = Math.max(0, root.scrollHeight - innerHeight); };
  const step = (t) => {
    if (!active) return;
    const dt = Math.min(0.05, Math.max(0.001, (t - (last || t - 16.7)) / 1000));
    last = t;
    cur += (target - cur) * (1 - Math.exp(-dt / tau));
    if (Math.abs(target - cur) < 0.5) { cur = target; active = false; }
    scrollTo(0, cur);
  };
  // Without the ink, the glide runs its own loop.
  const loop = (t) => { own = 0; step(t); if (active && !ink) own = requestAnimationFrame(loop); };
  if (enabled) {
    addEventListener("wheel", (e) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      if (root.classList.contains("wallmode") || root.classList.contains("edit") || root.classList.contains("menu-open")) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const k = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1;
      // A trackpad already glides by itself (many small steps), so follow it closely; a mouse
      // wheel jumps in big notches, so ease those out more.
      // (Once a gesture looks like a trackpad, it stays one until it pauses, so a fast swipe doesn't change feel half way.)
      const tNow = e.timeStamp || performance.now();
      if (e.deltaMode === 0 && Math.abs(e.deltaY) < 40) pad = tNow;
      tau = tNow - pad < 250 ? 0.05 : 0.11;
      if (tNow - pad < 250) pad = tNow;
      if (!active) { cur = scrollY; target = scrollY; last = 0; measure(); }
      target = clamp(target + e.deltaY * k, 0, max);
      active = true;
      if (!ink && !own) own = requestAnimationFrame(loop);
    }, { passive: false });
    const stop = () => { if (active) { active = false; target = cur = scrollY; } };
    addEventListener("keydown", stop);
    addEventListener("pointerdown", stop);
    addEventListener("resize", measure);
  }
  return { step, jump(y) { active = false; target = cur = y; scrollTo(0, y); } };
})();

// ---------- Clicks: remember where, and whether a print should fly ----------
function flightFor(a) {
  const slug = a.dataset.fly;
  if (!slug || reduce) return null;
  const src = pic(slug, true);
  if (a.closest(".wall-links") && ink && ink.wall.on) {
    const r = ink.wall.rect(slug);
    return r ? { slug, rect: r, src } : null;
  }
  // "See this print" beside the stack flies from the top print
  const im = a.hasAttribute("data-see") ? $(".deck-card.is-top img", view) : $("img", a);
  if (!im) return null;
  const r = im.getBoundingClientRect();
  if (r.width < 4 || r.bottom < 0 || r.top > innerHeight) return null;
  return { slug, rect: r, src: im.currentSrc || im.src || src };
}
doc.addEventListener("click", (e) => {
  const a = e.target.closest("a");
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  if (a.hasAttribute("data-skip")) { e.preventDefault(); view.focus(); return; }
  const href = a.getAttribute("href") || "";
  if (!href.startsWith("#")) return;
  if (e.detail === 0 || !e.clientX) {
    const r = a.getBoundingClientRect();
    origin = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  } else origin = { x: e.clientX, y: e.clientY };
  flight = flightFor(a);
  const target = href.slice(1) || "home";
  if (here && here.key === target) {
    e.preventDefault();
    flight = origin = null;
    closeMenu();
    smooth.jump(0);
  }
}, true);

// A brushed ink edge where the black band meets the paper: a soft wobble, a dry-brush fray, and a few drips.
function edge() {
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const W = 1600, n = 200;
  const knots = Array.from({ length: 34 }, () => rnd());
  const smooth = (x) => {
    const f = (x / W) * (knots.length - 1), i = Math.floor(f), t = f - i;
    const a = knots[i], b = knots[Math.min(i + 1, knots.length - 1)];
    return a + (b - a) * t * t * (3 - 2 * t);
  };
  let d = "M0 60";
  for (let k = 0; k <= n; k++) {
    const x = (k / n) * W;
    const y = 30 + (smooth(x) - 0.5) * 12 + (rnd() - 0.5) * 2.4;
    d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  d += ` L${W} 60 Z`;
  // drips: narrow, round-ended runs of ink reaching into the paper
  for (let x = 90 + rnd() * 120; x < W - 40; x += 150 + rnd() * 260) {
    const w = 3 + rnd() * 5, len = 8 + rnd() * 20, y0 = 30 + (smooth(x) - 0.5) * 12 + 1;
    d += ` M${(x - w).toFixed(1)} ${y0.toFixed(1)} C${(x - w * 0.6).toFixed(1)} ${(y0 - len * 0.55).toFixed(1)} ${(x - w * 0.9).toFixed(1)} ${(y0 - len).toFixed(1)} ${x.toFixed(1)} ${(y0 - len).toFixed(1)} C${(x + w * 0.9).toFixed(1)} ${(y0 - len).toFixed(1)} ${(x + w * 0.6).toFixed(1)} ${(y0 - len * 0.55).toFixed(1)} ${(x + w).toFixed(1)} ${y0.toFixed(1)} Z`;
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} 60' preserveAspectRatio='none'><path d='${d}' fill='#000'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// ---------- Light and dark ----------
// The switch in the header. The visitor's choice is kept (kami-theme); until they make one the site follows
// their device. Switching spills the new look out from the switch like a drop of ink (a view transition
// masked by --blot, style.css); without view transitions, or with reduced motion, it switches at once.
const theme = () => (root.dataset.theme === "dark" ? "dark" : "light");
function setTheme(t) {
  root.dataset.theme = t;
  if (ink) ink.setTheme(t);
  const b = $("[data-theme-btn]");
  if (b) {
    b.setAttribute("aria-pressed", String(t === "dark"));
    b.title = t === "dark" ? "Switch to light mode" : "Switch to dark mode";
  }
}
function mountTheme() {
  const b = $("[data-theme-btn]");
  setTheme(theme());
  if (!b) return;
  b.addEventListener("click", () => {
    const next = theme() === "dark" ? "light" : "dark";
    store.set("kami-theme", next);
    if (reduce || !doc.startViewTransition) return setTheme(next);
    const r = b.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    root.style.setProperty("--tx", `${x}px`);
    root.style.setProperty("--ty", `${y}px`);
    // the blot reaches about 0.42 of its box from the middle, so the box must be this big to cover the far corner
    root.style.setProperty("--msx", `${Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / 0.4)}px`);
    root.classList.add("theming");
    try {
      const vt = doc.startViewTransition(() => setTheme(next));
      vt.finished.finally(() => root.classList.remove("theming"));
    } catch {
      root.classList.remove("theming");
      setTheme(next);
    }
  });
  // follow the device until the visitor picks one here
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const follow = (e) => { if (!store.get("kami-theme")) setTheme(e.matches ? "dark" : "light"); };
  if (mq.addEventListener) mq.addEventListener("change", follow);
}

// A drop of ink for the switch: a round blot with a ragged, bleeding edge and a few splashes.
function blot() {
  let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const n = 180, k = Array.from({ length: 13 }, () => rnd());
  let d = "";
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const f = (i / n) * k.length, j = Math.floor(f) % k.length, t = f - Math.floor(f);
    const w = k[j] + (k[(j + 1) % k.length] - k[j]) * t * t * (3 - 2 * t);
    const r = 36 + (w - 0.5) * 6 + (rnd() - 0.5) * 1.4;
    d += `${i ? "L" : "M"}${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`;
  }
  d += "Z";
  for (let i = 0; i < 7; i++) {
    const a = rnd() * Math.PI * 2, r = 40 + rnd() * 7, z = 0.6 + rnd() * 1.6;
    const x = 50 + Math.cos(a) * r, y = 50 + Math.sin(a) * r;
    d += `M${(x - z).toFixed(1)} ${y.toFixed(1)}a${z.toFixed(1)} ${z.toFixed(1)} 0 1 0 ${(z * 2).toFixed(1)} 0a${z.toFixed(1)} ${z.toFixed(1)} 0 1 0 ${(-z * 2).toFixed(1)} 0`;
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path d='${d}' fill='#000'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// ---------- Start ----------
async function boot() {
  history.scrollRestoration = "manual";
  root.style.setProperty("--edge", edge());
  root.style.setProperty("--blot", blot());
  $$("[data-year]").forEach((y) => (y.textContent = String(new Date().getFullYear())));
  try {
    await load();
  } catch (e) {
    console.error(e);
    view.innerHTML = `<section class="note"><h1 class="d">The prints didn't load</h1><p>Check your connection, then reload the page.</p><a class="btn" href="">Reload</a></section>`;
    root.classList.remove("inked", "edit");
    return;
  }
  if (!/[?&]nogl\b/.test(location.search)) {
    try {
      const m = await import("./ink.js");
      ink = m.createInk({
        canvas: $("#gl"), floodCanvas: $("#flood"), reduce, fine: finePointer, beforeFrame: smooth.step,
        onLost() { ink = null; root.classList.remove("gl", "wallmode"); },
      });
    } catch (e) {
      console.warn("ink is off:", e);
      ink = null;
    }
  }
  if (ink) root.classList.add("gl");
  mountTheme();
  paintBag();
  // A basket changed in another tab of this shop shows here too.
  addEventListener("storage", (e) => {
    if (e.key !== "kami-bag") return;
    paintBag();
    if (here && here.name === "basket" && !busy) swap(parse());
  });
  addEventListener("hashchange", navigate);
  navigate();
}
boot();
