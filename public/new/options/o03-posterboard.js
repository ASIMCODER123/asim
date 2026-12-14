// 03 Poster board: a loud, flat paste-up wall. Thick black outlines, hard shadows, one yellow wall and red price tags.
// Simple layout, all the punch in the colour and the type. Sorting slides the posters to their new places.
KIT.add({
  id: "posterboard",
  n: 3,
  name: "Poster board",
  kind: "simple",
  line: "Thick outlines, hard shadows and red price tags on a yellow wall",
  fonts: "family=Anton&family=Archivo:wght@400;500;600",
  mount(root, K) {
    const P = K.posters, esc = K.esc;
    const css = `
.opt-posterboard { --bg: #f3d34a; --ink: #111110; --paper: #fffdf7; --red: #d7261e;
  --qv-bg: #fffdf7; --qv-fg: #111110; --qv-fg2: #4a4944; --qv-line: #111110; --qv-font: "Archivo", system-ui, sans-serif; --qv-display: "Anton", sans-serif;
  --qv-dsize: 56px; --qv-dcase: uppercase; --qv-radius: 12px; --qv-btn-bg: #d7261e; --qv-btn-fg: #fff; --qv-btn-radius: 8px; --qv-shadow: 8px 8px 0 #111110;
  min-height: 100vh; background: var(--bg); color: var(--ink); font: 400 16px/1.5 "Archivo", system-ui, sans-serif; padding: 24px 32px 128px; }
.pb-top { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
.pb-logo { font: 400 28px/1 "Anton", sans-serif; letter-spacing: .02em; }
.pb-sort { display: flex; border: 3px solid var(--ink); border-radius: 10px; background: var(--paper); overflow: hidden; box-shadow: 4px 4px 0 var(--ink); }
.pb-sort button { all: unset; cursor: pointer; padding: 8px 16px; font-weight: 600; font-size: 15px; transition: background-color .15s, color .15s; }
.pb-sort button + button { border-left: 3px solid var(--ink); }
.pb-sort button[aria-pressed="true"] { background: var(--ink); color: var(--paper); }
.pb-sort button:focus-visible { outline: 3px solid var(--red); outline-offset: -6px; }
.pb-hero { position: relative; margin: 48px 0 56px; }
.pb-hero h1 { margin: 0; font: 400 clamp(72px, 15.5vw, 260px)/.86 "Anton", sans-serif; text-transform: uppercase; letter-spacing: -.005em; }
.pb-tag { position: absolute; right: 2%; bottom: 8%; display: grid; gap: 2px; padding: 14px 18px 12px; background: var(--red); color: #fff; border: 3px solid var(--ink); border-radius: 10px; box-shadow: 6px 6px 0 var(--ink); transform: rotate(-5deg); font-weight: 600; font-size: 16px; line-height: 1.2; }
.pb-tag b { font: 400 40px/1 "Anton", sans-serif; }
.pb-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 32px 28px; }
.pb-cell { position: relative; }
.pb-cell::before { content: ""; position: absolute; inset: 0; background: var(--ink); border-radius: 12px; transform: translate(7px, 7px); }
.pb-card { all: unset; box-sizing: border-box; position: relative; display: block; width: 100%; background: var(--paper); border: 3px solid var(--ink); border-radius: 12px; overflow: hidden; cursor: pointer; transition: transform .16s cubic-bezier(.22,1,.36,1); }
.pb-card:hover { transform: translate(-3px, -3px); }
.pb-card:active { transform: translate(4px, 4px); transition-duration: .06s; }
.pb-card:focus-visible { outline: 3px solid var(--red); outline-offset: 4px; }
.pb-card img { display: block; width: 100%; aspect-ratio: 1; object-fit: cover; border-bottom: 3px solid var(--ink); }
.pb-meta { display: grid; grid-template-columns: auto 1fr auto; gap: 10px; align-items: center; padding: 12px 12px 12px 14px; }
.pb-no { font: 400 22px/1 "Anton", sans-serif; font-variant-numeric: tabular-nums; }
.pb-t { grid-column: 2; grid-row: 1; font-weight: 600; font-size: 16px; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pb-p { grid-column: 3; grid-row: 1; padding: 4px 8px; background: var(--red); color: #fff; border: 2px solid var(--ink); border-radius: 6px; font-weight: 600; font-size: 14px; font-variant-numeric: tabular-nums; }
.pb-foot { margin: 56px 0 0; font-weight: 500; font-size: 17px; max-width: 40ch; }
@media (max-width: 1100px) { .pb-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 720px) {
  .opt-posterboard { padding: 18px 16px 112px; }
  .pb-sort button { padding: 7px 12px; font-size: 14px; }
  .pb-hero { margin: 32px 0 40px; }
  .pb-hero h1 { font-size: 22vw; }
  .pb-tag { position: relative; right: auto; bottom: auto; display: inline-grid; margin-top: 20px; transform: rotate(-3deg); }
  .pb-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 16px; }
  .pb-cell::before { transform: translate(5px, 5px); }
  .pb-card { border-width: 2px; }
  .pb-card img { border-bottom-width: 2px; }
  .pb-meta { grid-template-columns: auto 1fr; padding: 8px 10px; gap: 6px 8px; }
  .pb-t { grid-column: 1 / -1; grid-row: 2; font-size: 14px; }
  .pb-p { grid-column: 2; justify-self: end; font-size: 13px; padding: 2px 6px; }
}
@media (prefers-reduced-motion: reduce) { .pb-card { transition: none; } }
`;
    root.innerHTML = `<style>${css}</style>
<header class="pb-top"><span class="pb-logo">KAMI</span>
  <div class="pb-sort" role="group" aria-label="Sort prints"><button type="button" data-sort="no" aria-pressed="true">By number</button><button type="button" data-sort="az" aria-pressed="false">A to Z</button></div>
</header>
<div class="pb-hero"><h1>Ink art prints</h1><p class="pb-tag"><b>${K.money(K.price)}</b>${esc(K.size)}</p></div>
<ul class="pb-grid">${P.map((p, i) => `<li class="pb-cell" data-i="${i}"><button type="button" class="pb-card" aria-label="No. ${p.no}, ${esc(p.title)}, ${K.money(K.price)}"><img src="${K.pic(p.slug)}" alt="" width="700" height="700" loading="${i < 8 ? "eager" : "lazy"}" decoding="async"><span class="pb-meta"><span class="pb-no">${p.no}</span><span class="pb-p">${K.money(K.price)}</span><span class="pb-t">${esc(p.title)}</span></span></button></li>`).join("")}</ul>
<p class="pb-foot">All ${P.length} prints are ${esc(K.size)}, printed on matte paper when you order.</p>`;

    const L = K.listen();
    const grid = root.querySelector(".pb-grid");
    const cells = [...grid.children];
    L.on(root, "click", (e) => {
      const card = e.target.closest(".pb-card");
      if (card) return K.quick(P[+card.parentElement.dataset.i], root);
      const s = e.target.closest("[data-sort]");
      if (!s || s.getAttribute("aria-pressed") === "true") return;
      root.querySelectorAll("[data-sort]").forEach((b) => b.setAttribute("aria-pressed", String(b === s)));
      // FLIP: note where each poster is, reorder, then slide each from its old place to its new one
      const before = new Map(cells.map((c) => [c, c.getBoundingClientRect()]));
      const order = [...cells].sort(s.dataset.sort === "az"
        ? (a, b) => P[+a.dataset.i].title.localeCompare(P[+b.dataset.i].title)
        : (a, b) => +a.dataset.i - +b.dataset.i);
      grid.append(...order);
      if (K.reduce) return;
      order.forEach((c) => {
        const a = before.get(c), b = c.getBoundingClientRect();
        const dx = a.left - b.left, dy = a.top - b.top;
        if (!dx && !dy) return;
        c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(.22,1,.36,1)" });
      });
    });
    return () => L.off();
  },
});
