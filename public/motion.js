// KAMI motion, look "Manga". No libraries, and all of it is optional: the store works without it.
// What moves: panels ink in, in reading order, the first time they come into view; the print on a
// poster page zooms under the pointer; and an opened print glides from its panel into place.
// The opening of the home page (panels, narration box, price burst, ドン) is plain CSS, once per visit.
(() => {
  window.__kamiMotion = true;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // Panels ink in when their page (a grid, the how-it-works strip, the about panels) comes into view.
  const pages = [...document.querySelectorAll(".grid, .ink")];
  if (still || !("IntersectionObserver" in window)) pages.forEach((el) => el.classList.add("in"));
  else {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        io.unobserve(e.target);
      }),
      { rootMargin: "0px 0px -8% 0px" }
    );
    pages.forEach((el) => io.observe(el));
  }

  // Poster page: the print zooms in under the pointer so you can see the ink.
  const stage = document.getElementById("stage");
  if (stage && fine && !still) {
    const img = stage.querySelector("img");
    const aim = (e) => {
      const r = stage.getBoundingClientRect();
      img.style.transformOrigin = `${clamp(((e.clientX - r.left) / r.width) * 100, 0, 100)}% ${clamp(((e.clientY - r.top) / r.height) * 100, 0, 100)}%`;
    };
    stage.addEventListener("pointerenter", (e) => { aim(e); stage.classList.add("zoom"); });
    stage.addEventListener("pointermove", aim);
    stage.addEventListener("pointerleave", () => stage.classList.remove("zoom"));
  }

  // Opening a print from the home page: the tapped picture glides into place on the poster page.
  let named = null;
  const clear = () => { if (named) named.style.viewTransitionName = ""; named = null; };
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
