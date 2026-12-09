// KAMI store: loads the poster list, fills the home grid and the poster page, and runs checkout.
(async function () {
  const yr = document.getElementById("yr");
  if (yr) yr.textContent = new Date().getFullYear();

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const col = document.getElementById("buy-col");
  // The poster details wait for their text before they fade in; never wait longer than this.
  if (col) setTimeout(() => col.classList.add("ready"), 2000);

  const data = await fetch("products.json").then((r) => r.json());
  const size = data.size;
  const posters = data.posters.filter((p) => !p.hidden);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // A panel of the grid. Wide panels show the picture with its quote in a speech bubble.
  const pic = (p, wide) => `<div class="pic"><img src="img/${esc(p.slug)}-sm.webp" srcset="img/${esc(p.slug)}-sm.webp 700w, img/${esc(p.slug)}.webp 1400w" sizes="(max-width: 600px) 90vw, (max-width: 900px) 45vw, 24vw" alt="${esc(p.title)} print${wide ? "" : ": " + esc(p.quote)}" loading="lazy" decoding="async" width="700" height="700"></div>`;
  const panel = (p, i, wide) => `
    <li class="pn${wide ? " wide" : ""}" style="--i:${i}"><a href="poster.html#${esc(p.slug)}">
      ${wide ? `<div class="split">${pic(p, true)}<div class="say"><p class="bubble">${esc(p.quote)}</p></div></div>` : pic(p, false)}
      <div class="cap"><h3>${esc(p.title)}</h3><span class="price">A$${size.price}</span></div>
    </a></li>`;

  // Which panels are wide: just enough of them, spread through the list, that the panels fill
  // whole rows of four on a computer (and so whole rows of two on a phone).
  const wideSet = (n) => {
    const w = (4 - (n % 4)) % 4 || 4;
    const set = new Set();
    for (let k = 0; k < w; k++) set.add(Math.min(n - 1, Math.round(((k + 0.5) * n) / w)));
    return set;
  };

  document.querySelectorAll("[data-price]").forEach((el) => (el.textContent = `A$${size.price}`));

  // "Thirteen prints": the number follows the catalog, so it stays right when a poster is added or hidden.
  const words = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
  document.querySelectorAll("[data-count]").forEach((el) => (el.textContent = words[posters.length] || String(posters.length)));

  const grid = document.getElementById("grid");
  if (grid) {
    const wide = wideSet(posters.length);
    grid.innerHTML = posters.map((p, i) => panel(p, i, wide.has(i))).join("");
  }

  // ---------- Poster page ----------
  if (!document.getElementById("product")) return;

  const img = document.getElementById("p-img");
  const title = document.getElementById("p-title");
  const no = document.getElementById("p-no");
  const quote = document.getElementById("p-quote");
  const box = document.getElementById("p-ship");
  const priceEl = document.getElementById("p-price");
  const buy = document.getElementById("p-buy");
  const msg = document.getElementById("p-msg");
  const more = document.getElementById("more");
  document.getElementById("p-size").textContent = `${size.label} (${size.note})`;

  // The total glides to its new value instead of jumping.
  let shown = null;
  let raf = 0;
  const tween = (to) => {
    cancelAnimationFrame(raf);
    if (shown === null || reduce) {
      shown = to;
      priceEl.textContent = `A$${to}`;
      return;
    }
    const from = shown;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 320);
      shown = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      priceEl.textContent = `A$${shown}`;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  // Ship-to choice: built once as a radio group, so arrow keys and screen readers work.
  const zones = data.shipping;
  let chosen = zones[0];
  box.innerHTML = zones
    .map(
      (z) => `<button class="opt" type="button" role="radio" data-id="${esc(z.id)}"><span class="dot" aria-hidden="true"></span><span><b>${esc(z.label)}</b><small>${esc(z.note)}</small></span><span class="num">${z.price ? "+A$" + z.price : "Free"}</span></button>`
    )
    .join("");
  const opts = [...box.querySelectorAll(".opt")];
  const select = (z, focus) => {
    chosen = z;
    opts.forEach((o) => {
      const on = o.dataset.id === z.id;
      o.setAttribute("aria-checked", String(on));
      o.tabIndex = on ? 0 : -1;
      if (on && focus) o.focus();
    });
    tween(size.price + z.price);
  };
  select(chosen);
  box.addEventListener("click", (e) => {
    const o = e.target.closest(".opt");
    if (o) select(zones.find((z) => z.id === o.dataset.id));
  });
  box.addEventListener("keydown", (e) => {
    const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const i = zones.indexOf(chosen);
    select(zones[(i + dir + zones.length) % zones.length], true);
  });

  // Buy: show that something is happening, then hand over to Stripe.
  let current;
  let busy = false;
  const off = "Checkout isn't switched on yet. It goes live once payments are set up.";
  const idle = () => {
    busy = false;
    buy.removeAttribute("aria-busy");
    buy.removeAttribute("aria-disabled");
  };
  buy.addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    buy.setAttribute("aria-busy", "true");
    buy.setAttribute("aria-disabled", "true");
    msg.classList.remove("show");
    let text = off;
    try {
      const r = await fetch("api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: current.slug, ship: chosen.id }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.url) {
        location.href = j.url;
        return;
      }
      if ([400, 502, 503].includes(r.status) && typeof j.error === "string") text = j.error;
    } catch {}
    msg.textContent = text;
    msg.classList.add("show");
    idle();
  });
  // Coming back from checkout with the back button: the button should be ready again.
  addEventListener("pageshow", (e) => e.persisted && idle());

  const find = (slug) => posters.find((x) => x.slug === slug) || posters[0];
  const show = (slug) => {
    const p = find(slug);
    current = p;
    document.title = `${p.title} | KAMI`;
    // The small picture is usually cached from the grid, so it shows at once; the sharp one swaps in when ready.
    const small = `img/${p.slug}-sm.webp`;
    const big = `img/${p.slug}.webp`;
    if (!img.src.endsWith(small) && !img.src.endsWith(big)) img.src = small;
    img.alt = `${p.title} print: ${p.quote}`;
    const hi = new Image();
    hi.src = big;
    hi.decode().then(() => current === p && (img.src = big)).catch(() => {});
    title.textContent = p.title;
    no.textContent = `No. ${p.no} of ${posters.length}`;
    quote.textContent = p.quote;
    msg.classList.remove("show");
    // The next few posters along, so each page suggests something new.
    const i = posters.indexOf(p);
    more.innerHTML = posters.slice(i + 1).concat(posters.slice(0, i)).slice(0, 4).map((x, k) => panel(x, k, false)).join("");
  };

  const replay = () => {
    if (reduce) return;
    col.classList.remove("enter");
    void col.offsetWidth;
    col.classList.add("enter");
  };

  // Moving between posters without leaving the page: the tapped poster glides up into the frame.
  let target = null; // the poster being moved to, until the switch happens
  const go = (slug, from) => {
    const p = find(slug);
    if (p === (target || current)) return;
    target = p;
    const update = () => {
      target = null;
      if (from) from.style.viewTransitionName = "";
      img.style.viewTransitionName = "";
      show(p.slug);
      scrollTo({ top: 0, behavior: "instant" });
      replay();
      return img.decode().catch(() => {});
    };
    if (!document.startViewTransition || reduce) {
      update();
      return;
    }
    if (from) {
      img.style.viewTransitionName = "none";
      from.style.viewTransitionName = "poster";
    }
    // If another switch starts before this one finishes, this one just ends early.
    document.startViewTransition(update).ready.catch(() => {});
  };

  more.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="poster.html#"]');
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const slug = a.getAttribute("href").split("#")[1];
    try {
      history.pushState(null, "", "#" + slug);
    } catch {}
    go(slug, a.querySelector("img"));
  });
  // Back/forward, or the address bar changing the #poster-name.
  addEventListener("popstate", () => go(location.hash.slice(1)));
  addEventListener("hashchange", () => go(location.hash.slice(1)));

  show(location.hash.slice(1) || new URLSearchParams(location.search).get("p"));
  col.classList.add("ready");
})();
