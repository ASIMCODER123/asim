// KAMI ink: the WebGL layer behind the pages, in plain WebGL2 with no libraries.
// It draws the prints in place of their <img> tags, runs a small fluid simulation of wet sumi ink that
// smudges the art under the pointer, drives the shop wall, flies a print from its card onto its page,
// and floods the screen with ink between pages (on its own canvas, above everything).
// app.js works without it: if createInk() returns null, the plain <img> tags simply stay visible.

const PAPER = [0xef / 255, 0xee / 255, 0xea / 255];
// Dark mode's page: an inkstone, slate grey. Art printed straight onto it turns to pale ink (uNeg).
const SLATE = [0x1b / 255, 0x1b / 255, 0x19 / 255];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeIn = (t) => t * t * t;
const now = () => performance.now();

// ---------- Shaders ----------

const VS_QUAD = `#version 300 es
in vec2 aPos;
uniform vec2 uTexel;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
void main() {
  vUv = aPos * 0.5 + 0.5;
  vL = vUv - vec2(uTexel.x, 0.0);
  vR = vUv + vec2(uTexel.x, 0.0);
  vT = vUv + vec2(0.0, uTexel.y);
  vB = vUv - vec2(0.0, uTexel.y);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 o;
`;

const FS_SPLAT = HEAD + `
uniform sampler2D uTarget;
uniform float uAspect;
uniform vec3 uColor;
uniform vec2 uPoint;
uniform float uRadius;
void main() {
  vec2 p = vUv - uPoint;
  p.x *= uAspect;
  vec3 s = exp(-dot(p, p) / uRadius) * uColor;
  o = vec4(texture(uTarget, vUv).xyz + s, 1.0);
}`;

const FS_ADVECT = HEAD + `
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uStep;
uniform vec2 uShift;
uniform float uDt;
uniform float uDiss;
void main() {
  vec2 coord = vUv - uDt * texture(uVelocity, vUv).xy * uStep - uShift;
  // what scrolls in from off screen is clean paper, not the edge pixels stretched
  vec2 inside = step(vec2(0.0), coord) * step(coord, vec2(1.0));
  o = texture(uSource, coord) * (inside.x * inside.y) / (1.0 + uDiss * uDt);
}`;

const FS_DIVERGENCE = HEAD + `
uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).x;
  float R = texture(uVelocity, vR).x;
  float T = texture(uVelocity, vT).y;
  float B = texture(uVelocity, vB).y;
  vec2 C = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) L = -C.x;
  if (vR.x > 1.0) R = -C.x;
  if (vT.y > 1.0) T = -C.y;
  if (vB.y < 0.0) B = -C.y;
  o = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`;

const FS_CURL = HEAD + `
uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).y;
  float R = texture(uVelocity, vR).y;
  float T = texture(uVelocity, vT).x;
  float B = texture(uVelocity, vB).x;
  o = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}`;

const FS_VORTICITY = HEAD + `
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float uCurlAmt;
uniform float uDt;
void main() {
  float L = texture(uCurl, vL).x;
  float R = texture(uCurl, vR).x;
  float T = texture(uCurl, vT).x;
  float B = texture(uCurl, vB).x;
  float C = texture(uCurl, vUv).x;
  vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  f /= length(f) + 0.0001;
  f *= uCurlAmt * C;
  f.y *= -1.0;
  vec2 v = texture(uVelocity, vUv).xy + f * uDt;
  o = vec4(clamp(v, vec2(-1000.0), vec2(1000.0)), 0.0, 1.0);
}`;

const FS_PRESSURE = HEAD + `
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  float d = texture(uDivergence, vUv).x;
  o = vec4((L + R + B + T - d) * 0.25, 0.0, 0.0, 1.0);
}`;

const FS_GRADIENT = HEAD + `
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  o = vec4(texture(uVelocity, vUv).xy - vec2(R - L, T - B), 0.0, 1.0);
}`;

const FS_SCALE = HEAD + `
uniform sampler2D uTex;
uniform float uValue;
void main() { o = uValue * texture(uTex, vUv); }`;

// Wet sumi on the page: density becomes ink, its slope catches a little light so it reads as liquid.
const FS_INK = HEAD + `
uniform sampler2D uDye;
uniform vec2 uDyeTexel;
uniform float uAmt;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  float d = texture(uDye, vUv).r;
  float a = 1.0 - exp(-max(d, 0.0) * 2.4);
  if (a < 0.002) { o = vec4(0.0); return; }
  float dx = texture(uDye, vUv + vec2(uDyeTexel.x, 0.0)).r - texture(uDye, vUv - vec2(uDyeTexel.x, 0.0)).r;
  float dy = texture(uDye, vUv + vec2(0.0, uDyeTexel.y)).r - texture(uDye, vUv - vec2(0.0, uDyeTexel.y)).r;
  vec3 n = normalize(vec3(-dx * 2.2, -dy * 2.2, 1.0));
  vec3 L = normalize(vec3(-0.5, 0.65, 0.9));
  float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 28.0);
  a *= 0.9 + 0.1 * hash(floor(gl_FragCoord.xy * 0.5));
  a = min(a * uAmt, 0.96);
  vec3 c = vec3(0.016, 0.015, 0.011) * a + vec3(spec * 0.42 * a);
  o = vec4(c, a);
}`;

const VS_PLANE = `#version 300 es
in vec2 aPos;
uniform vec2 uView;
uniform vec4 uRect;
uniform float uD;
uniform vec2 uRot;
uniform float uZ;
uniform vec2 uBow;
uniform float uCurl;
uniform float uSphere;
uniform float uScale;
out vec2 vUv;
out vec2 vSp;
out vec3 vW;
void main() {
  vUv = aPos;
  vec2 c = aPos - 0.5;
  vec3 p = vec3(c * uRect.zw * uScale, 0.0);
  p.x -= uBow.x * cos(c.y * 3.14159265);
  p.y -= uBow.y * cos(c.x * 3.14159265);
  p.z += uCurl * cos(c.x * 3.14159265) * cos(c.y * 3.14159265);
  float cy = cos(uRot.y), sy = sin(uRot.y);
  p = vec3(cy * p.x + sy * p.z, p.y, -sy * p.x + cy * p.z);
  float cx = cos(uRot.x), sx = sin(uRot.x);
  p = vec3(p.x, cx * p.y - sx * p.z, sx * p.y + cx * p.z);
  p.xy += uRect.xy + uRect.zw * 0.5 - uView * 0.5;
  p.z += uZ;
  p.z -= uSphere * dot(p.xy, p.xy) / uView.y;
  float s = uD / max(uD - p.z, 1.0);
  vec2 sp = p.xy * s + uView * 0.5;
  vSp = sp;
  vW = p;
  gl_Position = vec4(sp.x / uView.x * 2.0 - 1.0, 1.0 - sp.y / uView.y * 2.0, 0.0, 1.0);
}`;

