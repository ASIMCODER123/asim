// KAMI hero: one print as a real sheet of paper, hung a little way off an indigo wall under a lamp.
// It leans toward the pointer, flexes a little the way paper does, casts its shadow on the wall, and
// every few seconds turns over to show the next print. Plain WebGL, no libraries. If WebGL can't run,
// the picture underneath simply stays where it is. The prints it turns through are listed under "hero"
// in products.json.
(() => {
  const stage = document.querySelector("[data-sheet]");
  if (!stage) return;
  const scene = stage.querySelector(".scene");
  const fallback = scene.querySelector(".fallback");
  const pic = fallback.querySelector("img");
  const cap = stage.querySelector(".sheet-cap a");
  const capNo = cap.querySelector(".no");
  const capTitle = cap.querySelector(".t");
  const area = stage.closest(".hero") || stage;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);

  // How the sheet hangs and moves. Angles in radians, sizes in sheet widths.
  // We see the wall from a little to the left and below, so the wall and the sheet both turn away from us.
  // The same pose is in styles.css (.fallback), so the plain picture lines up with the sheet.
  const POSE = { yaw: -0.36, pitch: -0.07, roll: 0.025 };
  const LEAN = { yaw: 0.21, pitch: 0.12 }; // how far it leans toward the pointer
  const FOV = 0.49; // about 28 degrees
  const SHEET = 0.68; // the sheet's share of the scene box, the same as .fallback in styles.css
  const BLEED = 1.4; // the canvas is this much bigger than the scene box, so shadows and turns aren't cut off
  const WALL = -0.14; // how far behind the sheet the wall is
  const LIFT = 0.4; // how far the sheet comes off the wall while it turns over
  const TURN_MS = 2000;
  const EVERY_MS = 7000; // time between turns
  const FIRST_MS = 3500; // the first turn comes a little sooner, so it's clear the sheet is real
  const LIGHT = norm([-0.5, 0.62, 0.85]); // toward the lamp, from the wall: up, to the left and in front
  const SHADE = [0.035, 0.06, 0.14]; // the shadow is deep indigo, not black

  let list = []; // the prints it turns through
  let at = 0; // which of them is on the front
  let auto = !still; // turns over on its own until someone takes over
  let timer = 0;
  let hovering = false; // the pointer is on the sheet
  let held = false; // a control under the sheet has keyboard focus
  let turns = 0; // turns made so far
  let gl = null; // the WebGL renderer, once it works

  function norm(v) {
    const l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ---------- the caption under the sheet ----------
  const label = (p) => {
    capNo.textContent = `No. ${p.no}`;
    capTitle.textContent = p.title;
    cap.href = `poster.html#${p.slug}`;
    fallback.href = cap.href;
    fallback.setAttribute("aria-label", `See the print ${p.title}`);
  };
  const plain = (p) => {
    pic.removeAttribute("srcset");
    pic.src = `img/${p.slug}.webp`;
    pic.alt = `${p.title} print: ${p.quote}`;
  };

  // ---------- matrices (column-major, as WebGL wants them) ----------
  const M = {
    persp(fy, aspect, near, far) {
      const f = 1 / Math.tan(fy / 2), nf = 1 / (near - far);
      return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
    },
    mul(a, b) {
      const o = new Array(16);
      for (let c = 0; c < 4; c++)
        for (let r = 0; r < 4; r++) {
          let s = 0;
          for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
          o[c * 4 + r] = s;
        }
      return o;
    },
    rx(t) { const c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
    ry(t) { const c = Math.cos(t), s = Math.sin(t); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
    rz(t) { const c = Math.cos(t), s = Math.sin(t); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    tr(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; },
    apply(m, v) {
      const o = [0, 0, 0, 0];
      for (let r = 0; r < 4; r++) o[r] = m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * v[3];
      return o;
    },
  };
  // From the wall's own frame (the wall is the plane z = WALL, the sheet hangs at z = 0) to the camera's.
  const WALL_M = M.mul(M.ry(POSE.yaw), M.mul(M.rx(POSE.pitch), M.rz(POSE.roll)));
  const LIGHT_CAM = M.apply(WALL_M, [LIGHT[0], LIGHT[1], LIGHT[2], 0]).slice(0, 3);

  // ---------- shaders ----------
  // One grid of points is the sheet. The same grid, pressed flat onto the wall along the light, is its shadow.
  const VERT = `
attribute vec2 aUV;
uniform mat4 uProj, uView, uWallM, uRel;
uniform mat3 uNormal;
uniform float uBend, uWave, uTime, uMargin, uWall;
uniform vec3 uLightW;
uniform mediump float uShadow;
varying vec2 vUV, vLocal;
varying vec3 vN, vP, vW;
varying float vLift;
float lift(vec2 q) {
  return uBend * (q.x * q.x - 0.083) + uWave * sin(3.0 * q.x + 1.6 * q.y + uTime) * (q.y + 0.5);
}
void main() {
  vec2 q = aUV * (1.0 + 2.0 * uMargin) - uMargin - 0.5;
  vec2 c = clamp(q, -0.5, 0.5);
  float e = 0.004;
  float dx = (lift(c + vec2(e, 0.0)) - lift(c - vec2(e, 0.0))) / (2.0 * e);
  float dy = (lift(c + vec2(0.0, e)) - lift(c - vec2(0.0, e))) / (2.0 * e);
  vec4 p = uRel * vec4(q, lift(c), 1.0);
  vLift = 0.0;
  if (uShadow > 0.5) {
    float t = max(0.0, (p.z - uWall) / uLightW.z);
    p.xyz -= uLightW * t;
    vLift = t;
  }
  vW = p.xyz;
  p = uWallM * p;
  vN = uNormal * normalize(vec3(-dx, -dy, 1.0));
  vP = p.xyz;
  vUV = c + 0.5;
  vLocal = q;
  gl_Position = uProj * uView * p;
}`;

  const FRAG = `
precision mediump float;
uniform sampler2D uTex;
uniform mediump float uShadow;
uniform float uSoft, uDark;
uniform vec3 uLight, uEye, uShade;
varying vec2 vUV, vLocal;
varying vec3 vN, vP, vW;
varying float vLift;
void main() {
  if (uShadow > 0.5) {
    vec2 d2 = abs(vLocal) - 0.5;
    float d = length(max(d2, 0.0)) + min(max(d2.x, d2.y), 0.0);
    float s = uSoft * (0.35 + 2.4 * vLift);
    float a = (1.0 - smoothstep(-s, s, d)) * uDark / (1.0 + 1.2 * vLift);
    gl_FragColor = vec4(uShade * a, a);
    return;
  }
  vec3 n = normalize(vN);
  vec3 base;
  if (gl_FrontFacing) {
    base = texture2D(uTex, vUV).rgb;
  } else {
    n = -n;
    base = vec3(0.95, 0.94, 0.915);
  }
  vec3 v = normalize(uEye - vP);
  float diff = max(dot(n, uLight), 0.0);
  float spec = pow(max(dot(n, normalize(uLight + v)), 0.0), 40.0) * 0.05;
  float fill = max(dot(n, vec3(0.6, -0.25, 0.76)), 0.0);
  float lamp = 1.0 - 0.13 * smoothstep(0.15, 1.0, length(vW.xy - vec2(-0.35, 0.45)));
  vec3 col = base * (0.5 + 0.62 * diff + 0.08 * fill) * lamp * vec3(1.0, 0.985, 0.955) + spec;
  float edge = min(min(vUV.x, 1.0 - vUV.x), min(vUV.y, 1.0 - vUV.y));
  col *= mix(0.82, 1.0, smoothstep(0.0, 0.0035, edge));
  gl_FragColor = vec4(min(col, 1.0), 1.0);
}`;

  // ---------- the renderer ----------
  function makeRenderer() {
    const canvas = document.createElement("canvas");
    canvas.className = "gl";
    canvas.setAttribute("aria-hidden", "true");
    const g = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!g) return null;

    const shader = (type, src) => {
      const s = g.createShader(type);
      g.shaderSource(s, src);
      g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s) || "shader");
      return s;
    };
    const prog = g.createProgram();
    g.attachShader(prog, shader(g.VERTEX_SHADER, VERT));
    g.attachShader(prog, shader(g.FRAGMENT_SHADER, FRAG));
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(prog) || "link");
    g.useProgram(prog);

    // a 48 x 48 grid is plenty for a sheet that only bends gently
    const N = 48;
    const uv = [];
    const idx = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) uv.push(i / N, j / N);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(uv), g.STATIC_DRAW);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), g.STATIC_DRAW);
    const aUV = g.getAttribLocation(prog, "aUV");
    g.enableVertexAttribArray(aUV);
    g.vertexAttribPointer(aUV, 2, g.FLOAT, false, 0, 0);

    const u = {};
    for (const n of ["uProj", "uView", "uWallM", "uRel", "uNormal", "uBend", "uWave", "uTime", "uShadow", "uMargin", "uWall", "uLightW", "uLight", "uTex", "uSoft", "uDark", "uEye", "uShade"])
      u[n] = g.getUniformLocation(prog, n);
    g.uniformMatrix4fv(u.uWallM, false, WALL_M);
    g.uniform3fv(u.uLightW, LIGHT);
    g.uniform3fv(u.uLight, LIGHT_CAM);
    g.uniform3fv(u.uShade, SHADE);
    g.uniform1f(u.uWall, WALL);
    g.uniform1f(u.uSoft, 0.045);
    g.uniform1f(u.uDark, 0.55);
    g.uniform1i(u.uTex, 0);
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    // the shadow takes the darkest value where it overlaps itself (mid-turn), instead of doubling up
    const minmax = g.getExtension("EXT_blend_minmax");
    g.clearColor(0, 0, 0, 0);
    const aniso = g.getExtension("EXT_texture_filter_anisotropic") || g.getExtension("WEBKIT_EXT_texture_filter_anisotropic");

    // Pictures become textures on a square canvas whose side is a power of two, so they can be mipmapped
    // and stay sharp when the sheet is turned away.
    const textures = new Map();
    const toTexture = (img) => {
      const n = SHEET * scene.clientWidth * dpr() > 1100 ? 2048 : 1024;
      const c = document.createElement("canvas");
      c.width = c.height = n;
      c.getContext("2d").drawImage(img, 0, 0, n, n);
      const t = g.createTexture();
      g.bindTexture(g.TEXTURE_2D, t);
      g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, c);
      g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      if (aniso) g.texParameterf(g.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, g.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      return t;
    };
    const load = (slug) => {
      if (!textures.has(slug))
        textures.set(
          slug,
          new Promise((ok, no) => {
            const img = new Image();
            img.decoding = "async";
            // ask for the picture in a way that lets WebGL use it even where the page and its files count as
            // different sites (as in a private preview inside Claude); on a normal site this changes nothing
            img.crossOrigin = "anonymous";
            img.onload = () => {
              try {
                ok(toTexture(img));
              } catch (e) {
                no(e);
              }
            };
            img.onerror = no;
            img.src = `img/${slug}.webp`;
          })
        );
      return textures.get(slug);
    };

    let box = null; // where the sheet is on screen, for clicks
    // yaw and pitch: how far the sheet has turned from hanging flat; lift: how far it has come off the wall
    const draw = (tex, yaw, pitch, flex, lift, time) => {
      const w = canvas.width, h = canvas.height;
      if (!w || !h) return;
      g.viewport(0, 0, w, h);
      g.clear(g.COLOR_BUFFER_BIT);
      // the camera stands back far enough that the sheet fills SHEET of the scene box
      const f = 1 / Math.tan(FOV / 2);
      const dist = (f * h) / (2 * (SHEET / BLEED) * Math.min(w, h));
      const proj = M.persp(FOV, w / h, 0.1, 40);
      const view = M.tr(0, 0, -dist);
      const rel = M.mul(M.tr(0, lift * 0.04, lift * LIFT), M.mul(M.ry(yaw), M.rx(pitch)));
      const model = M.mul(WALL_M, rel);
      g.uniformMatrix4fv(u.uProj, false, proj);
      g.uniformMatrix4fv(u.uView, false, view);
      g.uniformMatrix4fv(u.uRel, false, rel);
      g.uniformMatrix3fv(u.uNormal, false, [model[0], model[1], model[2], model[4], model[5], model[6], model[8], model[9], model[10]]);
      g.uniform3fv(u.uEye, [0, 0, dist]);
      g.uniform1f(u.uBend, 0.09 + flex);
      g.uniform1f(u.uWave, still ? 0 : 0.008);
      g.uniform1f(u.uTime, time);
      // the shadow on the wall first, then the sheet over it
      g.uniform1f(u.uShadow, 1);
      g.uniform1f(u.uMargin, 0.3);
      if (minmax) g.blendEquation(minmax.MAX_EXT);
      g.drawElements(g.TRIANGLES, idx.length, g.UNSIGNED_SHORT, 0);
      if (minmax) g.blendEquation(g.FUNC_ADD);
      g.uniform1f(u.uShadow, 0);
      g.uniform1f(u.uMargin, 0);
      g.bindTexture(g.TEXTURE_2D, tex);
      g.drawElements(g.TRIANGLES, idx.length, g.UNSIGNED_SHORT, 0);
      // the sheet's corners on screen, in the scene box's own measure (0 to 1 across it)
      const pv = M.mul(proj, M.mul(view, model));
      const xs = [], ys = [];
      for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
        const p = M.apply(pv, [x, y, 0, 1]);
        xs.push(((p[0] / p[3] + 1) / 2) * BLEED - (BLEED - 1) / 2);
        ys.push(((1 - p[1] / p[3]) / 2) * BLEED - (BLEED - 1) / 2);
      }
      box = { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
    };

    const size = () => {
      const w = Math.round(scene.clientWidth * BLEED * dpr());
      const h = Math.round(scene.clientHeight * BLEED * dpr());
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        return true;
      }
      return false;
    };

    scene.appendChild(canvas);
    return { canvas, load, draw, size, hit: (x, y) => !!box && x >= box.l && x <= box.r && y >= box.t && y <= box.b };
  }

  // ---------- motion ----------
  const s = { yaw: 0, pitch: 0, time: 0 };
  const ptr = { x: 0, y: 0 };
  let tex = null;
  let turn = null; // a turn in progress: { dir, start, to, tex, swapped }
  let raf = 0;
  let last = 0;
  let onScreen = true;
  let visible = !document.hidden;

  const frame = (now) => {
    raf = 0;
    if (!gl || !tex) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    s.time += dt;
    // a slow stir, like a sheet in the air of a room
    const sway = still ? 0 : Math.sin(s.time * 0.42) * 0.035;
    const nod = still ? 0 : Math.sin(s.time * 0.31 + 1) * 0.018;
    const k = still ? 1 : 1 - Math.exp(-dt * 4);
    s.yaw += (ptr.x * LEAN.yaw + sway - s.yaw) * k;
    s.pitch += (ptr.y * LEAN.pitch + nod - s.pitch) * k;
    let spin = 0, flex = 0, lift = 0;
    if (turn) {
      const p = Math.min(1, (now - turn.start) / TURN_MS);
      const e = ease(p);
      spin = turn.dir * Math.PI * 2 * e;
      flex = Math.sin(Math.PI * e) * 0.2;
      lift = Math.sin(Math.PI * e);
      // swap pictures while the plain back of the sheet faces us
      if (!turn.swapped && e >= 0.5) {
        turn.swapped = true;
        tex = turn.tex;
        at = turn.to;
        label(list[at]);
      }
      if (p >= 1) {
        turn = null;
        turns++;
        plan();
      }
    }
    gl.draw(tex, s.yaw + spin, s.pitch, flex, lift, s.time * 0.8);
    if (visible && (!still || turn)) raf = requestAnimationFrame(frame);
  };
  const kick = () => {
    if (!raf && gl && tex && visible) raf = requestAnimationFrame(frame);
  };

  // ---------- turning to another print ----------
  const plan = () => {
    clearTimeout(timer);
    if (auto && visible && list.length > 1) timer = setTimeout(() => (hovering || held ? plan() : go(1)), turns ? EVERY_MS : FIRST_MS);
  };
  const go = (dir) => {
    if (!list.length || turn) return;
    const to = (at + dir + list.length) % list.length;
    const p = list[to];
    if (!gl) {
      // no WebGL: just swap the picture
      at = to;
      plain(p);
      label(p);
      plan();
      return;
    }
    gl.load(p.slug)
      .then((t) => {
        if (turn || !gl) return;
        if (still) {
          tex = t;
          at = to;
          label(p);
          kick();
          return;
        }
        turn = { dir, start: performance.now(), to, tex: t, swapped: false };
        kick();
        gl.load(list[(to + 1) % list.length].slug).catch(() => {});
      })
      .catch(() => {});
  };
  const takeOver = (dir) => {
    auto = false;
    clearTimeout(timer);
    go(dir);
  };
  stage.querySelector(".turn.prev").addEventListener("click", () => takeOver(-1));
  stage.querySelector(".turn.next").addEventListener("click", () => takeOver(1));
  // no turning on its own while someone is using the controls with a keyboard
  stage.addEventListener("focusin", () => (held = true));
  stage.addEventListener("focusout", () => (held = false));

  // ---------- pointer: lean toward it, click to open, swipe to turn ----------
  if (fine && !still) {
    area.addEventListener("pointermove", (e) => {
      const r = scene.getBoundingClientRect();
      ptr.x = clamp((e.clientX - (r.left + r.width / 2)) / (area.clientWidth / 2), -1, 1);
      ptr.y = clamp((e.clientY - (r.top + r.height / 2)) / (area.clientHeight / 2), -1, 1);
      if (gl) {
        const over = gl.hit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
        scene.style.cursor = over ? "pointer" : "";
        hovering = over;
      }
      kick();
    });
    area.addEventListener("pointerleave", () => {
      ptr.x = ptr.y = 0;
      hovering = false;
    });
  }
  let down = null;
  let swiped = false;
  scene.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
  scene.addEventListener("pointerup", (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    down = null;
    swiped = Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2;
    if (swiped) takeOver(dx < 0 ? 1 : -1);
  });
  scene.addEventListener("click", (e) => {
    if (!gl || e.target.closest("a")) return; // the plain picture is a link of its own
    if (swiped) return void (swiped = false);
    const r = scene.getBoundingClientRect();
    if (!turn && gl.hit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)) location.href = cap.href;
  });

  // ---------- only work while the hero can be seen ----------
  const seen = () => {
    visible = onScreen && !document.hidden;
    if (visible) {
      kick();
      plan();
    } else clearTimeout(timer);
  };
  if ("IntersectionObserver" in window)
    new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      seen();
    }).observe(stage);
  document.addEventListener("visibilitychange", seen);

  // ---------- start ----------
  fetch("products.json")
    .then((r) => r.json())
    .then((data) => {
      const shown = data.posters.filter((p) => !p.hidden);
      const bySlug = new Map(shown.map((p) => [p.slug, p]));
      list = (data.hero || []).map((slug) => bySlug.get(slug)).filter(Boolean);
      if (!list.length) list = shown.slice(0, 6);
      const first = (fallback.getAttribute("href") || "").split("#")[1];
      at = Math.max(0, list.findIndex((p) => p.slug === first));
      label(list[at]);
      stage.classList.add("ready");
      try {
        gl = makeRenderer();
      } catch (e) {
        console.warn("KAMI: the 3D sheet is off, so the plain picture shows instead.", e);
        gl = null;
      }
      // without the 3D sheet, the picture only changes when someone asks (an instant swap every few seconds would jar)
      if (!gl) return void (auto = false);
      gl.size();
      new ResizeObserver(() => gl && gl.size() && kick()).observe(scene);
      gl.canvas.addEventListener("webglcontextlost", () => {
        // the graphics card gave up: go back to the plain picture of the print on the front
        gl = null;
        turn = null;
        plain(list[at]);
        stage.classList.remove("gl-on");
        auto = false;
        clearTimeout(timer);
      });
      gl.load(list[at].slug)
        .then((t) => {
          if (!gl) return;
          tex = t;
          kick();
          requestAnimationFrame(() => stage.classList.add("gl-on"));
          plan();
          if (list.length > 1) gl.load(list[(at + 1) % list.length].slug).catch(() => {});
        })
        .catch(() => {
          // the picture couldn't become a texture: keep the plain picture
          if (gl) gl.canvas.remove();
          gl = null;
          auto = false;
        });
    })
    .catch(() => {});
})();
