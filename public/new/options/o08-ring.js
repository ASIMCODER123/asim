// 08 Ring: all the prints stand on one big ring, curved to it, and you spin the ring to bring a print to the front.
// Drag, scroll or use the arrow keys; a flick keeps it turning and it settles on the nearest print. WebGL, with the
// backs of the far prints showing as plain paper. Without WebGL it is a simple grid.
KIT.add({
  id: "ring",
  n: 8,
  name: "Ring",
  kind: "3d",
  line: "Every print on one big turning ring. Spin it to bring one to the front",
  fonts: "family=Syne:wght@500;600&family=Albert+Sans:wght@400;500",
  mount(root, K) {
    const P = K.posters, esc = K.esc, N = P.length;
    const css = `
.opt-ring { --bg: #e3e2de; --fg: #151514; --fg2: #64635d; --line: rgba(21,21,20,.14);
  --qv-bg: #ecebe7; --qv-fg: #151514; --qv-fg2: #64635d; --qv-font: "Albert Sans", system-ui, sans-serif; --qv-display: "Syne", sans-serif; --qv-dsize: 44px; --qv-radius: 14px; --qv-btn-bg: #151514; --qv-btn-fg: #ecebe7; --qv-btn-radius: 10px;
  position: fixed; inset: 0; overflow: hidden; background: var(--bg); color: var(--fg); font: 400 16px/1.5 "Albert Sans", system-ui, sans-serif; }
.rg-top { position: absolute; z-index: 2; left: 32px; right: 32px; top: 22px; display: flex; justify-content: space-between; align-items: baseline; pointer-events: none; }
.rg-top b { font: 600 22px/1 "Syne", sans-serif; letter-spacing: .02em; }
.rg-top span { color: var(--fg2); font-size: 15px; }
.rg-canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: pan-y; cursor: grab; }
.rg-canvas.is-dragging { cursor: grabbing; }
.rg-canvas.is-over { cursor: pointer; }
.rg-info { position: absolute; z-index: 2; left: 32px; top: 76px; width: min(380px, calc(100% - 64px)); display: grid; gap: 6px; }
.rg-no { margin: 0; color: var(--fg2); font-size: 14px; font-variant-numeric: tabular-nums; }
.rg-info h1 { margin: 0; font: 600 clamp(32px, 3.4vw, 52px)/1 "Syne", sans-serif; letter-spacing: -.01em; }
.rg-q { margin: 4px 0 8px; color: var(--fg2); max-width: 36ch; }
.rg-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.rg-row button { all: unset; cursor: pointer; height: 44px; padding: 0 18px; border-radius: 10px; font-weight: 500; transition: background-color .15s, opacity .15s, transform .12s; }
.rg-row button:active { transform: scale(.98); }
.rg-row .rg-buy { background: var(--fg); color: var(--bg); }
.rg-row .rg-buy:hover { opacity: .86; }
.rg-row .rg-see { border: 1px solid rgba(21,21,20,.28); }
.rg-row .rg-see:hover { background: rgba(21,21,20,.06); }
.rg-row span { color: var(--fg2); font-variant-numeric: tabular-nums; font-size: 15px; }
.rg-nav { position: absolute; z-index: 2; right: 32px; bottom: 32px; display: flex; gap: 8px; }
.rg-nav button { all: unset; cursor: pointer; display: grid; place-items: center; width: 48px; height: 48px; border-radius: 24px; border: 1px solid var(--line); background: rgba(227,226,222,.7); transition: background-color .15s; }
.rg-nav button:hover { background: rgba(21,21,20,.06); }
.rg-nav svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.rg-row button:focus-visible, .rg-nav button:focus-visible { outline: 2px solid var(--fg); outline-offset: 3px; }
.rg-note { margin: 0; min-height: 1.4em; color: var(--fg2); font-size: 14px; }
.rg-grid { position: absolute; inset: 72px 0 0; overflow-y: auto; padding: 0 32px 120px; display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 24px; align-content: start; }
.rg-grid button { all: unset; cursor: pointer; }
.rg-grid img { width: 100%; aspect-ratio: 1; object-fit: cover; }
.rg-grid button:focus-visible { outline: 2px solid var(--fg); outline-offset: 4px; }
@media (max-width: 720px) {
  .rg-top { left: 20px; right: 20px; top: 16px; }
  .rg-top span { display: none; }
  .rg-info { left: 20px; top: 64px; width: calc(100% - 40px); gap: 4px; }
  .rg-info h1 { font-size: 28px; }
  .rg-q { display: none; }
  .rg-note { display: none; }
  .rg-nav { right: 20px; bottom: auto; top: 10px; }
  .rg-nav button { width: 44px; height: 44px; }
}
`;
    const ar = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    root.innerHTML = `<style>${css}</style>
<header class="rg-top"><b>KAMI</b><span>${N} prints, ${esc(K.size)}</span></header>
<section class="rg-info" aria-live="polite"><p class="rg-no"></p><h1></h1><p class="rg-q"></p>
  <div class="rg-row"><button type="button" class="rg-buy">Add to basket</button><button type="button" class="rg-see">See it bigger</button><span>${K.money(K.price)}</span></div>
  <p class="rg-note" role="status"></p></section>
<div class="rg-nav"><button type="button" data-step="-1" aria-label="Turn to the previous print">${ar("M15 6l-6 6 6 6")}</button><button type="button" data-step="1" aria-label="Turn to the next print">${ar("M9 6l6 6-6 6")}</button></div>`;

    const L = K.listen();
    const info = { no: root.querySelector(".rg-no"), t: root.querySelector(".rg-info h1"), q: root.querySelector(".rg-q"), note: root.querySelector(".rg-note"), buy: root.querySelector(".rg-buy") };
    let front = -1;
    const setFront = (i) => {
      if (i === front) return;
      front = i;
      info.no.textContent = `No. ${P[i].no} of ${N}`;
      info.t.textContent = P[i].title;
      info.q.textContent = P[i].quote;
      info.note.textContent = "";
      info.buy.textContent = "Add to basket";
    };
    setFront(0);
    L.on(root, "click", (e) => {
      if (e.target.closest(".rg-see")) K.quick(P[front], root);
      if (e.target.closest(".rg-buy")) { const n = K.addToBasket(P[front].slug); info.buy.textContent = "Added"; info.note.textContent = `In your basket: ${n} ${n === 1 ? "print" : "prints"}`; }
      const g = e.target.closest(".rg-grid button");
      if (g) K.quick(P[+g.dataset.i], root);
    });

    const fallback = () => {
      root.querySelector(".rg-info").remove();
      root.querySelector(".rg-nav").remove();
      const g = document.createElement("div");
      g.className = "rg-grid";
      g.innerHTML = P.map((p, i) => `<button type="button" data-i="${i}" aria-label="No. ${p.no}, ${esc(p.title)}, ${K.money(K.price)}"><img src="${K.pic(p.slug)}" alt="" width="700" height="700" loading="lazy" decoding="async"></button>`).join("");
      root.append(g);
      return () => L.off();
    };
    if (!K.gl.ok()) return fallback();
    const canvas = document.createElement("canvas");
    canvas.className = "rg-canvas";
    root.prepend(canvas);
    const gl = K.gl.create(canvas);
    if (!gl) { canvas.remove(); return fallback(); }

    const VS = `#version 300 es
layout(location=0) in vec2 aUv;
uniform mat4 uProj, uView;
uniform float uTheta, uR, uW, uLift, uY;
out vec2 vUv; out vec3 vN; out vec3 vP;
void main() {
  float r = uR + uLift * 0.22;
  float th = uTheta + (aUv.x - 0.5) * (uW / uR);
  vec3 p = vec3(r * sin(th), uY + (aUv.y - 0.5) * uW + uLift * 0.06, r * cos(th));
  vN = vec3(sin(th), 0.0, cos(th));
  vP = p; vUv = aUv;
  gl_Position = uProj * uView * vec4(p, 1.0);
}`;
    const FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vN; in vec3 vP;
uniform sampler2D uTex; uniform vec3 uEye; uniform vec3 uBg;
out vec4 o;
void main() {
  vec3 v = normalize(uEye - vP);
  float f = dot(normalize(vN), v);
  float m = 0.035;
  vec2 t = (vUv - m) / (1.0 - 2.0 * m);
  vec3 paper = vec3(0.975, 0.972, 0.962);
  vec3 art = (t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) ? texture(uTex, vec2(t.x, 1.0 - t.y)).rgb : paper;
  vec3 c;
  if (f > 0.0) c = art * mix(0.72, 1.0, pow(f, 0.6));
  else c = mix(vec3(0.9, 0.895, 0.885), art, 0.08) * mix(0.8, 0.92, -f);
  float d = length(uEye - vP);
  c = mix(c, uBg, smoothstep(7.0, 18.0, d) * 0.45);
  o = vec4(c, 1.0);
}`;
    let pr;
    try { pr = K.gl.program(gl, VS, FS); } catch (e) { console.error(e); canvas.remove(); return fallback(); }
    const mesh = K.gl.grid(gl, 28, 2);
    const tex = P.map((p) => K.gl.texture(gl, K.pic(p.slug), () => loop.wake()));

    const STEP = (2 * Math.PI) / N, Wp = 1, R = (N * Wp * 1.16) / (2 * Math.PI), FOV = 32 * Math.PI / 180;
    let proj, view, eye = [0, 0, 0], frontPx = 300;
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const norm = (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const lookAt = (e, c) => {
      const z = norm(sub(e, c)), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
      return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
    };
    const mul = (m, v) => [0, 1, 2, 3].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * v[3]);
    const layout = () => {
      K.gl.fit(gl, canvas);
      const a = canvas.clientWidth / Math.max(1, canvas.clientHeight);
      const phone = a < 0.8;
      const d = Math.max(4.5, 2.7 / a);
      eye = [0, phone ? 1.25 : 1.05, R + d];
      view = lookAt(eye, [0, 0.1, 0]);
      proj = K.gl.perspective(FOV, a, 0.1, 60);
      // move the picture down a little to leave room for the words above it, without changing the perspective
      proj[9] -= phone ? 0.14 : 0.06;
      frontPx = (Wp / (2 * d * Math.tan(FOV / 2))) * canvas.clientHeight;
    };
    layout();

    // ---------- Turning ----------
    let rot = K.reduce ? 0 : -STEP * 6, goal = 0, prev = rot, vS = 0, over = -1, snapT = 0;
    const lift = new Float32Array(N);
    const snap = () => { goal = Math.round(goal / STEP) * STEP; loop.wake(); };
    const thetaOf = (i, r) => i * STEP + r;
    const frontOf = (r) => ((Math.round(-r / STEP) % N) + N) % N;
    const project = (p) => { const c = mul(proj, mul(view, [p[0], p[1], p[2], 1])); return [(c[0] / c[3] * 0.5 + 0.5) * canvas.clientWidth, (0.5 - c[1] / c[3] * 0.5) * canvas.clientHeight, c[3]]; };
    const yOf = () => 0;
    const pick = (x, y) => {
      let best = -1, bz = Infinity;
      for (let i = 0; i < N; i++) {
        const th = thetaOf(i, rot), n = [Math.sin(th), 0, Math.cos(th)], c = [R * n[0], yOf(), R * n[2]];
        if (dot(n, sub(eye, c)) <= 0) continue;
        const pts = [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([u, v]) => { const t2 = th + u * (Wp / R); return project([R * Math.sin(t2), yOf() + v * Wp, R * Math.cos(t2)]); });
        const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
        if (x >= Math.min(...xs) && x <= Math.max(...xs) && y >= Math.min(...ys) && y <= Math.max(...ys) && pts[0][2] < bz) { bz = pts[0][2]; best = i; }
      }
      return best;
    };
    const draw = () => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(pr.p);
      gl.uniformMatrix4fv(pr.u.uProj, false, proj);
      gl.uniformMatrix4fv(pr.u.uView, false, view);
      gl.uniform3f(pr.u.uEye, eye[0], eye[1], eye[2]);
      gl.uniform3f(pr.u.uBg, 0.89, 0.886, 0.871);
      gl.uniform1f(pr.u.uR, R + K.clamp(Math.abs(vS) * 0.18, 0, 0.9));
      gl.uniform1f(pr.u.uW, Wp);
      gl.uniform1f(pr.u.uY, 0);
      gl.uniform1i(pr.u.uTex, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindVertexArray(mesh.vao);
      for (let i = 0; i < N; i++) {
        gl.uniform1f(pr.u.uTheta, thetaOf(i, rot));
        gl.uniform1f(pr.u.uLift, lift[i]);
        gl.bindTexture(gl.TEXTURE_2D, tex[i].tex);
        gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
      }
      gl.bindVertexArray(null);
    };
    const loop = K.loop((dt) => {
      if (K.gl.fit(gl, canvas)) layout();
      rot = K.reduce ? goal : K.damp(rot, goal, 0.09, dt);
      if (Math.abs(goal - rot) < 1e-5) rot = goal;
      vS = K.damp(vS, (rot - prev) / Math.max(dt, 1e-3), 0.12, dt);
      prev = rot;
      let busy = rot !== goal || Math.abs(vS) > 1e-3;
      for (let i = 0; i < N; i++) {
        const to = i === over ? 1 : 0;
        lift[i] = K.reduce ? to : K.damp(lift[i], to, 0.18, dt);
        if (Math.abs(lift[i] - to) > 1e-3) busy = true; else lift[i] = to;
      }
      setFront(frontOf(rot));
      draw();
      return busy;
    });
    const unDrag = K.drag(canvas, {
      axis: "x",
      onMove: (dx) => { goal += (dx / frontPx) * STEP; rot = goal; loop.wake(); },
      onEnd: (vx) => { goal += (vx / frontPx) * STEP * 10; snap(); },
    });
    L.on(window, "pointerup", () => { if (goal !== Math.round(goal / STEP) * STEP && !canvas.classList.contains("is-dragging")) snap(); });
    L.on(canvas, "wheel", (e) => {
      e.preventDefault();
      const d = K.wheel(e);
      goal -= ((Math.abs(d.x) > Math.abs(d.y) ? d.x : d.y) / frontPx) * STEP * 0.8;
      loop.wake();
      clearTimeout(snapT);
      snapT = setTimeout(snap, 160);
    }, { passive: false });
    L.on(canvas, "pointermove", (e) => {
      if (e.pointerType !== "mouse" || canvas.classList.contains("is-dragging")) return;
      const r = canvas.getBoundingClientRect();
      const i = pick(e.clientX - r.left, e.clientY - r.top);
      if (i !== over) { over = i; canvas.classList.toggle("is-over", i >= 0); loop.wake(); }
    }, { passive: true });
    L.on(canvas, "pointerleave", () => { over = -1; canvas.classList.remove("is-over"); loop.wake(); });
    const turnTo = (i) => {
      // the shortest way round
      const cur = frontOf(goal);
      let d = (i - cur) % N; if (d > N / 2) d -= N; if (d < -N / 2) d += N;
      goal = Math.round(goal / STEP) * STEP - d * STEP;
      loop.wake();
    };
    L.on(canvas, "click", (e) => {
      const r = canvas.getBoundingClientRect();
      const i = pick(e.clientX - r.left, e.clientY - r.top);
      if (i < 0) return;
      if (i === front && Math.abs(goal - rot) < STEP * 0.2) K.quick(P[i], root); else turnTo(i);
    });
    L.on(root, "click", (e) => { const s = e.target.closest("[data-step]"); if (s) turnTo((frontOf(goal) + +s.dataset.step + N) % N); });
    L.on(document, "keydown", (e) => {
      if (!K.$(".qv[hidden]")) return;
      if (e.key === "ArrowRight") { e.preventDefault(); turnTo((frontOf(goal) + 1) % N); }
      if (e.key === "ArrowLeft") { e.preventDefault(); turnTo((frontOf(goal) - 1 + N) % N); }
    });
    L.on(canvas, "webglcontextlost", (e) => { e.preventDefault(); loop.stop(); canvas.remove(); fallback(); });
    L.on(window, "resize", () => { layout(); loop.wake(); });
    goal = 0;
    loop.wake();
    return () => { loop.stop(); unDrag(); L.off(); clearTimeout(snapT); gl.getExtension("WEBGL_lose_context")?.loseContext(); };
  },
});
