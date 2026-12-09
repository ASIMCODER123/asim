// Shared by the four design options in designs/: the catalog, picture paths, the buy box
// and the print details panel. Each design styles these pieces its own way; how they
// behave is the same everywhere, so the choice between designs is only about the look.

export const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const small = () => innerWidth < 600;

export const esc = (t) =>
  String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// The designs live two folders below the site, so every shared file is reached from here.
const ROOT = "../../";
export const pic = (slug, sm) => `${ROOT}img/${slug}${sm ? "-sm" : ""}.webp`;

export const words = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];

// The catalog with the sharpest prints first (the "hero" list in products.json), then the
// rest in catalog order. Hidden posters stay out.
export async function catalog() {
  const data = await fetch(ROOT + "products.json").then((r) => r.json());
  const shown = data.posters.filter((p) => !p.hidden);
  const first = (data.hero || []).map((s) => shown.find((p) => p.slug === s)).filter(Boolean);
  const posters = first.concat(shown.filter((p) => !first.includes(p)));
  return { size: data.size, shipping: data.shipping, posters, count: posters.length, word: words[posters.length] || String(posters.length) };
}

export function webgl() {
  if (new URLSearchParams(location.search).has("no3d")) return false; // for checking the fallback
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch {
    return false;
  }
}

// Loads a picture and resolves once it can be drawn, so 3D textures never show half-loaded.
export function image(src) {
  return new Promise((ok, fail) => {
    const im = new Image();
    im.decoding = "async";
    im.crossOrigin = "anonymous"; // same files, but sandboxed previews treat them as another origin
    im.onload = () => ok(im);
    im.onerror = fail;
    im.src = src;
  });
}

const OFF = "Checkout isn't switched on yet. It goes live once payments are set up.";

// The buy box: size, ship-to choice, total and the Buy button. Returns set(poster).
export function buybox(root, data) {
  const { size, shipping: zones } = data;
  root.innerHTML = `
    <p class="bb-size"><span>Size</span><b>${esc(size.label)} (${esc(size.note)})</b></p>
    <div class="bb-ship" role="radiogroup" aria-label="Ship to">${zones
      .map(
        (z) => `<button class="bb-opt" type="button" role="radio" aria-checked="false" data-id="${esc(z.id)}"><span class="bb-dot" aria-hidden="true"></span><span class="bb-l"><b>${esc(z.label)}</b><small>${esc(z.note)}</small></span><span class="bb-p">${z.price ? "+A$" + z.price : "Free"}</span></button>`
      )
      .join("")}</div>
    <p class="bb-total"><span>Total</span><b>A$${size.price}</b></p>
    <button class="bb-buy" type="button">Buy this print</button>
    <p class="bb-msg" role="status"></p>`;
  const opts = [...root.querySelectorAll(".bb-opt")];
  const total = root.querySelector(".bb-total b");
  const buy = root.querySelector(".bb-buy");
  const msg = root.querySelector(".bb-msg");
  let chosen = zones[0];
  let current = null;
  let busy = false;

  const select = (z, focus) => {
    chosen = z;
    opts.forEach((o) => {
      const on = o.dataset.id === z.id;
      o.setAttribute("aria-checked", String(on));
      o.tabIndex = on ? 0 : -1;
      if (on && focus) o.focus();
    });
    total.textContent = `A$${size.price + z.price}`;
  };
  select(chosen);
  root.querySelector(".bb-ship").addEventListener("click", (e) => {
    const o = e.target.closest(".bb-opt");
    if (o) select(zones.find((z) => z.id === o.dataset.id));
  });
  root.querySelector(".bb-ship").addEventListener("keydown", (e) => {
    const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    select(zones[(zones.indexOf(chosen) + dir + zones.length) % zones.length], true);
  });

  buy.addEventListener("click", async () => {
    if (busy || !current) return;
    busy = true;
    buy.setAttribute("aria-busy", "true");
    msg.classList.remove("show");
    let text = OFF;
    try {
      const r = await fetch(ROOT + "api/checkout", {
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
    busy = false;
    buy.removeAttribute("aria-busy");
  });

  return (p) => {
    current = p;
    msg.classList.remove("show");
    msg.textContent = "";
  };
}

// The print details panel, shared markup: a dialog with the picture, the words and the buy
// box. Each design styles .detail and decides how it enters. Returns { open, close }.
export function details(data, hooks = {}) {
  const el = document.getElementById("detail");
  el.innerHTML = `
    <div class="d-back" data-close></div>
    <div class="d-sheet" role="dialog" aria-modal="true" aria-labelledby="d-title">
      <button class="d-close" type="button" data-close aria-label="Close">${CLOSE}</button>
      <figure class="d-pic"><img id="d-img" alt="" width="700" height="700"></figure>
      <div class="d-info">
        <p class="d-no" id="d-no"></p>
        <h2 class="d-title" id="d-title"></h2>
        <p class="d-quote" id="d-quote"></p>
        <div class="bb" id="d-buy"></div>
      </div>
    </div>`;
  const set = buybox(el.querySelector("#d-buy"), data);
  const img = el.querySelector("#d-img");
  let last = null;
  let open = false;

  const show = (p) => {
    last = document.activeElement;
    set(p);
    img.src = pic(p.slug, true);
    img.alt = `${p.title} print: ${p.quote}`;
    const hi = new Image();
    hi.src = pic(p.slug);
    hi.decode().then(() => img.alt.startsWith(p.title) && (img.src = hi.src)).catch(() => {});
    el.querySelector("#d-no").textContent = `No. ${p.no}`;
    el.querySelector("#d-title").textContent = p.title;
    el.querySelector("#d-quote").textContent = p.quote;
    el.hidden = false;
    document.documentElement.classList.add("d-open");
    requestAnimationFrame(() => el.classList.add("on"));
    open = true;
    el.querySelector(".bb-buy").focus({ preventScroll: true });
    hooks.open && hooks.open(p);
  };
  const close = () => {
    if (!open) return;
    open = false;
    el.classList.remove("on");
    document.documentElement.classList.remove("d-open");
    hooks.close && hooks.close();
    setTimeout(() => !open && (el.hidden = true), reduce ? 0 : 420);
    last && last.focus && last.focus({ preventScroll: true });
  };
  el.addEventListener("click", (e) => e.target.closest("[data-close]") && close());
  addEventListener("keydown", (e) => e.key === "Escape" && close());
  return { open: show, close, isOpen: () => open };
}

const CLOSE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>';

// The little tab in the corner that leads back to the four designs.
export function tab(n, name) {
  const a = document.createElement("a");
  a.className = "dtab";
  a.href = "../index.html";
  a.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M14 6l-6 6 6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg><span>All designs</span><b>${n} of 4: ${esc(name)}</b>`;
  document.body.append(a);
}

export const ease = {
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  smooth: (t) => t * t * (3 - 2 * t),
  back: (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2),
};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
