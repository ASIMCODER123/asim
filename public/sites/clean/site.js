// KAMI store: draws the header, footer and each page from the shared shop logic in ../core.js.
// The look: prints hang as white sheets on painted walls. Each theme has its own wall colour,
// the house colour is a deep gallery green, and every print carries a small white wall label.
(() => {
  "use strict";
  const K = window.KAMI;
  const { $, $$, esc, clamp } = K;
  const page = document.body.dataset.page;
  const main = $("#main");

  // ---------- Icons (one line set, 1.6 stroke) ----------
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = {
    menu: svg('<path d="M4 9h16M4 15h16"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    search: svg('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
    prev: svg('<path d="M15 18l-6-6 6-6"/>'),
    next: svg('<path d="M9 18l6-6-6-6"/>'),
    truck: svg('<path d="M2.5 6.5h11v10h-11z"/><path d="M13.5 10h4l3 3.2v3.3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'),
    check: svg('<circle cx="12" cy="12" r="10.5"/><path d="M7.5 12.3l3 3 6-6.3"/>'),
  };
  const MAKE_DAYS = `${K.MAKE[0]} to ${K.MAKE[1]} business days`;
  // A date range that only breaks after its dash: "Mon 21 Dec –" / "Thu 24 Dec"
  const range = (a, b) => K.range(a, b).split(" – ").map((x) => x.replace(/ /g, " ")).join(" – ");

  // ---------- Themes: what each line is about, and the colour of its wall ----------
  // "show" is the three prints a theme leads with (sharp files only); "slugs" is every print in it.
  const THEMES = [
    { id: "discipline", name: "Discipline", note: "Showing up, even on ordinary days", wall: "#aeb7ba",
      show: ["consistent", "patience", "it-becomes-a-choice"],
      slugs: ["consistent", "patience", "it-becomes-a-choice", "boring-before-beautiful", "one-disciplined-day", "over-and-over"] },
    { id: "courage", name: "Courage", note: "Not letting fear make the choice", wall: "#d3b6a5",
      show: ["too-busy-judging", "afraid-to-live", "how-you-could"],
      slugs: ["too-busy-judging", "afraid-to-live", "how-you-could", "never-regret-trying", "like-a-beginner"] },
    { id: "keep-going", name: "Keep going", note: "When it's taking longer than you hoped", wall: "#b5bea7",
      show: ["they-always-do", "head-held-high", "tired-either-way"],
      slugs: ["they-always-do", "head-held-high", "tired-either-way", "change-the-routine", "another-day", "taking-time", "gods-plan"] },
    { id: "action", name: "Take action", note: "Doing it before you feel ready", wall: "#d9c79f",
      show: ["make-them-different", "feel-it", "do-something"],
      slugs: ["make-them-different", "feel-it", "do-something", "the-life-you-want", "its-a-thought", "problems-look-big", "paid-a-price"] },
    { id: "self-worth", name: "Self-worth", note: "Knowing what you're worth", wall: "#c6b8c4",
      show: ["stop-settling", "your-worth", "nothing-to-gain"],
      slugs: ["stop-settling", "your-worth", "nothing-to-gain", "worth-fighting-for", "who-you-have-been"] },
  ];
  const THEME_OF = new Map();
  THEMES.forEach((t) => t.slugs.forEach((s) => THEME_OF.set(s, t)));
  const themeFor = (p) => THEME_OF.get(p.slug) || THEMES[0];
  const inTheme = (t) => t.slugs.filter((s) => K.bySlug.has(s)).map((s) => K.bySlug.get(s));
  // Wall colours to try in the room
  const WALLS = [["Sage", "#b5bea7"], ["Stone", "#aeb7ba"], ["Clay", "#d3b6a5"], ["Sand", "#d9c79f"], ["Chalk", "#ebe8e1"]];

  // ---------- Pieces ----------
  const href = (p) => `print.html#${encodeURIComponent(p.slug)}`;
  const img = (p, sizes, { lazy = true, alt = true } = {}) =>
    `<img src="${K.pic(p.slug)}" srcset="${K.pic(p.slug)} 700w, ${K.pic(p.slug, true)} 1400w" sizes="${sizes}" alt="${alt ? `${esc(p.title)} print` : ""}" width="700" height="700"${lazy ? ' loading="lazy"' : ""} decoding="async">`;
  const wall = (p) => `style="--wall:${themeFor(p).wall}"`;
  // The white wall label that hangs under a print
  const label = (p) => `<span class="label"><b>${esc(p.title)}</b><span><span class="num">30 × 30 cm</span>, <span class="num">A$${K.price()}</span></span></span>`;
  // A print hung on a wall with its label: one link for both
  const hung = (p, sizes, opts) => `
    <a class="hung" href="${href(p)}"><span class="sheet-img">${img(p, sizes, { alt: false, ...opts })}</span>${label(p)}</a>`;
  // A print card: the print on its theme's wall, its title and price
  const card = (p, sizes) => `
    <a class="card" href="${href(p)}">
      <span class="wall" ${wall(p)}><span class="sheet-img">${img(p, sizes, { alt: false })}</span></span>
      <span class="card-row"><span class="card-t">${esc(p.title)}</span><span class="card-p num">A$${K.price()}</span></span>
    </a>`;
  const row = (list) => `<ul class="row">${list.map((p) => `<li>${card(p, "(max-width: 1068px) 60vw, 300px")}</li>`).join("")}</ul>`;
  // A 30 × 30 cm print in a thin frame above a 75 cm sideboard, drawn to scale
  const room = (p, sizes, colour) => `
    <div class="room" role="img" aria-label="${esc(p.title)} in a 30 by 30 centimetre frame above a 75 centimetre sideboard"${colour ? ` style="--wall:${colour}"` : ""}>
      <span class="room-dim" aria-hidden="true">30 cm</span>
      <span class="room-art"><span>${img(p, sizes, { alt: false })}</span></span>
      <span class="room-board"><i></i></span>
      <span class="room-vase"></span>
    </div>`;
  const steps = (list, three) => `
    <ol class="steps${three ? " three" : ""}">${list.map(([t, s]) => `<li><h3>${t}</h3><p>${s}</p></li>`).join("")}</ol>`;
  const specs = () => `
    <dl class="specs">
      <div><dt>Size</dt><dd>30 × 30 cm (12 × 12 in), square</dd></div>
      <div><dt>Paper</dt><dd>${K.PAPER}, a soft finish with no glare</dd></div>
      <div><dt>Frame</dt><dd>Comes unframed and fits a standard 30 × 30 cm frame</dd></div>
      <div><dt>Printing</dt><dd>Made to order in ${MAKE_DAYS}, by a printer near you</dd></div>
      <div><dt>Delivery</dt><dd>Tracked to your door. If it arrives damaged, we send a new one</dd></div>
    </dl>`;
  const faq = (list) => `<div class="faq">${list.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join("")}</div>`;
  const QUESTIONS = {
    time: ["How long will my print take?", `Prints are usually made within ${MAKE_DAYS} of your order. Most arrive within 5 to 8 business days in Australia and 5 to 12 business days elsewhere. You'll get a tracking link by email once it ships.`],
    where: ["Where do you ship?", "Australia, the US, the UK, Canada, New Zealand, most of Europe and much of Asia. Your print is made in or near your country, so it doesn't fly halfway around the world."],
    size: ["What size and paper are the prints?", `Every print is 30 × 30 cm (12 × 12 in) on ${K.PAPER} with a soft, non-reflective finish. Prints come unframed and fit a standard 30 × 30 cm square frame.`],
    more: ["Can I order more than one print?", "Yes. Add as many as you like to your bag and check out once. Each print may come in its own tube."],
    damaged: ["What if it arrives damaged?", `Send a photo to <a href="${K.IG.url}" rel="noopener">${K.IG.handle}</a> on Instagram within 14 days of delivery and we'll print and send a new one at no cost. Because every print is made to order, we can't take returns for a change of mind.`],
    pay: ["How do I pay?", "Checkout is handled by Stripe, so you can pay by card and your card details never reach KAMI."],
  };
  // The prints that lead the pages: the featured ones, then the rest of the home page list
  const picks = () => [...new Set([...(K.cat.featured || []), ...(K.cat.hero || [])])].filter((s) => K.bySlug.has(s)).map((s) => K.bySlug.get(s));
  const zoneOptions = (sel) => K.countries().map(([c, n]) => `<option value="${esc(c)}"${c === sel ? " selected" : ""}>${esc(n)}</option>`).join("");
  const logo = `<span class="mark" aria-hidden="true"></span>KAMI`;

  // ---------- Header and footer ----------
  const LINKS = [["shop", "shop.html", "Shop"], ["about", "about.html", "About"], ["shipping", "shipping.html", "Shipping"]];
  function chrome() {
    const cur = (id) => (id === page || (id === "shop" && page === "print") ? ' aria-current="page"' : "");
    document.body.insertAdjacentHTML("afterbegin", `
<a class="skip" href="#main">Skip to content</a>
<header class="nav">
  <div class="wrap">
    <a class="logo" href="index.html" aria-label="KAMI, home">${logo}</a>
    <ul class="nav-links">${LINKS.map(([id, h, t]) => `<li><a href="${h}"${cur(id)}>${t}</a></li>`).join("")}</ul>
    <a class="bag-link" href="bag.html" data-bag-link${page === "bag" ? ' aria-current="page"' : ""}>Bag<span class="bag-n num" hidden></span></a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="sheet" aria-label="Menu">${I.menu}</button>
  </div>
</header>
<nav class="sheet" id="sheet" aria-label="Menu" inert>
  <ul>${LINKS.map(([id, h, t]) => `<li><a href="${h}"${cur(id)}>${t}</a></li>`).join("")}<li><a href="bag.html">Bag</a></li></ul>
</nav>`);
    document.body.insertAdjacentHTML("beforeend", `
<footer class="foot">
  <div class="wrap">
    <div class="foot-top">
      <div>
        <a class="logo" href="index.html" aria-label="KAMI, home">${logo}</a>
        <p>Square art prints with a short line to keep you going, made to order and printed near you.</p>
      </div>
      <div class="foot-cols">
        <div><h2>Shop</h2><ul><li><a href="shop.html">All prints</a></li>${THEMES.slice(0, 3).map((t) => `<li><a href="shop.html#${t.id}">${t.name}</a></li>`).join("")}<li><a href="bag.html">Bag</a></li></ul></div>
        <div><h2>KAMI</h2><ul><li><a href="about.html">About</a></li><li><a href="about.html#how">How it works</a></li><li><a href="${K.IG.url}" rel="noopener">Instagram</a></li></ul></div>
        <div><h2>Help</h2><ul><li><a href="shipping.html">Shipping</a></li><li><a href="shipping.html#damaged">Damaged prints</a></li><li><a href="shipping.html#questions">Questions</a></li></ul></div>
      </div>
    </div>
    <div class="foot-end">
      <p>Every print is made to order, so we can't take returns for a change of mind. If one arrives damaged, we print and send a new one at no cost.</p>
      <p>© 2026 KAMI. Prices in Australian dollars.</p>
    </div>
  </div>
</footer>`);
    // Menu on small screens
    const btn = $(".menu-btn"), sheet = $("#sheet");
    const setMenu = (open) => {
      btn.setAttribute("aria-expanded", open);
      btn.setAttribute("aria-label", open ? "Close menu" : "Menu");
      btn.innerHTML = open ? I.close : I.menu;
      sheet.classList.toggle("open", open);
      sheet.inert = !open;
      document.documentElement.classList.toggle("menu-open", open);
      if (open) $("a", sheet).focus();
    };
    btn.addEventListener("click", () => setMenu(btn.getAttribute("aria-expanded") !== "true"));
    addEventListener("keydown", (e) => { if (e.key === "Escape" && sheet.classList.contains("open")) { setMenu(false); btn.focus(); } });
    matchMedia("(min-width: 834px)").addEventListener("change", (e) => e.matches && setMenu(false));
  }
  function bagCount() {
    const n = K.bag.count(), el = $(".bag-n"), link = $("[data-bag-link]");
    el.hidden = !n;
    el.textContent = n;
    link.setAttribute("aria-label", n ? `Bag, ${K.prints(n)}` : "Bag");
  }

  // ---------- Home ----------
  function home() {
    const lead = K.bySlug.get("make-them-different") || picks()[0];
    const roomList = picks();
    main.innerHTML = `
<section class="hero" aria-labelledby="hero-t">
  <div class="wrap hero-in">
    <div class="hero-text">
      <h1 class="t-display" id="hero-t">Art prints with a line to keep you going</h1>
      <p class="t-lead">Bold artwork in a 30 × 30 cm square, made to order and printed near you.</p>
      <div class="ctas"><a class="btn light" href="shop.html">Shop prints</a><a class="link" href="#collection">Browse by theme</a></div>
    </div>
    <div class="hero-art">${hung(lead, "(max-width: 833px) 72vw, 440px", { lazy: false })}</div>
  </div>
</section>

<section class="sec" id="collection" aria-labelledby="col-t">
  <div class="wrap">
    <div class="sec-head">
      <h2 class="t-h2" id="col-t">The collection, by theme</h2>
      <p class="t-lead">Each print pairs bold artwork with one short line. Pick a theme to see what's on its wall.</p>
    </div>
    <div class="collection">
      <div class="col-list" role="group" aria-label="Themes">
        ${THEMES.map((t, i) => `<button type="button" data-theme="${t.id}" aria-pressed="${!i}"><span class="swatch" style="--wall:${t.wall}"></span><span class="col-name">${t.name}</span><span class="col-note">${t.note}</span></button>`).join("")}
      </div>
      <div class="col-wall wall" style="--wall:${THEMES[0].wall}">
        ${THEMES.map((t, i) => `
        <div class="col-panel${i ? "" : " on"}" data-panel="${t.id}"${i ? ' aria-hidden="true" inert' : ""}>
          <ul class="col-prints">${t.show.filter((s) => K.bySlug.has(s)).map((s) => `<li>${hung(K.bySlug.get(s), "(max-width: 833px) 56vw, 220px")}</li>`).join("")}</ul>
          <a class="link col-more" href="shop.html#${t.id}">See all ${t.name.toLowerCase()} prints</a>
        </div>`).join("")}
      </div>
    </div>
  </div>
</section>

<section class="sec white" aria-labelledby="wall-t">
  <div class="wrap">
    <div class="sec-head">
      <h2 class="t-h2" id="wall-t">See it on your wall</h2>
      <p class="t-lead">A print in a 30 cm frame above a 75 cm sideboard, drawn to scale. Try a different wall or print.</p>
    </div>
    <div class="room-stage">${room(roomList[4] || roomList[0], "(max-width: 734px) 30vw, 280px", WALLS[0][1])}</div>
    <div class="room-tools">
      <div class="swatches" role="group" aria-label="Wall colour">${WALLS.map(([n, c], i) => `<button type="button" data-wall="${c}" aria-pressed="${!i}"><span class="swatch" style="--wall:${c}"></span>${n}</button>`).join("")}</div>
      <div class="room-pick">
        <button class="round" type="button" data-step="-1" aria-label="Previous print">${I.prev}</button>
        <span id="room-t" aria-live="polite">${esc((roomList[4] || roomList[0]).title)}</span>
        <button class="round" type="button" data-step="1" aria-label="Next print">${I.next}</button>
      </div>
    </div>
  </div>
</section>

<section class="sec" aria-labelledby="get-t">
  <div class="wrap split">
    <div class="detail" role="img" aria-label="A close-up of the fine lines in one of the prints" style="background-image:url('${K.media("shot-eyes.webp")}')"></div>
    <div>
      <h2 class="t-h2" id="get-t">What you get</h2>
      <p class="t-lead">One size and one paper, chosen so every line prints sharp and the print sits well in a frame.</p>
      ${specs()}
      <a class="btn" href="shop.html">Shop prints</a>
    </div>
  </div>
</section>`;

    // The collection: pick a theme and its wall changes colour and shows its prints
    const colWall = $(".col-wall"), tabs = $$("[data-theme]"), panels = $$("[data-panel]");
    const warm = (id) => $$(`[data-panel="${id}"] img`).forEach((im) => (im.loading = "eager"));
    tabs.forEach((b) => {
      b.addEventListener("pointerenter", () => warm(b.dataset.theme));
      b.addEventListener("focus", () => warm(b.dataset.theme));
      b.addEventListener("click", () => {
        const t = THEMES.find((x) => x.id === b.dataset.theme);
        tabs.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        colWall.style.setProperty("--wall", t.wall);
        panels.forEach((p) => {
          const on = p.dataset.panel === t.id;
          p.classList.toggle("on", on);
          p.inert = !on;
          p.setAttribute("aria-hidden", String(!on));
        });
      });
    });

    // On your wall: change the wall colour, or step through the prints
    const stage = $(".room-stage");
    let at = Math.min(4, roomList.length - 1);
    $$("[data-wall]").forEach((b) => b.addEventListener("click", () => {
      $$("[data-wall]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      $(".room", stage).style.setProperty("--wall", b.dataset.wall);
    }));
    $$("[data-step]").forEach((b) => b.addEventListener("click", () => {
      at = (at + Number(b.dataset.step) + roomList.length) % roomList.length;
      const p = roomList[at], im = $(".room-art img", stage);
      im.srcset = `${K.pic(p.slug)} 700w, ${K.pic(p.slug, true)} 1400w`;
      im.src = K.pic(p.slug);
      $(".room", stage).setAttribute("aria-label", `${p.title} in a 30 by 30 centimetre frame above a 75 centimetre sideboard`);
      $("#room-t").textContent = p.title;
    }));
  }

  // ---------- Shop ----------
  function shop() {
    const P = picks();
    const rank = new Map(P.map((p, i) => [p.slug, i]));
    const featured = (p) => (rank.has(p.slug) ? rank.get(p.slug) : 100 + Number(p.no));
    const list = [...K.posters].sort((x, y) => featured(x) - featured(y));
    main.innerHTML = `
<section class="page-head">
  <div class="wrap">
    <h1 class="t-display">Shop prints</h1>
    <p class="t-lead">Every print is 30 × 30 cm on matte paper, A$${K.price()}, and made when you order it.</p>
  </div>
</section>
<section class="shop-body" aria-label="Prints">
  <div class="wrap">
    <div class="tools">
      <div class="chips" role="group" aria-label="Theme">
        <button type="button" data-theme="" aria-pressed="true">All</button>
        ${THEMES.map((t) => `<button type="button" data-theme="${t.id}" aria-pressed="false"><span class="swatch" style="--wall:${t.wall}"></span>${t.name}</button>`).join("")}
      </div>
      <div class="tools-end">
        <label class="search"><span class="sr">Search prints</span>${I.search}<input type="search" id="q" placeholder="Search" autocomplete="off"></label>
        <div class="seg" role="group" aria-label="Sort">
          <button type="button" data-sort="featured" aria-pressed="true">Featured</button>
          <button type="button" data-sort="az" aria-pressed="false">A to Z</button>
        </div>
      </div>
    </div>
    <p class="theme-intro" id="intro" hidden></p>
    <ul class="grid" id="grid">${list.map((p) => `<li data-slug="${esc(p.slug)}">${card(p, "(max-width: 734px) 30vw, (max-width: 1068px) 20vw, 260px")}</li>`).join("")}</ul>
    <p class="empty" id="empty" hidden>No prints match that. <button class="linkish" type="button" id="clear">Show all prints</button></p>
    <p class="sr" role="status" id="count"></p>
  </div>
</section>`;
    const grid = $("#grid"), q = $("#q"), items = $$("li", grid), chips = $$("[data-theme]"), intro = $("#intro");
    let theme = THEMES.find((t) => t.id === location.hash.slice(1)) || null;
    const filter = () => {
      const s = q.value.trim().toLowerCase();
      let n = 0;
      items.forEach((li) => {
        const p = K.bySlug.get(li.dataset.slug);
        const hit = (!theme || themeFor(p) === theme) && (!s || `${p.title} ${p.quote}`.toLowerCase().includes(s));
        li.hidden = !hit;
        n += hit;
      });
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.theme === (theme ? theme.id : ""))));
      intro.hidden = !theme;
      intro.textContent = theme ? `${theme.name}: ${theme.note.charAt(0).toLowerCase()}${theme.note.slice(1)}.` : "";
      $("#empty").hidden = n > 0;
      $("#count").textContent = s || theme ? `${K.prints(n)} found` : "";
    };
    chips.forEach((c) => c.addEventListener("click", () => {
      theme = THEMES.find((t) => t.id === c.dataset.theme) || null;
      history.replaceState(null, "", theme ? `#${theme.id}` : location.pathname + location.search);
      filter();
    }));
    addEventListener("hashchange", () => { theme = THEMES.find((t) => t.id === location.hash.slice(1)) || null; filter(); });
    q.addEventListener("input", filter);
    $("#clear").addEventListener("click", () => { q.value = ""; theme = null; history.replaceState(null, "", location.pathname + location.search); filter(); q.focus(); });
    $$("[data-sort]").forEach((b) => b.addEventListener("click", () => {
      $$("[data-sort]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const get = (li) => K.bySlug.get(li.dataset.slug);
      const by = b.dataset.sort === "az" ? (x, y) => get(x).title.localeCompare(get(y).title) : (x, y) => featured(get(x)) - featured(get(y));
      // Slide the cards to their new places
      const before = new Map(items.map((li) => [li, li.getBoundingClientRect()]));
      items.sort(by).forEach((li) => grid.appendChild(li));
      if (K.reduce) return;
      items.forEach((li) => {
        if (li.hidden) return;
        const r0 = before.get(li), r = li.getBoundingClientRect();
        const dx = r0.left - r.left, dy = r0.top - r.top;
        if (!dx && !dy) return;
        li.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 450, easing: "cubic-bezier(.2,.7,.2,1)" });
      });
    }));
    filter();
  }

  // ---------- Print page ----------
  function print() {
    const p = K.bySlug.get(decodeURIComponent(location.hash.slice(1)));
    if (!p) return missing();
    document.title = `${p.title} | KAMI`;
    const t = themeFor(p);
    const zones = K.cat.shipping;
    const ship = K.shipId();
    const same = inTheme(t).filter((x) => x !== p);
    const more = same.length >= 4 ? same.slice(0, 4) : same.concat(Array.from({ length: 8 }, (_, i) => K.next(p, i + 1)).filter((x) => !same.includes(x))).slice(0, 4);
    main.innerHTML = `
<div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="shop.html">Shop</a><span aria-hidden="true">/</span><a href="shop.html#${t.id}">${esc(t.name)}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(p.title)}</span></nav>
  <div class="buy">
    <div class="gallery">
      <div class="stage" style="--wall:${t.wall}">
        <div class="view on" data-view="print"><span class="view-print sheet-img">${img(p, "(max-width: 833px) 60vw, 440px", { lazy: false })}</span></div>
        <div class="view" data-view="wall">${room(p, "(max-width: 833px) 30vw, 220px", t.wall)}</div>
        <div class="view" data-view="close"><div class="zoom" role="img" aria-label="A close-up of ${esc(p.title)}" style="background-image:url('${K.pic(p.slug, true)}')"></div></div>
      </div>
      <div class="views" role="group" aria-label="Views">
        <button type="button" data-show="print" aria-pressed="true">Print</button>
        <button type="button" data-show="wall" aria-pressed="false">On a wall</button>
        <button type="button" data-show="close" aria-pressed="false">Close-up</button>
      </div>
    </div>
    <div class="panel">
      <a class="theme-tag" href="shop.html#${t.id}"><span class="swatch" style="--wall:${t.wall}"></span>${esc(t.name)}</a>
      <h1>${esc(p.title)}</h1>
      <p class="line-q">${esc(p.quote)}</p>
      <p class="price num">A$${K.price()}</p>
      <fieldset class="opt-group">
        <legend>Size</legend>
        <div class="opts"><div class="opt fixed"><b>${esc(K.cat.size.label)}</b><small>${esc(K.cat.size.note)}, ${K.PAPER}, unframed</small></div></div>
      </fieldset>
      <fieldset class="opt-group">
        <legend>Ship to</legend>
        <div class="opts">${zones.map((z) => `
          <label class="opt"><input type="radio" name="ship" value="${esc(z.id)}"${z.id === ship ? " checked" : ""}><b>${esc(z.label)}</b><em class="num">${K.money(z.price)}</em><small>${esc(z.note)}</small></label>`).join("")}
        </div>
      </fieldset>
      <p class="eta" aria-live="polite">${I.truck}<span data-eta></span></p>
      <div class="btns">
        <button class="btn wide" type="button" id="add">Add to bag</button>
        <button class="btn line wide" type="button" id="now">Buy now</button>
      </div>
      <p class="note" role="status" id="note"></p>
      <ul class="assure">
        <li><b>Made to order.</b> Printing takes ${MAKE_DAYS}.</li>
        <li><b>Covered if damaged.</b> We send a new print at no cost. <a href="shipping.html#damaged">How it works</a></li>
        <li><b>Secure checkout.</b> Payment is handled by Stripe.</li>
      </ul>
    </div>
  </div>
</div>
<div class="stick" aria-hidden="true" inert>
  <div class="wrap"><b>${esc(p.title)}</b><span class="num">A$${K.price()}</span><button class="btn small" type="button" id="add2">Add to bag</button></div>
</div>

<section class="sec white" aria-labelledby="get-t">
  <div class="wrap split">
    <div>
      <h2 class="t-h2" id="get-t">What you get</h2>
      <p class="t-lead">One size and one paper, the same for every print.</p>
    </div>
    ${specs()}
  </div>
</section>

<section class="sec" aria-labelledby="faq-t">
  <div class="wrap split top">
    <h2 class="t-h2" id="faq-t">Questions</h2>
    ${faq([QUESTIONS.size, QUESTIONS.time, QUESTIONS.more, QUESTIONS.damaged, QUESTIONS.pay])}
  </div>
</section>

<section class="sec white" aria-labelledby="more-t">
  <div class="wrap">
    <div class="sec-head"><h2 class="t-h2" id="more-t">More in ${esc(t.name.toLowerCase())}</h2><p class="t-lead">${esc(t.note)}. <a class="link" href="shop.html#${t.id}">See them all</a></p></div>
    ${row(more)}
  </div>
</section>`;

    // Views: print, on a wall, close-up
    const views = $$(".view"), tbtn = $$("[data-show]");
    tbtn.forEach((b) => b.addEventListener("click", () => {
      tbtn.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      views.forEach((v) => v.classList.toggle("on", v.dataset.view === b.dataset.show));
    }));
    // Close-up: move around the print with the pointer, or drag on touch
    const zoom = $(".zoom");
    const look = (e) => {
      const r = zoom.getBoundingClientRect();
      const x = clamp((e.clientX - r.left) / r.width, 0, 1), y = clamp((e.clientY - r.top) / r.height, 0, 1);
      zoom.style.backgroundPosition = `${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%`;
    };
    zoom.addEventListener("pointermove", look);
    zoom.addEventListener("pointerdown", (e) => { zoom.setPointerCapture(e.pointerId); look(e); });

    // Shipping choice and delivery dates
    const eta = $("[data-eta]");
    const showEta = () => {
      const d = K.estimate($('input[name="ship"]:checked').value);
      eta.innerHTML = `Order today and it should arrive <b>${range(d.arrive[0], d.arrive[1])}</b>.`;
    };
    $$('input[name="ship"]').forEach((r) => r.addEventListener("change", () => { K.setShip(r.value); showEta(); }));
    showEta();

    // Buying
    const note = $("#note");
    const add = (b) => {
      K.bag.add(p.slug);
      const n = K.bag.items().find((x) => x.slug === p.slug)?.qty || 1;
      note.innerHTML = `${n > 1 ? `${n} of this print are in your bag.` : "Added to your bag."} <a href="bag.html">View bag</a>`;
      b.textContent = "Added";
      clearTimeout(b._t);
      b._t = setTimeout(() => (b.textContent = "Add to bag"), 1600);
    };
    $("#add").addEventListener("click", (e) => add(e.currentTarget));
    $("#add2").addEventListener("click", (e) => add(e.currentTarget));
    $("#now").addEventListener("click", async (e) => {
      const b = e.currentTarget;
      b.setAttribute("aria-busy", "true");
      note.textContent = "Opening checkout…";
      const r = await K.checkout({ slug: p.slug, ship: $('input[name="ship"]:checked').value });
      if (r.url) { location.href = r.url; return; }
      b.removeAttribute("aria-busy");
      note.textContent = r.text;
    });

    // The bar along the bottom once the buttons scroll away
    const stick = $(".stick"), btns = $(".panel .btns");
    new IntersectionObserver(([e]) => {
      const on = !e.isIntersecting && e.boundingClientRect.top < 0;
      stick.classList.toggle("on", on);
      stick.inert = !on;
      stick.setAttribute("aria-hidden", String(!on));
    }).observe(btns);
  }

  // ---------- Bag ----------
  function bag() {
    const draw = () => {
      const items = K.bag.items();
      if (!items.length) {
        main.innerHTML = `
<section class="done-page">
  <div class="wrap">
    <h1 class="t-display">Your bag is empty</h1>
    <p class="t-lead">Pick a print or two and they'll wait here until you check out.</p>
    <a class="btn" href="shop.html">Shop prints</a>
  </div>
</section>
<section class="sec white" aria-labelledby="pop-t">
  <div class="wrap">
    <div class="sec-head"><h2 class="t-h2" id="pop-t">A good place to start</h2></div>
    ${row(picks().slice(0, 4))}
  </div>
</section>`;
        return;
      }
      const country = K.bagCountry();
      const zone = country ? K.zoneOf(country) : K.zone(K.shipId());
      const sub = K.bag.subtotal(), fee = zone.price;
      const d = K.estimate(zone.id);
      const total = sub + (country ? fee : 0);
      main.innerHTML = `
<div class="wrap">
  <div class="bag-head">
    <h1 class="t-display">Your bag total is <span class="num">A$${total}</span></h1>
    <p class="t-lead">Made to order and sent with tracking.</p>
  </div>
  <div class="bag-grid">
    <ul class="lines">${items.map(({ slug, qty }) => {
      const p = K.bySlug.get(slug);
      return `
      <li class="bag-line">
        <a class="wall" href="${href(p)}" tabindex="-1" aria-hidden="true" ${wall(p)}><span class="sheet-img">${img(p, "120px", { alt: false })}</span></a>
        <div><h2><a href="${href(p)}">${esc(p.title)}</a></h2><p>${esc(K.cat.size.label)}, ${K.PAPER}</p></div>
        <div class="line-end"><b class="num">A$${qty * K.price()}</b></div>
        <div class="qty-wrap"><label class="sr" for="q-${esc(slug)}">Quantity of ${esc(p.title)}</label>
          <select class="field small qty" id="q-${esc(slug)}" data-qty="${esc(slug)}">${Array.from({ length: K.MAX_QTY }, (_, i) => `<option${i + 1 === qty ? " selected" : ""}>${i + 1}</option>`).join("")}</select>
          <button class="linkish" type="button" data-remove="${esc(slug)}">Remove<span class="sr"> ${esc(p.title)}</span></button></div>
      </li>`;
    }).join("")}</ul>
    <aside class="sum-box" aria-labelledby="sum-t">
      <h2 id="sum-t">Order summary</h2>
      <dl>
        <dt>Subtotal</dt><dd class="num">A$${sub}</dd>
        <dt><label for="to">Shipping to</label> <select class="field small" id="to">${country ? "" : '<option value="" selected>Choose a country</option>'}${zoneOptions(country)}</select></dt><dd class="num">${country ? K.money(fee) : "—"}</dd>
        <dt class="total">Total</dt><dd class="total num">A$${total}</dd>
      </dl>
      <button class="btn wide" type="button" data-checkout>Check out</button>
      <p class="eta">${I.truck}<span>${country ? `Order today and it should arrive <b>${range(d.arrive[0], d.arrive[1])}</b>.` : "Choose a country to see delivery dates."}</span></p>
      <p class="note" role="status" id="note"></p>
      <div class="sum-notes">
        <p>Checkout is handled by Stripe. Your card details never reach KAMI.</p>
        <p>Every print is made to order, so we can't take returns for a change of mind. If one arrives damaged, <a href="shipping.html#damaged">we send a new one</a>.</p>
      </div>
    </aside>
  </div>
</div>`;
      $$("[data-qty]").forEach((s) => s.addEventListener("change", () => { const id = s.id; K.bag.set(s.dataset.qty, +s.value); $(`#${CSS.escape(id)}`)?.focus(); }));
      $$("[data-remove]").forEach((b) => b.addEventListener("click", () => { K.bag.set(b.dataset.remove, 0); ($(".qty") || $("h1"))?.focus(); }));
      $("#to").addEventListener("change", (e) => { if (e.target.value) { K.setCountry(e.target.value); draw(); $("#to").focus(); } });
      $$("[data-checkout]").forEach((b) => b.addEventListener("click", async () => {
        const note = $("#note"), to = $("#to");
        if (!to.value) { note.textContent = "Choose the country you're shipping to first."; to.focus(); return; }
        $$("[data-checkout]").forEach((x) => x.setAttribute("aria-busy", "true"));
        note.textContent = "Opening checkout…";
        const r = await K.checkout({ items: K.bag.items(), ship: K.zoneOf(to.value).id });
        if (r.url) { location.href = r.url; return; }
        $$("[data-checkout]").forEach((x) => x.removeAttribute("aria-busy"));
        note.textContent = r.text;
      }));
    };
    K.bag.on(draw);
    draw();
  }

  // ---------- About ----------
  function about() {
    const three = ["they-always-do", "stop-settling", "patience"].filter((s) => K.bySlug.has(s)).map((s) => K.bySlug.get(s));
    main.innerHTML = `
<section class="page-head">
  <div class="wrap">
    <h1 class="t-display">About KAMI</h1>
    <p class="t-lead">KAMI makes square art prints that pair bold artwork with a short line to keep you going.</p>
  </div>
</section>

<div class="wrap">
  <div class="about-wall wall" style="--wall:${THEMES[2].wall}">
    <ul class="hang">${three.map((p) => `<li>${hung(p, "(max-width: 833px) 68vw, 300px")}</li>`).join("")}</ul>
  </div>
</div>

<section class="sec" aria-labelledby="made-t">
  <div class="wrap split top">
    <h2 class="t-h2" id="made-t">Made when you order it</h2>
    <div class="prose">
      <p>Each print is made after you order it, by a printer in or near your country. Nothing waits in a warehouse, and nothing travels further than it needs to.</p>
      <p>Every print is the same size, 30 × 30 cm, on ${K.PAPER} with a soft finish and no glare. It comes unframed and fits a standard square frame.</p>
      <p>The prints are grouped by what their line is about: ${THEMES.map((t) => `<a class="link" href="shop.html#${t.id}">${t.name.toLowerCase()}</a>`).join(", ").replace(/, ([^,]*)$/, " and $1")}.</p>
    </div>
  </div>
</section>

<section class="sec white" id="how" aria-labelledby="how-t">
  <div class="wrap">
    <div class="sec-head"><h2 class="t-h2" id="how-t">How it works</h2></div>
    ${steps([
      ["Pick", `Choose a print, or a few. Every one is 30 × 30 cm and A$${K.price()}.`],
      ["Print", `A printer near you makes it on ${K.PAPER}, which takes ${MAKE_DAYS}.`],
      ["Ship", "It's packed and sent with tracking. You get the link by email."],
      ["Hang", "It fits a standard 30 × 30 cm square frame, ready for your wall."],
    ])}
  </div>
</section>

<section class="sec" aria-labelledby="ig-t">
  <div class="wrap sec-head flat">
    <h2 class="t-h2" id="ig-t">Follow KAMI</h2>
    <div>
      <p class="t-lead">New prints show up on Instagram first, at ${K.IG.handle}.</p>
      <div class="ctas"><a class="btn" href="${K.IG.url}" rel="noopener">Open Instagram</a><a class="link" href="shop.html">Shop prints</a></div>
    </div>
  </div>
</section>`;
  }

  // ---------- Shipping ----------
  function shipping() {
    const c = K.country();
    main.innerHTML = `
<section class="page-head">
  <div class="wrap">
    <h1 class="t-display">Shipping</h1>
    <p class="t-lead">Every print is made in or near your country and tracked to your door.</p>
  </div>
</section>

<section class="sec-tight" aria-labelledby="when-t">
  <div class="wrap">
    <div class="eta-panel">
      <div>
        <h2 class="t-h2" id="when-t">When it arrives</h2>
        <label for="to">Sending to</label>
        <select class="field" id="to">${zoneOptions(c)}</select>
        <p class="eta-big" aria-live="polite"><small>Order today and it should arrive</small><span data-eta></span></p>
      </div>
      <div>
        <ol class="track" data-track>
          <li><b>Ordered</b><span>Today</span></li>
          <li><b>Printed</b><span data-t1></span></li>
          <li><b>On its way</b><span data-t2></span></li>
          <li><b>At your door</b><span data-t3></span></li>
        </ol>
        <p class="t-small track-note">Dates are estimates, counted in business days.</p>
      </div>
    </div>
  </div>
</section>

<section class="sec" id="damaged" aria-labelledby="dmg-t">
  <div class="wrap">
    <div class="sec-head"><h2 class="t-h2" id="dmg-t">Arrived damaged?</h2><p class="t-lead">We print and send a new one at no cost.</p></div>
    ${steps([
      ["Take a photo", "Of the print and the packaging it came in."],
      ["Send it to us", `Message <a href="${K.IG.url}" rel="noopener">${K.IG.handle}</a> on Instagram within 14 days of delivery.`],
      ["Get a new print", "We print a new one and send it to you, tracked like the first."],
    ], true)}
  </div>
</section>

<section class="sec white" aria-labelledby="where-t">
  <div class="wrap">
    <div class="sec-head"><h2 class="t-h2" id="where-t">Where we ship</h2></div>
    <div class="regions">${K.regions().map(([n, l]) => `<div><h3>${esc(n)}</h3><p>${l.map(([, name]) => esc(name)).join(", ")}</p></div>`).join("")}</div>
  </div>
</section>

<section class="sec" id="questions" aria-labelledby="faq-t">
  <div class="wrap split top">
    <h2 class="t-h2" id="faq-t">Questions</h2>
    ${faq([QUESTIONS.time, QUESTIONS.where, QUESTIONS.size, QUESTIONS.more, QUESTIONS.damaged])}
  </div>
</section>`;
    const to = $("#to"), track = $("[data-track]"), stops = $$("li", track);
    const run = () => {
      const d = K.estimate(K.zoneOf(to.value).id);
      $("[data-eta]").textContent = range(d.arrive[0], d.arrive[1]);
      $("[data-t1]").textContent = range(d.printed[0], d.printed[1]);
      $("[data-t2]").textContent = `From ${K.day(d.sent)}`;
      $("[data-t3]").textContent = range(d.arrive[0], d.arrive[1]);
      // The line runs from Ordered to At your door again for each new country
      track.style.setProperty("--p", 0);
      stops.forEach((s) => s.classList.remove("done"));
      requestAnimationFrame(() => requestAnimationFrame(() => {
        track.style.setProperty("--p", 1);
        stops.forEach((s, i) => setTimeout(() => s.classList.add("done"), K.reduce ? 0 : i * 420));
      }));
    };
    to.addEventListener("change", () => { K.setCountry(to.value); run(); });
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); run(); } });
    io.observe(track);
    const d0 = K.estimate(K.zoneOf(c).id);
    $("[data-eta]").textContent = range(d0.arrive[0], d0.arrive[1]);
  }

  // ---------- Thanks and not found ----------
  function thanks() {
    K.bag.clear();
    main.innerHTML = `
<section class="done-page">
  <div class="wrap">
    <span class="done-mark">${I.check}</span>
    <h1 class="t-display">Thank you for your order</h1>
    <p class="t-lead">Your receipt is on its way to your inbox, and you'll get a tracking link as soon as your print ships.</p>
    <a class="btn" href="shop.html">Back to the shop</a>
    ${steps([
      ["Ordered", "Your payment went through and your order is in."],
      ["Printed", `A printer near you makes it within ${MAKE_DAYS}.`],
      ["Shipped", "You get a tracking link by email when it leaves."],
      ["Delivered", `If it arrives damaged, <a href="shipping.html#damaged">we send a new one</a>.`],
    ])}
  </div>
</section>`;
  }
  function missing() {
    document.title = "Page not found | KAMI";
    main.innerHTML = `
<section class="done-page">
  <div class="wrap">
    <h1 class="t-display">Page not found</h1>
    <p class="t-lead">This page doesn't exist, but the prints do.</p>
    <a class="btn" href="shop.html">Shop prints</a>
  </div>
</section>`;
  }

  // ---------- Start ----------
  chrome();
  const PAGES = { home, shop, print, bag, about, shipping, thanks };
  K.load().then(() => {
    bagCount();
    K.bag.on(bagCount);
    (PAGES[page] || missing)();
    K.reveal(main);
    if (page === "print") addEventListener("hashchange", () => { print(); scrollTo(0, 0); });
    if (location.hash && page !== "print" && page !== "shop") requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
  }).catch(() => {
    main.innerHTML = `<section class="done-page"><div class="wrap"><h1 class="t-display">The prints didn't load</h1><p class="t-lead">Check your connection and reload the page.</p><button class="btn" type="button" onclick="location.reload()">Reload</button></div></section>`;
  });
})();
