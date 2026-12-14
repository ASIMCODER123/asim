// 10 Folding screen: the prints are the panels of one long folding screen (a byobu) in black lacquer frames.
// Scrolling moves along it; the panels in front of you open out flat while the rest stay folded, so the screen
// zig-zags away on both sides. It unfolds once when the page opens. Plain CSS 3D, transforms and opacity only.
KIT.add({
  id: "screen",
  n: 10,
  name: "Folding screen",
  kind: "3d",
  line: "One long folding screen. The panels open flat as they reach you",
  fonts: "family=Zen+Old+Mincho:wght@400;600",
  mount(root, K) {
    const P = K.posters, esc = K.esc, N = P.length;
    const css = `
.opt-screen { --bg: #d8d4ca; --fg: #191715; --fg2: #625d55; --line: rgba(25,23,21,.16); --lac: #161412; --red: #b8372a;
  --qv-bg: #e6e2d9; --qv-fg: #191715; --qv-fg2: #625d55; --qv-font: "Zen Old Mincho", serif; --qv-dsize: 44px; --qv-radius: 2px; --qv-btn-bg: #161412; --qv-btn-fg: #e6e2d9; --qv-btn-radius: 2px;
  position: relative; background: var(--bg); color: var(--fg); font: 400 16px/1.6 "Zen Old Mincho", serif; }
.fs-scene { position: fixed; inset: 0; overflow: hidden; perspective: var(--p); perspective-origin: 50% 36%; }
.fs-world { position: absolute; left: 50%; top: 40%; transform-style: preserve-3d; }
.fs-panel { position: absolute; left: 0; top: calc(var(--w) * -.5); width: var(--w); height: var(--w); transform-origin: 0 50%; padding: calc(var(--w) * .035); background: var(--lac); cursor: pointer; will-change: transform; }
.fs-panel img { width: 100%; height: 100%; object-fit: cover; background: #f6f4ee; pointer-events: none; }
.fs-sh { position: absolute; inset: 0; background: #000; opacity: 0; pointer-events: none; }
.fs-panel:focus-visible { outline: 2px solid var(--fg); outline-offset: 6px; }
.fs-top { position: fixed; z-index: 2; left: 32px; right: 32px; top: 22px; display: flex; justify-content: space-between; align-items: baseline; pointer-events: none; }
.fs-top b { font-weight: 600; font-size: 22px; letter-spacing: .1em; }
.fs-top span { color: var(--fg2); font-size: 15px; }
.fs-info { position: fixed; z-index: 2; left: 32px; right: 32px; bottom: 32px; display: grid; grid-template-columns: auto minmax(0, 30vw) 1fr auto; gap: 8px 32px; align-items: end; }
.fs-no { grid-row: 1 / 3; display: grid; place-items: center; width: 56px; height: 56px; background: var(--red); color: #fff; font-size: 20px; border-radius: 3px; font-variant-numeric: tabular-nums; }
.fs-info h1 { grid-column: 2; margin: 0; font-size: clamp(30px, 3.2vw, 48px); font-weight: 600; line-height: 1.05; }
.fs-q { grid-column: 2; margin: 0; color: var(--fg2); }
.fs-buy { grid-row: 1 / 3; grid-column: 4; display: flex; align-items: center; gap: 10px; }
.fs-buy button { all: unset; cursor: pointer; height: 44px; padding: 0 18px; border-radius: 2px; font-size: 15px; transition: background-color .15s, opacity .15s, transform .12s; }
.fs-buy button:active { transform: scale(.98); }
.fs-buy .fs-add { background: var(--lac); color: var(--bg); }
.fs-buy .fs-add:hover { opacity: .86; }
.fs-buy .fs-see { border: 1px solid rgba(25,23,21,.3); }
.fs-buy .fs-see:hover { background: rgba(25,23,21,.06); }
.fs-buy button:focus-visible { outline: 2px solid var(--fg); outline-offset: 3px; }
.fs-buy span { color: var(--fg2); font-variant-numeric: tabular-nums; }
.fs-hint { position: fixed; z-index: 2; left: 50%; top: 22px; transform: translateX(-50%); color: var(--fg2); font-size: 14px; pointer-events: none; transition: opacity .4s; }
.fs-moved .fs-hint { opacity: 0; }
@media (max-width: 860px) {
  .fs-info { grid-template-columns: auto minmax(0, 1fr); bottom: 84px; gap: 6px 16px; left: 20px; right: 20px; }
  .fs-no { width: 44px; height: 44px; font-size: 17px; grid-row: 1; }
  .fs-info h1 { grid-column: 2; }
  .fs-q { grid-column: 1 / -1; font-size: 15px; }
  .fs-buy { grid-row: 3; grid-column: 1 / -1; margin: 6px 0 0; }
  .fs-top { left: 20px; right: 20px; top: 16px; }
  .fs-top span, .fs-hint { display: none; }
}
@media (prefers-reduced-motion: reduce) { .fs-hint { transition: none; } }
`;
    root.innerHTML = `<style>${css}</style>
<div class="fs-scene"><div class="fs-world">
  ${P.map((p, i) => `<button type="button" class="fs-panel" data-i="${i}" aria-label="No. ${p.no}, ${esc(p.title)}, ${K.money(K.price)}"><img src="${K.pic(p.slug)}" alt="" width="700" height="700" loading="${i < 8 ? "eager" : "lazy"}" decoding="async"><span class="fs-sh"></span></button>`).join("")}
</div></div>
<header class="fs-top"><b>KAMI</b><span>${N} prints, ${esc(K.size)}</span></header>
<p class="fs-hint">Scroll to move along the screen</p>
<section class="fs-info" aria-live="polite"><span class="fs-no"></span><h1></h1><p class="fs-q"></p>
  <div class="fs-buy"><span>${K.money(K.price)}</span><button type="button" class="fs-see">See it bigger</button><button type="button" class="fs-add">Add to basket</button></div></section>`;

    const L = K.listen();
    const panels = [...root.querySelectorAll(".fs-panel")], shades = panels.map((el) => el.querySelector(".fs-sh"));
    const info = { no: root.querySelector(".fs-no"), t: root.querySelector(".fs-info h1"), q: root.querySelector(".fs-q"), add: root.querySelector(".fs-add") };
    let W = 300, D = 400, p = 0, target = 0, open = K.reduce ? 1 : 0, shown = -1;
    const AMIN = 9, AMAX = 66;
    const layout = () => {
      const phone = innerWidth <= 860;
      W = Math.round(phone ? innerWidth * 0.56 : Math.min(innerHeight * 0.4, innerWidth * 0.21));
      D = Math.round(phone ? innerWidth * 0.7 : W * 1.1);
      root.style.setProperty("--w", `${W}px`);
      root.style.setProperty("--p", `${phone ? 900 : 1500}px`);
      root.style.height = `${(N - 1) * D + innerHeight}px`;
      target = scrollY / D;
    };
    const smooth = (a, b, t) => { t = K.clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const xs = new Float32Array(N + 1), zs = new Float32Array(N + 1), as = new Float32Array(N);
    const place = () => {
      // fold angle per panel: flat near the middle of the screen, folded further away
      for (let i = 0; i < N; i++) {
        const a = AMIN + (AMAX - AMIN) * smooth(0.45, 2.2, Math.abs(i - p));
        as[i] = (AMAX + 18) + (a - (AMAX + 18)) * open;
      }
      xs[0] = 0; zs[0] = 0;
      for (let i = 0; i < N; i++) {
        const r = as[i] * Math.PI / 180, s = i % 2 ? 1 : -1;
        xs[i + 1] = xs[i] + W * Math.cos(r);
        zs[i + 1] = zs[i] + s * W * Math.sin(r);
      }
      // keep the point of the screen you have scrolled to in the middle
      const k = K.clamp(Math.floor(p), 0, N - 1), f = K.clamp(p - k, 0, 1);
      const mid = (i) => [(xs[i] + xs[i + 1]) / 2, (zs[i] + zs[i + 1]) / 2];
      const [ax, az] = mid(k), [bx, bz] = mid(Math.min(N - 1, k + 1));
      const cx = ax + (bx - ax) * f, cz = az + (bz - az) * f;
      for (let i = 0; i < N; i++) {
        const el = panels[i], far = Math.abs(i - p) > 9;
        el.style.visibility = far ? "hidden" : "visible";
        if (far) continue;
        const s = i % 2 ? 1 : -1, a = as[i];
        el.style.transform = `translate3d(${(xs[i] - cx).toFixed(1)}px, 0, ${(zs[i] - cz).toFixed(1)}px) rotateY(${(-s * a).toFixed(2)}deg)`;
        // light from the left: panels turned away from it fall into shade
        const sn = Math.sin(a * Math.PI / 180);
        shades[i].style.opacity = (s < 0 ? 0.34 * sn : 0.05 * sn).toFixed(3);
      }
      const i = K.clamp(Math.round(p), 0, N - 1);
      if (i !== shown) {
        shown = i;
        info.no.textContent = P[i].no;
        info.t.textContent = P[i].title;
        info.q.textContent = P[i].quote;
        info.add.textContent = "Add to basket";
      }
      root.classList.toggle("fs-moved", p > 0.3);
    };
    const loop = K.loop((dt) => {
      p = K.reduce || !K.fine ? target : K.damp(p, target, 0.12, dt);
      if (Math.abs(target - p) < 0.0005) p = target;
      open = K.reduce ? 1 : K.damp(open, 1, 0.05, dt);
      if (1 - open < 0.0005) open = 1;
      place();
      return p !== target || open !== 1;
    });
    L.on(window, "scroll", () => { target = scrollY / D; loop.wake(); }, { passive: true });
    L.on(window, "resize", () => { layout(); p = target; place(); });
    L.on(root, "click", (e) => {
      const pn = e.target.closest(".fs-panel");
      if (pn) {
        const i = +pn.dataset.i;
        if (i === shown) K.quick(P[i], root); else window.scrollTo({ top: i * D, behavior: K.reduce ? "auto" : "smooth" });
      }
      if (e.target.closest(".fs-see")) K.quick(P[shown], root);
      if (e.target.closest(".fs-add")) { K.addToBasket(P[shown].slug); info.add.textContent = "Added"; }
    });
    L.on(root, "focusin", (e) => {
      const pn = e.target.closest(".fs-panel");
      if (pn) window.scrollTo({ top: +pn.dataset.i * D, behavior: K.reduce ? "auto" : "smooth" });
    });
    layout();
    p = target;
    place();
    loop.wake();
    return () => { loop.stop(); L.off(); };
  },
});
