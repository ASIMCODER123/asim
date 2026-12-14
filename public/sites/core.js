// Shared shop logic for the three full-site options (December 2026): the catalog, the basket (the same
// "kami-bag" the other pages use), shipping zones and countries, delivery estimates and the checkout call.
// No look of its own: each site in this folder draws its pages with these pieces.
(() => {
  "use strict";
  const doc = document;
  const base = doc.querySelector('meta[name="kami-base"]')?.content ?? "../../";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, el = doc) => el.querySelector(s);
  const $$ = (s, el = doc) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };

  const K = { base, reduce, fine, $, $$, clamp, esc, store, cat: null, posters: [], bySlug: new Map(), featured: [] };
  K.IG = { handle: "@iwm10kami_", url: "https://www.instagram.com/iwm10kami_/" };
  K.PAPER = "200 gsm matte paper";
  K.MAKE = [2, 3]; // business days to print
  K.MAX_QTY = 10;
  K.pic = (slug, big) => `${base}img/${slug}${big ? "" : "-sm"}.webp`;
  K.media = (name) => `${base}new/media/${name}`;
  K.money = (n) => (n ? `A$${n}` : "Free");
  K.prints = (n) => `${n} ${n === 1 ? "print" : "prints"}`;
  K.price = () => K.cat.size.price;

  K.load = async () => {
    const r = await fetch(base + "products.json");
    if (!r.ok) throw new Error("catalog " + r.status);
    K.cat = await r.json();
    K.posters = K.cat.posters.filter((p) => !p.hidden).sort((a, b) => a.no.localeCompare(b.no));
    K.bySlug = new Map(K.posters.map((p) => [p.slug, p]));
    K.featured = (K.cat.featured || []).filter((s) => K.bySlug.has(s)).map((s) => K.bySlug.get(s));
    return K;
  };
  // the print after (or before) this one by No., going round
  K.next = (p, d = 1) => K.posters[(K.posters.indexOf(p) + d + K.posters.length) % K.posters.length];

  // ---------- Basket ----------
  const listeners = new Set();
  K.bag = {
    items() {
      let v = [];
      try { v = JSON.parse(store.get("kami-bag") || "[]"); } catch {}
      if (!Array.isArray(v)) return [];
      const seen = new Set();
      return v
        .filter((x) => x && K.bySlug.has(x.slug) && !seen.has(x.slug) && seen.add(x.slug))
        .map((x) => ({ slug: x.slug, qty: clamp(Math.round(Number(x.qty)) || 1, 1, K.MAX_QTY) }));
    },
    save(list) { store.set("kami-bag", JSON.stringify(list)); listeners.forEach((f) => f()); },
    add(slug, n = 1) {
      const list = K.bag.items();
      const it = list.find((x) => x.slug === slug);
      if (it) it.qty = Math.min(K.MAX_QTY, it.qty + n); else list.push({ slug, qty: Math.min(K.MAX_QTY, n) });
      K.bag.save(list);
    },
    set(slug, qty) { K.bag.save(K.bag.items().map((x) => (x.slug === slug ? { slug, qty: clamp(qty, 0, K.MAX_QTY) } : x)).filter((x) => x.qty > 0)); },
    clear() { K.bag.save([]); },
    count() { return K.bag.items().reduce((s, x) => s + x.qty, 0); },
    subtotal() { return K.bag.count() * K.price(); },
    on(f) { listeners.add(f); },
  };
  addEventListener("storage", (e) => { if (e.key === "kami-bag") listeners.forEach((f) => f()); });

  // ---------- Shipping ----------
  K.regionName = (() => {
    try { const d = new Intl.DisplayNames(["en"], { type: "region" }); return (c) => d.of(c) || c; } catch { return (c) => c; }
  })();
  K.REGIONS = [
    ["Oceania", ["AU", "NZ"]],
    ["Asia", ["JP", "KR", "SG", "HK", "TW", "MY", "TH", "PH", "ID", "VN", "IN"]],
    ["The Americas", ["US", "CA", "MX", "BR", "AR", "CL", "CO"]],
    ["Middle East and Africa", ["AE", "SA", "QA", "ZA"]],
    ["Europe", ["GB", "IE", "FR", "DE", "NL", "BE", "LU", "AT", "CH", "IT", "ES", "PT", "DK", "SE", "NO", "FI", "IS", "PL", "CZ", "SK", "HU", "SI", "HR", "RO", "BG", "GR", "EE", "LV", "LT", "MT", "CY"]],
  ];
  K.zone = (id) => K.cat.shipping.find((z) => z.id === id);
  K.zoneOf = (code) => K.cat.shipping.find((z) => z.countries.includes(code));
  K.countries = () => [...new Set(K.cat.shipping.flatMap((z) => z.countries))].map((c) => [c, K.regionName(c)]).sort((a, b) => a[1].localeCompare(b[1]));
  K.regions = () => {
    const codes = K.countries().map(([c]) => c), seen = new Set(K.REGIONS.flatMap(([, l]) => l));
    return [...K.REGIONS.map(([n, l]) => [n, l.filter((c) => codes.includes(c))]), ["Elsewhere", codes.filter((c) => !seen.has(c))]]
      .filter(([, l]) => l.length)
      .map(([n, l]) => [n, l.map((c) => [c, K.regionName(c)]).sort((a, b) => a[1].localeCompare(b[1]))]);
  };
  const langCountry = (ok) => (navigator.languages || [navigator.language || ""]).map((l) => (/-([A-Z]{2})\b/i.exec(l) || [])[1]).map((c) => c && c.toUpperCase()).find(ok);
  // The visitor's country: the one they picked, else their browser's language, else Australia
  K.country = () => {
    const ok = (c) => !!c && !!K.zoneOf(c);
    const saved = store.get("kami-country");
    return ok(saved) ? saved : langCountry(ok) || "AU";
  };
  K.setCountry = (c) => { store.set("kami-country", c); const z = K.zoneOf(c); if (z) store.set("kami-ship", z.id); };
  // The shipping zone picked on a print page (or the visitor's country's zone)
  K.shipId = () => { const s = store.get("kami-ship"); return K.zone(s) ? s : K.zoneOf(K.country()).id; };
  K.setShip = (id) => store.set("kami-ship", id);
  // The country the basket ships to: the visitor's country if it fits the zone they picked on a print page.
  // If it doesn't, Australia for "Australia", or nothing yet for "Rest of the world" (they pick one).
  K.bagCountry = () => {
    const c = K.country(), id = K.shipId();
    if (K.zoneOf(c)?.id === id) return c;
    return id === "au" ? "AU" : "";
  };

  // ---------- Delivery dates ----------
  const daysIn = (note) => { const m = /(\d+)\s*(?:to|-|–)\s*(\d+)/.exec(note || ""); return m ? [+m[1], +m[2]] : [5, 12]; };
  const addBiz = (from, n) => { const d = new Date(from); while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; } return d; };
  const fmt = (() => { try { return new Intl.DateTimeFormat("en-AU", { weekday: "short", day: "numeric", month: "short" }); } catch { return null; } })();
  K.day = (d) => (fmt ? fmt.format(d).replace(",", "") : d.toDateString());
  K.range = (a, b) => `${K.day(a)} – ${K.day(b)}`;
  // When an order placed now is printed, sent and delivered, for a zone
  K.estimate = (zoneId, from = new Date()) => {
    const [a, b] = daysIn(K.zone(zoneId)?.note);
    return {
      ordered: from,
      printed: [addBiz(from, K.MAKE[0]), addBiz(from, K.MAKE[1])],
      sent: addBiz(from, K.MAKE[1] + 1),
      arrive: [addBiz(from, a), addBiz(from, b)],
    };
  };

  // ---------- Checkout ----------
  // Asks the server for a Stripe checkout page. Until payments are set up there is no server, so it answers with a note.
  K.checkout = async (body) => {
    let text = "Checkout isn't switched on yet. It goes live once payments are set up.";
    try {
      const r = await fetch(base + "api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.url) return { url: j.url };
      if ([400, 502, 503].includes(r.status) && typeof j.error === "string") text = j.error;
    } catch {}
    return { text };
  };

  // ---------- Small motion helpers ----------
  // Elements with [data-reveal] fade up once as they come into view (instantly with reduced motion)
  K.reveal = (rootEl = doc) => {
    const els = $$("[data-reveal]", rootEl);
    if (reduce || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    els.forEach((e) => io.observe(e));
  };
  // One frame loop for scroll-linked effects: fn(scrollY) runs once per frame while the page scrolls
  K.onScroll = (fn) => {
    let queued = false;
    const run = () => { queued = false; fn(scrollY); };
    addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(run); } }, { passive: true });
    addEventListener("resize", () => fn(scrollY));
    fn(scrollY);
  };
  window.KAMI = K;
})();
