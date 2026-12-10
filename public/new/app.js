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
const cardHTML = (p) => `<li class="card"><a href="#${esc(p.slug)}" data-fly="${esc(p.slug)}">
  <span class="card-img"><img src="${pic(p.slug, true)}" data-gl="card" alt="${esc(p.title)}: ${esc(p.quote)}" width="700" height="700" loading="lazy" decoding="async"></span>
  <span class="card-meta"><span class="card-t">${esc(p.title)}</span><span class="card-no num">No. ${esc(p.no)}</span></span>
</a></li>`;

function homeHTML() {
  const n = posters.length;
  const au = zone("au"), world = zone("world");
  const line = bySlug.get("paid-a-price") || order[0];
  const sheet = bySlug.get("afraid-to-live") || order[0];
  const hero = bySlug.get("make-them-different");
  const hint = finePointer ? "run your cursor through it" : "swipe across it";
  return `
<section class="hero" data-wet>
  <h1 class="hero-title d" tabindex="-1">Prints for your training arc</h1>
  <div class="hero-side">
    <p class="lead">Samurai ink prints with the lines that get you moving. ${esc(cat.size.label)}, made to order, ${money(price())}.</p>
    <a class="btn" href="#shop">Shop the prints</a>
    ${hero ? `<p class="hero-hint" data-gl-only>The ink is still wet: ${hint}. From <a href="#${hero.slug}">No. ${esc(hero.no)}, ${esc(hero.title)}</a>.</p>` : ""}
  </div>
  <figure class="hero-art"><img src="media/hero-field.webp" srcset="media/hero-field-sm.webp 1200w, media/hero-field.webp 2400w" sizes="(max-width: 600px) 150vw, min(68vw, 124vh)" data-gl="art" data-fade="0.24,0,0,0" alt="A samurai crouched in a field of ink, from the print Make Them Different" width="2400" height="1779" fetchpriority="high" decoding="async"></figure>
</section>

<section class="reel" aria-labelledby="reel-t">
  <div class="reel-pin">
    <ol class="reel-track">
      <li class="reel-head">
        <h2 class="d" id="reel-t">${say(n)} prints</h2>
        <p class="quiet">Each one ${esc(cat.size.label)} on 200 gsm matte paper, ${money(price())}. ${au ? `Free shipping in ${esc(au.label)}` : ""}${world ? `, ${money(world.price)} to the rest of the world` : ""}.</p>
        <div class="reel-arrows">
          <button type="button" data-dir="prev" aria-label="Previous prints"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
          <button type="button" data-dir="next" aria-label="Next prints"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>
        </div>
      </li>
      ${order.map(cardHTML).join("")}
      <li class="reel-end"><p>That's all ${n}. Pick yours.</p><a class="btn" href="#shop">Open the shop</a></li>
    </ol>
  </div>
</section>

<section class="say" aria-label="A line from No. ${esc(line.no)}, ${esc(line.title)}">
  <blockquote>
    <p>${esc(line.quote.replace(/\.$/, ""))}</p>
    <footer><a class="link" href="#${esc(line.slug)}">No. ${esc(line.no)}, ${esc(line.title)}</a></footer>
  </blockquote>
</section>

<section class="made" aria-labelledby="made-t">
  <div class="made-art"><div class="sheet-box"><img src="${pic(sheet.slug)}" data-gl="sheet" data-low="${pic(sheet.slug, true)}" alt="The print ${esc(sheet.title)}: ${esc(sheet.quote)}" width="1400" height="1400" loading="lazy" decoding="async"></div></div>
  <div class="made-text">
    <h2 class="d" id="made-t">Printed when you order it</h2>
    <dl class="facts">
      <div><dt>Size</dt><dd>${esc(cat.size.label)} (${esc(cat.size.note)})</dd></div>
      <div><dt>Paper</dt><dd>200 gsm matte, with a soft, non-reflective finish</dd></div>
      <div><dt>Frame</dt><dd>Sent unframed. Fits a standard ${esc(cat.size.label)} frame</dd></div>
      <div><dt>Made</dt><dd>After you order, by a print partner close to you</dd></div>
      <div><dt>Shipping</dt><dd>${au ? `Free in ${esc(au.label)}, ${esc(au.note)}.` : ""} ${world ? `${money(world.price)} to the rest of the world, ${esc(world.note)}.` : ""}</dd></div>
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
      <button type="button" data-view="list" aria-pressed="false">List</button>
    </div>
  </div>
  <div class="wall" tabindex="0" role="region" aria-label="Wall of prints. Use the arrow keys to look around, or Tab to go through the prints.">
    <p class="wall-hint" aria-hidden="true">${tip}</p>
    <ul class="wall-links sr">
      ${posters.map((p) => `<li><a href="#${esc(p.slug)}" data-fly="${esc(p.slug)}" data-slug="${esc(p.slug)}"><img src="${pic(p.slug, true)}" alt="" width="700" height="700" loading="lazy" decoding="async"><b>${esc(p.title)}</b><span class="quiet">No. ${esc(p.no)}, ${money(price())}</span></a></li>`).join("")}
    </ul>
  </div>
  <ol class="list">
    ${posters.map((p) => `<li><a href="#${esc(p.slug)}" data-fly="${esc(p.slug)}"><img class="row-img" src="${pic(p.slug, true)}" alt="" width="700" height="700" loading="lazy" decoding="async"><span class="row-no num">${esc(p.no)}</span><span class="row-t">${esc(p.title)}</span><span class="row-q">${esc(p.quote)}</span><span class="row-p num">${money(price())}</span></a></li>`).join("")}
  </ol>
  <div class="wall-label" aria-hidden="true"><b></b><span></span></div>
  <div class="wall-ring" aria-hidden="true"></div>
  <div class="peek" aria-hidden="true"><img alt=""></div>
</section>`;
}

