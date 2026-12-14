// Ten shop designs to choose from (December 2026). This file is the shared kit: the catalog, a quick view
// each design themes with CSS variables, a frame loop that sleeps when nothing moves, small WebGL helpers,
// and the switcher that flips between the designs. Each design lives in its own oNN-*.js file and only
// touches the element it is mounted in, so one can later move into the real shop on its own.
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const base = document.querySelector('meta[name="kami-base"]')?.content ?? "../../";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  // frame-rate independent easing toward a target: k is the share covered in 1/60 s
  const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.pow(1 - k, dt * 60));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const KIT = { $, base, reduce, fine, clamp, lerp, damp, esc, options: [], posters: [], price: 35, size: "30 × 30 cm" };
  KIT.pic = (slug, big) => `${base}img/${slug}${big ? "" : "-sm"}.webp`;
  KIT.money = (n) => `A$${n}`;
  KIT.add = (o) => { KIT.options.push(o); KIT.options.sort((a, b) => a.n - b.n); };

  // Google Fonts, loaded once, when a design first needs them
  const fontsLoaded = new Set();
  KIT.fonts = (families) => {
    if (!families || fontsLoaded.has(families)) return;
    fontsLoaded.add(families);
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
    document.head.append(l);
  };

  // ---------- Frame loop ----------
  // fn(dt, t) runs every frame while it returns true; it sleeps when it returns false until wake() is called.
  // Paused while the tab is hidden. Each design gets one; the switcher stops it on unmount.
  KIT.loop = (fn) => {
    let raf = 0, last = 0, on = true;
    const tick = (t) => {
      raf = 0;
      if (!on) return;
      const dt = last ? Math.min((t - last) / 1000, 1 / 20) : 1 / 60;
      last = t;
      if (fn(dt, t / 1000) !== false) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => { if (on && !raf && !document.hidden) raf = requestAnimationFrame(tick); };
    const vis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; last = 0; } else wake(); };
    document.addEventListener("visibilitychange", vis);
    wake();
    return { wake, stop() { on = false; cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", vis); } };
  };

  // Listeners that all come off together
  KIT.listen = () => {
    const offs = [];
    return {
      on(t, ev, fn, o) { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); },
      off() { offs.splice(0).forEach((f) => f()); },
    };
  };

  // Drag with inertia, by mouse, pen or finger. onMove(dx, dy) while dragging; velocity is kept for a fling.
  // A press that hardly moves counts as a click, so links inside still open.
  KIT.drag = (el, { onMove, onEnd, axis = "both" } = {}) => {
    let id = null, x = 0, y = 0, moved = 0, vx = 0, vy = 0, lt = 0;
    const down = (e) => {
      if (e.button > 0) return;
      id = e.pointerId; x = e.clientX; y = e.clientY; moved = 0; vx = vy = 0; lt = performance.now();
    };
    const move = (e) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x, dy = e.clientY - y, now = performance.now(), dt = Math.max(1, now - lt);
      if (!moved && axis === "x" && Math.abs(dy) > Math.abs(dx) && e.pointerType === "touch") { id = null; return; }
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 6 && !el.hasPointerCapture(id)) { try { el.setPointerCapture(id); } catch {} el.classList.add("is-dragging"); }
      vx = lerp(vx, dx / dt, 0.4); vy = lerp(vy, dy / dt, 0.4);
      x = e.clientX; y = e.clientY; lt = now;
      if (moved > 6) onMove?.(dx, dy, e);
    };
    const up = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      el.classList.remove("is-dragging");
      if (moved > 6) {
        // swallow the click that follows a drag
        const stop = (c) => { c.stopPropagation(); c.preventDefault(); };
        el.addEventListener("click", stop, { capture: true, once: true });
        setTimeout(() => el.removeEventListener("click", stop, { capture: true }), 0);
        onEnd?.(vx * 16, vy * 16);
      }
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  };

  // Wheel and trackpad, as one number per event in pixels
  KIT.wheel = (e) => {
    const k = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1;
    return { x: e.deltaX * k, y: e.deltaY * k };
  };

  // ---------- Basket (the real site's, so a print added here is in the basket there too) ----------
  KIT.addToBasket = (slug) => {
    let v = [];
    try { v = JSON.parse(localStorage.getItem("kami-bag") || "[]"); } catch {}
    if (!Array.isArray(v)) v = [];
    const it = v.find((x) => x && x.slug === slug);
    if (it) it.qty = Math.min(10, (Number(it.qty) || 1) + 1); else v.push({ slug, qty: 1 });
    try { localStorage.setItem("kami-bag", JSON.stringify(v)); } catch {}
    return v.reduce((n, x) => n + (Number(x.qty) || 0), 0);
  };

  // ---------- Quick view ----------
  // One dialog for every design. A design themes it by setting --qv-* on its root element.
  const qv = document.createElement("div");
  qv.className = "qv";
  qv.hidden = true;
  qv.innerHTML = `<div class="qv-back" data-close></div>
<div class="qv-box" role="dialog" aria-modal="true" aria-labelledby="qv-t">
  <button class="qv-x" type="button" data-close aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
  <div class="qv-img"><img alt="" width="1400" height="1400"></div>
  <div class="qv-text">
    <p class="qv-no"></p>
    <h2 class="qv-t" id="qv-t"></h2>
    <p class="qv-q"></p>
    <p class="qv-meta"><span class="qv-size"></span><span class="qv-price"></span></p>
    <button class="qv-buy" type="button">Add to basket</button>
    <p class="qv-note" role="status"></p>
  </div>
</div>`;
  let qvFrom = null, qvItem = null, qvTheme = null;
  KIT.quick = (p, themeEl) => {
    qvItem = p;
    qvFrom = document.activeElement;
    qvTheme = themeEl;
    // the design's look carries over: copy its --qv-* variables
    qv.removeAttribute("style");
    if (themeEl) {
      const cs = getComputedStyle(themeEl);
      for (const k of ["bg", "fg", "fg2", "line", "font", "display", "dsize", "dcase", "radius", "btn-bg", "btn-fg", "btn-radius", "shadow"]) {
        const v = cs.getPropertyValue(`--qv-${k}`).trim();
        if (v) qv.style.setProperty(`--qv-${k}`, v);
      }
    }
    const img = $(".qv-img img", qv);
    img.src = KIT.pic(p.slug, false);
    img.alt = `${p.title}: ${p.quote}`;
    const big = new Image();
    big.src = KIT.pic(p.slug, true);
    big.decode().then(() => { if (qvItem === p) img.src = big.src; }).catch(() => {});
    $(".qv-no", qv).textContent = `No. ${p.no} of ${KIT.posters.length}`;
    $(".qv-t", qv).textContent = p.title;
    $(".qv-q", qv).textContent = p.quote;
    $(".qv-size", qv).textContent = KIT.size;
    $(".qv-price", qv).textContent = KIT.money(KIT.price);
    $(".qv-note", qv).textContent = "";
    $(".qv-buy", qv).textContent = "Add to basket";
    qv.hidden = false;
    document.documentElement.classList.add("qv-open");
    requestAnimationFrame(() => qv.classList.add("in"));
    $(".qv-x", qv).focus({ preventScroll: true });
  };
  const qvClose = () => {
    if (qv.hidden) return;
    qv.classList.remove("in");
    document.documentElement.classList.remove("qv-open");
    setTimeout(() => { qv.hidden = true; }, reduce ? 0 : 200);
    if (qvFrom && qvFrom.focus) qvFrom.focus({ preventScroll: true });
    qvItem = null;
  };
  KIT.closeQuick = qvClose;
  qv.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) qvClose();
    if (e.target.closest(".qv-buy") && qvItem) {
      const n = KIT.addToBasket(qvItem.slug);
      $(".qv-buy", qv).textContent = "Added";
      $(".qv-note", qv).textContent = `In your basket: ${n} ${n === 1 ? "print" : "prints"}`;
    }
  });
  document.addEventListener("keydown", (e) => {
    if (qv.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); qvClose(); }
    if (e.key === "Tab") {
      // keep focus inside the dialog
      const f = [...qv.querySelectorAll("button")];
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  }, true);

  // ---------- WebGL ----------
  KIT.gl = {
    create(canvas, opts = {}) {
      const gl = canvas.getContext("webgl2", { antialias: (devicePixelRatio || 1) < 2, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance", ...opts });
      return gl;
    },
    program(gl, vs, fs) {
      const sh = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
      return { p, u };
    },
    // A plane of nx * ny cells from (0,0) to (1,1), as triangles, with its VAO bound to attribute 0
    grid(gl, nx, ny) {
      const v = [];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = [i / nx, j / ny], b = [(i + 1) / nx, j / ny], c = [i / nx, (j + 1) / ny], d = [(i + 1) / nx, (j + 1) / ny];
        v.push(...a, ...b, ...c, ...c, ...b, ...d);
      }
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      return { vao, count: v.length / 2 };
    },
    // A texture from a picture's URL. Until it loads it is one pixel of paper.
    texture(gl, url, onload) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([250, 250, 248, 255]));
      const rec = { tex, ready: false };
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = url;
      img.decode().then(() => {
        if (gl.isContextLost()) return;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const ext = gl.getExtension("EXT_texture_filter_anisotropic");
        if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
        rec.ready = true;
        onload && onload();
      }).catch(() => {});
      return rec;
    },
    // Keeps the canvas the size of its box, at most 2x pixels. Returns true when it changed.
    fit(gl, canvas) {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width === w && canvas.height === h) return false;
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
      return true;
    },
    // Column-major 4x4 perspective matrix
    perspective(fovy, aspect, near, far) {
      const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
      return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
    },
    ok() {
      if (/[?&]nogl\b/.test(location.search)) return false;
      try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; }
    },
  };

  // ---------- The switcher ----------
  let current = null;
  const view = () => $("#stage");
  const bar = () => $("#switch");
  const show = (id) => {
    if (current) { try { current.unmount && current.unmount(); } catch (e) { console.error(e); } current = null; }
    qvClose();
    const stage = view();
    stage.replaceChildren();
    stage.className = "";
    document.documentElement.scrollTop = 0;
    const i = KIT.options.findIndex((o) => o.id === id);
    const o = KIT.options[i];
    document.body.classList.toggle("is-overview", !o);
    if (!o) {
      stage.innerHTML = overviewHTML();
      document.title = "KAMI | Ten shop designs";
      paintBar(-1);
      $("h1", stage).focus({ preventScroll: true });
      return;
    }
    KIT.fonts(o.fonts);
    const root = document.createElement("div");
    root.className = `opt opt-${o.id}`;
    stage.append(root);
    document.title = `KAMI | Shop design ${String(o.n).padStart(2, "0")}: ${o.name}`;
    paintBar(i);
    try { current = { unmount: o.mount(root, KIT) }; current.unmount = current.unmount || (() => {}); }
    catch (e) { console.error(e); root.innerHTML = `<p class="opt-err">This design couldn't start here.</p>`; }
  };
  const route = () => show(location.hash.slice(1));
  const overviewHTML = () => `
<section class="ov">
  <header class="ov-head">
    <h1 tabindex="-1">Ten shop designs</h1>
    <p>Each one shows all ${KIT.posters.length} prints in its own way. Five are simple, five are 3D. Open one, then use the arrows at the bottom to flip through the rest.</p>
  </header>
  <ol class="ov-list">
    ${KIT.options.map((o) => `<li><a href="#${o.id}"><span class="ov-img"><img src="thumbs/${o.id}.webp" alt="" width="800" height="500" loading="lazy" decoding="async"></span><span class="ov-n">${String(o.n).padStart(2, "0")}</span><b>${esc(o.name)}</b><span class="ov-k">${o.kind === "3d" ? "3D" : "Simple"}</span><span class="ov-line">${esc(o.line)}</span></a></li>`).join("")}
  </ol>
</section>`;
  const paintBar = (i) => {
    const b = bar();
    const o = KIT.options[i];
    b.hidden = !o;
    if (!o) return;
    const prev = KIT.options[(i - 1 + KIT.options.length) % KIT.options.length];
    const next = KIT.options[(i + 1) % KIT.options.length];
    $("[data-prev]", b).href = `#${prev.id}`;
    $("[data-prev]", b).setAttribute("aria-label", `Previous design: ${prev.name}`);
    $("[data-next]", b).href = `#${next.id}`;
    $("[data-next]", b).setAttribute("aria-label", `Next design: ${next.name}`);
    $("[data-name]", b).textContent = `${String(o.n).padStart(2, "0")} ${o.name}`;
  };

  KIT.start = async () => {
    try {
      const r = await fetch(`${base}products.json`);
      const cat = await r.json();
      KIT.price = cat.size.price;
      KIT.size = cat.size.label;
      KIT.featured = cat.featured || [];
      KIT.posters = cat.posters.filter((p) => !p.hidden).sort((a, b) => a.no.localeCompare(b.no));
    } catch (e) {
      view().innerHTML = `<p class="opt-err">The prints couldn't load. Reload the page to try again.</p>`;
      return;
    }
    document.body.append(qv);
    addEventListener("hashchange", route);
    route();
  };
  window.KIT = KIT;
})();