const FS_PLANE = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vSp;
in vec3 vW;
uniform sampler2D uTex;
uniform sampler2D uVel;
uniform vec2 uImg;
uniform vec2 uBox;
uniform float uZoom;
uniform float uWet;
uniform vec2 uView;
uniform vec3 uPaper;
uniform float uMul;
uniform vec4 uFade;
uniform vec2 uPos;
uniform float uAlpha;
uniform float uLight;
uniform float uGrain;
uniform vec3 uLoupe;
uniform vec2 uLoupeUv;
uniform float uLoupeZ;
uniform float uDim;
uniform float uSoak;
uniform float uBlur;
uniform float uNeg;
out vec4 o;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  float ra = uBox.x / uBox.y;
  float ia = uImg.x / uImg.y;
  vec2 sc = ra > ia ? vec2(1.0, ia / ra) : vec2(ra / ia, 1.0);
  // uPos is the picture's object-position: which part of it shows when the box crops it
  vec2 uv = (vUv - 0.5) * sc / uZoom + 0.5 + (uPos - 0.5) * (1.0 - sc);
  if (uWet > 0.0) {
    vec2 v = texture(uVel, vec2(vSp.x / uView.x, 1.0 - vSp.y / uView.y)).xy;
    uv -= vec2(v.x, -v.y) * uWet / uBox * sc;
  }
  // A small negative bias keeps the picture crisp when it is drawn a little smaller than the file:
  // without it the graphics chip blends in the half-size copy and the ink lines go soft.
  // uBlur reads a coarser copy of the picture, which is a cheap soft blur (the cards that step back)
  vec3 c = texture(uTex, uv, -0.6 + uBlur).rgb;
  if (uLoupe.z > 0.0) {
    float d = length(vSp - uLoupe.xy);
    float lens = 1.0 - smoothstep(uLoupe.z - 1.5, uLoupe.z, d);
    if (lens > 0.0) {
      vec2 luv = uLoupeUv + (uv - uLoupeUv) / uLoupeZ;
      c = mix(c, texture(uTex, luv, -0.6).rgb, lens);
    }
    float ring = smoothstep(uLoupe.z - 3.5, uLoupe.z - 1.5, d) * (1.0 - smoothstep(uLoupe.z - 0.5, uLoupe.z + 1.0, d));
    c = mix(c, vec3(0.0), ring * 0.9);
  }
  if (uLight > 0.0) {
    vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
    if (n.z < 0.0) n = -n;
    vec3 L = normalize(vec3(-0.45, -0.65, 0.9));
    float k = dot(n, L) - L.z;
    float sheen = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 16.0);
    c *= 1.0 + k * 1.6 * uLight;
    c += sheen * 0.045 * uLight;
  }
  if (uGrain > 0.0) c *= 1.0 - uGrain * hash(floor(vUv * uBox * 1.25));
  c = mix(c, uPaper, uSoak);
  c = clamp(c * (1.0 - uDim), 0.0, 1.0);
  float a = uAlpha;
  if (uFade.x > 0.0) a *= smoothstep(0.0, uFade.x, vUv.x);
  if (uFade.y > 0.0) a *= smoothstep(0.0, uFade.y, vUv.y);
  if (uFade.z > 0.0) a *= smoothstep(0.0, uFade.z, 1.0 - vUv.x);
  if (uFade.w > 0.0) a *= smoothstep(0.0, uFade.w, 1.0 - vUv.y);
  if (uMul > 0.5 && uNeg > 0.5) {
    // dark mode: the same art as pale ink on the slate, its white left empty
    float k = 1.0 - min(min(c.r, c.g), c.b);
    o = vec4(vec3(0.937, 0.933, 0.918) * k * a, k * a);
  } else if (uMul > 0.5) {
    // printed straight onto the page's paper: white in the art leaves the canvas empty, the ink multiplies exactly
    float m = min(min(c.r, c.g), c.b);
    o = vec4(uPaper * (c - m) * a, (1.0 - m) * a);
  } else {
    o = vec4(c * a, a);
  }
}`;

// A soft shadow under a sheet: a blurred rectangle of warm ink, tinted like the paper it falls on.
const FS_SHADOW = `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec2 uBox;
uniform vec2 uHalf;
uniform float uBlur;
uniform float uA;
out vec4 o;
void main() {
  vec2 p = (vUv - 0.5) * uBox;
  vec2 q = abs(p) - uHalf;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float a = uA * (1.0 - smoothstep(-uBlur, uBlur, d));
  o = vec4(vec3(0.075, 0.06, 0.032) * a, a);
}`;

// The flood: ink blooms out from a point with a ragged, bleeding edge, then falls away down the screen.
const FS_FLOOD = `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec2 uRes;
uniform vec2 uO;
uniform float uP;
uniform float uD;
uniform float uSeed;
out vec4 o;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 17.0; a *= 0.5; }
  return s;
}
void main() {
  float asp = uRes.x / uRes.y;
  vec2 p = vec2(vUv.x * asp, vUv.y);
  vec2 c = vec2(uO.x * asp, uO.y);
  float r = length(p - c);
  float maxR = length(vec2(max(uO.x, 1.0 - uO.x) * asp, max(uO.y, 1.0 - uO.y))) + 0.3;
  float R = uP * maxR;
  float wob = (fbm(p * 3.1 + uSeed) - 0.5) * 0.42 + (fbm(p * 12.0 - uSeed) - 0.5) * 0.09;
  float e = R - r + wob * smoothstep(0.0, 0.3, uP);
  float ink = smoothstep(-0.003, 0.003, e);
  float halo = smoothstep(-0.07, 0.0, e) * (1.0 - ink) * 0.4 * fbm(p * 22.0 + uSeed);
  float drop = step(0.8, n(p * 44.0 + uSeed * 3.0)) * smoothstep(-0.14, -0.03, e) * (1.0 - ink) * (1.0 - uP);
  float a = max(max(ink, halo), drop);
  if (uP >= 1.0) a = 1.0;
  if (uD > 0.0) {
    float y = 1.0 - vUv.y;
    float drip = fbm(vec2(p.x * 7.0, uSeed)) * 0.22 + pow(n(vec2(p.x * 26.0, uSeed + 4.0)), 4.0) * 0.5;
    float edge = uD * 1.8 - y - drip;
    a *= 1.0 - smoothstep(0.0, 0.005, edge);
  }
  o = vec4(0.0, 0.0, 0.0, a);
}`;

const VS_FLOOD = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

// ---------- Small WebGL helpers ----------

function compile(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, "aPos");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
  const u = {};
  const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(p, i);
    u[info.name] = gl.getUniformLocation(p, info.name);
  }
  return { p, u };
}

function quad(gl) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  return vao;
}

// A plane: a grid of points from 0 to 1, so the vertex shader can bend it.
function grid(gl, n) {
  const pts = [];
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) pts.push(x / n, y / n);
  const idx = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const a = y * (n + 1) + x, b = a + 1, c = a + n + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, count: idx.length };
}

// ---------- The flood (its own canvas, above the page) ----------

function makeFlood(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  let prog;
  try { prog = compile(gl, VS_FLOOD, FS_FLOOD); } catch (e) { return null; }
  const vao = quad(gl);
  const st = { p: 0, d: 0, ox: 0.5, oy: 0.5, seed: Math.random() * 100 };
  let raf = 0;
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  };
  const draw = () => {
    size();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (st.p <= 0 && st.d <= 0) return;
    gl.useProgram(prog.p);
    gl.uniform2f(prog.u.uRes, canvas.width, canvas.height);
    gl.uniform2f(prog.u.uO, st.ox, st.oy);
    gl.uniform1f(prog.u.uP, st.p);
    gl.uniform1f(prog.u.uD, st.d);
    gl.uniform1f(prog.u.uSeed, st.seed);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const run = (ms, f) => new Promise((resolve) => {
    cancelAnimationFrame(raf);
    const t0 = now();
    const tick = () => {
      const t = clamp((now() - t0) / ms, 0, 1);
      f(t);
      draw();
      if (t < 1) raf = requestAnimationFrame(tick);
      else resolve();
    };
    tick();
  });
  return {
    // Ink blooms from (x, y) until the whole screen is black.
    cover(x, y, ms = 520) {
      st.ox = x / innerWidth; st.oy = 1 - y / innerHeight; st.d = 0; st.seed = Math.random() * 100;
      return run(ms, (t) => { st.p = easeOut(t); });
    },
    // The screen is black right now (used while the first page loads).
    hold() { cancelAnimationFrame(raf); st.p = 1; st.d = 0; draw(); },
    // The ink falls away down the screen, top first.
    uncover(ms = 640) {
      st.seed = Math.random() * 100;
      return run(ms, (t) => { st.p = 1; st.d = easeIn(t) * 0.999 + (t >= 1 ? 0.001 : 0); }).then(() => { st.p = 0; st.d = 0; draw(); });
    },
  };
}

// ---------- The engine ----------

export function createInk({ canvas, floodCanvas, reduce = false, fine = true, beforeFrame, onLost }) {
  // On sharp (2x and up) screens the edges are already fine, so skip multisampling: it would cost the
  // graphics chip four times the work on every frame of scrolling for no visible gain.
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: (devicePixelRatio || 1) < 1.75, powerPreference: "high-performance" });
  if (!gl) return null;
  const flood = makeFlood(floodCanvas);
  if (!flood) return null;

  let P;
  try {
    P = {
      plane: compile(gl, VS_PLANE, FS_PLANE),
      shadow: compile(gl, VS_PLANE, FS_SHADOW),
      splat: compile(gl, VS_QUAD, FS_SPLAT),
      advect: compile(gl, VS_QUAD, FS_ADVECT),
      divergence: compile(gl, VS_QUAD, FS_DIVERGENCE),
      curl: compile(gl, VS_QUAD, FS_CURL),
      vorticity: compile(gl, VS_QUAD, FS_VORTICITY),
      pressure: compile(gl, VS_QUAD, FS_PRESSURE),
      gradient: compile(gl, VS_QUAD, FS_GRADIENT),
      scale: compile(gl, VS_QUAD, FS_SCALE),
      ink: compile(gl, VS_QUAD, FS_INK),
    };
  } catch (e) {
    console.warn("ink: shaders failed", e);
    return null;
  }
  const QUAD = quad(gl);
  const GRID = grid(gl, 24);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");

  // A 1x1 black texture stands in for the fluid when it is off.
  const still = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, still);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));

  // ---------- Viewport ----------
  const mobile = !fine || Math.min(screen.width, screen.height) < 700;
  const dprCap = mobile ? 2 : 2;
  let W = 1, H = 1, dpr = 1, persp = 1400;
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, dprCap);
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    if (w === W && h === H && canvas.width === Math.round(w * dpr)) return false;
    W = w; H = h;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    persp = Math.max(H, 800) * 1.6;
    if (fluid) fluid.resize();
    return true;
  };

  // ---------- Textures ----------
  const cache = new Map();
  let dirty = true;
  const upload = (rec, src) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    rec.tex = t;
    rec.w = src.naturalWidth || src.width;
    rec.h = src.naturalHeight || src.height;
    rec.ok = true;
    dirty = true;
  };
  // Loads a picture once and keeps it as a texture. `el` may be the page's own <img>, to avoid a second download.
  const abs = (url) => new URL(url, document.baseURI).href;
  const texture = (url, el) => {
    url = abs(url);
    let rec = cache.get(url);
    if (rec) return rec;
    rec = { url, ok: false, tex: null, w: 1, h: 1, img: null, dark: null };
    cache.set(url, rec);
    const img = el && el.complete && el.naturalWidth && (el.currentSrc || el.src) === url ? el : new Image();
    rec.img = img;
    rec.p = (img === el ? Promise.resolve() : new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.decoding = "async"; img.src = url; }))
      .then(() => (img.decode ? img.decode().catch(() => {}) : null))
      .then(() => { if (cache.get(url) === rec) upload(rec, img); })
      .catch(() => { rec.failed = true; });
    return rec;
  };
  // A small grey copy of a picture, so the pointer can tell how much wet ink sits under it.
  const darkness = (rec) => {
    if (rec.dark || !rec.ok || !rec.img) return rec.dark;
    try {
      const w = 160, h = Math.max(1, Math.round((160 * rec.h) / rec.w));
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const x = c.getContext("2d", { willReadFrequently: true });
      x.drawImage(rec.img, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h).data;
      const g = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) g[i] = 255 - (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11);
      rec.dark = { w, h, g };
    } catch (e) { rec.dark = { w: 1, h: 1, g: new Uint8Array(1) }; }
    return rec.dark;
  };

  // ---------- Fluid: wet sumi ink ----------
  let fluid = null;
  const cbf = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
  if (cbf && !reduce) {
    try { fluid = makeFluid(); } catch (e) { console.warn("ink: no fluid", e); fluid = null; }
  }

  function makeFluid() {
    const SIM = mobile ? 96 : 128;
    const DYE = mobile ? 384 : 640;
    const target = (w, h) => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("fbo");
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { tex, fbo, w, h, free() { gl.deleteTexture(tex); gl.deleteFramebuffer(fbo); } };
    };
    const pair = (w, h) => {
      let a = target(w, h), b = target(w, h);
      return { get read() { return a; }, get write() { return b; }, swap() { const t = a; a = b; b = t; }, w, h, free() { a.free(); b.free(); } };
    };
    const dims = (base) => {
      const ar = W / H;
      return ar >= 1 ? [Math.round(base * ar), base] : [base, Math.round(base / ar)];
    };
    let vel, dye, pres, div, curl;
    const build = () => {
      [vel, dye, pres, div, curl].forEach((t) => t && t.free());
      const [sw, sh] = dims(SIM), [dw, dh] = dims(DYE);
      vel = pair(sw, sh); dye = pair(dw, dh); pres = pair(sw, sh);
      div = target(sw, sh); curl = target(sw, sh);
    };
    build();
    const blit = (dst) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fbo : null);
      gl.viewport(0, 0, dst ? dst.w : canvas.width, dst ? dst.h : canvas.height);
      gl.bindVertexArray(QUAD);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const use = (prog, w, h) => {
      gl.useProgram(prog.p);
      if (prog.u.uTexel) gl.uniform2f(prog.u.uTexel, 1 / w, 1 / h);
      return prog.u;
    };
    const bind = (unit, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); return unit; };
    const splats = [];
    let lastW = W, lastH = H;
    return {
      get vel() { return vel.read.tex; },
      get dye() { return dye; },
      splat(x, y, dx, dy, amt) { splats.push([x, y, dx, dy, amt]); },
      resize() {
        if (Math.abs(W / H - lastW / lastH) > 0.02) { build(); }
        lastW = W; lastH = H;
      },
      clear() {
        for (const t of [vel.read, vel.write, dye.read, dye.write, pres.read, pres.write]) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
          gl.viewport(0, 0, t.w, t.h);
          gl.clearColor(0, 0, 0, 1);
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        splats.length = 0;
      },
      step(dt, shiftPx) {
        gl.disable(gl.BLEND);
        const sw = vel.w, sh = vel.h;
        // pointer strokes: push the water, and drop ink where there is ink to pick up
        for (const [x, y, dx, dy, amt] of splats) {
          const px = x / W, py = 1 - y / H;
          const force = 5200;
          let u = use(P.splat, sw, sh);
          gl.uniform1i(u.uTarget, bind(0, vel.read.tex));
          gl.uniform1f(u.uAspect, W / H);
          gl.uniform2f(u.uPoint, px, py);
          gl.uniform3f(u.uColor, (dx / W) * force, (-dy / H) * force, 0);
          gl.uniform1f(u.uRadius, (mobile ? 0.0045 : 0.0022));
          blit(vel.write); vel.swap();
          if (amt > 0) {
            u = use(P.splat, dye.w, dye.h);
            gl.uniform1i(u.uTarget, bind(0, dye.read.tex));
            gl.uniform1f(u.uAspect, W / H);
            gl.uniform2f(u.uPoint, px, py);
            gl.uniform3f(u.uColor, amt, 0, 0);
            gl.uniform1f(u.uRadius, (mobile ? 0.0016 : 0.0009));
            blit(dye.write); dye.swap();
          }
        }
        splats.length = 0;
        let u = use(P.curl, sw, sh);
        gl.uniform1i(u.uVelocity, bind(0, vel.read.tex));
        blit(curl);
        u = use(P.vorticity, sw, sh);
        gl.uniform1i(u.uVelocity, bind(0, vel.read.tex));
        gl.uniform1i(u.uCurl, bind(1, curl.tex));
        gl.uniform1f(u.uCurlAmt, 24);
        gl.uniform1f(u.uDt, dt);
        blit(vel.write); vel.swap();
        u = use(P.divergence, sw, sh);
        gl.uniform1i(u.uVelocity, bind(0, vel.read.tex));
        blit(div);
        u = use(P.scale, sw, sh);
        gl.uniform1i(u.uTex, bind(0, pres.read.tex));
        gl.uniform1f(u.uValue, 0.8);
        blit(pres.write); pres.swap();
        u = use(P.pressure, sw, sh);
        gl.uniform1i(u.uDivergence, bind(1, div.tex));
        for (let i = 0; i < (mobile ? 12 : 20); i++) {
          gl.uniform1i(u.uPressure, bind(0, pres.read.tex));
          blit(pres.write); pres.swap();
        }
        u = use(P.gradient, sw, sh);
        gl.uniform1i(u.uPressure, bind(0, pres.read.tex));
        gl.uniform1i(u.uVelocity, bind(1, vel.read.tex));
        blit(vel.write); vel.swap();
        // carry the water and the ink along; scrolling moves them with the page
        const shift = shiftPx / H;
        u = use(P.advect, sw, sh);
        gl.uniform2f(u.uStep, 1 / sw, 1 / sh);
        gl.uniform2f(u.uShift, 0, shift);
        gl.uniform1f(u.uDt, dt);
        gl.uniform1i(u.uVelocity, bind(0, vel.read.tex));
        gl.uniform1i(u.uSource, bind(1, vel.read.tex));
        gl.uniform1f(u.uDiss, 0.9);
        blit(vel.write); vel.swap();
        u = use(P.advect, dye.w, dye.h);
        gl.uniform2f(u.uStep, 1 / sw, 1 / sh);
        gl.uniform2f(u.uShift, 0, shift);
        gl.uniform1f(u.uDt, dt);
        gl.uniform1i(u.uVelocity, bind(0, vel.read.tex));
        gl.uniform1i(u.uSource, bind(1, dye.read.tex));
        gl.uniform1f(u.uDiss, 0.75);
        blit(dye.write); dye.swap();
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      },
      // Paint the ink over the page (the canvas is already bound and blending is on).
      draw(amt) {
        const u = use(P.ink, dye.w, dye.h);
        gl.uniform1i(u.uDye, bind(0, dye.read.tex));
        gl.uniform2f(u.uDyeTexel, 1 / dye.w, 1 / dye.h);
        gl.uniform1f(u.uAmt, amt);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.bindVertexArray(QUAD);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
    };
  }

  // ---------- Planes: the page's pictures ----------
  let planes = [];
  let tone = "paper";
  let dark = false;
  const ptr = { x: -1, y: -1, on: false, type: "mouse" };
  let wetZones = [];

  const kinds = {
    art: { wet: 1, mul: 1, grain: 0, light: 0 },
    card: { wet: 0.55, mul: 0, grain: 0.035, light: 0 },
    sheet: { wet: 0, mul: 0, grain: 0.04, light: 1 },
  };

  // Where a cropped picture is anchored, from its CSS object-position ("50% 70%" -> [0.5, 0.7])
  const posOf = (el) => {
    const m = /(-?[\d.]+)%\s+(-?[\d.]+)%/.exec(getComputedStyle(el).objectPosition || "");
    return m ? [clamp(+m[1] / 100, 0, 1), clamp(+m[2] / 100, 0, 1)] : [0.5, 0.5];
  };

  const scan = (root) => {
    for (const el of root.querySelectorAll("img[data-gl]")) {
      if (planes.some((p) => p.el === el)) continue;
      const kind = kinds[el.dataset.gl] ? el.dataset.gl : "card";
      // On touch screens the page scrolls on its own thread and a picture drawn in WebGL trails it by a
      // frame or two, so the small cards stay plain, perfectly still <img> tags there.
      if (kind === "card" && !fine) continue;
      const src = abs(el.currentSrc || el.src);
      const pl = {
        el, kind, src,
        low: el.dataset.low ? abs(el.dataset.low) : null,
        fade: el.dataset.fade ? el.dataset.fade.split(",").map(Number) : [0, 0, 0, 0],
        pos: posOf(el),
        loupe: "loupe" in el.dataset && fine,
        r: null, bowX: 0, bowY: 0, hover: 0, soak: 0, zoom: 1, rx: 0, ry: 0, alpha: 1, hold: false, shown: false, enter: 0,
        link: el.closest("a"), list: el.closest("ol, ul"),
      };
      if (el.complete && el.naturalWidth) texture(src, el);
      // (Before it loads, a picture with a srcset doesn't know yet which file it will pick, so ask again
      // once it has: otherwise the biggest file would be fetched a second time just for WebGL.)
      else el.addEventListener("load", () => { pl.src = abs(el.currentSrc || el.src); texture(pl.src, el); }, { once: true });
      if (pl.low) texture(pl.low);
      planes.push(pl);
    }
    wetZones = [...document.querySelectorAll("[data-wet]")];
    dirty = true;
  };

  // Drop the old page's planes; free the big pictures nobody needs now.
  const clear = () => {
    for (const pl of planes) pl.el.classList.remove("gl-on");
    planes = [];
    fade = null;
    if (fluid) fluid.clear();
    dirty = true;
  };
  const evict = () => {
    const keep = new Set();
    for (const pl of planes) { keep.add(pl.src); if (pl.low) keep.add(pl.low); }
    if (flight) keep.add(flight.rec.url);
    for (const [url, rec] of cache) {
      if (keep.has(url) || /-sm\.webp$/.test(url) || !rec.ok) continue;
      if (wall.on) continue;
      gl.deleteTexture(rec.tex);
      cache.delete(url);
    }
  };

  // ---------- Pointer and scroll ----------
  let busyUntil = 0;
  const wake = (ms = 1200) => { busyUntil = Math.max(busyUntil, now() + ms); };
  let simUntil = 0;
  const inZone = (x, y) => {
    for (const z of wetZones) {
      const r = z.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return z;
    }
    return null;
  };
  const inkUnder = (x, y) => {
    for (const pl of planes) {
      if (pl.kind !== "art" || !pl.r) continue;
      const r = pl.r;
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      const rec = cache.get(pl.src);
      const d = rec && darkness(rec);
      if (!d) return 0;
      const ra = r.width / r.height, ia = rec.w / rec.h;
      const sx = ra > ia ? 1 : ra / ia, sy = ra > ia ? ia / ra : 1;
      const u = ((x - r.left) / r.width - 0.5) * sx + 0.5 + (pl.pos[0] - 0.5) * (1 - sx);
      const v = ((y - r.top) / r.height - 0.5) * sy + 0.5 + (pl.pos[1] - 0.5) * (1 - sy);
      const i = clamp(Math.floor(v * d.h), 0, d.h - 1) * d.w + clamp(Math.floor(u * d.w), 0, d.w - 1);
      const fadeL = pl.fade[0] ? clamp((x - r.left) / r.width / pl.fade[0], 0, 1) : 1;
      return (d.g[i] / 255) * fadeL;
    }
    return 0;
  };
  const move = (x, y, type) => {
    ptr.type = type;
    if (!ptr.on) { ptr.x = x; ptr.y = y; ptr.on = true; wake(); return; }
    const dx = x - ptr.x, dy = y - ptr.y;
    ptr.x = x; ptr.y = y;
    wake();
    if (!fluid || dx * dx + dy * dy < 0.5) return;
    let amt = 0;
    if (tone === "paper") {
      const z = inZone(x, y);
      if (z) {
        const speed = Math.min(1, Math.hypot(dx, dy) / 22);
        const art = inkUnder(x, y);
        amt = (z.dataset.wet === "strong" ? 0.42 : 0.07 + art * 1.35) * speed;
      }
    }
    fluid.splat(x, y, dx, dy, amt);
    simUntil = now() + 7000;
  };
  addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") move(e.clientX, e.clientY, e.pointerType); }, { passive: true });
  addEventListener("pointerdown", (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; ptr.type = e.pointerType; wake(); }, { passive: true });
  addEventListener("touchmove", (e) => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY, "touch"); }, { passive: true });
  addEventListener("touchend", () => { ptr.on = false; }, { passive: true });
  document.addEventListener("pointerleave", () => { ptr.on = false; wake(); });
  addEventListener("scroll", () => wake(), { passive: true });
  addEventListener("focusin", () => wake());
  addEventListener("focusout", () => wake());
  addEventListener("resize", () => { for (const pl of planes) pl.pos = posOf(pl.el); wake(); dirty = true; });

  // ---------- The shop wall ----------
  const wall = makeWall();

  function makeWall() {
    const w = {
      on: false, host: null, list: [], pan: { x: 0, y: 0 }, vel: { x: 0, y: 0 }, drag: null, sphere: 0.1, zoom: 1,
      hover: null, focus: null, label: null, ring: null, hint: null, onOpen: null, t0: 0, tiles: [], target: null,
    };
    const size = () => {
      const cell = mobile ? clamp(W * 0.4, 130, 220) : clamp(H * 0.27, 170, 320);
      return { cell, pitch: cell * 1.26 };
    };
    // Which print sits in column i, row j: neighbours never repeat.
    const pick = (i, j) => w.list[(((i * 3 + j * 5) % w.list.length) + w.list.length) % w.list.length];
    const project = (x, y) => {
      // the same bend the vertex shader applies, for hit testing
      const z = -w.sphere * (x * x + y * y) / H;
      const s = persp / (persp - z);
      return [x * s + W / 2, y * s + H / 2];
    };
    const layout = () => {
      const { cell, pitch } = size();
      const out = [];
      const cx = W / 2, cy = H / 2;
      const i0 = Math.floor((-w.pan.x - pitch * 2) / pitch), i1 = Math.ceil((W - w.pan.x + pitch * 2) / pitch);
      for (let i = i0; i <= i1; i++) {
        const off = (i & 1) ? pitch / 2 : 0;
        const j0 = Math.floor((-w.pan.y - off - pitch * 2) / pitch), j1 = Math.ceil((H - w.pan.y - off + pitch * 2) / pitch);
        for (let j = j0; j <= j1; j++) {
          const x = i * pitch + w.pan.x, y = j * pitch + off + w.pan.y;
          // zoom around the screen centre
          const zx = (x - cx) * w.zoom + cx, zy = (y - cy) * w.zoom + cy, zs = cell * w.zoom;
          const p = pick(i, j);
          const d = Math.hypot(zx + zs / 2 - cx, zy + zs / 2 - cy);
          out.push({ i, j, p, x: zx, y: zy, s: zs, d });
        }
      }
      return out;
    };
    const screenBox = (t) => {
      const a = project(t.x - W / 2, t.y - H / 2), b = project(t.x + t.s - W / 2, t.y + t.s - H / 2);
      const c = project(t.x + t.s - W / 2, t.y - H / 2), d = project(t.x - W / 2, t.y + t.s - H / 2);
      const xs = [a[0], b[0], c[0], d[0]], ys = [a[1], b[1], c[1], d[1]];
      return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
    };
    const hit = (x, y) => {
      for (const t of w.tiles) {
        const b = screenBox(t);
        if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) return t;
      }
      return null;
    };
    const showLabel = (t, x, y) => {
      if (!w.label) return;
      if (!t) { w.label.classList.remove("on"); return; }
      w.label.querySelector("b").textContent = t.p.title;
      w.label.querySelector("span").textContent = `No. ${t.p.no}, ${t.p.price}`;
      const lw = w.label.offsetWidth, lh = w.label.offsetHeight;
      const lx = clamp(x + 18, 8, W - lw - 8), ly = clamp(y + 18, 8, H - lh - 8);
      w.label.style.transform = `translate(${lx}px, ${ly}px)`;
      w.label.classList.add("on");
    };
    const down = (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      w.host.setPointerCapture(e.pointerId);
      w.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: now(), moved: 0 };
      w.vel.x = w.vel.y = 0;
      w.target = null;
      w.host.classList.add("dragging");
      wake(2000);
    };
    const moveW = (e) => {
      if (w.drag && e.pointerId === w.drag.id) {
        const dx = e.clientX - w.drag.x, dy = e.clientY - w.drag.y;
        w.drag.x = e.clientX; w.drag.y = e.clientY;
        w.drag.moved += Math.abs(dx) + Math.abs(dy);
        w.pan.x += dx / w.zoom; w.pan.y += dy / w.zoom;
        w.vel.x = lerp(w.vel.x, dx, 0.6); w.vel.y = lerp(w.vel.y, dy, 0.6);
        if (w.drag.moved > 8 && w.hint) w.hint.classList.add("gone");
        showLabel(null);
      } else if (e.pointerType === "mouse") {
        const t = hit(e.clientX, e.clientY);
        w.hover = t ? `${t.i},${t.j}` : null;
        showLabel(t, e.clientX, e.clientY);
      }
      wake(2000);
    };
    const up = (e) => {
      if (!w.drag || e.pointerId !== w.drag.id) return;
      const click = w.drag.moved < 8 && now() - w.drag.t < 500;
      w.drag = null;
      w.host.classList.remove("dragging");
      if (reduce) { w.vel.x = w.vel.y = 0; }
      if (click) {
        const t = hit(e.clientX, e.clientY);
        if (t && w.onOpen) {
          const b = screenBox(t);
          w.onOpen(t.p.slug, { left: b.left, top: b.top, width: b.right - b.left, height: b.bottom - b.top }, texture(t.p.src).url);
        }
      }
      wake(2500);
    };
    const wheel = (e) => {
      e.preventDefault();
      const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1;
      const dx = (e.shiftKey ? e.deltaY : e.deltaX) * k, dy = (e.shiftKey ? 0 : e.deltaY) * k;
      w.vel.x = lerp(w.vel.x, -dx * 0.35, 0.5);
      w.vel.y = lerp(w.vel.y, -dy * 0.35, 0.5);
      if (reduce) { w.pan.x -= dx; w.pan.y -= dy; w.vel.x = w.vel.y = 0; }
      if (w.hint) w.hint.classList.add("gone");
      showLabel(null);
      wake(2000);
    };
    const leave = () => { w.hover = null; showLabel(null); };
    const key = (e) => {
      const step = size().pitch;
      const m = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
      if (!m || e.target !== w.host) return;
      e.preventDefault();
      w.target = { x: w.pan.x + m[0], y: w.pan.y + m[1] };
      wake(1500);
    };
    return {
      get on() { return w.on; },
      start(o) {
        w.on = true; w.host = o.host; w.label = o.label; w.ring = o.ring; w.hint = o.hint; w.onOpen = o.onOpen;
        w.list = o.posters.map((p) => ({ ...p, src: abs(o.src(p.slug)) }));
        w.list.forEach((p) => texture(p.src));
        const { pitch } = size();
        w.pan.x = W / 2 - pitch * 0.5 - size().cell / 2;
        w.pan.y = H / 2 - size().cell / 2 - pitch * 0.25;
        w.vel.x = w.vel.y = 0; w.zoom = 1; w.sphere = 0.1; w.t0 = now(); w.target = null;
        w.host.addEventListener("pointerdown", down);
        w.host.addEventListener("pointermove", moveW);
        w.host.addEventListener("pointerup", up);
        w.host.addEventListener("pointercancel", up);
        w.host.addEventListener("wheel", wheel, { passive: false });
        w.host.addEventListener("pointerleave", leave);
        w.host.addEventListener("keydown", key);
        wake(1600);
      },
      stop() {
        if (!w.on) return;
        w.on = false;
        const h = w.host;
        h.removeEventListener("pointerdown", down);
        h.removeEventListener("pointermove", moveW);
        h.removeEventListener("pointerup", up);
        h.removeEventListener("pointercancel", up);
        h.removeEventListener("wheel", wheel);
        h.removeEventListener("pointerleave", leave);
        h.removeEventListener("keydown", key);
        if (w.ring) w.ring.classList.remove("on");
        showLabel(null);
        w.tiles = [];
        dirty = true;
      },
      // Keyboard: glide to the nearest copy of this print and ring it.
      focus(slug) {
        w.focus = slug;
        if (!slug) { if (w.ring) w.ring.classList.remove("on"); return; }
        let best = null;
        for (const t of w.tiles) if (t.p.slug === slug && (!best || t.d < best.d)) best = t;
        if (best) {
          const { cell } = size();
          w.target = { x: w.pan.x + (W / 2 - (best.x + best.s / 2)) / w.zoom, y: w.pan.y + (H / 2 - (best.y + best.s / 2)) / w.zoom };
          w.focusKey = `${best.i},${best.j}`;
          void cell;
        }
        wake(1500);
      },
      rect(slug) {
        let best = null;
        for (const t of w.tiles) if (t.p.slug === slug && (!best || t.d < best.d)) best = t;
        if (!best) return null;
        const b = screenBox(best);
        return { left: b.left, top: b.top, width: b.right - b.left, height: b.bottom - b.top };
      },
      update(dt) {
        if (!w.on) return false;
        const speed = Math.hypot(w.vel.x, w.vel.y);
        if (w.target) {
          w.pan.x = lerp(w.pan.x, w.target.x, reduce ? 1 : 0.14);
          w.pan.y = lerp(w.pan.y, w.target.y, reduce ? 1 : 0.14);
          if (Math.hypot(w.pan.x - w.target.x, w.pan.y - w.target.y) < 0.5) w.target = null;
        } else if (!w.drag) {
          w.pan.x += w.vel.x / w.zoom; w.pan.y += w.vel.y / w.zoom;
          w.vel.x *= 0.93; w.vel.y *= 0.93;
          if (Math.abs(w.vel.x) < 0.02) w.vel.x = 0;
          if (Math.abs(w.vel.y) < 0.02) w.vel.y = 0;
        }
        const live = w.drag ? Math.min(1, speed / 24) : Math.min(1, speed / 30);
        w.sphere = lerp(w.sphere, reduce ? 0.1 : 0.1 + live * 0.55, 0.12);
        w.zoom = lerp(w.zoom, reduce ? 1 : (w.drag ? 0.93 : 1) - live * 0.05, 0.1);
        w.tiles = layout();
        if (w.ring && w.focus) {
          const t = w.tiles.find((x) => `${x.i},${x.j}` === w.focusKey) || null;
          if (t) {
            const b = screenBox(t);
            Object.assign(w.ring.style, { transform: `translate(${b.left}px, ${b.top}px)`, width: `${b.right - b.left}px`, height: `${b.bottom - b.top}px` });
            w.ring.classList.add("on");
          }
        }
        return speed > 0.05 || !!w.drag || !!w.target || now() - w.t0 < 1400;
      },
      draw(u, fk = 1) {
        const t0 = w.t0;
        for (const t of w.tiles) {
          const rec = cache.get(t.p.src);
          if (!rec || !rec.ok) continue;
          // the wall develops outward from the centre as you arrive
          const delay = Math.min(t.d / Math.hypot(W, H), 1) * 600;
          const k = reduce ? 1 : easeOut(clamp((now() - t0 - delay) / 600, 0, 1));
          if (k <= 0) continue;
          const hov = w.hover === `${t.i},${t.j}` ? 1 : 0;
          const s = t.s * (0.9 + 0.1 * k);
          planeDraw(u, rec, { left: t.x + (t.s - s) / 2, top: t.y + (t.s - s) / 2, width: s, height: s }, {
            alpha: k * fk, sphere: w.sphere, zoom: 1 + hov * 0.06, grain: 0.035, dim: w.hover && !hov ? 0.12 : 0,
          });
        }
      },
    };
  }

  // ---------- Flight: a print lifts off its card and lands on its page ----------
  let flight = null;
  const fly = {
    // from: a screen rectangle; url: the picture already loaded for that card
    start(from, url) {
      url = abs(url);
      const rec = texture(url);
      if (!rec.ok) return null;
      flight = { rec, from, to: null, el: null, t0: 0, ms: 900, done: null, pos: { ...from } };
      for (const pl of planes) if (pl.src === url || pl.low === url) pl.hold = true;
      wake(3000);
      return {
        to(el) {
          return new Promise((resolve) => {
            if (!flight) return resolve();
            flight.el = el;
            el.classList.add("gl-on");
            flight.t0 = now();
            flight.done = resolve;
            const pl = planes.find((p) => p.el === el);
            if (pl) { pl.hold = true; pl.shown = true; flight.target = pl; }
            wake(flight.ms + 400);
          });
        },
        cancel() { if (flight) { const d = flight.done; flight = null; d && d(); } },
      };
    },
  };

  // ---------- Drawing ----------
  const planeDraw = (u, rec, r, o = {}) => {
    gl.uniform4f(u.uRect, r.left, r.top, r.width, r.height);
    gl.uniform2f(u.uRot, o.rx || 0, o.ry || 0);
    gl.uniform1f(u.uZ, o.z || 0);
    gl.uniform2f(u.uBow, o.bowX || 0, o.bowY || 0);
    gl.uniform1f(u.uCurl, o.curl || 0);
    gl.uniform1f(u.uSphere, o.sphere || 0);
    gl.uniform1f(u.uScale, o.scale || 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, rec.tex);
    gl.uniform2f(u.uImg, rec.w, rec.h);
    gl.uniform2f(u.uBox, r.width, r.height);
    gl.uniform1f(u.uZoom, o.zoom || 1);
    gl.uniform1f(u.uWet, fluidLive && o.wet ? o.wet * (W / 128) * 0.03 : 0);
    gl.uniform1f(u.uMul, o.mul || 0);
    const f = o.fade || [0, 0, 0, 0];
    gl.uniform4f(u.uFade, f[0], f[1], f[2], f[3]);
    const ps = o.pos || [0.5, 0.5];
    gl.uniform2f(u.uPos, ps[0], ps[1]);
    gl.uniform1f(u.uAlpha, o.alpha == null ? 1 : o.alpha);
    gl.uniform1f(u.uLight, o.light || 0);
    gl.uniform1f(u.uGrain, o.grain || 0);
    gl.uniform3f(u.uLoupe, o.loupe ? o.loupe[0] : 0, o.loupe ? o.loupe[1] : 0, o.loupe ? o.loupe[2] : 0);
    gl.uniform2f(u.uLoupeUv, o.loupeUv ? o.loupeUv[0] : 0.5, o.loupeUv ? o.loupeUv[1] : 0.5);
    gl.uniform1f(u.uLoupeZ, 2.6);
    gl.uniform1f(u.uDim, o.dim || 0);
    gl.uniform1f(u.uSoak, o.soak || 0);
    gl.uniform1f(u.uBlur, o.blur || 0);
    gl.bindVertexArray(GRID.vao);
    gl.drawElements(gl.TRIANGLES, GRID.count, gl.UNSIGNED_SHORT, 0);
  };

  const shadowDraw = (r, o) => {
    const u = P.shadow.u;
    gl.useProgram(P.shadow.p);
    const blur = o.blur;
    const ex = { left: r.left + o.dx - blur * 2, top: r.top + o.dy - blur * 2, width: r.width + blur * 4, height: r.height + blur * 4 };
    gl.uniform2f(u.uView, W, H);
    gl.uniform1f(u.uD, persp);
    gl.uniform4f(u.uRect, ex.left, ex.top, ex.width, ex.height);
    gl.uniform2f(u.uRot, 0, 0);
    gl.uniform1f(u.uZ, 0);
    gl.uniform2f(u.uBow, 0, 0);
    gl.uniform1f(u.uCurl, 0);
    gl.uniform1f(u.uSphere, 0);
    gl.uniform1f(u.uScale, 1);
    gl.uniform2f(u.uBox, ex.width, ex.height);
    gl.uniform2f(u.uHalf, r.width / 2 - blur * 0.4, r.height / 2 - blur * 0.4);
    gl.uniform1f(u.uBlur, blur);
    gl.uniform1f(u.uA, o.a);
    gl.bindVertexArray(GRID.vao);
    gl.drawElements(gl.TRIANGLES, GRID.count, gl.UNSIGNED_SHORT, 0);
  };

  let fluidLive = false;
  // The old page's pictures fade out while a print flies (fadeOut); a new page starts at full strength.
  let fade = null;
  const fadeK = () => (fade ? 1 - clamp((now() - fade.t0) / fade.ms, 0, 1) : 1);
  let lastScroll = scrollY;
  let restShift = 0;
  let lastSig = "";
  let last = now();
  let raf = 0;
  let alive = true;

  const frame = (t) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, Math.max(0.001, (t - last) / 1000));
    last = t;
    if (document.hidden) return;
    // the smooth wheel scroll takes its step first, so everything below measures the page where it will be shown
    if (beforeFrame) beforeFrame(t);
    if (resize()) dirty = true;
    const sy = scrollY;
    const shift = sy - lastScroll;
    lastScroll = sy;

    // fluid
    fluidLive = !!fluid && now() < simUntil;
    // while the ink rests, remember how far the page moved, so it is still where it was put
    if (fluidLive) { fluid.step(dt, shift + restShift); restShift = 0; } else restShift += shift;

    // measure every plane against the page
    let sig = "";
    for (const pl of planes) {
      const r = pl.el.getBoundingClientRect();
      if (pl.r) {
        pl.bowX = lerp(pl.bowX, reduce ? 0 : clamp((r.left - pl.r.left) * 1.5, -40, 40), 0.18);
        pl.bowY = lerp(pl.bowY, reduce ? 0 : clamp((r.top - pl.r.top) * 0.9, -34, 34), 0.18);
      }
      pl.r = r;
      sig += r.left.toFixed(1) + r.top.toFixed(1) + r.width.toFixed(0);
    }
    const wallMoving = wall.update(dt);
    const animating = fluidLive || wallMoving || !!flight || now() < busyUntil;
    if (!animating && !dirty && sig === lastSig) return;
    lastSig = sig;
    dirty = false;
    render(t, dt);
  };

  const render = () => {
    const fk = fadeK();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // Pointing at a card, or tabbing to it, brings it forward: it lifts off the page and tilts under the
    // pointer, and the other cards in its grid soak back into the paper (21st.dev's Focus Cards and Tilt).
    let lead = null;
    for (const pl of planes) {
      if (pl.kind === "card" && pl.link && pl.r && (pl.link.matches(":hover") || pl.link.matches(":focus-visible"))) { lead = pl; break; }
    }

    // shadows first, under the sheets (and under a lifted card)
    for (const pl of planes) {
      if (pl.hold || !pl.r || !visible(pl.r)) continue;
      if (pl.kind === "sheet") {
        if (!pick(pl)) continue;
        shadowDraw(pl.r, { dx: 16 - pl.ry * 60, dy: 26 + pl.rx * 40, blur: Math.max(14, pl.r.width * 0.035), a: 0.3 * pl.alpha * fk });
      } else if (pl.kind === "card" && pl.hover > 0.01 && pl.shown) {
        shadowDraw(pl.r, { dx: 8 - pl.ry * 50, dy: 14 + pl.rx * 40, blur: Math.max(10, pl.r.width * 0.035), a: 0.24 * pl.hover * fk });
      }
    }

    const u = P.plane.u;
    gl.useProgram(P.plane.p);
    gl.uniform2f(u.uView, W, H);
    gl.uniform1f(u.uD, persp);
    const bg = dark ? SLATE : PAPER;
    gl.uniform3f(u.uPaper, bg[0], bg[1], bg[2]);
    gl.uniform1f(u.uNeg, dark ? 1 : 0);
    gl.uniform1i(u.uTex, 0);
    gl.uniform1i(u.uVel, 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, fluidLive ? fluid.vel : still);

    for (const pl of planes) {
      const r = pl.r;
      if (!r || pl.hold || !visible(r)) continue;
      const rec = pick(pl);
      if (!rec) continue;
      const k = kinds[pl.kind];
      const inside = ptr.on && ptr.x >= r.left && ptr.x <= r.right && ptr.y >= r.top && ptr.y <= r.bottom;
      const o = { wet: k.wet, mul: k.mul, grain: k.grain, light: k.light, fade: pl.fade, pos: pl.pos, alpha: fk };
      if (pl.kind === "card") {
        const on = pl === lead;
        pl.hover = lerp(pl.hover, on ? 1 : 0, 0.12);
        pl.soak = lerp(pl.soak, lead && !on && lead.list === pl.list ? 1 : 0, 0.1);
        // the side under the pointer presses in, up to about 7 degrees
        let tx = 0, ty = 0;
        if (on && inside && !reduce && ptr.on && ptr.type === "mouse") {
          tx = -((ptr.y - r.top) / r.height - 0.5) * 0.24;
          ty = ((ptr.x - r.left) / r.width - 0.5) * 0.24;
        }
        pl.rx = lerp(pl.rx, tx, 0.1);
        pl.ry = lerp(pl.ry, ty, 0.1);
        o.rx = pl.rx; o.ry = pl.ry;
        o.z = reduce ? 0 : pl.hover * 28;
        o.zoom = 1 + pl.hover * 0.03;
        o.soak = pl.soak * 0.55;
        o.blur = pl.soak * 1.6;
        o.bowX = pl.bowX; o.bowY = pl.bowY;
      } else if (pl.kind === "sheet") {
        // the sheet leans away from the pointer, and turns to face you when you look closely
        let tx = 0, ty = 0;
        if (!reduce) {
          if (ptr.on && ptr.type === "mouse" && !inside) {
            ty = clamp((ptr.x - (r.left + r.width / 2)) / W, -1, 1) * 0.2;
            tx = -clamp((ptr.y - (r.top + r.height / 2)) / H, -1, 1) * 0.14;
          } else if (!inside) {
            tx = clamp(((r.top + r.height / 2) - H / 2) / H, -1, 1) * 0.22;
          }
        }
        pl.rx = lerp(pl.rx, tx, 0.07);
        pl.ry = lerp(pl.ry, ty, 0.07);
        o.rx = pl.rx; o.ry = pl.ry;
        if (pl.loupe && inside && ptr.type === "mouse") {
          o.loupe = [ptr.x, ptr.y, Math.min(130, r.width * 0.24)];
          o.loupeUv = (() => {
            const ra = r.width / r.height, ia = rec.w / rec.h;
            const sx = ra > ia ? 1 : ra / ia, sy = ra > ia ? ia / ra : 1;
            return [((ptr.x - r.left) / r.width - 0.5) * sx + 0.5, ((ptr.y - r.top) / r.height - 0.5) * sy + 0.5];
          })();
        }
      }
      planeDraw(u, rec, r, o);
      if (!pl.shown && rec.ok) { pl.shown = true; pl.el.classList.add("gl-on"); }
    }

    if (wall.on) wall.draw(u, fk);

    // the wet ink over the paper
    if (fluidLive && tone === "paper") fluid.draw(fk);

    // the flying print, over everything
    if (flight) {
      gl.useProgram(P.plane.p);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, still);
      const f = flight;
      let t = 0;
      if (f.el) t = clamp((now() - f.t0) / f.ms, 0, 1);
      const e = easeInOut(t);
      const to = f.el ? f.el.getBoundingClientRect() : f.from;
      const r = {
        left: lerp(f.from.left, to.left, e), top: lerp(f.from.top, to.top, e),
        width: lerp(f.from.width, to.width, e), height: lerp(f.from.height, to.height, e),
      };
      const arc = Math.sin(Math.PI * e);
      const dir = to.left + to.width / 2 > f.from.left + f.from.width / 2 ? 1 : -1;
      planeDraw(u, f.rec, r, { z: arc * 260, ry: -dir * arc * 0.5, rx: arc * 0.18, curl: arc * 40, grain: 0.03, light: 0.6 });
      if (f.el && t >= 1) {
        const tp = f.target;
        if (tp) tp.hold = false;
        for (const pl of planes) pl.hold = false;
        const done = f.done;
        flight = null;
        dirty = true;
        done && done();
      }
    }
  };
  const visible = (r) => r.bottom > -60 && r.top < H + 60 && r.right > -60 && r.left < W + 60 && r.width > 1;
  // the sharp picture once it is in, otherwise the small one
  const pick = (pl) => {
    const hi = cache.get(pl.src);
    if (hi && hi.ok) return hi;
    const lo = pl.low && cache.get(pl.low);
    if (lo && lo.ok) return lo;
    // (a picture still loading is left to its own load event, which knows which file the srcset chose)
    if (!hi && pl.el.complete) { pl.src = abs(pl.el.currentSrc || pl.el.src); texture(pl.src, pl.el); }
    return null;
  };

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    alive = false;
    cancelAnimationFrame(raf);
    onLost && onLost();
  });

  resize();
  raf = requestAnimationFrame(frame);

  return {
    scan,
    clear() { clear(); },
    settle() { evict(); },
    setTone(t) { tone = t; dirty = true; },
    // light or dark: the page under the pictures, for what soaks into it and the art printed onto it
    setTheme(t) { dark = t === "dark"; dirty = true; wake(400); },
    fadeOut(ms = 220) { fade = { t0: now(), ms }; wake(ms + 200); },
    cover: (x, y) => flood.cover(x, y),
    uncover: () => flood.uncover(),
    hold: () => flood.hold(),
    fly,
    wall,
    texture: (url) => texture(url),
    get alive() { return alive; },
    get fluid() { return !!fluid; },
  };
}
