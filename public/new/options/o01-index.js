// 01 Index: a plain numbered list in big type. Pointing at a title brings its print along with the pointer.
// Simple on purpose: one typeface, one red, and one moving thing (the print that follows you).
KIT.add({
  id: "index",
  n: 1,
  name: "Index",
  kind: "simple",
  line: "A numbered list of titles. Point at one and its print follows you",
  fonts: "family=Instrument+Sans:wght@400;500",
  mount(root, K) {
    const P = K.posters, esc = K.esc;
    const css = `
.opt-index { --bg: #f2f1ed; --fg: #121211; --fg2: #6b6a64; --line: rgba(18,18,17,.12); --red: #d7261e;
  --qv-bg: #f2f1ed; --qv-fg: #121211; --qv-fg2: #6b6a64; --qv-line: rgba(18,18,17,.12); --qv-font: "Instrument Sans", system-ui, sans-serif;
  --qv-dsize: 48px; --qv-radius: 4px; --qv-btn-bg: #121211; --qv-btn-fg: #f2f1ed; --qv-btn-radius: 4px;
  min-height: 100vh; background: var(--bg); color: var(--fg); font: 400 16px/1.5 "Instrument Sans", system-ui, sans-serif; padding: 0 32px 120px; }
.ix-top { display: grid; grid-template-columns: 1fr auto auto; gap: 24px; align-items: baseline; padding: 24px 0; font-size: 15px; color: var(--fg2); }
.ix-top b { font-weight: 500; color: var(--fg); letter-spacing: .02em; }
.ix-h { margin: 72px 0 40px; font-size: clamp(56px, 10vw, 168px); font-weight: 500; line-height: .9; letter-spacing: -.04em; }
.ix-head { display: grid; grid-template-columns: 96px 1fr 120px; padding: 0 0 10px; font-size: 14px; color: var(--fg2); border-bottom: 1px solid var(--fg); }
.ix-head span:last-child, .ix-p { text-align: right; }
.ix-list { list-style: none; margin: 0; padding: 0; }
.ix-row { all: unset; box-sizing: border-box; display: grid; grid-template-columns: 96px 1fr 120px; align-items: baseline; width: 100%; padding: 12px 0 10px; border-bottom: 1px solid var(--line); cursor: pointer; transition: color .18s; }
.ix-row:focus-visible { outline: 2px solid var(--fg); outline-offset: 2px; }
.ix-no, .ix-p { font-size: 15px; font-variant-numeric: tabular-nums; color: var(--fg2); transition: color .18s; }
.ix-t { font-size: clamp(28px, 4.2vw, 64px); font-weight: 500; line-height: 1.05; letter-spacing: -.025em; }
.ix-th { display: none; }
.ix-list:hover .ix-row { color: #b6b5ae; }
.ix-list:hover .ix-row:hover { color: var(--fg); }
.ix-row:hover .ix-no, .ix-row:hover .ix-p { color: var(--red); }
.ix-float { position: fixed; left: 0; top: 0; z-index: 5; width: clamp(240px, 24vw, 380px); aspect-ratio: 1; pointer-events: none; opacity: 0; transition: opacity .2s; will-change: transform; }
.ix-float.on { opacity: 1; }
.ix-float img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; box-shadow: 0 18px 40px rgba(18,18,17,.22); }
.ix-float img.on { opacity: 1; }
.ix-foot { margin-top: 48px; color: var(--fg2); font-size: 15px; }
@media (max-width: 720px) {
  .opt-index { padding: 0 20px 112px; }
  .ix-top { grid-template-columns: 1fr auto; }
  .ix-top span:last-child { display: none; }
  .ix-h { margin: 40px 0 28px; }
  .ix-head { display: none; }
  .ix-row { grid-template-columns: 64px 1fr auto; gap: 0 14px; align-items: center; padding: 10px 0; }
  .ix-th { display: block; width: 64px; height: 64px; object-fit: cover; grid-row: 1 / 3; }
  .ix-no { grid-column: 2; font-size: 13px; }
  .ix-t { grid-column: 2; font-size: 24px; }
  .ix-p { grid-column: 3; grid-row: 1 / 3; }
}
@media (hover: none) { .ix-float { display: none; } .ix-list:hover .ix-row { color: inherit; } }
`;
    root.innerHTML = `<style>${css}</style>
<header class="ix-top"><b>KAMI</b><span>${P.length} prints</span><span>${esc(K.size)}, ${K.money(K.price)} each</span></header>
<h1 class="ix-h">All ${P.length} prints</h1>
<div class="ix-head" aria-hidden="true"><span>No.</span><span>Title</span><span>Price</span></div>
<ol class="ix-list">${P.map((p, i) => `<li><button type="button" class="ix-row" data-i="${i}" aria-label="No. ${p.no}, ${esc(p.title)}, ${K.money(K.price)}"><img class="ix-th" src="${K.pic(p.slug)}" alt="" width="700" height="700" loading="lazy" decoding="async"><span class="ix-no">${p.no}</span><span class="ix-t">${esc(p.title)}</span><span class="ix-p">${K.money(K.price)}</span></button></li>`).join("")}</ol>
<p class="ix-foot">Every print is ${esc(K.size)} on matte paper, printed when you order it.</p>
<div class="ix-float" aria-hidden="true"></div>`;

    const L = K.listen();
    const list = root.querySelector(".ix-list"), float = root.querySelector(".ix-float");
    const imgs = new Map();
    let shown = null, px = 0, py = 0, x = 0, y = 0, rot = 0, active = false;
    const size = () => float.offsetWidth;
    const picFor = (i) => {
      if (!imgs.has(i)) {
        const im = new Image();
        im.src = K.pic(P[i].slug);
        im.alt = "";
        im.decoding = "async";
        float.append(im);
        imgs.set(i, im);
      }
      return imgs.get(i);
    };
    const loop = K.loop((dt) => {
      // the print trails the pointer a little and leans into the direction it moves
      const s = size();
      const tx = px - s / 2, ty = py - s * 0.55;
      const nx = K.reduce ? tx : K.damp(x, tx, 0.16, dt), ny = K.reduce ? ty : K.damp(y, ty, 0.16, dt);
      const vr = K.reduce ? 0 : K.clamp((nx - x) / Math.max(dt, 1e-3) / 260, -6, 6);
      rot = K.damp(rot, vr, 0.12, dt);
      x = nx; y = ny;
      float.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      return active || Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3 || Math.abs(rot) > 0.02;
    });
    if (K.fine) {
      L.on(list, "pointermove", (e) => {
        px = e.clientX; py = e.clientY;
        const row = e.target.closest(".ix-row");
        if (!row) return;
        const i = +row.dataset.i;
        if (!active) { x = px - size() / 2; y = py - size() * 0.55; }
        active = true;
        if (shown !== i) {
          if (shown != null) picFor(shown).classList.remove("on");
          picFor(i).classList.add("on");
          shown = i;
        }
        float.classList.add("on");
        loop.wake();
      }, { passive: true });
      L.on(list, "pointerleave", () => { active = false; float.classList.remove("on"); });
      // fetch the rest of the small pictures once the page is idle, so the first hover never waits
      const idle = window.requestIdleCallback || ((f) => setTimeout(f, 600));
      idle(() => P.forEach((_, i) => picFor(i)));
    }
    L.on(list, "click", (e) => {
      const row = e.target.closest(".ix-row");
      if (row) K.quick(P[+row.dataset.i], root);
    });
    return () => { loop.stop(); L.off(); };
  },
});
