// KAMI, site 1 (clean): draws the header, footer and each page from the shared shop logic in ../core.js.
(() => {
  "use strict";
  const K = window.KAMI;
  const { $, $$, esc, clamp } = K;
  const page = document.body.dataset.page;
  const main = $("#main");

  // ---------- Icons (one line set, 1.5 stroke) ----------
  const svg = (d, label) => `<svg viewBox="0 0 24 24" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${d}</svg>`;
  const I = {
    bag: svg('<path d="M5.5 8h13l-1 12.5h-11z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
    menu: svg('<path d="M4 9h16M4 15h16"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    search: svg('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
    prev: svg('<path d="M15 18l-6-6 6-6"/>'),
    next: svg('<path d="M9 18l6-6-6-6"/>'),
    truck: svg('<path d="M2.5 6.5h11v10h-11z"/><path d="M13.5 10h4l3 3.2v3.3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'),
    printer: svg('<path d="M7 9V3.5h10V9"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>'),
    shield: svg('<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/>'),
    lock: svg('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
    frame: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="1"/><rect x="7.5" y="7.5" width="9" height="9"/>'),
    paper: svg('<path d="M6 3h9l4 4v14H6z"/><path d="M14.5 3v4.5H19"/>'),
    clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    box: svg('<path d="M20.5 7.5L12 3 3.5 7.5v9L12 21l8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>'),
    camera: svg('<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
    send: svg('<path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>'),
    check: svg('<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.8 2.8L16.2 9.6"/>'),
    pin: svg('<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
  };
  const MAKE_DAYS = `${K.MAKE[0]} to ${K.MAKE[1]} business days`;

  // ---------- Pieces ----------
  const href = (p) => `print.html#${encodeURIComponent(p.slug)}`;
  const img = (p, sizes, { lazy = true, cls = "" } = {}) =>
    `<img${cls ? ` class="${cls}"` : ""} src="${K.pic(p.slug)}" srcset="${K.pic(p.slug)} 700w, ${K.pic(p.slug, true)} 1400w" sizes="${sizes}" alt="${esc(p.title)}, print No. ${p.no}" width="700" height="700"${lazy ? ' loading="lazy"' : ""} decoding="async">`;
  const card = (p, sizes = "(max-width: 734px) 40vw, 240px") => `
    <a class="card" href="${href(p)}">
      <span class="card-pic">${img(p, sizes)}</span>
      <span class="card-txt">
        <span class="card-no">No. ${p.no}</span>
        <span class="card-t">${esc(p.title)}</span>
        <span class="card-q">${esc(p.quote)}</span>
        <span class="card-p num">A$${K.price()}</span>
      </span>
    </a>`;
  // A 30 × 30 cm print in a thin frame above a 75 cm sideboard, drawn to scale
  const room = (p, sizes = "(max-width: 734px) 40vw, 320px") => `
    <div class="room" role="img" aria-label="${esc(p.title)} in a 30 by 30 centimetre frame above a 75 centimetre sideboard">
      <span class="room-dim" aria-hidden="true">30 cm</span>
      <span class="room-art"><span>${img(p, sizes).replace(/ alt="[^"]*"/, ' alt=""')}</span></span>
      <span class="room-board"><i></i></span>
      <span class="room-vase"></span>
    </div>`;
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
  const shelf = (list, id) => `
    <ul class="shelf" id="${id}">${list.map((p) => `<li>${card(p, "(max-width: 734px) 52vw, 220px")}</li>`).join("")}</ul>`;
  const shelfNav = (id) => `
    <div class="shelf-nav">
      <button class="round" type="button" data-shelf="${id}" data-dir="-1" aria-label="Scroll back">${I.prev}</button>
      <button class="round" type="button" data-shelf="${id}" data-dir="1" aria-label="Scroll on">${I.next}</button>
    </div>`;
  const zoneOptions = (sel) => K.countries().map(([c, n]) => `<option value="${esc(c)}"${c === sel ? " selected" : ""}>${esc(n)}</option>`).join("");

  // ---------- Header and footer ----------
  const LINKS = [["shop", "shop.html", "Shop"], ["about", "about.html", "About"], ["shipping", "shipping.html", "Shipping"]];
  function chrome() {
    const cur = (id) => (id === page || (id === "shop" && page === "print") ? ' aria-current="page"' : "");
    document.body.insertAdjacentHTML("afterbegin", `
<a class="skip" href="#main">Skip to content</a>
<header class="nav">
  <div class="wrap">
    <a class="logo" href="index.html" aria-label="KAMI, home"><span class="seal" lang="ja" aria-hidden="true">紙</span>KAMI</a>
    <ul class="nav-links">${LINKS.map(([id, h, t]) => `<li><a href="${h}"${cur(id)}>${t}</a></li>`).join("")}</ul>
    <a class="icon-btn" href="bag.html" data-bag-link aria-label="Bag">${I.bag}<span class="bag-n num" hidden></span></a>
    <button class="icon-btn menu-btn" type="button" aria-expanded="false" aria-controls="sheet" aria-label="Menu">${I.menu}</button>
  </div>
</header>
<nav class="sheet" id="sheet" aria-label="Menu" inert>
  <ul>${LINKS.map(([id, h, t]) => `<li><a href="${h}"${cur(id)}>${t}</a></li>`).join("")}<li><a href="bag.html">Bag</a></li></ul>
</nav>`);
    document.body.insertAdjacentHTML("beforeend", `
<footer class="foot">
  <div class="wrap">
    <p class="foot-note">Every print is made to order, so we can't take returns for a change of mind. If a print arrives damaged, we print and send a new one at no cost. <a href="shipping.html#damaged">How it works</a></p>
    <div class="foot-cols">
      <div><h2>Shop</h2><ul><li><a href="shop.html">All prints</a></li><li><a href="bag.html">Bag</a></li></ul></div>
      <div><h2>About KAMI</h2><ul><li><a href="about.html">About</a></li><li><a href="about.html#how">How it works</a></li><li><a href="${K.IG.url}" rel="noopener">Instagram</a></li></ul></div>
      <div><h2>Help</h2><ul><li><a href="shipping.html">Shipping</a></li><li><a href="shipping.html#damaged">Damaged prints</a></li><li><a href="shipping.html#questions">Questions</a></li></ul></div>
      <div><h2>Prints</h2><ul><li>30 × 30 cm</li><li>${K.PAPER}</li><li>Made to order</li></ul></div>
    </div>
    <div class="foot-end"><span>© 2026 KAMI</span><span>Prices in Australian dollars</span></div>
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

  // Sideways shelves: arrow buttons scroll by most of a screen, and turn off at either end
  function shelves(root = main) {
    $$(".shelf, .hl-track", root).forEach((track) => {
      const btns = $$(`[data-shelf="${track.id}"]`);
      const sync = () => {
        const max = track.scrollWidth - track.clientWidth - 2;
        btns.forEach((b) => (b.disabled = b.dataset.dir < 0 ? track.scrollLeft <= 2 : track.scrollLeft >= max));
      };
      btns.forEach((b) => b.addEventListener("click", () => {
        const step = track.firstElementChild ? track.firstElementChild.getBoundingClientRect().width + 20 : 300;
        const n = Math.max(1, Math.floor(track.clientWidth / step));
        track.scrollBy({ left: b.dataset.dir * step * n, behavior: K.reduce ? "auto" : "smooth" });
      }));
      track.addEventListener("scroll", sync, { passive: true });
      addEventListener("resize", sync);
      sync();
    });
  }

  // ---------- Home ----------
  function home() {
    const P = picks();
    const [a, b, c] = P;
    const tiles = P.slice(3, 7);
    const HL = [
      ["hero-field-sm.webp", "hero-field.webp", "Ink art, printed sharp", `Printed on ${K.PAPER} with a soft finish and no glare.`, "50% 70%"],
      ["room", null, "30 × 30 cm, square", "Fits a standard square frame. Prints arrive unframed."],
      ["shot-crouch.webp", null, "Made when you order it", `A printer close to you makes your print within ${MAKE_DAYS}.`, "70% 50%"],
      ["shot-band.webp", null, "Tracked to your door", "You get a tracking link by email as soon as it ships.", "70% 50%"],
      ["shot-hair.webp", null, "Covered on the way", "If a print arrives damaged, send a photo within 14 days and we send a new one.", "70% 50%"],
    ];
    main.innerHTML = `
<section class="hero" aria-labelledby="hero-t">
  <div class="narrow">
    <h1 class="t-hero" id="hero-t">Japanese ink art prints</h1>
    <p class="t-sub muted">Thirty square prints of manga ink art, each with one short line. Printed when you order.</p>
    <div class="ctas"><a class="btn" href="shop.html">Shop the prints</a><a class="more" href="about.html#how">How they're made</a></div>
  </div>
  <div class="hero-stage" aria-hidden="true">
    <a class="fan l" href="${href(b)}" tabindex="-1"><span class="fan-in sheet-img">${img(b, "(max-width: 734px) 58vw, 30vw", { lazy: false })}</span></a>
    <a class="fan r" href="${href(c)}" tabindex="-1"><span class="fan-in sheet-img">${img(c, "(max-width: 734px) 58vw, 30vw", { lazy: false })}</span></a>
    <a class="fan c" href="${href(a)}" tabindex="-1"><span class="fan-in sheet-img">${img(a, "(max-width: 734px) 58vw, 30vw", { lazy: false })}</span></a>
  </div>
</section>

<section class="hl" aria-labelledby="hl-t">
  <div class="wrap sec-head"><h2 class="t-h2" id="hl-t" data-reveal>A closer look</h2></div>
  <div class="hl-track" id="hl" tabindex="0" aria-label="A closer look, scroll sideways">
    ${HL.map(([src, big, t, s, pos], i) => `
    <figure class="hl-card" data-i="${i}">
      ${src === "room" ? `<div class="wall">${room(a, "(max-width: 734px) 25vw, 260px")}</div>` : `<img src="${K.media(src)}"${big ? ` srcset="${K.media(src)} 1200w, ${K.media(big)} 2400w" sizes="(max-width: 734px) 86vw, 1000px"` : ""} alt="" width="1600" height="996" loading="lazy" decoding="async" style="object-position:${pos}">`}
      <figcaption>${t}. <span>${s}</span></figcaption>
    </figure>`).join("")}
  </div>
  <div class="hl-nav">
    <div class="dots" role="group" aria-label="Choose a card">${HL.map((h, i) => `<button type="button" aria-label="${h[2]}" data-dot="${i}"${i ? "" : ' aria-current="true"'}></button>`).join("")}</div>
  </div>
</section>

<section class="sec dark close" aria-labelledby="close-t">
  <div class="narrow">
    <h2 class="t-h2" id="close-t" data-reveal>Every brush mark, up close</h2>
    <p class="t-lead muted" data-reveal="2">Each print is a panel of Japanese ink art with one short line added, printed on matte paper so the blacks stay deep.</p>
  </div>
  <div class="close-frame"><img src="${K.media("shot-eyes.webp")}" alt="A close-up of the ink lines of a face from one of the prints" width="1600" height="998" loading="lazy" decoding="async"></div>
  <dl class="facts">
    <div data-reveal><dt class="num">30 × 30 cm</dt><dd>Square, and fits a standard frame</dd></div>
    <div data-reveal="2"><dt class="num">200 gsm</dt><dd>Matte paper with no glare</dd></div>
    <div data-reveal="3"><dt class="num">2 to 3 days</dt><dd>To print, before it ships to you</dd></div>
  </dl>
</section>

<section class="tiles" aria-label="Featured prints">
  ${tiles.map((p, i) => `
  <article class="tile${i === 1 || i === 2 ? " ink" : ""}">
    <h3 class="t-h3">${esc(p.title)}</h3>
    <p class="t-lead muted">${esc(p.quote)}</p>
    <div class="ctas"><button class="btn small" type="button" data-add="${esc(p.slug)}">Add to bag</button><a class="more" href="${href(p)}">See the print</a></div>
    <p class="note" role="status" data-note="${esc(p.slug)}"></p>
    <a class="tile-pic sheet-img" href="${href(p)}" tabindex="-1" aria-hidden="true">${img(p, "(max-width: 833px) 78vw, 380px")}</a>
  </article>`).join("")}
</section>

<section class="sec" aria-labelledby="all-t">
  <div class="wrap sec-head">
    <div><h2 class="t-h2" id="all-t">All ${K.posters.length} prints</h2><p class="t-lead muted">A$${K.price()} each, 30 × 30 cm.</p></div>
    ${shelfNav("all")}
  </div>
  ${shelf(K.posters, "all")}
  <div class="wrap"><a class="more" href="shop.html">Shop all prints</a></div>
</section>

<section class="sec grey wall-sec" aria-labelledby="wall-t">
  <div class="wrap">
    <h2 class="t-h2" id="wall-t" data-reveal>See it on your wall</h2>
    <p class="t-lead muted" data-reveal="2">A 30 × 30 cm print above a 75 cm sideboard, drawn to scale. Pick a print to try it.</p>
    <div class="wall-stage" data-reveal>${room(a, "(max-width: 734px) 30vw, 320px")}</div>
    <div class="thumbs wall-pick" role="group" aria-label="Pick a print">
      ${P.slice(0, 6).map((p, i) => `<button type="button" data-try="${esc(p.slug)}" aria-pressed="${!i}"><span>${img(p, "64px").replace(/ alt="[^"]*"/, ' alt=""')}</span>${esc(p.title)}</button>`).join("")}
    </div>
  </div>
</section>

<section class="sec" aria-labelledby="why-t">
  <div class="wrap">
    <div class="sec-head"><h2 class="t-h2" id="why-t">Before you order</h2></div>
    ${whyCards()}
  </div>
</section>`;

    // Hero: three prints spread apart as the page scrolls
    const stage = $(".hero-stage"), fans = $$(".fan", stage);
    const place = () => {
      const w = fans[0].offsetWidth, h = stage.offsetHeight;
      const t = clamp(scrollY / Math.max(1, h), 0, 1);
      const e = 1 - (1 - t) * (1 - t);
      const off = w * (0.6 + 0.28 * e);
      fans[0].style.transform = `translate3d(${-off}px, ${18 - 10 * e}px, ${-180 + 80 * e}px) rotateY(${24 - 12 * e}deg)`;
      fans[1].style.transform = `translate3d(${off}px, ${18 - 10 * e}px, ${-180 + 80 * e}px) rotateY(${-24 + 12 * e}deg)`;
      fans[2].style.transform = `translate3d(0, ${-24 * e}px, ${40 * e}px)`;
    };
    if (K.reduce) place(); else K.onScroll(place);
    addEventListener("resize", place);
    requestAnimationFrame(() => stage.classList.add("in"));

    // Highlights: the dots follow the cards and jump to one
    const track = $("#hl"), cards = $$(".hl-card", track), dots = $$("[data-dot]");
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.intersectionRatio > 0.6) dots.forEach((d) => d.setAttribute("aria-current", String(d.dataset.dot === e.target.dataset.i)));
    }), { root: track, threshold: [0.6] });
    cards.forEach((c) => io.observe(c));
    dots.forEach((d) => d.addEventListener("click", () => {
      const c = cards[d.dataset.dot];
      track.scrollTo({ left: c.offsetLeft - parseFloat(getComputedStyle(track).scrollPaddingLeft || 0), behavior: K.reduce ? "auto" : "smooth" });
    }));

    // Close-up: the picture settles from a little closer as it comes into view
    const frame = $(".close-frame"), z = $("img", frame);
    if (!K.reduce) K.onScroll(() => {
      const r = frame.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const t = clamp((innerHeight - r.top) / (innerHeight * 0.9), 0, 1);
      z.style.setProperty("--z", (1.18 - 0.18 * t).toFixed(4));
    });
    else z.style.setProperty("--z", 1);

    // On your wall: swap the print
    const art = $(".wall-stage .room");
    $$("[data-try]").forEach((b) => b.addEventListener("click", () => {
      const p = K.bySlug.get(b.dataset.try);
      $$("[data-try]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      art.outerHTML = room(p, "(max-width: 734px) 30vw, 320px");
    }));

    addButtons();
    shelves();
  }

  function whyCards() {
    return `
    <ul class="why">
      <li data-reveal>${I.printer}<h3>Made to order</h3><p>Nothing waits in a warehouse. Your print is made after you order, which takes ${MAKE_DAYS}.</p><a class="more" href="about.html#how">How it works</a></li>
      <li data-reveal="2">${I.pin}<h3>Printed near you</h3><p>A printer in or near your country makes it, then it's tracked to your door.</p><a class="more" href="shipping.html">Delivery times</a></li>
      <li data-reveal="3">${I.shield}<h3>Covered if damaged</h3><p>Send a photo within 14 days of delivery and we print and send a new one.</p><a class="more" href="shipping.html#damaged">Damaged prints</a></li>
      <li data-reveal="3">${I.lock}<h3>Secure checkout</h3><p>Payment is handled by Stripe. Your card details never reach KAMI.</p><a class="more" href="bag.html">Your bag</a></li>
    </ul>`;
  }

  // "Add to bag" buttons anywhere on a page
  function addButtons(root = main) {
    $$("[data-add]", root).forEach((b) => b.addEventListener("click", () => {
      const slug = b.dataset.add;
      K.bag.add(slug);
      const n = K.bag.items().find((x) => x.slug === slug)?.qty || 1;
      const note = $(`[data-note="${CSS.escape(slug)}"]`, root);
      if (note) note.innerHTML = `${n > 1 ? `${n} in your bag.` : "Added to your bag."} <a href="bag.html">View bag</a>`;
    }));
  }

  // ---------- Shop ----------
  function shop() {
    main.innerHTML = `
<section class="page-head">
  <div class="wrap">
    <h1 class="t-hero">Shop</h1>
    <p class="t-sub muted">All ${K.posters.length} prints, A$${K.price()} each. Made to order and sent to ${K.countries().length} countries.</p>
  </div>
</section>
<section class="sec grey" style="padding-top:48px" aria-label="All prints">
  <div class="wrap">
    <div class="tools">
      <label class="search"><span class="sr">Search prints</span>${I.search}<input type="search" id="q" placeholder="Search" autocomplete="off"></label>
      <div class="seg" role="group" aria-label="Sort">
        <button type="button" data-sort="no" aria-pressed="true">By number</button>
        <button type="button" data-sort="az" aria-pressed="false">A to Z</button>
      </div>
    </div>
    <ul class="grid" id="grid">${K.posters.map((p) => `<li data-slug="${esc(p.slug)}">${card(p, "(max-width: 734px) 40vw, (max-width: 1068px) 28vw, 260px")}</li>`).join("")}</ul>
    <p class="empty" id="empty" hidden>No prints match that. <button class="linkish" type="button" id="clear">Show all prints</button></p>
    <p class="sr" role="status" id="count"></p>
  </div>
</section>
<section class="sec" aria-labelledby="why-t">
  <div class="wrap">
    <div class="sec-head"><h2 class="t-h2" id="why-t">Before you order</h2></div>
    ${whyCards()}
  </div>
</section>`;
    const grid = $("#grid"), q = $("#q"), items = $$("li", grid);
    const filter = () => {
      const s = q.value.trim().toLowerCase();
      let n = 0;
      items.forEach((li) => {
        const p = K.bySlug.get(li.dataset.slug);
        const hit = !s || `${p.no} ${p.title} ${p.quote}`.toLowerCase().includes(s);
        li.hidden = !hit;
        n += hit;
      });
      $("#empty").hidden = n > 0;
      $("#count").textContent = s ? `${K.prints(n)} found` : "";
    };
    q.addEventListener("input", filter);
    $("#clear").addEventListener("click", () => { q.value = ""; filter(); q.focus(); });
    $$("[data-sort]").forEach((b) => b.addEventListener("click", () => {
      $$("[data-sort]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const by = b.dataset.sort === "az" ? (x, y) => K.bySlug.get(x.dataset.slug).title.localeCompare(K.bySlug.get(y.dataset.slug).title) : (x, y) => K.bySlug.get(x.dataset.slug).no.localeCompare(K.bySlug.get(y.dataset.slug).no);
      // Slide the cards to their new places
      const before = new Map(items.map((li) => [li, li.getBoundingClientRect()]));
      items.sort(by).forEach((li) => grid.appendChild(li));
      if (K.reduce) return;
      items.forEach((li) => {
        const a = before.get(li), r = li.getBoundingClientRect();
        const dx = a.left - r.left, dy = a.top - r.top;
        if (!dx && !dy) return;
        li.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 450, easing: "cubic-bezier(.2,.7,.2,1)" });
      });
    }));
  }

  // ---------- Print page ----------
  function print() {
    const p = K.bySlug.get(decodeURIComponent(location.hash.slice(1)));
    if (!p) return missing();
    document.title = `${p.title} | KAMI`;
    const zones = K.cat.shipping;
    const ship = K.shipId();
    const more = Array.from({ length: 8 }, (_, i) => K.next(p, i + 1));
    main.innerHTML = `
<div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="shop.html">Shop</a><span aria-hidden="true">›</span><span aria-current="page">${esc(p.title)}</span></nav>
  <div class="buy">
    <div class="gallery">
      <div class="stage">
        <div class="view on" data-view="print"><span class="view-print sheet-img">${img(p, "(max-width: 833px) 72vw, 500px", { lazy: false })}</span></div>
        <div class="view" data-view="wall">${room(p, "(max-width: 833px) 30vw, 220px")}</div>
        <div class="view" data-view="close"><div class="zoom" role="img" aria-label="A close-up of ${esc(p.title)}" style="background-image:url('${K.pic(p.slug, true)}')"></div></div>
      </div>
      <div class="thumbs" role="group" aria-label="Views">
        <button type="button" data-show="print" aria-pressed="true"><span>${img(p, "64px").replace(/ alt="[^"]*"/, ' alt=""')}</span>Print</button>
        <button type="button" data-show="wall" aria-pressed="false"><span class="thumb-wall"></span>On a wall</button>
        <button type="button" data-show="close" aria-pressed="false"><span class="thumb-close" style="background-image:url('${K.pic(p.slug)}')"></span>Close-up</button>
      </div>
    </div>
    <div class="panel">
      <p class="no">No. ${p.no}</p>
      <h1>${esc(p.title)}</h1>
      <p class="t-lead">${esc(p.quote)}</p>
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
        <button class="btn alt wide" type="button" id="now">Buy now</button>
      </div>
      <p class="note" role="status" id="note"></p>
      <ul class="mini">
        <li>${I.printer}<span><b>Made to order</b>Printing takes ${MAKE_DAYS}.</span></li>
        <li>${I.shield}<span><b>Covered if damaged</b>We send a new print at no cost. <a class="more" href="shipping.html#damaged">How</a></span></li>
        <li>${I.lock}<span><b>Secure checkout</b>Payment is handled by Stripe.</span></li>
      </ul>
    </div>
  </div>
</div>
<div class="stick" aria-hidden="true" inert>
  <div class="wrap"><b>${esc(p.title)}</b><span class="num">A$${K.price()}</span><button class="btn small" type="button" id="add2">Add to bag</button></div>
</div>

<section class="sec grey" aria-labelledby="get-t">
  <div class="wrap">
    <div class="sec-head"><h2 class="t-h2" id="get-t">What you get</h2></div>
    <div class="details">
      <div data-reveal>${I.frame}<h3>A 30 × 30 cm print</h3><p>Square, 12 × 12 in. It comes unframed and fits a standard 30 × 30 cm frame.</p></div>
      <div data-reveal="2">${I.paper}<h3>${K.PAPER}</h3><p>A soft, non-reflective finish, so the ink reads from any angle and any light.</p></div>
      <div data-reveal="3">${I.box}<h3>Packed to travel</h3><p>Printed near you and sent with tracking. Each print may come in its own tube.</p></div>
    </div>
  </div>
</section>

<section class="sec" aria-labelledby="faq-t">
  <div class="narrow">
    <h2 class="t-h2" id="faq-t" style="margin-bottom:32px">Questions</h2>
    ${faq([QUESTIONS.size, QUESTIONS.time, QUESTIONS.more, QUESTIONS.damaged, QUESTIONS.pay])}
  </div>
</section>

<section class="sec grey" aria-labelledby="more-t">
  <div class="wrap sec-head"><h2 class="t-h2" id="more-t">More prints</h2>${shelfNav("more")}</div>
  ${shelf(more, "more")}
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
    zoom.style.touchAction = "none";

    // Shipping choice and delivery dates
    const eta = $("[data-eta]");
    const showEta = () => {
      const id = $('input[name="ship"]:checked').value;
      const d = K.estimate(id);
      eta.innerHTML = `Order today and it should arrive <b>${K.range(d.arrive[0], d.arrive[1])}</b>.`;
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

    // The bar at the top once the buttons scroll away
    const stick = $(".stick"), btns = $(".panel .btns");
    new IntersectionObserver(([e]) => {
      const on = !e.isIntersecting && e.boundingClientRect.top < 0;
      stick.classList.toggle("on", on);
      stick.inert = !on;
      stick.setAttribute("aria-hidden", String(!on));
    }).observe(btns);

    shelves();
  }

  // ---------- Bag ----------
  function bag() {
    const draw = () => {
      const items = K.bag.items();
      if (!items.length) {
        main.innerHTML = `
<section class="done-page">
  <div class="narrow">
    ${I.bag.replace("<svg", '<svg class="big-icon"')}
    <h1 class="t-h2">Your bag is empty</h1>
    <p class="t-sub muted">Pick a print or two and they'll wait here until you check out.</p>
    <a class="btn" href="shop.html">Shop the prints</a>
  </div>
</section>
<section class="sec grey" aria-labelledby="pop-t">
  <div class="wrap sec-head"><h2 class="t-h2" id="pop-t">You might like</h2>${shelfNav("pop")}</div>
  ${shelf(picks().slice(0, 8), "pop")}
</section>`;
        shelves();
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
    <div><h1 class="t-h2">Your bag total is <span class="num">A$${total}</span></h1><p class="muted">${K.prints(K.bag.count())}, made to order and sent with tracking.</p></div>
    <button class="btn" type="button" data-checkout>Check out</button>
  </div>
  <ul class="lines">${items.map(({ slug, qty }) => {
    const p = K.bySlug.get(slug);
    return `
    <li class="line">
      <a class="line-pic" href="${href(p)}" tabindex="-1" aria-hidden="true">${img(p, "160px").replace(/ alt="[^"]*"/, ' alt=""')}</a>
      <div><h2><a href="${href(p)}">${esc(p.title)}</a></h2><p>No. ${p.no}, ${esc(K.cat.size.label)}, ${K.PAPER}</p></div>
      <div class="qty-wrap"><label class="sr" for="q-${esc(slug)}">Quantity of ${esc(p.title)}</label>
        <select class="qty" id="q-${esc(slug)}" data-qty="${esc(slug)}">${Array.from({ length: K.MAX_QTY }, (_, i) => `<option${i + 1 === qty ? " selected" : ""}>${i + 1}</option>`).join("")}</select></div>
      <div class="line-end"><b class="num">A$${qty * K.price()}</b><button class="linkish" type="button" data-remove="${esc(slug)}">Remove<span class="sr"> ${esc(p.title)}</span></button></div>
    </li>`;
  }).join("")}</ul>
  <div class="sum">
    <div class="sum-side">
      <p>${I.lock.replace("<svg", '<svg class="inline-icon"')} Checkout is handled by Stripe. Your card details never reach KAMI.</p>
      <p>Every print is made to order, so we can't take returns for a change of mind. If one arrives damaged, we send a new one. <a class="more" href="shipping.html#damaged">Damaged prints</a></p>
    </div>
    <div class="sum-box">
      <dl>
        <dt>Subtotal</dt><dd class="num">A$${sub}</dd>
        <dt><label for="to">Shipping to</label> <select id="to">${country ? "" : '<option value="" selected>Choose a country</option>'}${zoneOptions(country)}</select></dt><dd class="num">${country ? K.money(fee) : "—"}</dd>
        <dt class="total">Total</dt><dd class="total num">A$${total}</dd>
      </dl>
      <button class="btn wide" type="button" data-checkout>Check out</button>
      <p class="eta">${I.truck}<span>${country ? `Order today and it should arrive <b>${K.range(d.arrive[0], d.arrive[1])}</b>.` : "Choose a country to see delivery dates."}</span></p>
      <p class="note" role="status" id="note"></p>
    </div>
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
    const P = picks();
    main.innerHTML = `
<section class="wrap about-hero">
  <div>
    <h1 class="t-hero">About KAMI</h1>
    <p class="t-sub muted">Every KAMI print is a piece of Japanese ink art with one short line to keep you going.</p>
    <div class="ctas"><a class="btn" href="shop.html">Shop the prints</a><a class="more" href="#how">How it works</a></div>
  </div>
  <div class="about-art"><img src="${K.media("about-walker.webp")}" alt="Ink art of a swordsman walking away beside a tree, from print No. 12" width="2000" height="2061" decoding="async"></div>
</section>

<section class="sec" aria-labelledby="paper-t">
  <div class="wrap split">
    <div>
      <h2 class="t-h2" id="paper-t" data-reveal>Kami means paper</h2>
      <p class="t-lead muted" data-reveal="2"><span class="jp" lang="ja">紙</span> (kami) is Japanese for paper. KAMI sells one thing: square prints of ink art, 30 × 30 cm, on ${K.PAPER}.</p>
      <p class="t-lead muted" data-reveal="2">Each print is made to order by a printer close to you, so nothing waits in a warehouse and nothing flies further than it needs to.</p>
      <p data-reveal="3" style="margin-top:28px"><a class="btn" href="shop.html">Shop all ${K.posters.length} prints</a></p>
    </div>
    <div class="split-pic" data-reveal><span class="sheet-img">${img(P[0], "(max-width: 734px) 60vw, 380px")}</span></div>
  </div>
</section>

<section class="sec grey" id="how" aria-labelledby="how-t">
  <div class="wrap">
    <div class="sec-head"><h2 class="t-h2" id="how-t">How it works</h2></div>
    <ol class="steps">
      <li data-reveal><h3>Pick</h3><p>Choose a print, or a few. Every one is 30 × 30 cm and A$${K.price()}.</p></li>
      <li data-reveal="2"><h3>Print</h3><p>A printer near you makes it on ${K.PAPER}, which takes ${MAKE_DAYS}.</p></li>
      <li data-reveal="3"><h3>Ship</h3><p>It's packed and sent with tracking. You get the link by email.</p></li>
      <li data-reveal="3"><h3>Hang</h3><p>It fits a standard 30 × 30 cm square frame, ready for your wall.</p></li>
    </ol>
  </div>
</section>

<section class="sec band" aria-labelledby="ig-t">
  <div class="narrow">
    <h2 class="t-h2" id="ig-t">KAMI on Instagram</h2>
    <p class="t-lead muted">See the prints and the art behind them at ${K.IG.handle}.</p>
    <div class="ctas"><a class="btn" href="${K.IG.url}" rel="noopener">Open Instagram</a><a class="more" href="shop.html">Shop the prints</a></div>
  </div>
</section>`;
    const art = $(".about-art img");
    if (!K.reduce) K.onScroll(() => {
      const t = clamp(scrollY / (innerHeight * 0.8), 0, 1);
      art.style.setProperty("--z", (1.06 - 0.06 * t).toFixed(4));
    });
    else art.style.setProperty("--z", 1);
  }

  // ---------- Shipping ----------
  function shipping() {
    const c = K.country();
    main.innerHTML = `
<section class="page-head">
  <div class="wrap">
    <h1 class="t-hero">Shipping</h1>
    <p class="t-sub muted">Printed near you and tracked to your door, in ${K.countries().length} countries.</p>
  </div>
</section>

<section class="sec grey" style="padding-top:56px" aria-labelledby="when-t">
  <div class="wrap">
    <h2 class="sr" id="when-t">When it arrives</h2>
    <div class="eta-card">
      <div>
        <label for="to">Sending to</label>
        <select id="to">${zoneOptions(c)}</select>
        <p class="eta-big" aria-live="polite"><small>Order today and it should arrive</small><span data-eta></span></p>
      </div>
      <div>
        <ol class="track" data-track>
          <li><b>Ordered</b><span>Today</span></li>
          <li><b>Printed</b><span data-t1></span></li>
          <li><b>On its way</b><span data-t2></span></li>
          <li><b>At your door</b><span data-t3></span></li>
        </ol>
        <p class="t-small muted" style="margin-top:28px;text-align:center">Dates are estimates, counted in business days.</p>
      </div>
    </div>
  </div>
</section>

<section class="sec" id="damaged" aria-labelledby="dmg-t">
  <div class="wrap">
    <div class="sec-head"><div><h2 class="t-h2" id="dmg-t">Arrived damaged?</h2><p class="t-lead muted">We print and send a new one at no cost.</p></div></div>
    <ol class="mend">
      <li data-reveal><b>Take a photo</b><p>Of the print and the packaging it came in.</p></li>
      <li data-reveal="2"><b>Send it to us</b><p>Message <a class="more" href="${K.IG.url}" rel="noopener">${K.IG.handle}</a> on Instagram within 14 days of delivery.</p></li>
      <li data-reveal="3"><b>Get a new print</b><p>We print a new one and send it to you, tracked like the first.</p></li>
    </ol>
  </div>
</section>

<section class="sec grey" aria-labelledby="where-t">
  <div class="wrap">
    <div class="sec-head"><h2 class="t-h2" id="where-t">Where we ship</h2></div>
    <div class="regions">${K.regions().map(([n, l]) => `<div data-reveal><h3>${esc(n)}</h3><p>${l.map(([, name]) => esc(name)).join(", ")}</p></div>`).join("")}</div>
  </div>
</section>

<section class="sec" id="questions" aria-labelledby="faq-t">
  <div class="narrow">
    <h2 class="t-h2" id="faq-t" style="margin-bottom:32px">Questions</h2>
    ${faq([QUESTIONS.time, QUESTIONS.where, QUESTIONS.size, QUESTIONS.more, QUESTIONS.damaged])}
  </div>
</section>`;
    const to = $("#to"), track = $("[data-track]"), stops = $$("li", track);
    const run = () => {
      const z = K.zoneOf(to.value), d = K.estimate(z.id);
      $("[data-eta]").textContent = K.range(d.arrive[0], d.arrive[1]);
      $("[data-t1]").textContent = K.range(d.printed[0], d.printed[1]);
      $("[data-t2]").textContent = `From ${K.day(d.sent)}`;
      $("[data-t3]").textContent = K.range(d.arrive[0], d.arrive[1]);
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
    $("[data-eta]").textContent = K.range(d0.arrive[0], d0.arrive[1]);
  }

  // ---------- Thanks and not found ----------
  function thanks() {
    K.bag.clear();
    main.innerHTML = `
<section class="done-page">
  <div class="narrow">
    ${I.check.replace("<svg", '<svg class="big-icon"')}
    <h1 class="t-h2">Thank you for your order</h1>
    <p class="t-sub muted">Your receipt is on its way to your inbox, and you'll get a tracking link as soon as your print ships.</p>
    <a class="btn" href="shop.html">Back to the prints</a>
  </div>
  <div class="wrap">
    <ol class="steps">
      <li><h3>Ordered</h3><p>Your payment went through and your order is in.</p></li>
      <li><h3>Printed</h3><p>A printer near you makes it within ${MAKE_DAYS}.</p></li>
      <li><h3>Shipped</h3><p>You get a tracking link by email when it leaves.</p></li>
      <li><h3>Delivered</h3><p>If it arrives damaged, <a class="more" href="shipping.html#damaged">we send a new one</a></p></li>
    </ol>
  </div>
</section>`;
  }
  function missing() {
    document.title = "Page not found | KAMI";
    main.innerHTML = `
<section class="done-page">
  <div class="narrow">
    <h1 class="t-h2">Page not found</h1>
    <p class="t-sub muted">This page doesn't exist, but the prints do.</p>
    <a class="btn" href="shop.html">See the prints</a>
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
    if (page === "print") addEventListener("hashchange", () => { print(); K.reveal(main); scrollTo(0, 0); });
    if (location.hash && page !== "print") requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
  }).catch(() => {
    main.innerHTML = `<section class="done-page"><div class="narrow"><h1 class="t-h2">The prints didn't load</h1><p class="t-sub muted">Check your connection and reload the page.</p><button class="btn" type="button" onclick="location.reload()">Reload</button></div></section>`;
  });
})();
