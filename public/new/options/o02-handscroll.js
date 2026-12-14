// 02 Handscroll: the prints laid out along one long paper scroll, read sideways like an emaki.
// The mouse wheel unrolls it, a finger or trackpad drags it natively, and the arrow keys step print by print.
KIT.add({
  id: "handscroll",
  n: 2,
  name: "Handscroll",
  kind: "simple",
  line: "One long paper scroll. The wheel unrolls it sideways, print by print",
  fonts: "family=Shippori+Mincho:wght@500;600&family=Zen+Kaku+Gothic+New:wght@400;500",
  mount(root, K) {
    const P = K.posters, esc = K.esc;
    const css = `
.opt-handscroll { --bg: #e9e5dc; --fg: #1b1916; --fg2: #6d675d; --line: rgba(27,25,22,.16); --red: #c23b22;
  --qv-bg: #f4f1ea; --qv-fg: #1b1916; --qv-fg2: #6d675d; --qv-line: rgba(27,25,22,.14); --qv-font: "Zen Kaku Gothic New", system-ui, sans-serif;
  --qv-display: "Shippori Mincho", serif; --qv-dsize: 44px; --qv-radius: 2px; --qv-btn-bg: #1b1916; --qv-btn-fg: #f4f1ea; --qv-btn-radius: 2px;
  position: fixed; inset: 0; background: var(--bg); color: var(--fg); font: 400 16px/1.6 "Zen Kaku Gothic New", system-ui, sans-serif; }
.hs-top { position: absolute; z-index: 2; left: 32px; right: 32px; top: 24px; display: flex; justify-content: space-between; align-items: baseline; font-size: 15px; color: var(--fg2); pointer-events: none; }
.hs-top b { font: 600 20px/1 "Shippori Mincho", serif; color: var(--fg); letter-spacing: .08em; }
.hs-track { position: absolute; inset: 0; display: flex; align-items: center; overflow-x: auto; overflow-y: hidden; overscroll-behavior-x: contain; scrollbar-width: none; outline: none; }
.hs-track::-webkit-scrollbar { display: none; }
.hs-rod { position: absolute; left: 0; height: 1px; background: var(--line); top: calc(50% + var(--s) / 2 + 28px); width: var(--w, 100%); pointer-events: none; }
.hs-intro { flex: none; display: flex; flex-direction: row-reverse; align-items: center; gap: 40px; padding: 0 12vw 0 10vw; height: var(--s); }
.hs-intro h1 { margin: 0; writing-mode: vertical-rl; font: 500 clamp(64px, 11vh, 120px)/1 "Shippori Mincho", serif; letter-spacing: .12em; }
.hs-intro div { writing-mode: vertical-rl; display: flex; flex-direction: column; gap: 20px; height: 100%; }
.hs-intro p { margin: 0; font-size: 17px; color: var(--fg2); letter-spacing: .06em; }
.hs-intro .hs-hint { color: var(--fg); display: flex; align-items: center; gap: 10px; }
.hs-hint svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.hs-item { flex: none; display: flex; align-items: flex-start; gap: 20px; margin: 0 9vw 0 0; }
.hs-pic { all: unset; display: block; width: var(--s); height: var(--s); background: #fff; cursor: pointer; box-shadow: 0 1px 0 rgba(27,25,22,.08), 0 14px 30px -18px rgba(27,25,22,.5); transition: transform .25s cubic-bezier(.22,1,.36,1); }
.hs-pic img { width: 100%; height: 100%; object-fit: cover; }
.hs-pic:hover { transform: translateY(-4px); }
.hs-pic:focus-visible { outline: 2px solid var(--fg); outline-offset: 6px; }
.hs-cap { writing-mode: vertical-rl; display: flex; flex-direction: column; align-items: center; gap: 14px; height: var(--s); }
.hs-seal { display: grid; place-items: center; width: 30px; height: 30px; background: var(--red); color: #fff; font: 500 13px/1 "Zen Kaku Gothic New", sans-serif; border-radius: 3px; writing-mode: horizontal-tb; font-variant-numeric: tabular-nums; }
.hs-t { font: 500 26px/1.2 "Shippori Mincho", serif; letter-spacing: .08em; }
.hs-pr { margin-top: auto; font-size: 15px; color: var(--fg2); letter-spacing: .04em; }
.hs-end { flex: none; display: flex; flex-direction: column; justify-content: center; gap: 20px; padding: 0 16vw 0 4vw; height: var(--s); }
.hs-end p { margin: 0; font: 500 28px/1.3 "Shippori Mincho", serif; }
.hs-end button { all: unset; cursor: pointer; font-size: 16px; border-bottom: 1px solid currentColor; padding-bottom: 2px; justify-self: start; width: max-content; }
.hs-end button:focus-visible { outline: 2px solid var(--fg); outline-offset: 4px; }
.hs-bar { position: absolute; left: 32px; right: 32px; bottom: 28px; display: flex; align-items: center; gap: 20px; font-size: 14px; color: var(--fg2); font-variant-numeric: tabular-nums; pointer-events: none; }
.hs-rail { flex: 1; max-width: 240px; height: 2px; background: var(--line); overflow: hidden; }
.hs-rail i { display: block; height: 100%; background: var(--fg); transform-origin: 0 0; transform: scaleX(0); }
@media (max-width: 720px) {
  .hs-top { left: 20px; right: 20px; top: 18px; }
  .hs-bar { left: 20px; right: auto; bottom: auto; top: 52px; }
  .hs-rail { width: 120px; }
  .hs-intro { padding: 0 14vw 0 8vw; gap: 24px; }
  .hs-intro h1 { font-size: 72px; }
  .hs-t { font-size: 21px; }
  .hs-item { gap: 14px; margin-right: 14vw; }
}
`;
    const arrow = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>`;
    root.innerHTML = `<style>${css}</style>
<header class="hs-top"><b>KAMI</b><span>${esc(K.size)}, ${K.money(K.price)} each</span></header>
<div class="hs-track" tabindex="0" aria-label="All ${P.length} prints, laid out sideways">
  <div class="hs-rod" aria-hidden="true"></div>
  <section class="hs-intro">
    <h1>KAMI</h1>
    <div><p>${P.length} prints of Japanese ink art</p><p class="hs-hint">${arrow}Scroll to unroll</p></div>
  </section>
  ${P.map((p, i) => `<figure class="hs-item" style="margin-block:0">
    <button type="button" class="hs-pic" data-i="${i}" aria-label="No. ${p.no}, ${esc(p.title)}, ${K.money(K.price)}"><img src="${K.pic(p.slug)}" alt="" width="700" height="700" loading="${i < 4 ? "eager" : "lazy"}" decoding="async"></button>
    <figcaption class="hs-cap" aria-hidden="true"><span class="hs-seal">${p.no}</span><span class="hs-t">${esc(p.title)}</span><span class="hs-pr">${K.money(K.price)}</span></figcaption>
  </figure>`).join("")}
  <section class="hs-end"><p>That's all ${P.length}</p><button type="button" data-start>Back to the start</button></section>
</div>
<div class="hs-bar" aria-hidden="true"><span class="hs-count">01 / ${P.length}</span><span class="hs-rail"><i></i></span></div>`;

    const L = K.listen();
    const track = root.querySelector(".hs-track"), rod = root.querySelector(".hs-rod");
    const items = [...root.querySelectorAll(".hs-item")];
    const count = root.querySelector(".hs-count"), fill = root.querySelector(".hs-rail i");
    let centers = [], max = 0, pos = 0, target = null, last = -1;

    const layout = () => {
      // the print size follows the window: tall enough to read, short enough to leave room for the captions
      const s = Math.round(Math.min(innerHeight * 0.6, innerWidth < 721 ? innerWidth * 0.68 : innerWidth * 0.42, 640));
      root.style.setProperty("--s", `${s}px`);
      centers = items.map((el) => el.offsetLeft + s / 2);
      max = track.scrollWidth - track.clientWidth;
      rod.style.setProperty("--w", `${track.scrollWidth}px`);
      paint();
    };
    const paint = () => {
      const x = track.scrollLeft;
      fill.style.transform = `scaleX(${max ? (x / max).toFixed(4) : 0})`;
      const mid = x + track.clientWidth / 2;
      let best = 0, bd = Infinity;
      centers.forEach((c, i) => { const d = Math.abs(c - mid); if (d < bd) { bd = d; best = i; } });
      if (best !== last) { last = best; count.textContent = `${P[best].no} / ${P.length}`; }
    };
    // the wheel moves the scroll sideways with a short glide; everything else (finger, trackpad, keys, scrollbar) is native
    const loop = K.loop((dt) => {
      if (target == null) return false;
      pos = K.reduce ? target : K.damp(pos, target, 0.14, dt);
      if (Math.abs(target - pos) < 0.5) { pos = target; target = null; }
      track.scrollLeft = pos;
      return target != null;
    });
    L.on(track, "wheel", (e) => {
      const d = K.wheel(e);
      if (Math.abs(d.x) > Math.abs(d.y) || e.ctrlKey) return; // sideways trackpad swipes scroll natively
      e.preventDefault();
      if (target == null) pos = track.scrollLeft;
      target = K.clamp((target ?? pos) + d.y * 1.1, 0, max);
      loop.wake();
    }, { passive: false });
    L.on(track, "scroll", () => { if (target == null) pos = track.scrollLeft; paint(); }, { passive: true });
    L.on(track, "pointerdown", () => { target = null; }, { passive: true });
    const go = (i) => {
      i = K.clamp(i, 0, P.length - 1);
      if (target == null) pos = track.scrollLeft;
      target = K.clamp(centers[i] - track.clientWidth / 2, 0, max);
      loop.wake();
    };
    L.on(root, "keydown", (e) => {
      if (K.$(".qv:not([hidden])")) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown") { e.preventDefault(); go(last + 1); }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); go(last - 1); }
      if (e.key === "Home") { e.preventDefault(); target = 0; loop.wake(); }
      if (e.key === "End") { e.preventDefault(); target = max; loop.wake(); }
    });
    L.on(root, "click", (e) => {
      const b = e.target.closest(".hs-pic");
      if (b) K.quick(P[+b.dataset.i], root);
      if (e.target.closest("[data-start]")) { if (target == null) pos = track.scrollLeft; target = 0; loop.wake(); track.focus({ preventScroll: true }); }
    });
    // focusing a print with Tab brings it to the middle
    L.on(track, "focusin", (e) => {
      const b = e.target.closest(".hs-pic");
      if (b) go(+b.dataset.i);
    });
    L.on(window, "resize", layout);
    layout();
    document.fonts && document.fonts.ready.then(() => root.isConnected && layout());
    track.focus({ preventScroll: true });
    return () => { loop.stop(); L.off(); };
  },
});
