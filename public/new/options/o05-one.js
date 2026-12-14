// 05 One at a time: a whole screen for each print. Scrolling snaps from one to the next, and a huge red number
// tells you where you are. Buy straight from the screen.
KIT.add({
  id: "one",
  n: 5,
  name: "One at a time",
  kind: "simple",
  line: "A whole screen for each print, with a huge red number. Scroll snaps to the next",
  fonts: "family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600",
  mount(root, K) {
    const P = K.posters, esc = K.esc;
    const css = `
html.one-snap { scroll-snap-type: y mandatory; }
.opt-one { --bg: #f1f0ec; --fg: #141413; --fg2: #66655f; --line: rgba(20,20,19,.14); --red: #d7261e;
  --qv-bg: #f1f0ec; --qv-fg: #141413; --qv-fg2: #66655f; --qv-font: "Bricolage Grotesque", system-ui, sans-serif; --qv-dsize: 52px; --qv-radius: 16px; --qv-btn-bg: #141413; --qv-btn-fg: #f1f0ec; --qv-btn-radius: 24px;
  background: var(--bg); color: var(--fg); font: 400 17px/1.5 "Bricolage Grotesque", system-ui, sans-serif; }
.one-top { position: fixed; z-index: 3; left: 32px; top: 24px; font-weight: 600; font-size: 20px; letter-spacing: .02em; }
.one-s { position: relative; height: 100vh; height: 100svh; scroll-snap-align: start; scroll-snap-stop: always; overflow: hidden; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 4vw; padding: 0 8vw 0 32px; }
.one-num { position: absolute; left: 20px; bottom: -0.16em; margin: 0; font-size: min(52vh, 34vw); font-weight: 500; line-height: 1; letter-spacing: -.06em; color: var(--red); font-variant-numeric: tabular-nums; font-variation-settings: "opsz" 96; pointer-events: none; }
.one-text { position: relative; z-index: 1; align-self: start; margin-top: 18vh; max-width: 440px; }
.one-text h2 { margin: 0 0 16px; font-size: clamp(40px, 4.6vw, 72px); font-weight: 500; line-height: 1; letter-spacing: -.03em; font-variation-settings: "opsz" 96; }
.one-text p { margin: 0 0 28px; color: var(--fg2); font-size: 19px; max-width: 34ch; }
.one-buy { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.one-buy button { all: unset; cursor: pointer; height: 48px; padding: 0 22px; border-radius: 24px; background: var(--fg); color: var(--bg); font-weight: 500; transition: opacity .15s, transform .12s; }
.one-buy button:hover { opacity: .86; }
.one-buy button:active { transform: scale(.98); }
.one-buy button:focus-visible, .one-pic:focus-visible, .one-nav button:focus-visible { outline: 2px solid var(--fg); outline-offset: 4px; }
.one-buy span { font-variant-numeric: tabular-nums; }
.one-buy small { flex-basis: 100%; min-height: 1.5em; color: var(--fg2); font-size: 15px; }
.one-pic { all: unset; cursor: zoom-in; display: block; width: min(76svh, 46vw); aspect-ratio: 1; background: #fff; box-shadow: 0 30px 60px -36px rgba(20,20,19,.5); }
.one-pic img { width: 100%; height: 100%; object-fit: cover; }
.one-nav { position: fixed; z-index: 3; right: 24px; top: 50%; transform: translateY(-50%); display: grid; justify-items: center; gap: 8px; font-size: 14px; font-variant-numeric: tabular-nums; color: var(--fg2); }
.one-nav button { all: unset; cursor: pointer; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 22px; border: 1px solid var(--line); color: var(--fg); transition: background-color .15s; }
.one-nav button:hover { background: rgba(20,20,19,.06); }
.one-nav button:disabled { opacity: .3; cursor: default; }
.one-nav svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
/* the one moment: when a print arrives, its number rises into place */
.one-s .one-num, .one-s .one-text { transition: transform .8s cubic-bezier(.22,1,.36,1), opacity .5s; }
.one-s:not(.on) .one-num { transform: translateY(18%); opacity: 0; }
.one-s:not(.on) .one-text { transform: translateY(16px); opacity: 0; }
@media (max-width: 720px) {
  .one-top { left: 20px; top: 18px; }
  .one-s { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto auto; align-content: start; gap: 16px; padding: 64px 20px 0; }
  .one-num { position: static; grid-row: 1; font-size: 24vw; line-height: .8; margin: 0 0 -4px -4px; }
  .one-pic { width: 100%; max-width: 40svh; grid-row: 2; }
  .one-text { margin-top: 0; grid-row: 3; }
  .one-text h2 { font-size: 32px; margin-bottom: 8px; }
  .one-text p { font-size: 16px; margin-bottom: 14px; }
  .one-buy small { display: none; }
  .one-nav { right: 12px; top: 14px; transform: none; grid-auto-flow: column; }
  .one-nav button { width: 40px; height: 40px; }
}
@media (prefers-reduced-motion: reduce) { .one-s .one-num, .one-s .one-text { transition: none; transform: none; opacity: 1; } }
`;
    const up = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>`, down = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
    root.innerHTML = `<style>${css}</style>
<b class="one-top">KAMI</b>
<h1 class="sr">All ${P.length} prints, one at a time</h1>
${P.map((p, i) => `<section class="one-s${i === 0 ? " on" : ""}" data-i="${i}" aria-label="No. ${p.no}, ${esc(p.title)}">
  <p class="one-num" aria-hidden="true">${p.no}</p>
  <div class="one-text"><h2>${esc(p.title)}</h2><p>${esc(p.quote)}</p>
    <div class="one-buy"><button type="button" data-add="${i}">Add to basket</button><span>${K.money(K.price)}, ${esc(K.size)}</span><small role="status"></small></div></div>
  <button type="button" class="one-pic" data-i="${i}" aria-label="See ${esc(p.title)} bigger"><img src="${K.pic(p.slug, true)}" alt="${esc(p.title)}: ${esc(p.quote)}" width="1400" height="1400" loading="${i < 2 ? "eager" : "lazy"}" decoding="async"></button>
</section>`).join("")}
<nav class="one-nav" aria-label="Prints"><button type="button" data-step="-1" aria-label="Previous print">${up}</button><span class="one-at">01 / ${P.length}</span><button type="button" data-step="1" aria-label="Next print">${down}</button></nav>`;

    const L = K.listen();
    document.documentElement.classList.add("one-snap");
    const secs = [...root.querySelectorAll(".one-s")], at = root.querySelector(".one-at");
    const [prev, next] = root.querySelectorAll("[data-step]");
    let cur = 0;
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        e.target.classList.toggle("on", e.isIntersecting);
        if (e.isIntersecting) {
          cur = +e.target.dataset.i;
          at.textContent = `${P[cur].no} / ${P.length}`;
          prev.disabled = cur === 0;
          next.disabled = cur === P.length - 1;
        }
      });
    }, { threshold: 0.55 });
    secs.forEach((s) => io.observe(s));
    prev.disabled = true;
    const go = (i) => secs[K.clamp(i, 0, P.length - 1)].scrollIntoView({ behavior: K.reduce ? "auto" : "smooth" });
    L.on(root, "click", (e) => {
      const s = e.target.closest("[data-step]");
      if (s) return go(cur + +s.dataset.step);
      const pic = e.target.closest(".one-pic");
      if (pic) return K.quick(P[+pic.dataset.i], root);
      const add = e.target.closest("[data-add]");
      if (add) {
        const n = K.addToBasket(P[+add.dataset.add].slug);
        add.textContent = "Added";
        add.parentElement.querySelector("small").textContent = `In your basket: ${n} ${n === 1 ? "print" : "prints"}`;
      }
    });
    return () => { io.disconnect(); L.off(); document.documentElement.classList.remove("one-snap"); };
  },
});
