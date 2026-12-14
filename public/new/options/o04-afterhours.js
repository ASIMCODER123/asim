// 04 After hours: the gallery with the lights off. The pointer is a torch; on phones the light sits in the middle
// of the screen and the prints pass through it as you scroll. A switch turns the room lights on.
KIT.add({
  id: "afterhours",
  n: 4,
  name: "After hours",
  kind: "simple",
  line: "The gallery with the lights off. Your pointer is the torch",
  fonts: "family=Newsreader:opsz,wght@6..72,400;6..72,500&family=Instrument+Sans:wght@400;500",
  mount(root, K) {
    const P = K.posters, esc = K.esc;
    const css = `
.opt-afterhours { --bg: #0f0f0e; --fg: #ebe8e1; --fg2: #9c9990; --line: rgba(235,232,225,.14);
  --qv-bg: #181817; --qv-fg: #ebe8e1; --qv-fg2: #a3a097; --qv-line: rgba(235,232,225,.14); --qv-font: "Instrument Sans", system-ui, sans-serif;
  --qv-display: "Newsreader", serif; --qv-dsize: 48px; --qv-radius: 6px; --qv-btn-bg: #ebe8e1; --qv-btn-fg: #0f0f0e; --qv-btn-radius: 6px; --qv-shadow: 0 0 0 1px rgba(235,232,225,.1);
  min-height: 100vh; background: var(--bg); color: var(--fg); font: 400 16px/1.5 "Instrument Sans", system-ui, sans-serif; padding: 0 40px 140px; }
.ah-top { position: sticky; top: 0; z-index: 3; display: flex; justify-content: space-between; align-items: center; padding: 20px 0; }
.ah-top b { font: 500 22px/1 "Newsreader", serif; letter-spacing: .04em; }
.ah-switch { all: unset; cursor: pointer; display: flex; align-items: center; gap: 10px; height: 40px; padding: 0 14px 0 10px; border: 1px solid var(--line); border-radius: 20px; font-size: 14px; background: rgba(15,15,14,.7); transition: background-color .2s, border-color .2s; }
.ah-switch:hover { border-color: rgba(235,232,225,.32); }
.ah-switch:focus-visible { outline: 2px solid var(--fg); outline-offset: 3px; }
.ah-switch i { position: relative; width: 30px; height: 18px; border-radius: 9px; background: rgba(235,232,225,.18); transition: background-color .2s; }
.ah-switch i::after { content: ""; position: absolute; left: 3px; top: 3px; width: 12px; height: 12px; border-radius: 6px; background: var(--fg); transition: transform .22s cubic-bezier(.22,1,.36,1); }
.ah-switch[aria-pressed="true"] i { background: #c9a96a; }
.ah-switch[aria-pressed="true"] i::after { transform: translateX(12px); background: #0f0f0e; }
.ah-intro { position: relative; z-index: 3; max-width: 760px; margin: 96px 0 120px; }
.ah-intro h1 { margin: 0 0 20px; font: 400 clamp(48px, 7vw, 112px)/.98 "Newsreader", serif; letter-spacing: -.02em; }
.ah-intro p { margin: 0; color: var(--fg2); font-size: 18px; max-width: 40ch; }
.ah-wall { list-style: none; margin: 0 auto; padding: 0; max-width: 1360px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 96px 8%; }
.ah-wall li:nth-child(3n+2) { transform: translateY(160px); }
.ah-item { all: unset; display: block; cursor: pointer; }
.ah-item img { width: 100%; aspect-ratio: 1; object-fit: cover; background: #1a1a19; }
.ah-item:focus-visible { outline: 2px solid var(--fg); outline-offset: 8px; }
.ah-cap { display: grid; grid-template-columns: 1fr auto; gap: 2px 16px; margin-top: 16px; }
.ah-cap b { font: 400 26px/1.15 "Newsreader", serif; }
.ah-cap span { color: var(--fg2); font-size: 14px; font-variant-numeric: tabular-nums; }
.ah-cap .ah-pr { grid-row: 1; grid-column: 2; align-self: end; color: var(--fg); font-size: 15px; }
.ah-dark { position: fixed; inset: 0; z-index: 2; pointer-events: none; transition: opacity .6s;
  background: radial-gradient(circle var(--r, 340px) at var(--x, 50%) var(--y, 45%), rgba(15,15,14,0) 0%, rgba(15,15,14,.08) 35%, rgba(15,15,14,.7) 70%, rgba(15,15,14,.95) 100%); }
.lights .ah-dark { opacity: 0; }
.ah-foot { position: relative; z-index: 3; margin-top: 280px; color: var(--fg2); }
@media (max-width: 1000px) { .ah-wall { grid-template-columns: repeat(2, minmax(0, 1fr)); } .ah-wall li:nth-child(3n+2) { transform: none; } .ah-wall li:nth-child(even) { transform: translateY(120px); } }
@media (max-width: 720px) {
  .opt-afterhours { padding: 0 20px 120px; }
  .ah-intro { margin: 48px 0 72px; }
  .ah-wall { gap: 56px 20px; }
  .ah-wall li:nth-child(even) { transform: translateY(72px); }
  .ah-cap { grid-template-columns: 1fr; }
  .ah-cap b { font-size: 19px; }
  .ah-cap .ah-pr { grid-row: auto; grid-column: auto; }
  .ah-switch span { display: none; }
  .ah-switch { padding: 0 10px; }
}
@media (prefers-reduced-motion: reduce) { .ah-dark, .ah-switch i, .ah-switch i::after { transition: none; } }
`;
    root.innerHTML = `<style>${css}</style>
<header class="ah-top"><b>KAMI</b><button type="button" class="ah-switch" aria-pressed="false" aria-label="Room lights"><i aria-hidden="true"></i><span aria-hidden="true">Room lights</span></button></header>
<div class="ah-intro"><h1>${P.length} prints, after hours</h1><p>${K.fine ? "The lights are off. Move your pointer to look around, or turn the room lights on." : "The lights are off. Scroll and each print passes under the light, or turn the room lights on."}</p></div>
<ul class="ah-wall">${P.map((p, i) => `<li><button type="button" class="ah-item" data-i="${i}" aria-label="No. ${p.no}, ${esc(p.title)}, ${K.money(K.price)}"><img src="${K.pic(p.slug)}" alt="" width="700" height="700" loading="${i < 6 ? "eager" : "lazy"}" decoding="async"><span class="ah-cap" aria-hidden="true"><b>${esc(p.title)}</b><span class="ah-pr">${K.money(K.price)}</span><span>No. ${p.no}, ${esc(K.size)}</span></span></button></li>`).join("")}</ul>
<p class="ah-foot">Printed when you order, on matte paper.</p>
<div class="ah-dark" aria-hidden="true"></div>`;

    const L = K.listen();
    const dark = root.querySelector(".ah-dark"), sw = root.querySelector(".ah-switch");
    let tx = innerWidth / 2, ty = innerHeight * 0.86, x = tx, y = ty, r = 0, tr = 0;
    const radius = () => Math.round(Math.max(260, Math.min(innerWidth, innerHeight) * (K.fine ? 0.42 : 0.62)));
    tr = r = radius();
    const loop = K.loop((dt) => {
      // only the light's centre moves: one gradient on one fixed layer
      x = K.reduce ? tx : K.damp(x, tx, 0.2, dt);
      y = K.reduce ? ty : K.damp(y, ty, 0.2, dt);
      r = K.reduce ? tr : K.damp(r, tr, 0.12, dt);
      dark.style.setProperty("--x", `${x.toFixed(1)}px`);
      dark.style.setProperty("--y", `${y.toFixed(1)}px`);
      dark.style.setProperty("--r", `${r.toFixed(1)}px`);
      return Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(tr - r) > 0.3;
    });
    if (K.fine) {
      L.on(window, "pointermove", (e) => { tx = e.clientX; ty = e.clientY; loop.wake(); }, { passive: true });
    }
    // keyboard: the light goes to the print that has focus
    L.on(root, "focusin", (e) => {
      const it = e.target.closest(".ah-item");
      if (!it) return;
      const b = it.querySelector("img").getBoundingClientRect();
      tx = b.left + b.width / 2; ty = b.top + b.height / 2; loop.wake();
      setTimeout(() => { const b2 = it.querySelector("img").getBoundingClientRect(); tx = b2.left + b2.width / 2; ty = b2.top + b2.height / 2; loop.wake(); }, 350);
    });
    L.on(window, "resize", () => { tr = radius(); if (!K.fine) { tx = innerWidth / 2; ty = innerHeight * 0.5; } loop.wake(); });
    if (!K.fine) { tx = x = innerWidth / 2; ty = y = innerHeight * 0.5; }
    L.on(root, "click", (e) => {
      const it = e.target.closest(".ah-item");
      if (it) return K.quick(P[+it.dataset.i], root);
      if (e.target.closest(".ah-switch")) {
        const on = sw.getAttribute("aria-pressed") !== "true";
        sw.setAttribute("aria-pressed", String(on));
        root.classList.toggle("lights", on);
      }
    });
    loop.wake();
    return () => { loop.stop(); L.off(); };
  },
});