function printHTML(p) {
  const n = posters.length, i = posters.indexOf(p);
  const next = posters[(i + 1) % n], prev = posters[(i - 1 + n) % n];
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
      <fieldset class="ship">
        <legend>Ship to</legend>
        <div class="opts">
          ${cat.shipping.map((z) => `<label class="opt"><input type="radio" name="ship" value="${esc(z.id)}"><b>${esc(z.label)}</b><span>${z.price ? money(z.price) : "Free"}, ${esc(z.note)}</span></label>`).join("")}
        </div>
      </fieldset>
      <p class="total"><span data-total-note></span><span class="num" data-total></span></p>
      <button class="btn buy-btn" type="button" data-buy><span data-idle>Buy for&nbsp;<span class="num" data-total-btn></span></span><span data-busy hidden>Opening checkout</span></button>
      <p class="msg" role="status" data-msg></p>
    </div>
    <ul class="notes">
      <li>200 gsm matte paper, sent unframed</li>
      <li>Fits a standard ${esc(cat.size.label)} frame</li>
      <li>Made when you order it, close to where you live</li>
      <li>Arrived damaged? We'll send a new one</li>
    </ul>
  </div>
</article>
<nav class="next" aria-label="More prints" data-arrive>
  <a class="next-a" href="#${esc(next.slug)}" data-fly="${esc(next.slug)}"><span class="next-l">Next print, No. ${esc(next.no)}</span><span class="next-t d">${esc(next.title)}</span><span class="next-img"><img src="${pic(next.slug, true)}" data-gl="card" alt="" width="700" height="700" loading="lazy" decoding="async"></span></a>
  <a class="prev-a link" href="#${esc(prev.slug)}">Previous: ${esc(prev.title)}</a>
</nav>`;
}

function aboutHTML() {
  const walker = bySlug.get("paid-a-price");
  const au = zone("au"), world = zone("world");
  return `
<section class="about-open">
  <h1 class="d" tabindex="-1">KAMI is the Japanese word for paper</h1>
  <p class="lead">Each print pairs Japanese ink art with one line worth reading on the mornings you'd rather not.</p>
</section>
<figure class="about-art" data-wet>
  <div class="frame"><img src="media/about-walker.webp" data-gl="art" data-fade="0.14,0.06,0.03,0.1" alt="A samurai with his back turned, standing on a rock, from the print Paid a Price" width="2000" height="2061" loading="lazy" decoding="async"></div>
  ${walker ? `<figcaption>From <a class="link" href="#${walker.slug}">No. ${esc(walker.no)}, ${esc(walker.title)}</a></figcaption>` : ""}
</figure>
<section class="steps" aria-labelledby="how-t">
  <h2 class="d" id="how-t">How it works</h2>
  <ol>
    <li><span class="n" aria-hidden="true">1</span><h3>Pick a print</h3><p>Every print is ${esc(cat.size.label)} on 200 gsm matte paper and costs ${money(price())}. Checkout is handled by Stripe.</p></li>
    <li><span class="n" aria-hidden="true">2</span><h3>We print it for you</h3><p>Made after you order, by a print partner close to you. Nothing sits in a warehouse.</p></li>
    <li><span class="n" aria-hidden="true">3</span><h3>It lands at your door</h3><p>${au ? `Free across ${esc(au.label)} in ${esc(au.note)}.` : ""} ${world ? `${money(world.price)} everywhere else, with tracking.` : ""}</p></li>
  </ol>
</section>
<section class="about-cta"><a class="btn" href="#shop">Shop the prints</a></section>`;
}

const regionName = (() => {
  try {
    const d = new Intl.DisplayNames(["en"], { type: "region" });
    return (c) => d.of(c) || c;
  } catch { return (c) => c; }
})();

function shippingHTML() {
  const countries = [...new Set(cat.shipping.flatMap((z) => z.countries))].map(regionName).sort((a, b) => a.localeCompare(b));
  const faq = [
    ["How long will my print take?", "Prints are usually made within 2 to 3 business days of your order. Most arrive within 5 to 8 business days in Australia and 5 to 12 business days elsewhere. You'll get a tracking link by email once it ships."],
    ["Where do you ship?", "Australia, the US, the UK, Canada, New Zealand, most of Europe and much of Asia. Your print is made in or near your country, so it doesn't fly halfway around the world. Shipping is free in Australia and A$15 everywhere else."],
    ["What size and paper are the prints?", "Every print is 30 × 30 cm (12 × 12 in) on 200 gsm matte paper with a soft, non-reflective finish. Prints come unframed and fit a standard 30 × 30 cm square frame."],
    ["What if it arrives damaged?", "Email a photo within 14 days of delivery and we'll print and send a new one at no cost. Because every print is made to order, we can't take returns for a change of mind."],
  ];
  return `
<section class="ship-page">
  <h1 class="d" tabindex="-1">Shipping and returns</h1>
  <div class="zones">
    ${cat.shipping.map((z) => `<section class="zone"><h2>${esc(z.label)}</h2><p class="zone-p num">${money(z.price)}</p><p>${esc(z.note)}</p></section>`).join("")}
  </div>
  <section class="where" aria-labelledby="where-t">
    <h2 class="d" id="where-t">Where we ship</h2>
    <ul class="countries">${countries.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
  </section>
  <section class="faq" aria-labelledby="faq-t">
    <h2 class="d" id="faq-t">Questions</h2>
    <div class="faq-list">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>
  </section>
</section>`;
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

function mountHome(el) {
  const { on, off } = listen();
  const reel = $(".reel", el), track = $(".reel-track", el);
  let max = 0;
  const pinnable = () => finePointer && !reduce && innerWidth > 900;
  const update = () => {
    if (!reel.classList.contains("pinned")) return;
    const r = reel.getBoundingClientRect();
    const total = reel.offsetHeight - innerHeight;
    const p = total > 0 ? clamp(-r.top / total, 0, 1) : 0;
    track.style.transform = `translate3d(${(-p * max).toFixed(1)}px,0,0)`;
  };
  const measure = () => {
    const pin = pinnable();
    reel.classList.toggle("pinned", pin);
    if (!pin) { track.style.transform = ""; reel.style.removeProperty("--reel-h"); return; }
    const last = track.lastElementChild;
    const pad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    max = Math.max(0, last.offsetLeft + last.offsetWidth + pad - innerWidth);
    reel.style.setProperty("--reel-h", `${Math.round(innerHeight + max)}px`);
    update();
  };
  on(window, "scroll", update, { passive: true });
  on(window, "resize", measure);
  measure();
  // Keyboard inside the pinned row: scroll the page so the focused card slides into view.
  on(track, "focusin", (e) => {
    if (!reel.classList.contains("pinned")) return;
    const item = e.target.closest("li");
    if (!item || !max) return;
    const p = clamp((item.offsetLeft - innerWidth * 0.3) / max, 0, 1);
    smooth.jump(reel.getBoundingClientRect().top + scrollY + p * (reel.offsetHeight - innerHeight));
  });
  // The swipe row (phones, reduced motion): arrow buttons and arrow keys.
  const nudge = (dir) => track.scrollBy({ left: dir * track.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  for (const b of $$(".reel-arrows button", el)) on(b, "click", () => nudge(b.dataset.dir === "next" ? 1 : -1));
  on(track, "keydown", (e) => {
    if (reel.classList.contains("pinned")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); nudge(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); nudge(-1); }
  });
  return off;
}

function mountShop(el) {
  const { on, off } = listen();
  const shop = $(".shop", el), wall = $(".wall", el), label = $(".wall-label", el), ring = $(".wall-ring", el);
  const hint = $(".wall-hint", el), peek = $(".peek", el), peekImg = $("img", peek);
  const buttons = $$(".views button", el);
  let mode = ink && store.get("kami-view") === "list" ? "list" : "wall";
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

  // The list: a picture of the print follows the pointer.
  if (finePointer) {
    for (const a of $$(".list a", el)) {
      on(a, "pointerenter", () => { peekImg.src = pic(a.dataset.fly, true); peek.classList.add("on"); });
      on(a, "pointerleave", () => peek.classList.remove("on"));
      on(a, "pointermove", (e) => {
        const w = peek.offsetWidth, h = peek.offsetHeight;
        const x = e.clientX + 32 + w > innerWidth ? e.clientX - 32 - w : e.clientX + 32;
        peek.style.transform = `translate(${x}px, ${clamp(e.clientY - h / 2, 8, innerHeight - h - 8)}px)`;
      });
    }
  }
  return () => {
    off();
    if (ink) ink.wall.stop();
    root.classList.remove("wallmode");
  };
}

function mountPrint(el, p) {
  const { on, off } = listen();
  const radios = $$('input[name="ship"]', el);
  const saved = store.get("kami-ship");
  (radios.find((r) => r.value === saved) || radios[0]).checked = true;
  const chosen = () => zone(radios.find((r) => r.checked)?.value) || cat.shipping[0];
  const total = $("[data-total]", el), note = $("[data-total-note]", el), btnTotal = $("[data-total-btn]", el);
  const msg = $("[data-msg]", el), buy = $("[data-buy]", el), idle = $("[data-idle]", el), busyEl = $("[data-busy]", el);
  const sync = () => {
    const z = chosen();
    total.textContent = `A$${price() + z.price}`;
    note.textContent = z.price ? `${money(price())} print + ${money(z.price)} shipping` : `${money(price())} print, free shipping`;
    btnTotal.textContent = `A$${price() + z.price}`;
  };
  for (const r of radios) on(r, "change", () => { store.set("kami-ship", r.value); sync(); msg.classList.remove("show"); });
  sync();
  let busy = false;
  const ready = () => { busy = false; buy.removeAttribute("aria-busy"); idle.hidden = false; busyEl.hidden = true; };
  on(buy, "click", async () => {
    if (busy) return;
    busy = true;
    buy.setAttribute("aria-busy", "true");
    idle.hidden = true; busyEl.hidden = false;
    msg.classList.remove("show");
    let text = "Checkout isn't switched on yet. It goes live once payments are set up.";
    try {
      const r = await fetch(base + "api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: p.slug, ship: chosen().id }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.url) { location.href = j.url; return; }
      if ([400, 502, 503].includes(r.status) && typeof j.error === "string") text = j.error;
    } catch {}
    msg.textContent = text;
    msg.classList.add("show");
    ready();
  });
  // Coming back from Stripe with the back button: the button should be ready again.
  on(window, "pageshow", (e) => e.persisted && ready());
  return off;
}

// ---------- Routes ----------
function parse() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (!h || h === "home") return { key: "home", name: "home" };
  if (["shop", "about", "shipping", "thanks"].includes(h)) return { key: h, name: h };
  if (bySlug.has(h)) return { key: h, name: "print", poster: bySlug.get(h) };
  return { key: "missing", name: "missing" };
}

function pageFor(r) {
  switch (r.name) {
    case "home": return { tone: "paper", title: "KAMI | Prints for your training arc", label: "KAMI", html: homeHTML(), mount: mountHome };
    case "shop": return { tone: "ink", title: "Shop all prints | KAMI", label: "Shop", html: shopHTML(), mount: mountShop };
    case "print": return { tone: "paper", title: `${r.poster.title} | KAMI`, label: r.poster.title, html: printHTML(r.poster), mount: (el) => mountPrint(el, r.poster) };
    case "about": return { tone: "paper", title: "About | KAMI", label: "About", html: aboutHTML() };
    case "shipping": return { tone: "paper", title: "Shipping and returns | KAMI", label: "Shipping", html: shippingHTML() };
    case "thanks": return { tone: "paper", title: "Thank you | KAMI", label: "Thank you", html: thanksHTML() };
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
const smooth = (() => {
  let target = 0, cur = 0, active = false;
  const enabled = finePointer && !reduce;
  const step = () => {
    if (!active) return;
    cur += (target - cur) * 0.1;
    if (Math.abs(target - cur) < 0.4) { cur = target; active = false; }
    scrollTo(0, cur);
    if (active) requestAnimationFrame(step);
  };
  if (enabled) {
    addEventListener("wheel", (e) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      if (root.classList.contains("wallmode") || root.classList.contains("edit") || root.classList.contains("menu-open")) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const k = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1;
      if (!active) { cur = scrollY; target = scrollY; }
      target = clamp(target + e.deltaY * k, 0, root.scrollHeight - innerHeight);
      if (!active) { active = true; requestAnimationFrame(step); }
    }, { passive: false });
    const stop = () => { if (active) { active = false; target = cur = scrollY; } };
    addEventListener("keydown", stop);
    addEventListener("pointerdown", stop);
  }
  return { jump(y) { active = false; target = cur = y; scrollTo(0, y); } };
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
  if (a.closest(".list")) {
    const pk = $(".peek.on img");
    if (pk) return { slug, rect: pk.getBoundingClientRect(), src: pk.currentSrc || pk.src };
    const ri = $(".row-img", a);
    if (ri && ri.offsetParent) return { slug, rect: ri.getBoundingClientRect(), src: ri.currentSrc || ri.src };
    return null;
  }
  const im = $("img", a);
  if (!im) return null;
  const r = im.getBoundingClientRect();
  if (r.width < 4 || r.bottom < 0 || r.top > innerHeight) return null;
  return { slug, rect: r, src: im.currentSrc || im.src };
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

// ---------- Start ----------
async function boot() {
  history.scrollRestoration = "manual";
  root.style.setProperty("--edge", edge());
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
        canvas: $("#gl"), floodCanvas: $("#flood"), reduce, fine: finePointer,
        onLost() { ink = null; root.classList.remove("gl", "wallmode"); },
      });
    } catch (e) {
      console.warn("ink is off:", e);
      ink = null;
    }
  }
  if (ink) root.classList.add("gl");
  addEventListener("hashchange", navigate);
  navigate();
}
boot();
