// 09 Corridor: a long, dark green gallery corridor with the prints on both sides. Scrolling walks you down it,
// so the prints come out of the dark, pass you and go by. Plain CSS 3D driven by the page's own scroll,
// so it scrolls natively on phones; only transforms and opacity change.
KIT.add({
  id: "corridor",
  n: 9,
  name: "Corridor",
  kind: "3d",
  line: "A dark green gallery corridor. Scroll to walk past the prints",
  fonts: "family=Fraunces:opsz,wght@9..144,400;9..144,500&family=Commissioner:wght@400;500",
  mount(root, K) {
    const P = K.posters, esc = K.esc, N = P.length;
    const css = `
.opt-corridor { --bg: #1c2520; --fg: #ece8df; --fg2: #a3a99d; --line: rgba(236,232,223,.16);
  --qv-bg: #222c26; --qv-fg: #ece8df; --qv-fg2: #aab0a4; --qv-line: rgba(236,232,223,.14); --qv-font: "Commissioner", system-ui, sans-serif; --qv-display: "Fraunces", serif; --qv-dsize: 48px; --qv-radius: 4px; --qv-btn-bg: #ece8df; --qv-btn-fg: #1c2520; --qv-btn-radius: 4px; --qv-shadow: 0 30px 60px rgba(0,0,0,.4);
  position: relative; background: var(--bg); color: var(--fg); font: 400 16px/1.5 "Commissioner", system-ui, sans-serif; }
.co-scene { position: fixed; inset: 0; overflow: hidden; perspective: var(--p); perspective-origin: 50% 46%; background: var(--bg); }
.co-world { position: absolute; left: 50%; top: 46%; transform-style: preserve-3d; will-change: transform; }
.co-item { all: unset; position: absolute; left: calc(var(--s) / -2); top: calc(var(--s) / -2); width: var(--s); cursor: pointer; will-change: transform, opacity; }
.co-item img { display: block; width: 100%; height: var(--s); object-fit: cover; background: #f6f4ee; box-shadow: 0 30px 60px -20px rgba(0,0,0,.55); }
.co-item:focus-visible { outline: 2px solid var(--fg); outline-offset: 10px; }
.co-cap { display: flex; justify-content: space-between; gap: 16px; margin-top: 18px; font-size: calc(var(--s) * .04); color: var(--fg2); font-variant-numeric: tabular-nums; }
.co-cap b { font: 400 calc(var(--s) * .072)/1.1 "Fraunces", serif; color: var(--fg); }
.co-ln { position: absolute; left: calc(var(--s) * -3); top: calc(var(--s) * .9); width: calc(var(--s) * 6); height: 1px; background: rgba(236,232,223,.16); pointer-events: none; }
.co-top { position: fixed; z-index: 2; left: 32px; right: 32px; top: 22px; display: flex; justify-content: space-between; align-items: baseline; pointer-events: none; }
.co-top b { font: 500 22px/1 "Fraunces", serif; letter-spacing: .03em; }
.co-top span { color: var(--fg2); font-size: 15px; }
.co-intro { position: fixed; z-index: 2; left: 32px; bottom: 96px; max-width: 520px; pointer-events: none; transition: opacity .4s, transform .4s; }
.co-intro h1 { margin: 0 0 10px; font: 400 clamp(44px, 5.6vw, 88px)/1 "Fraunces", serif; letter-spacing: -.01em; }
.co-intro p { margin: 0; color: var(--fg2); font-size: 18px; }
.co-gone .co-intro { opacity: 0; transform: translateY(8px); }
.co-at { position: fixed; z-index: 2; left: 32px; bottom: 32px; display: flex; gap: 16px; align-items: baseline; color: var(--fg2); font-size: 15px; font-variant-numeric: tabular-nums; pointer-events: none; }
.co-at b { color: var(--fg); font-weight: 500; }
.co-rail { position: fixed; z-index: 2; right: 32px; top: 50%; width: 2px; height: 160px; margin-top: -80px; background: var(--line); }
.co-rail i { display: block; width: 100%; height: 100%; background: var(--fg); transform-origin: 0 0; transform: scaleY(0); }
@media (max-width: 720px) {
  .co-top { left: 20px; right: 20px; top: 16px; }
  .co-top span { display: none; }
  .co-intro { left: 20px; right: 20px; bottom: 120px; }
  .co-at { left: 20px; bottom: auto; top: 50px; }
  .co-rail { right: 14px; height: 120px; margin-top: -60px; }
}
@media (prefers-reduced-motion: reduce) { .co-intro { transition: none; } }
`;
    root.innerHTML = `<style>${css}</style>
<div class="co-scene"><div class="co-world">
  ${P.map((_, i) => `<i class="co-ln" aria-hidden="true"></i>`).join("")}
  ${P.map((p, i) => `<button type="button" class="co-item" data-i="${i}" aria-label="No. ${p.no}, ${esc(p.title)}, ${K.money(K.price)}"><img src="${K.pic(p.slug)}" alt="" width="700" height="700" loading="${i < 8 ? "eager" : "lazy"}" decoding="async"><span class="co-cap" aria-hidden="true"><b>${esc(p.title)}</b><span>No. ${p.no}<br>${K.money(K.price)}</span></span></button>`).join("")}
</div></div>
<header class="co-top"><b>KAMI</b><span>${esc(K.size)}, ${K.money(K.price)} each</span></header>
<div class="co-intro"><h1>All ${N} prints</h1><p>Scroll to walk down the corridor. Click a print to see it up close.</p></div>
<p class="co-at" aria-hidden="true"><b>No. 01</b><span></span></p>
<div class="co-rail" aria-hidden="true"><i></i></div>`;
    if (!K.fine) root.querySelector(".co-intro p").textContent = "Scroll to walk down the corridor. Tap a print to see it up close.";

    const L = K.listen();
    const world = root.querySelector(".co-world"), items = [...root.querySelectorAll(".co-item")], lines = [...root.querySelectorAll(".co-ln")];
    const at = root.querySelector(".co-at b"), atP = root.querySelector(".co-at span"), rail = root.querySelector(".co-rail i");
    let S = 300, Z = 450, Pp = 900, D = 600, X = 300, ROT = 30, Z0 = 0, c = 0, target = 0, shown = -1;
    const layout = () => {
      const phone = innerWidth <= 720;
      S = Math.round(phone ? innerWidth * 0.6 : Math.min(innerHeight * 0.42, innerWidth * 0.28));
      Pp = phone ? 620 : 900;
      Z = S * (phone ? 2.1 : 1.7);
      X = phone ? S * 0.36 : S * 0.95;
      ROT = phone ? 14 : 28;
      Z0 = S * 0.6;
      D = Math.round(innerHeight * (phone ? 0.55 : 0.6));
      root.style.setProperty("--s", `${S}px`);
      root.style.setProperty("--p", `${Pp}px`);
      root.style.setProperty("--z", `${Z}px`);
      root.style.setProperty("--n", N);
      root.style.height = `${(N - 1) * D + innerHeight}px`;
      items.forEach((el, i) => {
        const side = i % 2 ? 1 : -1;
        el.style.transform = `translate3d(${side * X}px, 0, ${-(i * Z + Z0)}px) rotateY(${-side * ROT}deg)`;
      });
      // one line across the floor between each pair of prints, so the corridor reads as it moves
      lines.forEach((el, i) => { el.style.transform = `translate3d(0, 0, ${-(i * Z + Z0 + Z / 2)}px)`; });
      target = (scrollY / D) * Z;
    };
    const paint = () => {
      world.style.transform = `translate3d(0, 0, ${c.toFixed(1)}px)`;
      // fog: prints come out of the dark far away and fade as they pass you
      const fog = (d) => {
        let op = 1;
        if (d > Z * 3) op = 1 - K.clamp((d - Z * 3) / (Z * 4), 0, 1);
        if (d < -Pp * 0.62) op = K.clamp((d + Pp * 0.8) / (Pp * 0.18), 0, 1);
        return op;
      };
      for (let i = 0; i < items.length; i++) {
        const op = fog(i * Z + Z0 - c), el = items[i]; // distance in front of the eye's plane
        el.style.opacity = op.toFixed(3);
        el.style.visibility = op <= 0.001 ? "hidden" : "visible";
        const ol = fog(i * Z + Z0 + Z / 2 - c), ln = lines[i];
        ln.style.opacity = ol.toFixed(3);
        ln.style.visibility = ol <= 0.001 ? "hidden" : "visible";
      }
      const prog = (N - 1) * Z ? c / ((N - 1) * Z) : 0;
      rail.style.transform = `scaleY(${K.clamp(prog, 0, 1).toFixed(4)})`;
      const i = K.clamp(Math.round(c / Z), 0, N - 1);
      if (i !== shown) { shown = i; at.textContent = `No. ${P[i].no}`; atP.textContent = P[i].title; }
      root.classList.toggle("co-gone", c > Z * 0.25);
    };
    const loop = K.loop((dt) => {
      c = K.reduce || !K.fine ? target : K.damp(c, target, 0.12, dt);
      if (Math.abs(target - c) < 0.2) c = target;
      paint();
      return c !== target;
    });
    L.on(window, "scroll", () => { target = (scrollY / D) * Z; loop.wake(); }, { passive: true });
    L.on(window, "resize", () => { layout(); c = target; paint(); });
    L.on(root, "click", (e) => { const it = e.target.closest(".co-item"); if (it) K.quick(P[+it.dataset.i], root); });
    // Tab walks you to the print that has focus
    L.on(root, "focusin", (e) => {
      const it = e.target.closest(".co-item");
      if (it) window.scrollTo({ top: +it.dataset.i * D, behavior: K.reduce ? "auto" : "smooth" });
    });
    layout();
    c = target;
    paint();
    return () => { loop.stop(); L.off(); };
  },
});
