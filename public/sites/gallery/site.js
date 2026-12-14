// KAMI, site 2 (gallery): draws the header, footer and each page from the shared shop logic in ../core.js.
(() => {
  "use strict";
  const K = window.KAMI;
  const { $, $$, esc, clamp } = K;
  const page = document.body.dataset.page;
  const main = $("#main");

  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = {
    bag: svg('<path d="M5.5 8h13l-1 12.5h-11z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
    menu: svg('<path d="M4 9h16M4 15h16"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    prev: svg('<path d="M14.5 6l-6 6 6 6"/>'),
    next: svg('<path d="M9.5 6l6 6-6 6"/>'),
    arrow: svg('<path d="M4 12h15M13.5 6.5L19 12l-5.5 5.5"/>'),
    search: svg('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
  };
  const go = (href, text) => `<a class="link" href="${href}">${text}${I.arrow}</a>`;

  const work = (p, sizes = "(max-width: 720px) 38vw, (max-width: 1100px) 24vw, 260px") => `
    <a class="work" href="${K.href(p)}">
      <span class="work-pic">${K.img(p, sizes)}</span>
      <span class="work-txt"><span class="work-t">${esc(p.title)}</span><span class="work-no">No. ${p.no}</span><span class="work-p num">A$${K.price()}</span></span>
    </a>`;
  const works = (list, cls = "") => `<ul class="works ${cls}">${list.map((p) => `<li data-slug="${esc(p.slug)}">${work(p)}</li>`).join("")}</ul>`;
  const room = (p, sizes = "(max-width: 900px) 30vw, 240px") => `
    <div class="room" role="img" aria-label="${esc(p.title)} in a 30 by 30 centimetre frame above a 75 centimetre sideboard">
      <span class="room-dim" aria-hidden="true">30 cm</span>
      <span class="room-art"><span>${K.img(p, sizes, { alt: false })}</span></span>
      <span class="room-board"><i></i></span>
    </div>`;
  const faq = (list) => `<div class="faq">${list.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join("")}</div>`;
  const specs = () => `
    <dl class="spec-list">
      <div><dt>Size</dt><dd>30 × 30 cm (12 × 12 in)</dd></div>
      <div><dt>Paper</dt><dd>${K.PAPER}, soft and non-reflective</dd></div>
      <div><dt>Frame</dt><dd>Comes unframed, fits a standard 30 × 30 cm frame</dd></div>
      <div><dt>Printing</dt><dd>Made to order in ${K.MAKE_DAYS}</dd></div>
      <div><dt>Delivery</dt><dd>Tracked, to ${K.countries().length} countries</dd></div>
    </dl>`;
  const steps = () => `
    <ol class="steps">
      <li><h3>Pick</h3><p>Choose a print, or a few. Every one is 30 × 30 cm and A$${K.price()}.</p></li>
      <li><h3>Print</h3><p>A printer near you makes it on ${K.PAPER}, which takes ${K.MAKE_DAYS}.</p></li>
      <li><h3>Ship</h3><p>It's packed and sent with tracking. You get the link by email.</p></li>
      <li><h3>Hang</h3><p>It fits a standard 30 × 30 cm square frame, ready for your wall.</p></li>
    </ol>`;

  // ---------- Header and footer ----------
  const LINKS = [["shop", "shop.html", "Collection"], ["about", "about.html", "About"], ["shipping", "shipping.html", "Shipping"]];
  function chrome() {
    const cur = (id) => (id === page || (id === "shop" && page === "print") ? ' aria-current="page"' : "");
    document.body.insertAdjacentHTML("afterbegin", `
<a class="skip" href="#main">Skip to content</a>
<header class="nav${page === "home" ? "" : " solid"}">
  <div class="wrap">
    <ul class="main-links">${LINKS.map(([id, h, t]) => `<li><a href="${h}"${cur(id)}>${t}</a></li>`).join("")}</ul>
    <a class="logo" href="index.html" aria-label="KAMI, home"><span class="seal" lang="ja" aria-hidden="true">紙</span>KAMI</a>
    <div class="nav-end">
      <a class="bag-link" href="bag.html" data-bag-link>${I.bag}<span>Bag</span> <b class="num" data-bag-n></b></a>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="sheet" aria-label="Menu">${I.menu}</button>
    </div>
  </div>
</header>
<nav class="sheet" id="sheet" aria-label="Menu" inert>
  <ul>${LINKS.map(([id, h, t]) => `<li><a href="${h}"${cur(id)}>${t}</a></li>`).join("")}<li><a href="bag.html">Bag</a></li></ul>
</nav>`);
    document.body.insertAdjacentHTML("beforeend", `
<footer class="foot">
  <div class="wrap">
    <div class="foot-top">
      <div><p class="foot-mark">KAMI<span lang="ja" aria-hidden="true">紙</span></p><p class="small">Japanese ink art prints, 30 × 30 cm, made to order. Every print is made after you order, so we can't take returns for a change of mind. Damaged prints are replaced at no cost.</p></div>
      <div><h2>Shop</h2><ul><li><a href="shop.html">Collection</a></li><li><a href="bag.html">Bag</a></li></ul></div>
      <div><h2>KAMI</h2><ul><li><a href="about.html">About</a></li><li><a href="about.html#how">How it works</a></li><li><a href="${K.IG.url}" rel="noopener">Instagram</a></li></ul></div>
      <div><h2>Help</h2><ul><li><a href="shipping.html">Shipping</a></li><li><a href="shipping.html#damaged">Damaged prints</a></li><li><a href="shipping.html#questions">Questions</a></li></ul></div>
    </div>
    <div class="foot-end"><span>© 2026 KAMI</span><span>Prices in Australian dollars. Checkout by Stripe.</span></div>
  </div>
</footer>`);
    const nav = $(".nav"), btn = $(".menu-btn"), sheet = $("#sheet");
    if (page === "home") K.onScroll((y) => nav.classList.toggle("solid", y > 24 || sheet.classList.contains("open")));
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
    matchMedia("(min-width: 821px)").addEventListener("change", (e) => e.matches && setMenu(false));
  }
  function bagCount() {
    const n = K.bag.count();
    $("[data-bag-n]").textContent = n ? `(${n})` : "";
    $("[data-bag-link]").setAttribute("aria-label", n ? `Bag, ${K.prints(n)}` : "Bag");
  }

  // ---------- Home ----------
  function home() {
    const P = K.picks();
    const show = P.slice(0, 6);
    const verse = K.bySlug.get("make-them-different") || P[0];
    const first8 = [...P, ...K.posters].filter((p, i, a) => a.indexOf(p) === i).slice(0, 8);
    main.innerHTML = `
<section class="ex" aria-labelledby="ex-t">
  <div class="ex-works">${show.map((p, i) => `
    <figure class="ex-work${i ? "" : " on"}" ${i ? 'aria-hidden="true"' : ""} style="margin:0"><a href="${K.href(p)}" tabindex="${i ? -1 : 0}">${K.img(p, "(max-width: 820px) 78vw, 520px", { lazy: i > 1 })}</a></figure>`).join("")}
  </div>
  <div class="ex-foot">
    <div class="wrap">
      <div>
        <h1 class="d1 ex-in" id="ex-t">Japanese ink art prints</h1>
        <p class="lead ex-in late">${K.posters.length} square prints of manga ink art, each with one short line. Printed when you order.</p>
        <div class="acts ex-in late"><a class="btn" href="shop.html">View the collection</a>${go("about.html#how", "How they're made")}</div>
      </div>
      <div class="ex-meta ex-in late">
        <a class="ex-cur" href="${K.href(show[0])}" style="text-decoration:none"><span class="no" data-ex-no>No. ${show[0].no}</span><br><span class="t" data-ex-t>${esc(show[0].title)}</span></a>
        <div class="ex-ctrl" role="group" aria-label="Prints on show">
          <button class="arrow" type="button" data-ex="-1" aria-label="Previous print">${I.prev}</button>
          <span class="ex-count num" aria-live="polite" data-ex-n>1 / ${show.length}</span>
          <button class="arrow" type="button" data-ex="1" aria-label="Next print">${I.next}</button>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="sec rule" aria-labelledby="intro-t">
  <div class="wrap intro">
    <h2 class="d2" id="intro-t">Thirty prints of Japanese ink art</h2>
    <div>
      <p class="lead">Each print pairs a panel of manga ink art with one short line. They're square, 30 × 30 cm, and printed on ${K.PAPER} with a soft, non-reflective finish.</p>
      <p class="lead">Nothing is printed until you order. A printer near you makes it in ${K.MAKE_DAYS}, then it's tracked to your door.</p>
      <div class="acts">${go("about.html", "About KAMI")}</div>
    </div>
  </div>
</section>

<section class="sec rule" aria-labelledby="sel-t">
  <div class="wrap">
    <div class="head"><h2 class="d2" id="sel-t">From the collection</h2>${go("shop.html", `View all ${K.posters.length} prints`)}</div>
    ${works(first8)}
  </div>
</section>

<figure class="verse" style="margin:0">
  <img src="${K.media("hero-field-sm.webp")}" srcset="${K.media("hero-field-sm.webp")} 1200w, ${K.media("hero-field.webp")} 2400w" sizes="100vw" alt="Ink art of a swordsman sitting in a field with a companion, from print No. ${verse.no}" width="2400" height="1779" loading="lazy" decoding="async">
  <figcaption><div class="wrap"><blockquote>${esc(verse.quote)}</blockquote><cite>From <a href="${K.href(verse)}">No. ${verse.no}, ${esc(verse.title)}</a></cite></div></figcaption>
</figure>

<section class="sec" aria-labelledby="how-t">
  <div class="wrap">
    <div class="head"><h2 class="d2" id="how-t">From order to wall</h2></div>
    ${steps()}
  </div>
</section>

<section class="sec rule" aria-labelledby="wall-t">
  <div class="wrap wall-grid">
    <div class="wall-stage">${room(P[0])}</div>
    <div>
      <h2 class="d2" id="wall-t">On your wall</h2>
      <p class="lead" style="margin-top:16px">A 30 × 30 cm print above a 75 cm sideboard, drawn to scale. Pick a print to see it there.</p>
      <div class="picker" role="group" aria-label="Pick a print">${P.slice(0, 6).map((p, i) => `<button type="button" data-try="${esc(p.slug)}" aria-pressed="${!i}" aria-label="${esc(p.title)}">${K.img(p, "100px", { alt: false })}</button>`).join("")}</div>
    </div>
  </div>
</section>

<section class="sec rule" aria-labelledby="spec-t">
  <div class="wrap specs">
    <div>
      <h2 class="d2" id="spec-t">The print</h2>
      <p class="price-big num">A$${K.price()}</p>
      <p class="small">Each, made to order</p>
      <div class="acts" style="margin-top:32px"><a class="btn" href="shop.html">Choose a print</a></div>
    </div>
    ${specs()}
  </div>
</section>

<section class="sec rule" aria-labelledby="qa-t">
  <div class="wrap qa">
    <h2 class="d2" id="qa-t">Questions</h2>
    ${faq(Object.values(K.questions()).slice(0, 5))}
  </div>
</section>`;

    // The exhibition: one print lit at a time; arrows, keys or a swipe move to the next
    const ex = $(".ex"), figs = $$(".ex-work", ex);
    let at = 0;
    const set = (i) => {
      at = (i + show.length) % show.length;
      figs.forEach((f, j) => {
        f.classList.toggle("on", j === at);
        f.toggleAttribute("aria-hidden", j !== at);
        $("a", f).tabIndex = j === at ? 0 : -1;
      });
      const p = show[at];
      $("[data-ex-no]").textContent = `No. ${p.no}`;
      $("[data-ex-t]").textContent = p.title;
      $(".ex-cur").href = K.href(p);
      $("[data-ex-n]").textContent = `${at + 1} / ${show.length}`;
      // Make sure the next one is ready
      const nx = figs[(at + 1) % show.length] && $("img", figs[(at + 1) % show.length]);
      if (nx) nx.loading = "eager";
    };
    $$("[data-ex]").forEach((b) => b.addEventListener("click", () => set(at + +b.dataset.ex)));
    ex.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { set(at + 1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { set(at - 1); e.preventDefault(); }
    });
    let sx = null;
    const area = $(".ex-works");
    area.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") sx = e.clientX; }, { passive: true });
    area.addEventListener("pointerup", (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 40) set(at + (e.clientX < sx ? 1 : -1)); sx = null; }, { passive: true });
    area.style.touchAction = "pan-y";
    requestAnimationFrame(() => requestAnimationFrame(() => ex.classList.add("lit")));

    // On your wall
    $$("[data-try]").forEach((b) => b.addEventListener("click", () => {
      $$("[data-try]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      $(".wall-stage").innerHTML = room(K.bySlug.get(b.dataset.try));
    }));
  }

  // ---------- Shop ----------
  function shop() {
    main.innerHTML = `
<section class="ph">
  <div class="wrap"><h1 class="d1">Collection</h1><p class="lead">All ${K.posters.length} prints, A$${K.price()} each. 30 × 30 cm on ${K.PAPER}, made to order.</p></div>
</section>
<section class="wrap" style="padding-bottom:clamp(80px,9vw,140px)" aria-label="All prints">
  <div class="tools">
    <label class="search">${I.search}<span class="sr">Search prints</span><input type="search" id="q" placeholder="Search by title or line" autocomplete="off"></label>
    <div class="opts-row">
      <div class="seg" role="group" aria-label="Sort"><button type="button" data-sort="no" aria-pressed="true">By number</button><button type="button" data-sort="az" aria-pressed="false">A to Z</button></div>
      <div class="seg" role="group" aria-label="Size"><button type="button" data-view="grid" aria-pressed="true">Grid</button><button type="button" data-view="big" aria-pressed="false">Large</button></div>
    </div>
  </div>
  <div id="list">${works(K.posters)}</div>
  <p class="empty" id="empty" hidden>No prints match that. <button class="linkish" type="button" id="clear">Show all prints</button></p>
  <p class="sr" role="status" id="count"></p>
</section>`;
    const grid = $(".works"), q = $("#q"), items = $$("li", grid);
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
    const flip = (change) => {
      const before = new Map(items.map((li) => [li, li.getBoundingClientRect()]));
      change();
      if (K.reduce) return;
      items.forEach((li) => {
        const a = before.get(li), r = li.getBoundingClientRect();
        if (li.hidden || (!a.width && !a.height)) return;
        const dx = a.left - r.left, dy = a.top - r.top, s = a.width / r.width;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(s - 1) < .01) return;
        li.animate([{ transformOrigin: "0 0", transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 600, easing: "cubic-bezier(.16,1,.3,1)" });
      });
    };
    $$("[data-sort]").forEach((b) => b.addEventListener("click", () => {
      $$("[data-sort]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const key = b.dataset.sort === "az" ? (li) => K.bySlug.get(li.dataset.slug).title : (li) => K.bySlug.get(li.dataset.slug).no;
      flip(() => items.sort((x, y) => key(x).localeCompare(key(y))).forEach((li) => grid.appendChild(li)));
    }));
    $$("[data-view]").forEach((b) => b.addEventListener("click", () => {
      $$("[data-view]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      flip(() => grid.classList.toggle("big", b.dataset.view === "big"));
    }));
  }

  // ---------- Print page ----------
  function print() {
    const p = K.bySlug.get(decodeURIComponent(location.hash.slice(1)));
    if (!p) return missing();
    document.title = `${p.title} | KAMI`;
    const ship = K.shipId();
    const more = Array.from({ length: 4 }, (_, i) => K.next(p, i + 1));
    main.innerHTML = `
<div class="wrap art-page">
  <div class="viewer">
    <div class="stage">
      <div class="view on" data-view="print"><span class="view-print">${K.img(p, "(max-width: 900px) 70vw, 540px", { lazy: false })}</span></div>
      <div class="view" data-view="wall">${room(p, "(max-width: 900px) 34vw, 260px")}</div>
      <div class="view" data-view="close"><div class="zoom" role="img" aria-label="A close-up of ${esc(p.title)}" style="background-image:url('${K.pic(p.slug, true)}')"></div></div>
    </div>
    <div class="view-tabs" role="group" aria-label="Views">
      <button type="button" data-show="print" aria-pressed="true">Print</button>
      <button type="button" data-show="wall" aria-pressed="false">On a wall</button>
      <button type="button" data-show="close" aria-pressed="false">Close-up</button>
    </div>
  </div>
  <div class="info">
    <span class="no">No. ${p.no}</span>
    <h1>${esc(p.title)}</h1>
    <p class="quote">${esc(p.quote)}</p>
    <p class="price num">A$${K.price()}</p>
    ${specs()}
    <fieldset class="choose">
      <legend>Ship to</legend>
      ${K.cat.shipping.map((z) => `<label class="choice"><input type="radio" name="ship" value="${esc(z.id)}"${z.id === ship ? " checked" : ""}><b>${esc(z.label)}</b><em class="num">${K.money(z.price)}</em><small>${esc(z.note)}</small></label>`).join("")}
    </fieldset>
    <p class="eta" aria-live="polite" data-eta></p>
    <div class="buy-btns">
      <button class="btn wide" type="button" id="add">Add to bag</button>
      <button class="btn line wide" type="button" id="now">Buy now</button>
    </div>
    <p class="note" role="status" id="note"></p>
  </div>
</div>
<div class="stick" inert aria-hidden="true"><div class="wrap"><b>${esc(p.title)}</b><span class="num muted">A$${K.price()}</span><button class="btn" type="button" id="add2">Add to bag</button></div></div>

<section class="sec rule" aria-labelledby="more-t">
  <div class="wrap">
    <div class="head"><h2 class="d2" id="more-t">More from the collection</h2>${go("shop.html", "View all")}</div>
    ${works(more)}
  </div>
</section>
<section class="sec rule" aria-labelledby="qa-t">
  <div class="wrap qa"><h2 class="d2" id="qa-t">Questions</h2>${faq(Object.values(K.questions()).filter((x, i) => i !== 1))}</div>
</section>`;

    const views = $$(".view"), tabs = $$("[data-show]");
    tabs.forEach((b) => b.addEventListener("click", () => {
      tabs.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      views.forEach((v) => v.classList.toggle("on", v.dataset.view === b.dataset.show));
    }));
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
      eta.innerHTML = `<span>Order today, at your door</span> <b>${K.range(d.arrive[0], d.arrive[1])}</b>`;
    };
    $$('input[name="ship"]').forEach((r) => r.addEventListener("change", () => { K.setShip(r.value); showEta(); }));
    showEta();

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
    $("#add2").addEventListener("click", (e) => { add(e.currentTarget); });
    $("#now").addEventListener("click", async (e) => {
      const b = e.currentTarget;
      b.setAttribute("aria-busy", "true");
      note.textContent = "Opening checkout…";
      const r = await K.checkout({ slug: p.slug, ship: $('input[name="ship"]:checked').value });
      if (r.url) { location.href = r.url; return; }
      b.removeAttribute("aria-busy");
      note.textContent = r.text;
    });

    const stick = $(".stick");
    new IntersectionObserver(([e]) => {
      const on = !e.isIntersecting && e.boundingClientRect.top < 0;
      stick.classList.toggle("on", on);
      stick.inert = !on;
      stick.setAttribute("aria-hidden", String(!on));
    }).observe($(".buy-btns"));
  }

  // ---------- Bag ----------
  function bag() {
    const draw = () => {
      const items = K.bag.items();
      if (!items.length) {
        main.innerHTML = `
<section class="msg"><div class="wrap">
  <h1 class="d1">Your bag is empty</h1>
  <p class="lead">Pick a print or two and they'll wait here until you check out.</p>
  <a class="btn" href="shop.html">View the collection</a>
</div></section>`;
        return;
      }
      const country = K.bagCountry();
      const zone = country ? K.zoneOf(country) : K.zone(K.shipId());
      const sub = K.bag.subtotal(), fee = country ? zone.price : 0, n = K.bag.count();
      const d = K.estimate(zone.id);
      main.innerHTML = `
<section class="ph"><div class="wrap"><h1 class="d1">Bag</h1><p class="lead">${K.prints(n)}, made to order and sent with tracking.</p></div></section>
<div class="wrap bag-grid">
  <ul class="lines">${items.map(({ slug, qty }) => {
    const p = K.bySlug.get(slug);
    return `
    <li class="line">
      <a class="line-pic" href="${K.href(p)}" tabindex="-1" aria-hidden="true">${K.img(p, "120px", { alt: false })}</a>
      <div><h2><a href="${K.href(p)}">${esc(p.title)}</a></h2><p>No. ${p.no}, 30 × 30 cm, ${K.PAPER}</p></div>
      <p class="line-price num">A$${qty * K.price()}</p>
      <div class="line-ctl">
        <div class="stepper" role="group" aria-label="Quantity of ${esc(p.title)}">
          <button type="button" data-step="-1" data-slug="${esc(slug)}" aria-label="One fewer"${qty <= 1 ? " disabled" : ""}>−</button>
          <output class="num" aria-live="polite">${qty}</output>
          <button type="button" data-step="1" data-slug="${esc(slug)}" aria-label="One more"${qty >= K.MAX_QTY ? " disabled" : ""}>+</button>
        </div>
        <button class="linkish" type="button" data-remove="${esc(slug)}">Remove<span class="sr"> ${esc(p.title)}</span></button>
      </div>
    </li>`;
  }).join("")}</ul>
  <aside class="summary" aria-labelledby="sum-t">
    <h2 id="sum-t">Order summary</h2>
    <dl>
      <div class="row"><dt>${K.prints(n)}</dt><dd class="num">A$${sub}</dd></div>
      <div class="row col"><dt><label for="to">Shipping to</label></dt><dd><select class="field" id="to">${country ? "" : '<option value="" selected>Choose a country</option>'}${K.countryOptions(country)}</select></dd></div>
      <div class="row"><dt>Shipping</dt><dd class="num">${country ? K.money(zone.price) : "—"}</dd></div>
      <div class="row tot"><dt>Total</dt><dd class="num">A$${sub + fee}</dd></div>
    </dl>
    <button class="btn wide" type="button" id="checkout">Check out</button>
    <p class="eta">${country ? `<span>Order today, at your door</span> <b>${K.range(d.arrive[0], d.arrive[1])}</b>` : "<span>Choose a country to see delivery dates</span>"}</p>
    <p class="note" role="status" id="note"></p>
    <p class="small">Checkout is handled by Stripe. Every print is made to order, so we can't take returns for a change of mind. Damaged prints are replaced at no cost.</p>
  </aside>
</div>`;
      $$("[data-step]").forEach((b) => b.addEventListener("click", () => {
        const it = K.bag.items().find((x) => x.slug === b.dataset.slug);
        const sel = `[data-step="${b.dataset.step}"][data-slug="${CSS.escape(b.dataset.slug)}"]`;
        K.bag.set(b.dataset.slug, it.qty + +b.dataset.step);
        const again = $(sel);
        (again && !again.disabled ? again : $(`[data-slug="${CSS.escape(b.dataset.slug)}"]:not([disabled])`))?.focus();
      }));
      $$("[data-remove]").forEach((b) => b.addEventListener("click", () => { K.bag.set(b.dataset.remove, 0); ($("[data-step]") || $("h1"))?.focus(); }));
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
    };
    K.bag.on(draw);
    draw();
  }

  // ---------- About ----------
  function about() {
    main.innerHTML = `
<section class="ab-hero">
  <div class="ab-words">
    <h1 class="d1">About KAMI</h1>
    <p class="lead">Every KAMI print is a piece of Japanese ink art with one short line to keep you going.</p>
    <div class="acts"><a class="btn" href="shop.html">View the collection</a>${go("#how", "How it works")}</div>
  </div>
  <div class="ab-art"><img src="${K.media("about-walker.webp")}" alt="Ink art of a swordsman walking away beside a tree, from print No. 12" width="2000" height="2061" decoding="async"></div>
</section>

<section class="sec" aria-labelledby="paper-t">
  <div class="wrap kanji-row">
    <p class="kanji" lang="ja" aria-hidden="true">紙</p>
    <div>
      <h2 class="d2" id="paper-t">Kami means paper</h2>
      <p class="lead" style="margin-top:24px">Kami (紙) is Japanese for paper. KAMI sells one thing: square prints of ink art, 30 × 30 cm, on ${K.PAPER}.</p>
      <p class="lead">Each print is made to order by a printer close to you, so nothing waits in a warehouse and nothing flies further than it needs to.</p>
    </div>
  </div>
</section>

<section class="sec rule" id="how" aria-labelledby="how-t">
  <div class="wrap">
    <div class="head"><h2 class="d2" id="how-t">How it works</h2></div>
    ${steps()}
  </div>
</section>

<section class="sec" aria-labelledby="ig-t">
  <div class="wrap ig">
    <div><h2 class="d2" id="ig-t">KAMI on Instagram</h2><p class="lead" style="margin-top:16px">See the prints and the art behind them at ${K.IG.handle}.</p></div>
    <a class="btn line" href="${K.IG.url}" rel="noopener">Open Instagram</a>
  </div>
</section>`;
  }

  // ---------- Shipping ----------
  function shipping() {
    const c = K.country();
    main.innerHTML = `
<section class="ph"><div class="wrap"><h1 class="d1">Shipping</h1><p class="lead">Printed near you and tracked to your door, in ${K.countries().length} countries.</p></div></section>

<section class="sec rule" aria-labelledby="when-t" style="padding-top:clamp(56px,6vw,96px)">
  <div class="wrap when">
    <div>
      <h2 class="sr" id="when-t">When it arrives</h2>
      <label for="to">Sending to</label>
      <select class="field" id="to" style="max-width:360px">${K.countryOptions(c)}</select>
      <p class="when-date" aria-live="polite"><small>Order today, at your door</small><span data-eta></span></p>
    </div>
    <div>
      <ol class="trip" data-trip>
        <li><b>Ordered</b><span>Today</span></li>
        <li><b>Printed</b><span data-t1></span></li>
        <li><b>On its way</b><span data-t2></span></li>
        <li><b>At your door</b><span data-t3></span></li>
      </ol>
      <p class="small" style="margin-top:32px">Dates are estimates, counted in business days.</p>
    </div>
  </div>
</section>

<section class="sec rule" id="damaged" aria-labelledby="dmg-t">
  <div class="wrap">
    <div class="head"><div><h2 class="d2" id="dmg-t">Arrived damaged?</h2><p class="lead">We print and send a new one at no cost.</p></div></div>
    <ol class="mend">
      <li><b>Take a photo</b><p>Of the print and the packaging it came in.</p></li>
      <li><b>Send it to us</b><p>Message <a href="${K.IG.url}" rel="noopener">${K.IG.handle}</a> on Instagram within 14 days of delivery.</p></li>
      <li><b>Get a new print</b><p>We print a new one and send it to you, tracked like the first.</p></li>
    </ol>
  </div>
</section>

<section class="sec rule" aria-labelledby="where-t">
  <div class="wrap">
    <div class="head"><h2 class="d2" id="where-t">Where we ship</h2></div>
    <div class="regions">${K.regions().map(([n, l]) => `<div><h3>${esc(n)}</h3><p>${l.map(([, name]) => esc(name)).join(", ")}</p></div>`).join("")}</div>
  </div>
</section>

<section class="sec rule" id="questions" aria-labelledby="qa-t">
  <div class="wrap qa"><h2 class="d2" id="qa-t">Questions</h2>${faq(Object.values(K.questions()).slice(0, 5))}</div>
</section>`;
    const to = $("#to"), trip = $("[data-trip]"), stops = $$("li", trip);
    const fill = () => {
      const d = K.estimate(K.zoneOf(to.value).id);
      $("[data-eta]").textContent = K.range(d.arrive[0], d.arrive[1]);
      $("[data-t1]").textContent = K.range(d.printed[0], d.printed[1]);
      $("[data-t2]").textContent = `From ${K.day(d.sent)}`;
      $("[data-t3]").textContent = K.range(d.arrive[0], d.arrive[1]);
    };
    const run = () => {
      fill();
      trip.style.setProperty("--p", 0);
      stops.forEach((s) => s.classList.remove("done"));
      requestAnimationFrame(() => requestAnimationFrame(() => {
        trip.style.setProperty("--p", 1);
        stops.forEach((s, i) => setTimeout(() => s.classList.add("done"), K.reduce ? 0 : i * 500));
      }));
    };
    fill();
    to.addEventListener("change", () => { K.setCountry(to.value); run(); });
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); run(); } });
    io.observe(trip);
  }

  // ---------- Thanks and not found ----------
  function thanks() {
    K.bag.clear();
    main.innerHTML = `
<section class="msg"><div class="wrap">
  <h1 class="d1">Thank you for your order</h1>
  <p class="lead">Your receipt is on its way to your inbox, and you'll get a tracking link as soon as your print ships.</p>
  <a class="btn" href="shop.html">Back to the collection</a>
</div></section>
<section class="sec rule" style="padding-top:64px"><div class="wrap">${steps()}</div></section>`;
  }
  function missing() {
    document.title = "Page not found | KAMI";
    main.innerHTML = `
<section class="msg"><div class="wrap">
  <h1 class="d1">Page not found</h1>
  <p class="lead">This page doesn't exist, but the prints do.</p>
  <a class="btn" href="shop.html">View the collection</a>
</div></section>`;
  }

  // ---------- Start ----------
  chrome();
  const PAGES = { home, shop, print, bag, about, shipping, thanks };
  K.load().then(() => {
    bagCount();
    K.bag.on(bagCount);
    (PAGES[page] || missing)();
    if (page === "print") addEventListener("hashchange", () => { print(); scrollTo(0, 0); });
    if (location.hash && page !== "print") requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
  }).catch(() => {
    main.innerHTML = `<section class="msg"><div class="wrap"><h1 class="d1">The prints didn't load</h1><p class="lead">Check your connection and reload the page.</p><button class="btn" type="button" onclick="location.reload()">Reload</button></div></section>`;
  });
})();
