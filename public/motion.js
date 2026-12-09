// KAMI motion, look "Indigo". No libraries, and all of it is optional: the store works without it.
// What moves: a print in the shop leans toward the pointer, the way you'd tilt a sheet to catch the light;
// the print on a poster page turns to face you and zooms in under the pointer; and an opened print glides
// from the shop into place. The turning sheet at the top of the home page lives in sheet.js.
(() => {
  window.__kamiMotion = true;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // Prints in the shop lean toward the pointer, at most 7 degrees each way.
  if (fine && !still) {
    const MAX = 7;
    let card = null;
    let at = null;
    let raf = 0;
    const lean = () => {
      raf = 0;
      if (!card || !at) return;
      const pic = card.querySelector(".pic");
      const r = pic.getBoundingClientRect();
      const x = clamp((at.x - r.left) / r.width, 0, 1) - 0.5;
      const y = clamp((at.y - r.top) / r.height, 0, 1) - 0.5;
      pic.style.setProperty("--ry", `${(x * 2 * MAX).toFixed(2)}deg`);
      pic.style.setProperty("--rx", `${(-y * 2 * MAX).toFixed(2)}deg`);
    };
    const rest = (c) => {
      c.classList.remove("tilt");
      const pic = c.querySelector(".pic");
      if (!pic) return;
      pic.style.removeProperty("--rx");
      pic.style.removeProperty("--ry");
    };
    document.addEventListener(
      "pointermove",
      (e) => {
        const c = e.target instanceof Element ? e.target.closest(".card") : null;
        if (c !== card) {
          if (card) rest(card);
          card = c;
          if (card) card.classList.add("tilt");
        }
        at = { x: e.clientX, y: e.clientY };
        if (card && !raf) raf = requestAnimationFrame(lean);
      },
      { passive: true }
    );
    document.documentElement.addEventListener("pointerleave", () => {
      if (card) rest(card);
      card = null;
    });
  }

  // Poster page: the print turns to face you and zooms in under the pointer, so you can see the ink.
  const stage = document.getElementById("stage");
  if (stage && fine && !still) {
    const img = stage.querySelector("img");
    const aim = (e) => {
      const r = stage.getBoundingClientRect();
      img.style.transformOrigin = `${clamp(((e.clientX - r.left) / r.width) * 100, 0, 100)}% ${clamp(((e.clientY - r.top) / r.height) * 100, 0, 100)}%`;
    };
    stage.addEventListener("pointerenter", (e) => {
      aim(e);
      stage.classList.add("zoom");
    });
    stage.addEventListener("pointermove", aim);
    stage.addEventListener("pointerleave", () => stage.classList.remove("zoom"));
  }

  // Opening a print from the home page: the tapped picture glides into place on the poster page.
  let named = null;
  const clear = () => {
    if (named) named.style.viewTransitionName = "";
    named = null;
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="poster.html#"]');
    if (!a || document.getElementById("product") || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const pic = a.querySelector("img");
    if (!pic || pic.offsetParent === null) return;
    clear();
    pic.style.viewTransitionName = "poster";
    named = pic;
  });
  addEventListener("pageshow", clear);
})();
