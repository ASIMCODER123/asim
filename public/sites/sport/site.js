// KAMI, site 3 (sport): draws the header, footer and each page from the shared shop logic in ../core.js.
(() => {
  "use strict";
  const K = window.KAMI;
  const { $, $$, esc, clamp } = K;
  const page = document.body.dataset.page;
  const main = $("#main");

  // Which prints are in colour (measured from the pictures in December 2026); the rest are black ink
  const COLOUR = new Set(["gods-plan", "too-busy-judging", "like-a-beginner", "head-held-high", "do-something", "boring-before-beautiful", "they-always-do"]);
  const kind = (p) => (COLOUR.has(p.slug) ? "Colour print" : "Black ink print");

  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = {
    bag: svg('<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
    menu: svg('<path d="M4 8h16M4 16h16"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    search: svg('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
    prev: svg('<path d="M14.5 6l-6 6 6 6"/>'),
    next: svg('<path d="M9.5 6l6 6-6 6"/>'),
    printer: svg('<path d="M7 9V3.5h10V9"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>'),
    pin: svg('<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
    shield: svg('<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/>'),
    lock: svg('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
    filter: svg('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'),
  };

  const card = (p, sizes = "(max-width: 900px) 45vw, 28vw") => `
    <li class="card-wrap" data-slug="${esc(p.slug)}">
      <a class="card" href="${K.href(p)}">
        <span class="card-pic">${K.img(p, sizes)}</span>
        <span class="card-txt"><span class="card-t">${esc(p.title)}</span><span class="card-s">${kind(p)}, No. ${p.no}</span><span class="card-p num">A$${K.price()}</span></span>
      </a>
      <span class="quick-zone"><button class="btn small quick" type="button" data-add="${esc(p.slug)}">Add to bag<span class="sr"> ${esc(p.title)}</span></button></span>
    </li>`;
  const shelf = (list, id, title, more = "") => `
    <section class="sec" aria-labelledby="${id}-t">
      <div class="wrap sec-head"><h2 class="h3" id="${id}-t">${title}</h2><div class="arrows">${more}<button class="arr" type="button" data-shelf="${id}" data-dir="-1" aria-label="Scroll back">${I.prev}</button><button class="arr" type="button" data-shelf="${id}" data-dir="1" aria-label="Scroll on">${I.next}</button></div></div>
      <ul class="shelf" id="${id}">${list.map((p) => card(p, "(max-width: 720px) 66vw, 24vw")).join("")}</ul>
    </section>`;
  const room = (p) => `
    <div class="room" role="img" aria-label="${esc(p.title)} in a 30 by 30 centimetre frame above a 75 centimetre sideboard">
      <span class="room-dim" aria-hidden="true">30 cm</span>
      <span class="room-art"><span>${K.img(p, "(max-width: 900px) 34vw, 240px", { alt: false })}</span></span>
      <span class="room-board"><i></i></span>
    </div>`;
  const faq = (list) => `<div class="faq">${list.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join("")}</div>`;

  // ---------- Header, footer, toast ----------
  const LINKS = [["shop", "shop.html", "Shop"], ["about", "about.html", "About"], ["shipping", "shipping.html", "Shipping"]];
  function chrome() {
    const cur = (id) => (id === page || (id === "shop" && page === "print") ? ' aria-current="page"' : "");
    document.body.insertAdjacentHTML("afterbegin", `
<a class="skip" href="#main">Skip to content</a>
<p class="strip">Every print is made to order near you, with tracked delivery. <a href="shipping.html">Delivery times</a></p>
<header class="nav">
  <div class="wrap">
    <a class="logo" href="index.html" aria-label="KAMI, home"><span class="seal" lang="ja" aria-hidden="true">紙</span>KAMI</a>
    <ul class="links">${LINKS.map(([id, h, t]) => `<li><a href="${h}"${cur(id)}>${t}</a></li>`).join("")}</ul>
    <div class="ends">
      <a class="ic" href="shop.html#search" aria-label="Search prints">${I.search}</a>
      <a class="ic" href="bag.html" data-bag-link aria-label="Bag">${I.bag}<span class="n num" data-bag-n></span></a>
      <button class="ic menu-btn" type="button" aria-expanded="false" aria-controls="drawer" aria-label="Menu">${I.menu}</button>
    </div>
  </div>
</header>
<div class="drawer" id="drawer" inert>
  <div class="drawer-bg" data-close></div>
  <nav class="drawer-panel" aria-label="Menu">
    <button class="ic" type="button" data-close aria-label="Close menu">${I.close}</button>
    <ul>${LINKS.map(([id, h, t]) => `<li><a href="${h}"${cur(id)}>${t}</a></li>`).join("")}<li><a href="bag.html">Bag</a></li></ul>
    <p class="small">Japanese ink art prints, 30 × 30 cm, made to order.</p>
  </nav>
</div>
<div class="toast" role="status" aria-live="polite"></div>`);
    document.body.insertAdjacentHTML("beforeend", `
<footer class="foot">
  <div class="wrap">
    <div class="foot-cols">
      <div><h2>Shop</h2><ul><li><a href="shop.html">All prints</a></li><li><a href="shop.html#ink">Black ink prints</a></li><li><a href="shop.html#colour">Colour prints</a></li><li><a href="bag.html">Bag</a></li></ul></div>
      <div><h2>Help</h2><ul><li><a href="shipping.html">Delivery times</a></li><li><a href="shipping.html#damaged">Damaged prints</a></li><li><a href="shipping.html#questions">Questions</a></li></ul></div>
      <div><h2>About KAMI</h2><ul><li><a href="about.html">About</a></li><li><a href="about.html#how">How it works</a></li><li><a href="${K.IG.url}" rel="noopener">Instagram</a></li></ul></div>
      <div><h2>The print</h2><ul><li>30 × 30 cm</li><li>${K.PAPER}</li><li>Made to order</li></ul></div>
    </div>
    <p class="foot-mark" aria-hidden="true">KAMI<span lang="ja">紙</span></p>
    <div class="foot-end"><span>© 2026 KAMI</span><span>Prints are made to order, so we can't take returns for a change of mind. Damaged prints are replaced at no cost.</span></div>
  </div>
</footer>`);

    // The header steps aside while you scroll down and comes back when you scroll up
    const nav = $(".nav");
    let last = scrollY;
    K.onScroll((y) => {
      const d = y - last;
      if (y > 160 && d > 6) nav.classList.add("away");
      else if (d < -6 || y < 80) nav.classList.remove("away");
      last = y;
    });
    nav.addEventListener("focusin", () => nav.classList.remove("away"));

    const drawer = $("#drawer"), btn = $(".menu-btn");
    const setMenu = (open) => {
      drawer.classList.toggle("open", open);
      drawer.inert = !open;
      btn.setAttribute("aria-expanded", open);
      document.documentElement.classList.toggle("menu-open", open);
      if (open) $(".drawer-panel a", drawer).focus(); else btn.focus();
    };
    btn.addEventListener("click", () => setMenu(true));
    $$("[data-close]", drawer).forEach((b) => b.addEventListener("click", () => setMenu(false)));
    addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer.classList.contains("open")) setMenu(false); });
  }
  function bagCount() {
    const n = K.bag.count();
    $("[data-bag-n]").textContent = n || "";
    $("[data-bag-link]").setAttribute("aria-label", n ? `Bag, ${K.prints(n)}` : "Bag");
  }
  // "Added to bag" card under the header
  let toastT;
  function toast(p) {
    const t = $(".toast"), n = K.bag.items().find((x) => x.slug === p.slug)?.qty || 1;
    t.innerHTML = `
      <div class="toast-in">
        <p class="toast-h">Added to bag</p>
        <div class="toast-row"><span class="toast-pic">${K.img(p, "72px", { alt: false })}</span><span><b>${esc(p.title)}</b><br><span class="muted">${kind(p)}${n > 1 ? `, ${n} in your bag` : ""}</span><br>A$${K.price()}</span></div>
        <div class="toast-btns"><a class="btn alt small" href="bag.html">View bag (${K.bag.count()})</a><button class="btn small" type="button" data-toast-x>Keep shopping</button></div>
      </div>`;
    t.classList.add("on");
    $(".nav").classList.remove("away");
    $("[data-toast-x]", t).addEventListener("click", () => t.classList.remove("on"));
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove("on"), 5000);
  }
  function addButtons(root = main) {
    $$("[data-add]", root).forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault();
      const p = K.bySlug.get(b.dataset.add);
      K.bag.add(p.slug);
      toast(p);
    }));
  }
  function shelves(root = main) {
    $$(".shelf", root).forEach((track) => {
      const btns = $$(`[data-shelf="${track.id}"]`);
      const sync = () => {
        const max = track.scrollWidth - track.clientWidth - 2;
        btns.forEach((b) => (b.disabled = b.dataset.dir < 0 ? track.scrollLeft <= 2 : track.scrollLeft >= max));
      };
      btns.forEach((b) => b.addEventListener("click", () => {
        const w = track.firstElementChild.getBoundingClientRect().width + 12;
        track.scrollBy({ left: b.dataset.dir * w * Math.max(1, Math.floor(track.clientWidth / w)), behavior: K.reduce ? "auto" : "smooth" });
      }));
      track.addEventListener("scroll", sync, { passive: true });
      addEventListener("resize", sync);
      sync();
    });
  }

  // ---------- Home ----------
  function home() {
    const P = K.picks();
    const line = K.bySlug.get("they-always-do") || P[0];
    const ink = K.bySlug.get("paid-a-price") || K.posters.find((p) => !COLOUR.has(p.slug));
    const col = K.bySlug.get("gods-plan") || K.posters.find((p) => COLOUR.has(p.slug));
    const hero = ["tired-either-way", "head-held-high"].map((s) => K.bySlug.get(s)).filter(Boolean);
    const feat = P.filter((p) => !hero.includes(p)).slice(0, 3);
    main.innerHTML = `
<section aria-labelledby="hero-t">
  <div class="hero-duo">${hero.map((p, i) => `<a class="hero-tile" href="${K.href(p)}" aria-label="${esc(p.title)}, print No. ${p.no}"><span class="hero-print">${K.img(p, "(max-width: 720px) 60vw, 34vw", { lazy: false, alt: false })}</span><span class="hero-cap">No. ${p.no}, ${esc(p.title)}</span></a>`).join("")}</div>
  <div class="wrap hero-txt">
    <h1 class="big" id="hero-t"><span class="rise"><span>Japanese ink</span></span><span class="rise"><span>art prints</span></span></h1>
    <p class="sub fade">${K.posters.length} square prints of manga ink art, each with one short line. Printed near you when you order.</p>
    <div class="btns fade"><a class="btn" href="shop.html">Shop all prints</a><a class="btn alt" href="about.html#how">How it works</a></div>
  </div>
</section>

<section class="sec tight" aria-labelledby="feat-t">
  <div class="wrap">
    <div class="sec-head"><h2 class="h3" id="feat-t">Featured prints</h2></div>
    <div class="trio">${feat.map((p) => `
      <a class="feat" href="${K.href(p)}">
        <span class="feat-pic">${K.img(p, "(max-width: 900px) 70vw, 24vw")}</span>
        <span class="feat-txt"><span class="label">No. ${p.no}</span><span class="h3">${esc(p.title)}</span><span class="btn small">Shop</span></span>
      </a>`).join("")}
    </div>
  </div>
</section>

<section class="band" aria-label="A line from No. ${line.no}">
  <div class="wrap">
    <blockquote>${esc(line.quote)}</blockquote>
    <div class="band-side">
      <span class="pic">${K.img(line, "320px")}</span>
      <p>No. ${line.no}, ${esc(line.title)}. ${kind(line)}, 30 × 30 cm.</p>
      <a class="btn inv" href="${K.href(line)}">Shop this print</a>
    </div>
  </div>
</section>

${shelf(K.posters, "all", `All ${K.posters.length} prints`, '<a class="ul" href="shop.html" style="margin-right:12px">Shop all</a>')}

<section class="sec tight" aria-labelledby="style-t">
  <div class="wrap">
    <div class="sec-head"><h2 class="h3" id="style-t">Shop by style</h2></div>
    <div class="duo">
      <a class="style-tile" href="shop.html#ink"><img src="${K.pic(ink.slug, true)}" alt="" width="1400" height="1400" loading="lazy" decoding="async" style="object-position:50% 40%"><span><b>Black ink</b><span class="btn small">Shop ${K.posters.length - COLOUR.size} prints</span></span></a>
      <a class="style-tile" href="shop.html#colour"><img src="${K.pic(col.slug, true)}" alt="" width="1400" height="1400" loading="lazy" decoding="async" style="object-position:30% 40%"><span><b>In colour</b><span class="btn small">Shop ${COLOUR.size} prints</span></span></a>
    </div>
  </div>
</section>

<section class="sec" aria-labelledby="size-t">
  <div class="wrap size">
    <div>
      <h2 class="h2" id="size-t">Size guide</h2>
      <p class="sub">Every print is 30 × 30 cm (12 × 12 in). Here it is to scale beside two things you probably have at home.</p>
      <div class="btns" style="margin-top:24px"><a class="btn alt" href="shipping.html#questions">Size and paper questions</a></div>
    </div>
    <div class="size-art">${sizeArt(P[0])}</div>
  </div>
</section>

<section class="sec tight" aria-labelledby="perk-t">
  <div class="wrap">
    <h2 class="sr" id="perk-t">Before you order</h2>
    ${perks()}
  </div>
</section>`;
    requestAnimationFrame(() => requestAnimationFrame(() => main.classList.add("ready")));
    addButtons();
    shelves();
  }

  // Three things drawn to scale, 8 units to the centimetre: an A4 sheet, the print and a record sleeve
  function sizeArt(p) {
    const u = 8, base = 300, x1 = 30, a4w = 21 * u, a4h = 29.7 * u, pw = 30 * u, lp = 31.4 * u;
    const x2 = x1 + a4w + 44, x3 = x2 + pw + 44, W = x3 + lp + 30;
    const lines = Array.from({ length: 9 }, (_, i) => `<rect x="${x1 + 18}" y="${base - a4h + 30 + i * 20}" width="${a4w - 36 - (i % 3) * 22}" height="5" rx="2" fill="#e5e5e5"/>`).join("");
    return `
    <svg viewBox="0 0 ${W} ${base + 50}" role="img" aria-label="To scale: an A4 sheet, 21 by 29.7 centimetres; a KAMI print, 30 by 30 centimetres; and a record sleeve, 31.4 centimetres square">
      <rect x="${x1}" y="${base - a4h}" width="${a4w}" height="${a4h}" fill="#fff" stroke="#cacacb"/>${lines}
      <rect x="${x2}" y="${base - pw}" width="${pw}" height="${pw}" fill="#fff"/>
      <image href="${K.pic(p.slug)}" x="${x2}" y="${base - pw}" width="${pw}" height="${pw}" preserveAspectRatio="xMidYMid slice"/>
      <rect x="${x2}" y="${base - pw}" width="${pw}" height="${pw}" fill="none" stroke="#111" stroke-width="2"/>
      <rect x="${x3}" y="${base - lp}" width="${lp}" height="${lp}" fill="#2b2b2b"/>
      <circle cx="${x3 + lp / 2}" cy="${base - lp / 2}" r="${lp * 0.42}" fill="none" stroke="#4a4a4a" stroke-width="2"/>
      <circle cx="${x3 + lp / 2}" cy="${base - lp / 2}" r="${lp * 0.12}" fill="#d7261e"/>
      <line x1="10" x2="${W - 10}" y1="${base}" y2="${base}" stroke="#cacacb"/>
      <text x="${x1}" y="${base + 24}">A4 sheet</text><text class="dim" x="${x1}" y="${base + 42}">21 × 29.7 cm</text>
      <text x="${x2}" y="${base + 24}">KAMI print</text><text class="dim" x="${x2}" y="${base + 42}">30 × 30 cm</text>
      <text x="${x3}" y="${base + 24}">Record sleeve</text><text class="dim" x="${x3}" y="${base + 42}">31.4 × 31.4 cm</text>
    </svg>`;
  }
  const perks = () => `
    <ul class="perks">
      <li>${I.printer}<b>Made to order</b><p>Nothing waits in a warehouse. Printing takes ${K.MAKE_DAYS}.</p></li>
      <li>${I.pin}<b>Printed near you</b><p>A printer in or near your country makes it, then it's tracked to your door.</p><a href="shipping.html">Delivery times</a></li>
      <li>${I.shield}<b>Covered if damaged</b><p>Send a photo within 14 days of delivery and we send a new one.</p><a href="shipping.html#damaged">Damaged prints</a></li>
      <li>${I.lock}<b>Secure checkout</b><p>Payment is handled by Stripe. Your card details never reach KAMI.</p></li>
    </ul>`;

  // ---------- Shop ----------
  function shop() {
    const from = location.hash.slice(1);
    let style = ["ink", "colour"].includes(from) ? from : "all";
    main.innerHTML = `
<div class="wrap">
  <div class="shop-top">
    <h1>All prints <span class="num" id="count">(${K.posters.length})</span></h1>
    <div class="shop-ctl">
      <label class="search">${I.search}<span class="sr">Search prints</span><input type="search" id="q" placeholder="Search" autocomplete="off"></label>
      <button class="btn alt small filter-btn" type="button" aria-expanded="false" aria-controls="filters">Filters</button>
      <label><span class="sr">Sort by</span><select class="select" id="sort"><option value="no">Sort by: Number</option><option value="az">Sort by: Title, A to Z</option><option value="za">Sort by: Title, Z to A</option></select></label>
    </div>
  </div>
  <div class="shop">
    <aside class="filters" id="filters" aria-label="Filters">
      <fieldset><legend>Style</legend>
        ${[["all", "All prints", K.posters.length], ["ink", "Black ink", K.posters.length - COLOUR.size], ["colour", "In colour", COLOUR.size]].map(([v, t, n]) => `<label><input type="radio" name="style" value="${v}"${v === style ? " checked" : ""}>${t}<small class="num">${n}</small></label>`).join("")}
      </fieldset>
      <fieldset><legend>Size</legend><label><input type="radio" checked disabled>30 × 30 cm<small class="num">${K.posters.length}</small></label></fieldset>
    </aside>
    <div>
      <ul class="grid" id="grid">${K.posters.map((p) => card(p)).join("")}</ul>
      <p class="empty" id="empty" hidden>No prints match that. <button class="linkish" type="button" id="clear">Clear search and filters</button></p>
    </div>
  </div>
</div>
${(() => `<section class="sec" style="padding-top:0" aria-label="Before you order"><div class="wrap">${perks()}</div></section>`)()}`;
    const grid = $("#grid"), q = $("#q"), items = $$("#grid > li");
    const flip = (change) => {
      const before = new Map(items.map((li) => [li, li.hidden ? null : li.getBoundingClientRect()]));
      change();
      if (K.reduce) return;
      items.forEach((li) => {
        if (li.hidden) return;
        const a = before.get(li), r = li.getBoundingClientRect();
        if (!a) { li.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 400, easing: "cubic-bezier(.2,.8,.2,1)" }); return; }
        const dx = a.left - r.left, dy = a.top - r.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        li.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 500, easing: "cubic-bezier(.2,.8,.2,1)" });
      });
    };
    const apply = () => {
      const s = q.value.trim().toLowerCase();
      let n = 0;
      items.forEach((li) => {
        const p = K.bySlug.get(li.dataset.slug);
        const okStyle = style === "all" || (style === "colour") === COLOUR.has(p.slug);
        const hit = okStyle && (!s || `${p.no} ${p.title} ${p.quote}`.toLowerCase().includes(s));
        li.hidden = !hit;
        n += hit;
      });
      $("#count").textContent = `(${n})`;
      $("#empty").hidden = n > 0;
    };
    const sortBy = () => {
      const v = $("#sort").value, t = (li) => K.bySlug.get(li.dataset.slug);
      const by = v === "no" ? (a, b) => t(a).no.localeCompare(t(b).no) : v === "az" ? (a, b) => t(a).title.localeCompare(t(b).title) : (a, b) => t(b).title.localeCompare(t(a).title);
      items.sort(by).forEach((li) => grid.appendChild(li));
    };
    q.addEventListener("input", () => flip(apply));
    $("#sort").addEventListener("change", () => flip(sortBy));
    $$('input[name="style"]').forEach((r) => r.addEventListener("change", () => {
      style = r.value;
      history.replaceState(null, "", style === "all" ? location.pathname : `#${style}`);
      flip(apply);
    }));
    $("#clear").addEventListener("click", () => { q.value = ""; style = "all"; $('input[name="style"][value="all"]').checked = true; flip(apply); q.focus(); });
    const fb = $(".filter-btn");
    fb.addEventListener("click", () => { const open = !$("#filters").classList.contains("open"); $("#filters").classList.toggle("open", open); fb.setAttribute("aria-expanded", open); });
    apply();
    if (from === "search") q.focus();
    addButtons();
  }

  // ---------- Print page ----------
  function print() {
    const p = K.bySlug.get(decodeURIComponent(location.hash.slice(1)));
    if (!p) return missing();
    document.title = `${p.title} | KAMI`;
    const ship = K.shipId();
    const like = Array.from({ length: 8 }, (_, i) => K.next(p, i + 1));
    const VIEWS = ["print", "wall", "close"];
    main.innerHTML = `
<div class="wrap">
  <div class="pdp">
    <div class="media">
      <div class="thumbs" role="group" aria-label="Views">
        <button type="button" data-show="print" aria-pressed="true" aria-label="The print">${K.img(p, "64px", { alt: false })}</button>
        <button type="button" data-show="wall" aria-pressed="false" aria-label="On a wall" class="t-wall">${K.img(p, "64px", { alt: false }).replace("<img", '<img style="padding:20px"')}</button>
        <button type="button" data-show="close" aria-pressed="false" aria-label="Close-up"><span class="t-close" style="display:block;width:100%;height:100%;background-image:url('${K.pic(p.slug)}')"></span></button>
      </div>
      <div class="stage">
        <div class="view on" data-view="print"><span class="view-print">${K.img(p, "(max-width: 900px) 72vw, 600px", { lazy: false })}</span></div>
        <div class="view" data-view="wall">${room(p)}</div>
        <div class="view" data-view="close"><div class="zoom" role="img" aria-label="A close-up of ${esc(p.title)}" style="background-image:url('${K.pic(p.slug, true)}')"></div></div>
        <div class="stage-arrows"><button class="arr" type="button" data-step="-1" aria-label="Previous view">${I.prev}</button><button class="arr" type="button" data-step="1" aria-label="Next view">${I.next}</button></div>
      </div>
    </div>
    <div class="buy">
      <h1>${esc(p.title)}</h1>
      <p class="kind muted">${kind(p)}, No. ${p.no}</p>
      <p class="price num">A$${K.price()}</p>
      <p class="quote">${esc(p.quote)}</p>
      <fieldset class="pick"><legend>Size</legend><div class="boxes"><div class="box fixed"><b>30 × 30 cm</b><small>12 × 12 in</small></div></div></fieldset>
      <fieldset class="pick"><legend>Ship to <a href="shipping.html">Delivery times</a></legend>
        <div class="boxes">${K.cat.shipping.map((z) => `<label class="box"><input type="radio" name="ship" value="${esc(z.id)}"${z.id === ship ? " checked" : ""}><b>${esc(z.label)}</b><small class="num">${K.money(z.price)}, ${esc(z.note)}</small></label>`).join("")}</div>
      </fieldset>
      <p class="eta" aria-live="polite" data-eta></p>
      <div class="btns">
        <button class="btn wide" type="button" id="add">Add to bag</button>
        <button class="btn alt wide" type="button" id="now">Buy now</button>
      </div>
      <p class="note" role="status" id="note"></p>
      <div class="acc">
        <details><summary>Size and paper</summary><div><ul><li>30 × 30 cm (12 × 12 in), square</li><li>${K.PAPER} with a soft, non-reflective finish</li><li>Comes unframed and fits a standard 30 × 30 cm frame</li></ul></div></details>
        <details><summary>Delivery</summary><div><p>Made to order by a printer near you in ${K.MAKE_DAYS}, then sent with tracking. Most prints arrive within 5 to 8 business days in Australia and 5 to 12 business days elsewhere.</p><p><a href="shipping.html">Check delivery dates for your country</a></p></div></details>
        <details><summary>Damaged prints</summary><div><p>Send a photo to <a href="${K.IG.url}" rel="noopener">${K.IG.handle}</a> on Instagram within 14 days of delivery and we'll print and send a new one at no cost. Because every print is made to order, we can't take returns for a change of mind.</p></div></details>
      </div>
    </div>
  </div>
</div>
${shelf(like, "like", "You might also like")}`;

    let view = 0;
    const show = (i) => {
      view = (i + VIEWS.length) % VIEWS.length;
      $$("[data-show]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.show === VIEWS[view])));
      $$(".view").forEach((v) => v.classList.toggle("on", v.dataset.view === VIEWS[view]));
    };
    $$("[data-show]").forEach((b) => b.addEventListener("click", () => show(VIEWS.indexOf(b.dataset.show))));
    $$("[data-step]").forEach((b) => b.addEventListener("click", () => show(view + +b.dataset.step)));
    const zoom = $(".zoom");
    const look = (e) => {
      const r = zoom.getBoundingClientRect();
      zoom.style.backgroundPosition = `${(clamp((e.clientX - r.left) / r.width, 0, 1) * 100).toFixed(1)}% ${(clamp((e.clientY - r.top) / r.height, 0, 1) * 100).toFixed(1)}%`;
    };
    zoom.addEventListener("pointermove", look);
    zoom.addEventListener("pointerdown", (e) => { zoom.setPointerCapture(e.pointerId); look(e); });

    const eta = $("[data-eta]");
    const showEta = () => {
      const d = K.estimate($('input[name="ship"]:checked').value);
      eta.innerHTML = `Order today and it should arrive <b>${K.range(d.arrive[0], d.arrive[1])}</b>`;
    };
    $$('input[name="ship"]').forEach((r) => r.addEventListener("change", () => { K.setShip(r.value); showEta(); }));
    showEta();

    const note = $("#note");
    $("#add").addEventListener("click", () => {
      K.bag.add(p.slug);
      const n = K.bag.items().find((x) => x.slug === p.slug)?.qty || 1;
      note.innerHTML = `${n > 1 ? `${n} of this print are in your bag.` : "Added to your bag."} <a href="bag.html">View bag</a>`;
      toast(p);
    });
    $("#now").addEventListener("click", async (e) => {
      const b = e.currentTarget;
      b.setAttribute("aria-busy", "true");
      note.textContent = "Opening checkout…";
      const r = await K.checkout({ slug: p.slug, ship: $('input[name="ship"]:checked').value });
      if (r.url) { location.href = r.url; return; }
      b.removeAttribute("aria-busy");
      note.textContent = r.text;
    });
    addButtons();
    shelves();
  }

  // ---------- Bag ----------
  function bag() {
    const draw = () => {
      const items = K.bag.items();
      const like = K.picks().filter((p) => !items.some((x) => x.slug === p.slug)).slice(0, 8);
      if (!items.length) {
        main.innerHTML = `
<div class="wrap msg"><h1 class="big">Your bag is empty</h1><p class="sub">Pick a print or two and they'll wait here until you check out.</p><a class="btn" href="shop.html">Shop all prints</a></div>
${shelf(like, "like", "You might like")}`;
        addButtons();
        shelves();
        return;
      }
      const country = K.bagCountry();
      const zone = country ? K.zoneOf(country) : K.zone(K.shipId());
      const sub = K.bag.subtotal(), fee = country ? zone.price : 0, n = K.bag.count();
      const d = K.estimate(zone.id);
      main.innerHTML = `
<div class="wrap">
  <div class="bag">
    <section aria-labelledby="bag-t">
      <h1 id="bag-t">Bag</h1>
      <p class="muted">${K.prints(n)}</p>
      <ul class="lines">${items.map(({ slug, qty }) => {
        const p = K.bySlug.get(slug);
        return `
        <li class="line">
          <a class="line-pic" href="${K.href(p)}" tabindex="-1" aria-hidden="true">${K.img(p, "150px", { alt: false })}</a>
          <div>
            <h2><a href="${K.href(p)}">${esc(p.title)}</a></h2>
            <p>${kind(p)}, No. ${p.no}</p><p>30 × 30 cm, ${K.PAPER}</p>
            <div class="line-ctl">
              <label><span class="sr">Quantity of ${esc(p.title)}</span><select class="qty" id="q-${esc(slug)}" data-qty="${esc(slug)}">${Array.from({ length: K.MAX_QTY }, (_, i) => `<option value="${i + 1}"${i + 1 === qty ? " selected" : ""}>Qty ${i + 1}</option>`).join("")}</select></label>
              <button class="linkish" type="button" data-remove="${esc(slug)}">Remove<span class="sr"> ${esc(p.title)}</span></button>
            </div>
          </div>
          <p class="line-p num">A$${qty * K.price()}</p>
        </li>`;
      }).join("")}</ul>
    </section>
    <aside class="sum" aria-labelledby="sum-t">
      <h2 id="sum-t">Summary</h2>
      <dl>
        <div class="row"><dt>Subtotal</dt><dd class="num">A$${sub}</dd></div>
        <div class="row col"><dt><label for="to">Shipping to</label></dt><dd><select class="select" id="to">${country ? "" : '<option value="" selected>Choose a country</option>'}${K.countryOptions(country)}</select></dd></div>
        <div class="row"><dt>Shipping</dt><dd class="num">${country ? K.money(zone.price) : "—"}</dd></div>
        <div class="row tot"><dt>Total</dt><dd class="num">A$${sub + fee}</dd></div>
      </dl>
      <button class="btn wide" type="button" id="checkout">Checkout</button>
      <p class="eta">${country ? `Order today and it should arrive <b>${K.range(d.arrive[0], d.arrive[1])}</b>` : "Choose a country to see delivery dates"}</p>
      <p class="note" role="status" id="note"></p>
      <p class="small">Checkout is handled by Stripe. Every print is made to order, so we can't take returns for a change of mind. Damaged prints are replaced at no cost.</p>
    </aside>
  </div>
</div>
${shelf(like, "like", "You might also like")}`;
      $$("[data-qty]").forEach((s) => s.addEventListener("change", () => { const id = s.id; K.bag.set(s.dataset.qty, +s.value); $(`#${CSS.escape(id)}`)?.focus(); }));
      $$("[data-remove]").forEach((b) => b.addEventListener("click", () => { K.bag.set(b.dataset.remove, 0); ($(".qty") || $("h1"))?.focus(); }));
      $("#to").addEventListener("change", (e) => { if (e.target.value) { K.setCountry(e.target.value); draw(); $("#to").focus(); } });
      $("#checkout").addEventListener("click", async (e) => {
        const b = e.currentTarget, note = $("#note"), to = $("#to");
        if (!to.value) { note.textContent = "Choose the country you're shipping to first."; to.focus(); return; }
        b.setAttribute("aria-busy", "true");
        note.textContent = "Opening checkout…";
        const r = await K.checkout({ items: K.bag.items(), ship: K.zoneOf(to.value).id });
        if (r.url) { location.href = r.url; return; }
        b.removeAttribute("aria-busy");
        note.textContent = r.text;
      });
      addButtons();
      shelves();
    };
    K.bag.on(draw);
    draw();
  }

  // ---------- About ----------
  function about() {
    const P = K.picks();
    main.innerHTML = `
<div class="ab-pic"><img src="${K.media("about-walker.webp")}" alt="Ink art of a swordsman walking away beside a tree, from print No. 12" width="2000" height="2061" fetchpriority="high" decoding="async"></div>
<section class="wrap ab-txt" aria-labelledby="ab-t">
  <h1 class="big" id="ab-t">About KAMI</h1>
  <div><p class="sub">Every KAMI print is a piece of Japanese ink art with one short line to keep you going.</p><div class="btns"><a class="btn" href="shop.html">Shop all prints</a><a class="btn alt" href="#how">How it works</a></div></div>
</section>

<section class="sec tight" aria-labelledby="paper-t">
  <div class="wrap two">
    <div class="kanji-tile" lang="ja" aria-hidden="true">紙</div>
    <div>
      <h2 class="h2" id="paper-t">Kami means paper</h2>
      <p class="sub" style="margin-top:20px">Kami (紙) is Japanese for paper. KAMI sells one thing: square prints of ink art, 30 × 30 cm, on ${K.PAPER}.</p>
      <p class="sub">Each print is made to order by a printer close to you, so nothing waits in a warehouse and nothing flies further than it needs to.</p>
    </div>
  </div>
</section>

<section class="sec" id="how" aria-labelledby="how-t">
  <div class="wrap">
    <div class="sec-head"><h2 class="h2" id="how-t">How it works</h2></div>
    <ol class="steps">
      <li><h3>Pick</h3><p>Choose a print, or a few. Every one is 30 × 30 cm and A$${K.price()}.</p></li>
      <li><h3>Print</h3><p>A printer near you makes it on ${K.PAPER}, which takes ${K.MAKE_DAYS}.</p></li>
      <li><h3>Ship</h3><p>It's packed and sent with tracking. You get the link by email.</p></li>
      <li><h3>Hang</h3><p>It fits a standard 30 × 30 cm square frame, ready for your wall.</p></li>
    </ol>
  </div>
</section>

<section class="band" aria-labelledby="ig-t">
  <div class="wrap">
    <h2 class="h2" id="ig-t" style="font-size:clamp(48px,7vw,120px)">KAMI on Instagram</h2>
    <div class="band-side"><p>See the prints and the art behind them at ${K.IG.handle}.</p><a class="btn inv" href="${K.IG.url}" rel="noopener">Open Instagram</a></div>
  </div>
</section>
${shelf(P, "picks", "Featured prints")}`;
    addButtons();
    shelves();
  }

  // ---------- Shipping ----------
  function shipping() {
    const c = K.country();
    main.innerHTML = `
<section class="wrap pg-head"><h1 class="big">Shipping</h1><p class="sub">Printed near you and tracked to your door, in ${K.countries().length} countries.</p></section>

<section class="wrap" aria-labelledby="when-t">
  <h2 class="sr" id="when-t">When it arrives</h2>
  <div class="est">
    <div>
      <label for="to">Sending to</label>
      <select class="select" id="to">${K.countryOptions(c)}</select>
      <p class="est-date" aria-live="polite"><small>Order today and it should arrive</small><span data-eta></span></p>
    </div>
    <div>
      <ol class="legs" data-legs>
        <li><b>Ordered</b><span>Today</span></li>
        <li><b>Printed</b><span data-t1></span></li>
        <li><b>On its way</b><span data-t2></span></li>
        <li><b>At your door</b><span data-t3></span></li>
      </ol>
      <p class="muted" style="margin-top:24px">Dates are estimates, counted in business days.</p>
    </div>
  </div>
</section>

<section class="sec" id="damaged" aria-labelledby="dmg-t">
  <div class="wrap">
    <div class="sec-head"><div><h2 class="h2" id="dmg-t">Arrived damaged?</h2><p class="sub" style="margin-top:12px">We print and send a new one at no cost.</p></div></div>
    <ol class="mend">
      <li><b>Take a photo</b><p>Of the print and the packaging it came in.</p></li>
      <li><b>Send it to us</b><p>Message <a href="${K.IG.url}" rel="noopener">${K.IG.handle}</a> on Instagram within 14 days of delivery.</p></li>
      <li><b>Get a new print</b><p>We print a new one and send it to you, tracked like the first.</p></li>
    </ol>
  </div>
</section>

<section class="sec tight" aria-labelledby="where-t">
  <div class="wrap">
    <div class="sec-head"><h2 class="h2" id="where-t">Where we ship</h2></div>
    <div class="regions">${K.regions().map(([n, l]) => `<div><h3>${esc(n)}</h3><p>${l.map(([, name]) => esc(name)).join(", ")}</p></div>`).join("")}</div>
  </div>
</section>

<section class="sec" id="questions" aria-labelledby="qa-t">
  <div class="wrap">
    <div class="sec-head"><h2 class="h2" id="qa-t">Questions</h2></div>
    ${faq(Object.values(K.questions()).slice(0, 5))}
  </div>
</section>`;
    const to = $("#to"), legs = $$("[data-legs] li");
    const fill = () => {
      const d = K.estimate(K.zoneOf(to.value).id);
      $("[data-eta]").textContent = K.range(d.arrive[0], d.arrive[1]);
      $("[data-t1]").textContent = K.range(d.printed[0], d.printed[1]);
      $("[data-t2]").textContent = `From ${K.day(d.sent)}`;
      $("[data-t3]").textContent = K.range(d.arrive[0], d.arrive[1]);
    };
    const run = () => {
      fill();
      legs.forEach((l) => l.classList.remove("done"));
      requestAnimationFrame(() => requestAnimationFrame(() => legs.forEach((l, i) => setTimeout(() => l.classList.add("done"), K.reduce ? 0 : i * 350))));
    };
    fill();
    to.addEventListener("change", () => { K.setCountry(to.value); run(); });
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); run(); } });
    io.observe($("[data-legs]"));
  }

  // ---------- Thanks and not found ----------
  function thanks() {
    K.bag.clear();
    main.innerHTML = `
<div class="wrap msg"><h1 class="big">Thank you</h1><p class="sub">Your order is in. Your receipt is on its way to your inbox, and you'll get a tracking link as soon as your print ships.</p><a class="btn" href="shop.html">Keep shopping</a></div>
<section class="sec tight"><div class="wrap">${perks()}</div></section>`;
  }
  function missing() {
    document.title = "Page not found | KAMI";
    main.innerHTML = `<div class="wrap msg"><h1 class="big">Page not found</h1><p class="sub">This page doesn't exist, but the prints do.</p><a class="btn" href="shop.html">Shop all prints</a></div>`;
  }

  // ---------- Start ----------
  chrome();
  const PAGES = { home, shop, print, bag, about, shipping, thanks };
  K.load().then(() => {
    bagCount();
    K.bag.on(bagCount);
    (PAGES[page] || missing)();
    if (page === "print") addEventListener("hashchange", () => { print(); scrollTo(0, 0); });
    if (location.hash && !["print", "shop"].includes(page)) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
  }).catch(() => {
    main.innerHTML = `<div class="wrap msg"><h1 class="big">The prints didn't load</h1><p class="sub">Check your connection and reload the page.</p><button class="btn" type="button" onclick="location.reload()">Reload</button></div>`;
  });
})();
