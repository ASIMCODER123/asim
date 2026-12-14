// 07 Drying line: the prints hang from pegs on washing lines across a dark wall, like prints drying in a studio.
// Drag (or scroll) the lines sideways and the paper swings and bows as it moves. WebGL: each print is a bent
// paper mesh lit from the top left, with a soft shadow on the wall. Without WebGL it falls back to plain rows.
KIT.add({
  id: "line",
  n: 7,
  name: "Drying line",
  kind: "3d",
  line: "Prints pegged on lines across a dark wall. Drag them and the paper swings",
  fonts: "family=Schibsted+Grotesk:wght@400;500;600",
  mount(root, K) {
    const P = K.posters, esc = K.esc, N = P.length;
    const css = `
.opt-line { --bg: #222427; --fg: #ecebe6; --fg2: #a4a29b; --line: rgba(236,235,230,.16);
  --qv-bg: #2a2c2f; --qv-fg: #ecebe6; --qv-fg2: #b0aea7; --qv-line: rgba(236,235,230,.14); --qv-font: "Schibsted Grotesk", system-ui, sans-serif; --qv-dsize: 46px; --qv-radius: 10px; --qv-btn-bg: #ecebe6; --qv-btn-fg: #222427; --qv-btn-radius: 8px; --qv-shadow: 0 0 0 1px rgba(236,235,230,.08), 0 30px 60px rgba(0,0,0,.4);
  position: fixed; inset: 0; overflow: hidden; background: var(--bg); color: var(--fg); font: 400 16px/1.5 "Schibsted Grotesk", system-ui, sans-serif; }
.dl-top { position: absolute; z-index: 2; left: 32px; right: 32px; top: 22px; display: flex; justify-content: space-between; align-items: baseline; gap: 24px; pointer-events: none; }
.dl-top b { font-weight: 600; font-size: 20px; letter-spacing: .03em; }
.dl-top h1 { margin: 0; font-size: 15px; font-weight: 400; color: var(--fg2); }
.dl-canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: pan-y; cursor: grab; }
.dl-canvas.is-dragging { cursor: grabbing; }
.dl-canvas.is-over { cursor: pointer; }
.dl-cap { position: absolute; z-index: 2; left: 0; top: 0; display: grid; justify-items: center; gap: 0; padding: 8px 12px; border-radius: 8px; background: rgba(20,21,23,.82); font-size: 14px; white-space: nowrap; pointer-events: none; opacity: 0; transition: opacity .15s; will-change: transform; }
.dl-cap.on { opacity: 1; }
.dl-cap b { font-weight: 500; font-size: 16px; }
.dl-cap span { color: var(--fg2); font-variant-numeric: tabular-nums; }
.dl-keys { position: absolute; z-index: 3; left: 32px; bottom: 24px; display: flex; gap: 6px; }
.dl-keys button { all: unset; position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.dl-keys button:focus-visible { position: static; width: auto; height: auto; clip-path: none; padding: 8px 12px; border-radius: 8px; background: var(--fg); color: var(--bg); outline: none; }
.dl-hint { position: absolute; z-index: 2; left: 32px; bottom: 28px; color: var(--fg2); font-size: 14px; pointer-events: none; }
.dl-rows { position: absolute; inset: 72px 0 80px; display: grid; gap: 32px; align-content: center; overflow-y: auto; }
.dl-row { display: flex; gap: 32px; overflow-x: auto; padding: 18px 32px; border-top: 1px solid rgba(236,235,230,.4); scrollbar-width: none; }
.dl-row button { all: unset; flex: none; width: 200px; cursor: pointer; background: #f8f7f3; padding: 8px; box-shadow: 8px 10px 18px rgba(0,0,0,.35); }
.dl-row button:focus-visible { outline: 2px solid var(--fg); outline-offset: 4px; }
.dl-row img { width: 100%; aspect-ratio: 1; object-fit: cover; }
@media (max-width: 720px) {
  .dl-top { left: 20px; right: 20px; top: 16px; flex-direction: column; gap: 2px; }
  .dl-hint { left: 20px; right: 20px; bottom: auto; top: 76px; }
  .dl-row button { width: 150px; }
}
`;
    root.innerHTML = `<style>${css}</style>
<header class="dl-top"><b>KAMI</b><h1>${N} prints, ${esc(K.size)}, ${K.money(K.price)} each</h1></header>
<p class="dl-hint">${K.fine ? "Drag the lines or scroll sideways. Click a print to see it bigger" : "Drag the lines sideways. Tap a print to see it bigger"}</p>
<div class="dl-cap" aria-hidden="true"><b></b><span></span></div>
<div class="dl-keys" aria-label="Prints">${P.map((p, i) => `<button type="button" data-i="${i}">No. ${p.no}, ${esc(p.title)}, ${K.money(K.price)}</button>`).join("")}</div>`;

    const L = K.listen();
    const open = (i) => K.quick(P[i], root);
    L.on(root, "click", (e) => { const b = e.target.closest("[data-i]"); if (b && b.tagName === "BUTTON") open(+b.dataset.i); });

    // ---------- Without WebGL: plain rows that scroll sideways ----------
    const fallback = () => {
      root.querySelector(".dl-hint").remove();
      root.querySelector(".dl-keys").remove();
      const rows = document.createElement("div");
      rows.className = "dl-rows";
      const per = Math.ceil(N / 3);
      rows.innerHTML = [0, 1, 2].map((r) => `<div class="dl-row">${P.slice(r * per, r * per + per).map((p, j) => `<button type="button" data-i="${r * per + j}" aria-label="No. ${p.no}, ${esc(p.title)}, ${K.money(K.price)}"><img src="${K.pic(p.slug)}" alt="" width="700" height="700" loading="lazy" decoding="async"></button>`).join("")}</div>`).join("");
      root.append(rows);
      return () => L.off();
    };
    if (!K.gl.ok()) return fallback();

    const canvas = document.createElement("canvas");
    canvas.className = "dl-canvas";
    root.prepend(canvas);
    const gl = K.gl.create(canvas);
    if (!gl) { canvas.remove(); return fallback(); }

    const VS = `#version 300 es
layout(location=0) in vec2 aUv;
uniform mat4 uProj; uniform float uCam;
uniform vec3 uTop; uniform float uS, uTilt, uT, uPh, uWind, uShear, uSwing, uLift, uShadow;
out vec2 vUv; out float vShade;
vec3 P(vec2 uv) {
  float h = 1.0 - uv.y;                         // 0 at the pegs, 1 at the bottom edge
  float x = (uv.x - 0.5) * uS;
  float z = sin(uv.x * 3.14159) * h * (0.045 + 0.03 * sin(uT * 1.3 + uPh)) * uWind * uS
          + sin(uv.x * 6.0 + uT * 2.1 + uPh) * h * h * 0.012 * uWind * uS;
  float y = -h * uS;
  float th = 0.06 * sin(uT * 0.9 + uPh * 1.7) * uWind + uSwing;
  vec3 p = vec3(x + uShear * h * h * uS, y * cos(th) - z * sin(th), y * sin(th) + z * cos(th));
  float c = cos(uTilt), s = sin(uTilt);
  p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  return p + uTop + vec3(0.0, 0.0, uLift * uS * 0.14);
}
void main() {
  vec3 p = P(aUv);
  vec3 n = normalize(cross(P(aUv + vec2(0.01, 0.0)) - p, P(aUv + vec2(0.0, 0.01)) - p));
  vec3 Ld = normalize(vec3(-0.35, 0.55, 1.0));
  vShade = clamp(dot(n, Ld) / 0.84, 0.62, 1.06);
  if (uShadow > 0.5) { p.z = -0.55; p.xy += vec2(0.09, -0.11) * uS; }
  vUv = aUv;
  gl_Position = uProj * vec4(p - vec3(0.0, 0.0, uCam), 1.0);
}`;
    const FS = `#version 300 es
precision highp float;
in vec2 vUv; in float vShade;
uniform sampler2D uTex; uniform float uShadow;
out vec4 o;
void main() {
  if (uShadow > 0.5) {
    vec2 d = min(vUv, 1.0 - vUv);
    float a = smoothstep(0.0, 0.09, d.x) * smoothstep(0.0, 0.09, d.y);
    o = vec4(0.0, 0.0, 0.0, 0.42 * a);
    return;
  }
  float m = 0.045;
  vec2 t = (vUv - m) / (1.0 - 2.0 * m);
  vec3 c = vec3(0.972, 0.968, 0.955);
  if (t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) c = texture(uTex, vec2(t.x, 1.0 - t.y)).rgb;
  o = vec4(c * vShade, 1.0);
}`;
    const FVS = `#version 300 es
layout(location=0) in vec3 aP;
uniform mat4 uProj; uniform float uCam;
void main() { gl_Position = uProj * vec4(aP - vec3(0.0, 0.0, uCam), 1.0); }`;
    const FFS = `#version 300 es
precision mediump float;
uniform vec4 uColor; out vec4 o;
void main() { o = uColor; }`;
    let pr, fl;
    try { pr = K.gl.program(gl, VS, FS); fl = K.gl.program(gl, FVS, FFS); }
    catch (e) { console.error(e); canvas.remove(); return fallback(); }
    const mesh = K.gl.grid(gl, 18, 18);
    const tex = P.map((p) => K.gl.texture(gl, K.pic(p.slug), () => loop.wake()));
    const fvao = gl.createVertexArray(), fbuf = gl.createBuffer();
    gl.bindVertexArray(fvao);
    gl.bindBuffer(gl.ARRAY_BUFFER, fbuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    const phase = P.map((_, i) => (i * 2.399) % 6.283);

    const CAM = 10, FOV = 30 * Math.PI / 180;
    let W = 0, H = 0, rows = 2, per = 15, s = 1, sp = 1.2, rowY = [], ppu = 1, proj = null;
    const layout = () => {
      K.gl.fit(gl, canvas);
      const a = canvas.clientWidth / Math.max(1, canvas.clientHeight);
      H = 2 * CAM * Math.tan(FOV / 2); W = H * a;
      ppu = canvas.clientHeight / H;
      rows = a < 0.85 ? 3 : 2;
      per = Math.ceil(N / rows);
      s = rows === 3 ? Math.min(H * 0.2, W * 0.42) : Math.min(H * 0.3, W * 0.2);
      sp = s * 1.24;
      const gap = s * (rows === 3 ? 0.34 : 0.3);
      const total = rows * s + (rows - 1) * gap;
      const top = total / 2 - H * (rows === 3 ? 0.05 : 0.03);
      rowY = Array.from({ length: rows }, (_, r) => top - r * (s + gap));
      proj = K.gl.perspective(FOV, a, 0.1, 50);
    };
    layout();

    // ---------- Motion ----------
    let off = K.reduce ? 0 : sp * 3.5, goal = 0, prev = off, vel = 0, vS = 0, t = 0, over = -1, focusI = -1;
    const lift = new Float32Array(N);
    const wrap = (v, len) => ((v % len) + len * 1.5) % len - len / 2;
    const items = []; // where each print is this frame, for picking and the caption
    const lineY = (x, y0) => { const k = s * 0.07, w = W / 2 + s; return y0 - k * (1 - Math.min(1, (x / w) ** 2)); };
    const lineSlope = (x) => { const k = s * 0.07, w = W / 2 + s; return Math.abs(x) < w ? k * 2 * x / (w * w) : 0; };
    const cap = root.querySelector(".dl-cap");
    const lineBuf = new Float32Array(4096);

    const draw = () => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      items.length = 0;
      const len = per * sp;
      for (let r = 0; r < rows; r++) {
        for (let j = 0; j < per; j++) {
          const i = r * per + j;
          if (i >= N) break;
          const x = wrap(j * sp + off + (r % 2) * sp * 0.5, len);
          if (Math.abs(x) > W / 2 + s) continue;
          items.push({ i, r, x, y: lineY(x, rowY[r]), tilt: Math.atan(lineSlope(x)) });
        }
      }
      const wind = K.reduce ? 0 : 1;
      const shear = K.clamp(-vS * 0.045, -0.22, 0.22);
      const swing = K.clamp(Math.abs(vS) * 0.035, 0, 0.3);
      gl.useProgram(pr.p);
      gl.uniformMatrix4fv(pr.u.uProj, false, proj);
      gl.uniform1f(pr.u.uCam, CAM);
      gl.uniform1f(pr.u.uS, s);
      gl.uniform1f(pr.u.uT, t);
      gl.uniform1f(pr.u.uWind, wind);
      gl.uniform1f(pr.u.uShear, shear);
      gl.uniform1i(pr.u.uTex, 0);
      gl.bindVertexArray(mesh.vao);
      gl.activeTexture(gl.TEXTURE0);
      for (const pass of [1, 0]) {
        gl.uniform1f(pr.u.uShadow, pass);
        for (const it of items) {
          gl.uniform3f(pr.u.uTop, it.x, it.y, -0.01);
          gl.uniform1f(pr.u.uTilt, it.tilt);
          gl.uniform1f(pr.u.uPh, phase[it.i]);
          gl.uniform1f(pr.u.uSwing, swing + lift[it.i] * -0.05);
          gl.uniform1f(pr.u.uLift, lift[it.i]);
          gl.bindTexture(gl.TEXTURE_2D, tex[it.i].tex);
          gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
        }
      }
      // the lines, then two pegs per print
      gl.useProgram(fl.p);
      gl.uniformMatrix4fv(fl.u.uProj, false, proj);
      gl.uniform1f(fl.u.uCam, CAM);
      gl.bindVertexArray(fvao);
      gl.bindBuffer(gl.ARRAY_BUFFER, fbuf);
      const th = 1.4 / ppu;
      let n = 0;
      const seg = 48, w = W / 2 + s;
      for (let r = 0; r < rows; r++) {
        for (let k = 0; k < seg; k++) {
          const x0 = -w + (2 * w * k) / seg, x1 = -w + (2 * w * (k + 1)) / seg;
          const y0 = lineY(x0, rowY[r]), y1 = lineY(x1, rowY[r]);
          lineBuf.set([x0, y0 + th, 0, x1, y1 + th, 0, x0, y0 - th, 0, x0, y0 - th, 0, x1, y1 + th, 0, x1, y1 - th, 0], n);
          n += 18;
        }
      }
      gl.bufferData(gl.ARRAY_BUFFER, lineBuf.subarray(0, n), gl.DYNAMIC_DRAW);
      gl.uniform4f(fl.u.uColor, 0.5, 0.49, 0.46, 0.9);
      gl.drawArrays(gl.TRIANGLES, 0, n / 3);
      n = 0;
      const pw = s * 0.035, ph = s * 0.1;
      for (const it of items) {
        for (const u of [-0.36, 0.36]) {
          const px = it.x + u * s, py = lineY(px, rowY[it.r]);
          const cy = py - ph * 0.25, z = 0.02 + lift[it.i] * s * 0.14;
          lineBuf.set([px - pw, cy + ph / 2, z, px + pw, cy + ph / 2, z, px - pw, cy - ph / 2, z, px - pw, cy - ph / 2, z, px + pw, cy + ph / 2, z, px + pw, cy - ph / 2, z], n);
          n += 18;
        }
      }
      gl.bufferData(gl.ARRAY_BUFFER, lineBuf.subarray(0, n), gl.DYNAMIC_DRAW);
      gl.uniform4f(fl.u.uColor, 0.86, 0.83, 0.77, 1);
      gl.drawArrays(gl.TRIANGLES, 0, n / 3);
      gl.bindVertexArray(null);
    };
    const rowOf = (i) => Math.floor(i / per);

    const toScreen = (x, y) => [canvas.clientWidth / 2 + x * ppu, canvas.clientHeight / 2 - y * ppu];
    const pick = (cx, cy) => {
      for (const it of items) {
        const [l, tp] = toScreen(it.x - s / 2, it.y);
        const [rr, b] = toScreen(it.x + s / 2, it.y - s);
        if (cx >= l && cx <= rr && cy >= tp && cy <= b) return it.i;
      }
      return -1;
    };
    const showCap = () => {
      const i = over >= 0 ? over : focusI;
      const it = items.find((x) => x.i === i);
      if (!it) { cap.classList.remove("on"); return; }
      const [x, y] = toScreen(it.x, it.y - s);
      cap.style.transform = `translate3d(${(x - cap.offsetWidth / 2).toFixed(1)}px, ${(y + 14).toFixed(1)}px, 0)`;
      if (cap.dataset.i !== String(i)) {
        cap.dataset.i = i;
        cap.querySelector("b").textContent = P[i].title;
        cap.querySelector("span").textContent = `No. ${P[i].no}, ${K.money(K.price)}`;
      }
      cap.classList.add("on");
    };

    const loop = K.loop((dt) => {
      if (K.gl.fit(gl, canvas)) layout();
      t += dt;
      off = K.reduce ? goal : K.damp(off, goal, 0.1, dt);
      vel = (off - prev) / Math.max(dt, 1e-3); prev = off;
      vS = K.damp(vS, vel, 0.1, dt);
      let busy = Math.abs(goal - off) > 1e-4 || Math.abs(vS) > 1e-3;
      for (let i = 0; i < N; i++) {
        const to = i === over || i === focusI ? 1 : 0;
        const nv = K.reduce ? to : K.damp(lift[i], to, 0.16, dt);
        if (Math.abs(nv - to) > 1e-3) busy = true;
        lift[i] = Math.abs(nv - to) < 1e-3 ? to : nv;
      }
      draw();
      showCap();
      return !K.reduce || busy;
    });

    const unDrag = K.drag(canvas, {
      axis: "x",
      onMove: (dx) => { goal += dx / ppu; off = goal; },
      onEnd: (vx) => { goal += (vx / ppu) * 12; loop.wake(); },
    });
    L.on(canvas, "wheel", (e) => {
      const d = K.wheel(e);
      const v = Math.abs(d.x) > Math.abs(d.y) ? d.x : d.y;
      e.preventDefault();
      goal -= v / ppu;
      loop.wake();
    }, { passive: false });
    L.on(canvas, "pointermove", (e) => {
      if (e.pointerType !== "mouse" || canvas.classList.contains("is-dragging")) return;
      const r = canvas.getBoundingClientRect();
      const i = pick(e.clientX - r.left, e.clientY - r.top);
      if (i !== over) { over = i; canvas.classList.toggle("is-over", i >= 0); loop.wake(); }
    }, { passive: true });
    L.on(canvas, "pointerleave", () => { over = -1; canvas.classList.remove("is-over"); loop.wake(); });
    L.on(canvas, "click", (e) => {
      const r = canvas.getBoundingClientRect();
      const i = pick(e.clientX - r.left, e.clientY - r.top);
      if (i >= 0) open(i);
    });
    // keyboard: each print has a button; focusing one brings it to the middle of the screen
    L.on(root, "focusin", (e) => {
      const b = e.target.closest(".dl-keys button");
      if (!b) return;
      focusI = +b.dataset.i;
      const r = rowOf(focusI), j = focusI - r * per;
      const x = wrap(j * sp + goal + (r % 2) * sp * 0.5, per * sp);
      goal -= x;
      loop.wake();
    });
    L.on(root, "focusout", () => { focusI = -1; loop.wake(); });
    L.on(canvas, "webglcontextlost", (e) => { e.preventDefault(); loop.stop(); canvas.remove(); fallback(); });
    L.on(window, "resize", () => { layout(); loop.wake(); });
    return () => { loop.stop(); unDrag(); L.off(); gl.getExtension("WEBGL_lose_context")?.loseContext(); };
  },
});
