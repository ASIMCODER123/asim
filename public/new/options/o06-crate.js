// 06 Print crate: the prints stand in a crate like records in a shop, and you flip through them in 3D.
// Scroll, drag or use the arrow keys; the print at the front lifts out so you can see it whole. Plain CSS 3D:
// only transforms and opacity change, and the loop sleeps once the flip settles.
KIT.add({
  id: "crate",
  n: 6,
  name: "Print crate",
  kind: "3d",
  line: "Flip through the prints standing in a crate, like records in a shop",
  fonts: "family=Familjen+Grotesk:wght@400;500;600",
  mount(root, K) {
    const P = K.posters, esc = K.esc, N = P.length;
    const css = `
.opt-crate { --bg: #e4e2dc; --fg: #171615; --fg2: #67655e; --line: rgba(23,22,21,.14); --crate: #1d1c1a;
  --qv-bg: #efede8; --qv-fg: #171615; --qv-fg2: #67655e; --qv-font: "Familjen Grotesk", system-ui, sans-serif; --qv-dsize: 46px; --qv-radius: 10px; --qv-btn-bg: #171615; --qv-btn-fg: #efede8; --qv-btn-radius: 8px;
  position: fixed; inset: 0; overflow: hidden; background: var(--bg); color: var(--fg); font: 400 16px/1.5 "Familjen Grotesk", system-ui, sans-serif;
  display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(320px, 1fr); }
.cr-top { position: absolute; z-index: 3; left: 32px; top: 24px; font-weight: 600; font-size: 20px; letter-spacing: .02em; }
.cr-scene { position: relative; perspective: 1500px; perspective-origin: 50% -20%; touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; }
.cr-scene.is-dragging { cursor: grabbing; }
.cr-stack { position: absolute; left: 52%; top: 69%; transform-style: preserve-3d; transform: rotateX(-14deg) rotateY(-26deg); }
.cr-card { all: unset; position: absolute; left: calc(var(--s) / -2); top: calc(var(--s) * -1); width: var(--s); height: var(--s); transform-origin: 50% 100%; background: #fff; cursor: pointer; box-shadow: 0 0 0 1px rgba(23,22,21,.06); will-change: transform; }
.cr-card img { width: 100%; height: 100%; object-fit: cover; pointer-events: none; -webkit-user-drag: none; }
.cr-shade { position: absolute; inset: 0; background: #171615; opacity: 0; pointer-events: none; }
.cr-box { position: absolute; top: calc(var(--s) * -.44); height: calc(var(--s) * .44); background: var(--crate); pointer-events: none; }
.cr-back { left: calc(var(--s) * -.6); width: calc(var(--s) * 1.2); transform: translateZ(calc(var(--s) * -.46)); background: #121110; }
.cr-side { left: calc(var(--s) * -.38); width: calc(var(--s) * .76); background: #2b2a27; }
.cr-l { transform: translateX(calc(var(--s) * -.6)) translateZ(calc(var(--s) * -.08)) rotateY(90deg); }
.cr-r { transform: translateX(calc(var(--s) * .6)) translateZ(calc(var(--s) * -.08)) rotateY(90deg); background: #34332f; }
.cr-front { left: calc(var(--s) * -.6); width: calc(var(--s) * 1.2); transform: translateZ(calc(var(--s) * .3)); display: flex; align-items: center; justify-content: space-between; padding: 0 24px; color: #d9d6ce; font-size: 14px; pointer-events: none; }
.cr-front b { font-weight: 600; font-size: 18px; letter-spacing: .1em; }
.cr-front i { width: 22%; height: 14px; border-radius: 7px; background: #0e0e0d; }
.cr-floor { position: absolute; left: calc(var(--s) * -.7); top: calc(var(--s) * -.45); width: calc(var(--s) * 1.4); height: calc(var(--s) * .9); background: radial-gradient(closest-side, rgba(23,22,21,.22), rgba(23,22,21,0)); transform: translateZ(calc(var(--s) * -.08)) rotateX(90deg); pointer-events: none; }
.cr-info { position: relative; z-index: 2; display: flex; flex-direction: column; justify-content: center; gap: 16px; padding: 48px 56px 96px 24px; }
.cr-no { margin: 0; color: var(--fg2); font-size: 15px; font-variant-numeric: tabular-nums; }
.cr-info h1 { margin: 0; font-size: clamp(40px, 4.4vw, 68px); font-weight: 500; line-height: 1; letter-spacing: -.02em; }
.cr-q { margin: 0; color: var(--fg2); font-size: 18px; max-width: 34ch; min-height: 3em; }
.cr-row { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; margin-top: 8px; }
.cr-row button { all: unset; cursor: pointer; height: 46px; padding: 0 20px; border-radius: 8px; font-weight: 500; transition: background-color .15s, opacity .15s, transform .12s; }
.cr-row button:active { transform: scale(.98); }
.cr-row button:focus-visible, .cr-nav button:focus-visible { outline: 2px solid var(--fg); outline-offset: 3px; }
.cr-row .cr-buy { background: var(--fg); color: var(--bg); }
.cr-row .cr-buy:hover { opacity: .86; }
.cr-row .cr-see { border: 1px solid rgba(23,22,21,.3); }
.cr-row .cr-see:hover { background: rgba(23,22,21,.06); }
.cr-pr { font-variant-numeric: tabular-nums; color: var(--fg2); }
.cr-note { margin: 0; min-height: 1.5em; color: var(--fg2); font-size: 15px; }
.cr-nav { display: flex; align-items: center; gap: 8px; margin-top: 24px; color: var(--fg2); font-size: 14px; }
.cr-nav button { all: unset; cursor: pointer; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 22px; border: 1px solid var(--line); color: var(--fg); transition: background-color .15s; }
.cr-nav button:hover { background: rgba(23,22,21,.06); }
.cr-nav button:disabled { opacity: .3; cursor: default; }
.cr-nav svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.cr-nav span { margin-left: 8px; }
@media (max-width: 860px) {
  .opt-crate { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; }
  .cr-top { left: 20px; top: 18px; }
  .cr-scene { perspective: 1100px; }
  .cr-stack { top: 90%; }
  .cr-info { padding: 4px 20px 84px; gap: 8px; }
  .cr-info h1 { font-size: 30px; }
  .cr-q { font-size: 15px; min-height: 0; }
  .cr-row { margin-top: 2px; }
  .cr-row button { height: 42px; padding: 0 16px; }
  .cr-note, .cr-nav span { display: none; }
  .cr-nav { position: fixed; right: 12px; top: 10px; margin: 0; }
}
`;
    const ar = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    root.innerHTML = `<style>${css}</style>
<b class="cr-top">KAMI</b>
<div class="cr-scene" aria-hidden="true"><div class="cr-stack">
  <div class="cr-floor"></div>
  ${P.map((p, i) => `<button type="button" class="cr-card" data-i="${i}" tabindex="-1"><img src="${K.pic(p.slug)}" alt="" width="700" height="700" loading="${i < 12 ? "eager" : "lazy"}" decoding="async" draggable="false"><span class="cr-shade"></span></button>`).join("")}
  <div class="cr-box cr-back"></div><div class="cr-box cr-side cr-l"></div><div class="cr-box cr-side cr-r"></div>
  <div class="cr-box cr-front"><b>KAMI</b><i></i><span>Nos. 01 to ${String(N).padStart(2, "0")}</span></div>
</div></div>
<section class="cr-info" aria-live="polite">
  <p class="cr-no"></p><h1></h1><p class="cr-q"></p>
  <div class="cr-row"><button type="button" class="cr-buy">Add to basket</button><button type="button" class="cr-see">See it bigger</button><span class="cr-pr">${K.money(K.price)}, ${esc(K.size)}</span></div>
  <p class="cr-note" role="status"></p>
  <div class="cr-nav"><button type="button" data-step="-1" aria-label="Previous print">${ar("M15 6l-6 6 6 6")}</button><button type="button" data-step="1" aria-label="Next print">${ar("M9 6l6 6-6 6")}</button><span>${K.fine ? "Scroll, drag or use the arrow keys" : "Swipe to flip"}</span></div>
</section>`;

    const L = K.listen();
    const scene = root.querySelector(".cr-scene");
    const cards = [...root.querySelectorAll(".cr-card")];
    const shades = cards.map((c) => c.querySelector(".cr-shade"));
    const info = { no: root.querySelector(".cr-no"), t: root.querySelector(".cr-info h1"), q: root.querySelector(".cr-q"), note: root.querySelector(".cr-note") };
    const [prevB, nextB] = root.querySelectorAll("[data-step]");
    let S = 0, p = 0, target = 0, shownI = -1, snapT = 0;
    const was = new Set();

    const size = () => {
      const phone = innerWidth <= 860;
      S = Math.round(phone ? Math.min(innerWidth * 0.52, innerHeight * 0.27) : Math.min(innerHeight * 0.42, innerWidth * 0.26, 460));
      root.style.setProperty("--s", `${S}px`);
    };
    const smooth = (a, b, t) => { t = K.clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const place = () => {
      const G = Math.max(7, S * 0.03);
      const now = new Set();
      for (let i = Math.max(0, Math.floor(p) - 3); i <= Math.min(N - 1, Math.ceil(p) + 11); i++) {
        const d = i - p;
        // behind: lean back and step away. front: stand up and lift out. before: fall forward and fade
        let ang, z, lift = 0, op = 1, sh = 0;
        if (d >= 0) {
          ang = 4 + 12 * smooth(0, 1, d) + Math.min(d, 10) * 0.25;
          z = -d * G - smooth(0, 1, d) * S * 0.06;
          lift = S * 0.46 * (1 - smooth(0, 1, d));
          sh = Math.min(0.42, 0.08 + d * 0.035) * smooth(0, 0.6, d);
        } else {
          const f = -d;
          ang = 4 - 54 * smooth(0, 1, f);
          z = f * G * 0.6;
          lift = S * 0.46 * (1 - smooth(0, 0.7, f));
          op = 1 - smooth(0.25, 0.9, f);
          sh = 0.28 * smooth(0, 1, f);
        }
        if (d > 9) op = 1 - smooth(9, 11, d);
        const c = cards[i];
        c.style.transform = `translate3d(0, ${(-lift).toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${ang.toFixed(2)}deg)`;
        c.style.opacity = op.toFixed(3);
        c.style.visibility = op < 0.01 ? "hidden" : "visible";
        c.style.zIndex = String(100 - Math.round(d * 2));
        shades[i].style.opacity = sh.toFixed(3);
        now.add(i);
      }
      was.forEach((i) => { if (!now.has(i)) cards[i].style.visibility = "hidden"; });
      was.clear(); now.forEach((i) => was.add(i));
      const i = K.clamp(Math.round(p), 0, N - 1);
      if (i !== shownI) {
        shownI = i;
        const it = P[i];
        info.no.textContent = `No. ${it.no} of ${N}`;
        info.t.textContent = it.title;
        info.q.textContent = it.quote;
        info.note.textContent = "";
        root.querySelector(".cr-buy").textContent = "Add to basket";
        prevB.disabled = i === 0; nextB.disabled = i === N - 1;
      }
    };
    cards.forEach((c) => { c.style.visibility = "hidden"; });
    const loop = K.loop((dt) => {
      p = K.reduce ? target : K.damp(p, target, 0.13, dt);
      if (Math.abs(target - p) < 0.0005) p = target;
      place();
      return p !== target;
    });
    const go = (t, snap = true) => { target = K.clamp(snap ? Math.round(t) : t, 0, N - 1); loop.wake(); };

    // wheel: free while scrolling, then settles on the nearest print
    L.on(scene, "wheel", (e) => {
      e.preventDefault();
      const d = K.wheel(e);
      go(target + (Math.abs(d.y) > Math.abs(d.x) ? d.y : d.x) / 140, false);
      clearTimeout(snapT);
      snapT = setTimeout(() => go(target), 140);
    }, { passive: false });
    L.on(root, "wheel", (e) => { if (!scene.contains(e.target)) e.preventDefault(); }, { passive: false });
    // dragging down or left pulls the next print forward; a quick flick carries on a few prints
    const unDrag = K.drag(scene, {
      onMove: (dx, dy) => go(target + (dy - dx) / (S * 0.32), false),
      onEnd: (vx, vy) => go(target + (vy - vx) * 0.05),
    });
    L.on(window, "pointerup", () => { if (target !== Math.round(target)) go(target); });
    L.on(scene, "click", (e) => {
      const c = e.target.closest(".cr-card");
      if (!c) return;
      const i = +c.dataset.i;
      if (i === Math.round(p)) K.quick(P[i], root); else go(i);
    });
    L.on(root, "click", (e) => {
      const s = e.target.closest("[data-step]");
      if (s) go(Math.round(target) + +s.dataset.step);
      if (e.target.closest(".cr-see")) K.quick(P[shownI], root);
      const b = e.target.closest(".cr-buy");
      if (b) { const n = K.addToBasket(P[shownI].slug); b.textContent = "Added"; info.note.textContent = `In your basket: ${n} ${n === 1 ? "print" : "prints"}`; }
    });
    L.on(document, "keydown", (e) => {
      if (!K.$(".qv[hidden]")) return;
      if (e.target.closest && e.target.closest("button") && (e.key === "Enter" || e.key === " ")) return;
      if (["ArrowDown", "ArrowRight", "PageDown"].includes(e.key)) { e.preventDefault(); go(Math.round(target) + 1); }
      if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); go(Math.round(target) - 1); }
      if (e.key === "Home") { e.preventDefault(); go(0); }
      if (e.key === "End") { e.preventDefault(); go(N - 1); }
    });
    L.on(window, "resize", () => { size(); place(); });
    size();
    place();
    return () => { loop.stop(); L.off(); unDrag(); clearTimeout(snapT); };
  },
});
