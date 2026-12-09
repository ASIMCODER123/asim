// Ink: the shop as ink floating on water. Every print lies on a white sheet on grey water.
// Scrolling lifts its ink off the sheet as tens of thousands of drops that swirl up in 3D and
// come down as the next print; scrolling back runs it backwards. The pointer stirs the ink of the
// print at rest, and after the last print the ink spreads into rings on the water.
// Without WebGL the same words sit beside a still print.
import * as THREE from "three";
import { catalog, pic, reduce, small, esc, webgl, details, tab, ease, clamp, lerp, image } from "../shared/store.js";

const $ = (s) => document.querySelector(s);
const root = document.documentElement;

tab(3, "Ink");
const data = await catalog();
const P = data.posters;
const N = P.length;
const price = `A$${data.size.price}`;
document.querySelectorAll("[data-count]").forEach((e) => (e.textContent = e.dataset.count === "cap" ? data.word : data.word.toLowerCase()));
document.querySelectorAll("[data-price]").forEach((e) => (e.textContent = price));

$("#grid").innerHTML = P.map(
  (p, i) => `
  <li><button class="print" type="button" data-i="${i}">
    <img src="${pic(p.slug, true)}" alt="" width="700" height="700" loading="lazy" decoding="async">
    <span class="name"><b>${esc(p.title)}</b><span>${price}</span></span>
  </button></li>`
).join("");
$("#dots").innerHTML = P.map((p, i) => `<li><button class="dot" type="button" data-k="${i}" data-t="${esc(p.title)}" aria-label="${esc(p.title)}"></button></li>`).join("");
const dots = [...document.querySelectorAll(".dot")];

// ---------- The water in scroll terms ----------
const flow = $("#flow");
const stage = $("#stage");
flow.style.setProperty("--steps", N);
const span = () => Math.max(1, flow.offsetHeight - innerHeight);
const progress = () => clamp((scrollY - flow.offsetTop) / span(), 0, 1);
// Stops 0 to N-1 are the prints and N is open water after the last one. A swirl starts a little
// way into its stretch of scrolling, so it answers the first turn of the wheel.
const stopNow = () => Math.min(N, Math.floor(progress() * N + 0.6));
const go = (k) => {
  if (!view || k > N) return $("#prints").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  scrollTo({ top: flow.offsetTop + (clamp(k, 0, N) / N) * span(), behavior: reduce ? "auto" : "smooth" });
};

let view = null; // the 3D water, once it runs
let shown = 0; // the print the words are about
const detailEl = $("#detail");
const panel = details(data);
// The details spread out like a drop of ink from where you clicked, or from the middle of the
// button when it was pressed from the keyboard.
const openAt = (p, e, el) => {
  let x, y;
  if (e && e.detail > 0) (x = e.clientX), (y = e.clientY);
  else {
    const r = el.getBoundingClientRect();
    (x = r.left + r.width / 2), (y = r.top + r.height / 2);
  }
  // the panel opens as a circle from this point, so keep the point on screen
  detailEl.style.setProperty("--x", `${Math.round(clamp(x, 0, innerWidth))}px`);
  detailEl.style.setProperty("--y", `${Math.round(clamp(y, 0, innerHeight))}px`);
  panel.open(p);
};
document.addEventListener("click", (e) => {
  const c = e.target.closest(".print");
  if (c) openAt(P[+c.dataset.i], e, c);
});
$("#start").addEventListener("click", () => go(1));
$("#h-open").addEventListener("click", (e) => openAt(P[0], e, e.currentTarget));
$("#c-open").addEventListener("click", (e) => openAt(P[Math.min(shown, N - 1)], e, e.currentTarget));
$("#dots").addEventListener("click", (e) => {
  const d = e.target.closest(".dot");
  if (d) go(+d.dataset.k);
});
const hint = $("#hint");
const onScroll = () => hint.classList.toggle("off", scrollY > 40);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ---------- The ink ----------
const S = 2; // a sheet is 2 units square
const F1 = 0.3; // by this point of a swirl every drop has left the sheet
const F2 = 0.62; // from this point on the drops land as the next print
const lite = small() || (navigator.hardwareConcurrency || 8) <= 4;
const M = lite ? 24000 : 56000; // drops of ink
const G = 200; // each print is read as G x G spots
const WAKE = 12; // how many points of the pointer's path the ink remembers

// Soft noise that, with the distance from the middle, decides when each spot of a print lifts off
// and lands. The sheet's shader and the drops both read it, so the ink leaves the paper exactly
// where the drops take off.
const NG = 64;
const NZ = (() => {
  let s = 9;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const acc = new Float32Array(NG * NG);
  for (const [cells, amp] of [[6, 1], [14, 0.5]]) {
    const g = Array.from({ length: (cells + 1) * (cells + 1) }, rnd);
    const at = (i, j) => g[j * (cells + 1) + i];
    for (let y = 0; y < NG; y++)
      for (let x = 0; x < NG; x++) {
        const fx = (x / (NG - 1)) * cells, fy = (y / (NG - 1)) * cells;
        const x0 = Math.min(cells - 1, Math.floor(fx)), y0 = Math.min(cells - 1, Math.floor(fy));
        const tx = ease.smooth(fx - x0), ty = ease.smooth(fy - y0);
        acc[y * NG + x] += amp * lerp(lerp(at(x0, y0), at(x0 + 1, y0), tx), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), tx), ty);
      }
  }
  let lo = Infinity, hi = -Infinity;
  for (const v of acc) (lo = Math.min(lo, v)), (hi = Math.max(hi, v));
  return Uint8Array.from(acc, (v) => Math.round(((v - lo) / (hi - lo)) * 255));
})();
// The same lookup the GPU does with linear filtering, so both sides agree.
const nz = (u, v) => {
  const x = clamp(u * NG - 0.5, 0, NG - 1), y = clamp(v * NG - 0.5, 0, NG - 1);
  const x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(NG - 1, x0 + 1), y1 = Math.min(NG - 1, y0 + 1);
  const fx = x - x0, fy = y - y0;
  const a = NZ[y0 * NG + x0], b = NZ[y0 * NG + x1], c = NZ[y1 * NG + x0], d = NZ[y1 * NG + x1];
  return ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy) / 255;
};
const order = (u, v) => clamp((0.7 * Math.hypot(u - 0.5, v - 0.5)) / 0.70711 + 0.3 * nz(u, v), 0, 1);
const pack = (pos, col) => ({ pos: new THREE.BufferAttribute(pos, 3), col: new THREE.BufferAttribute(col, 3, true) });
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random() * 0.98)) * Math.cos(Math.random() * Math.PI * 2);

// A print as M drops of its own ink. Spots are picked in proportion to how dark they are and in
// reading order, so the ink at the top of one print flows to the top of the next.
const grab = document.createElement("canvas");
grab.width = grab.height = G;
function inkOf(im) {
  const g = grab.getContext("2d", { willReadFrequently: true });
  g.clearRect(0, 0, G, G);
  g.drawImage(im, 0, 0, G, G);
  const px = g.getImageData(0, 0, G, G).data;
  const cdf = new Float32Array(G * G);
  let acc = 0;
  for (let i = 0; i < G * G; i++) {
    const l = (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255;
    acc += Math.pow(Math.max(0, 0.94 - l) / 0.94, 1.5);
    cdf[i] = acc;
  }
  const pos = new Float32Array(M * 3), col = new Uint8Array(M * 3);
  for (let j = 0; j < M; j++) {
    let i;
    if (acc > 1e-3) {
      const t = ((j + Math.random()) / M) * acc;
      let lo = 0, hi = G * G - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cdf[mid] < t) lo = mid + 1;
        else hi = mid;
      }
      i = lo;
    } else i = Math.floor(Math.random() * G * G);
    const u = ((i % G) + Math.random()) / G, v = (Math.floor(i / G) + Math.random()) / G;
    pos[j * 3] = (u - 0.5) * S;
    pos[j * 3 + 1] = (0.5 - v) * S;
    pos[j * 3 + 2] = order(u, v);
    for (let c = 0; c < 3; c++) col[j * 3 + c] = px[i * 4 + c] * 0.86;
  }
  return pack(pos, col);
}
// The opening: a single drop of ink in the middle of the sheet.
function dropSet() {
  const pts = [];
  for (let j = 0; j < M; j++) {
    const r = 0.1 * Math.abs(gauss()), a = Math.random() * Math.PI * 2;
    pts.push([r * Math.cos(a), r * Math.sin(a), Math.random()]);
  }
  pts.sort((p, q) => q[1] - p[1]);
  const pos = new Float32Array(M * 3), col = new Uint8Array(M * 3);
  pts.forEach((p, j) => {
    pos.set(p, j * 3);
    const v = 16 + Math.random() * 14;
    col.set([v, v + 3, v + 5], j * 3);
  });
  return pack(pos, col);
}
// The ending: the ink spreads into rings on open water, the way it does when you marble paper.
// Radii are in units of the innermost ring, which the shader sizes to clear the words.
function ringSet() {
  const R = 9, gap = 0.27;
  const wt = Array.from({ length: R }, (_, j) => 1 + gap * j);
  const tot = wt.reduce((a, b) => a + b);
  const pts = [];
  for (let j = 0; j < M; j++) {
    let t = Math.random() * tot, ring = 0;
    while (ring < R - 1 && t > wt[ring]) t -= wt[ring++];
    const a = Math.random() * Math.PI * 2;
    const r = 1 + gap * ring + (0.02 + 0.004 * ring) * gauss() + 0.05 * Math.sin(3 * a + ring * 1.7) + 0.025 * Math.sin(7 * a - ring);
    pts.push([r * Math.cos(a), r * Math.sin(a), (ring / (R - 1)) * 0.8 + Math.random() * 0.2, ring]);
  }
  pts.sort((p, q) => q[1] - p[1]);
  const pos = new Float32Array(M * 3), col = new Uint8Array(M * 3);
  pts.forEach((p, j) => {
    pos.set([p[0], p[1], p[2]], j * 3);
    const v = 18 + (p[3] % 3) * 24 + Math.random() * 10;
    col.set([v, v + 3, v + 5], j * 3);
  });
  return pack(pos, col);
}

// ---------- Shaders ----------
// Where a drop is at this point of a swirl. Each drop leaves its spot when the sheet lets go of
// it, winds into a spiral that rises off the paper, and unwinds into its spot in the next print.
const INK = /* glsl */ `attribute vec3 aA, aB, aAc, aBc;
attribute vec4 aR;
uniform float uF, uT, uF1, uF2, uSpin, uLift, uFromP, uToP, uRingA, uRingB, uRing, uStirK, uSize, uAlpha;
uniform vec4 uStir[${WAKE}], uStirV[${WAKE}];
varying vec3 vC;
varying float vA;
float gBump, gAlpha;
vec3 gCol;
vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
float spiral(float r) { return 0.55 + 1.1 / (0.3 + r * r); }
vec3 rest(vec2 p, float ring) {
  if (ring < 0.5) return vec3(p, 0.0);
  float r = length(p);
  return vec3(rot(p * uRing, uT * 0.045 / (0.5 + r)), 0.04 * sin(r * 5.0 - uT * 0.8 + aR.w * 0.8));
}
vec3 inkPos() {
  float dep = uF1 * aA.z, arr = uF2 + (1.0 - uF2) * aB.z;
  float p = clamp((uF - dep) / max(arr - dep, 0.001), 0.0, 1.0);
  gBump = sin(3.14159265 * p);
  vec3 A = rest(aA.xy, uRingA), B = rest(aB.xy, uRingB);
  vec2 sa = rot(A.xy, uSpin * smoothstep(0.0, 0.8, p) * spiral(length(A.xy)));
  vec2 sb = rot(B.xy, -uSpin * (1.0 - smoothstep(0.2, 1.0, p)) * spiral(length(B.xy)));
  float b = smoothstep(0.28, 0.72, p + (aR.x - 0.5) * 0.2);
  vec3 pos = vec3(mix(sa, sb, b) * (1.0 + 0.3 * gBump), mix(A.z, B.z, b));
  pos.z += uLift * gBump * (0.25 + 0.75 * aR.y) * (1.3 - 0.5 * min(length(pos.xy), 1.6));
  pos += 0.08 * gBump * vec3(sin(pos.y * 3.7 + uT * 1.3 + aR.z * 6.283), sin(pos.x * 3.3 - uT * 1.1 + aR.w * 6.283), 0.7 * sin((pos.x + pos.y) * 2.9 + uT * 0.9 + aR.x * 6.283));
  // The pointer's wake: drops near it are pulled round and lifted, then settle back.
  float w = 0.0;
  vec3 st = vec3(0.0);
  for (int j = 0; j < ${WAKE}; j++) {
    vec2 d = A.xy - uStir[j].xy;
    float g = uStir[j].z * exp(-dot(d, d) * uStirK);
    st += g * vec3(uStirV[j].xy + vec2(-d.y, d.x) * 2.6, 0.32);
    w += g;
  }
  pos += st * (1.0 - p) / max(1.0, w);
  float on = mix(1.0, max(smoothstep(0.0, 0.02, p), smoothstep(0.05, 0.28, w)), uFromP);
  float off = mix(1.0, 1.0 - smoothstep(0.98, 1.0, p), uToP);
  gAlpha = on * off * uAlpha;
  gCol = mix(aAc, aBc, b);
  return pos;
}
`;
const INK_V = /* glsl */ `void main() {
  vec3 pos = inkPos();
  vec4 mv = modelViewMatrix * vec4(pos.xy, pos.z + 0.004, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.7 + 0.6 * aR.x) * (1.0 + 0.5 * gBump) / -mv.z;
  vC = gCol;
  vA = gAlpha;
}`;
// Each drop in the air casts a soft shadow down and to the right, onto the sheet and the water.
const SHADE_V = /* glsl */ `uniform vec2 uLight;
void main() {
  vec3 pos = inkPos();
  float h = max(pos.z, 0.0);
  vec4 mv = modelViewMatrix * vec4(pos.xy + uLight * h, 0.002, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (1.4 + 1.2 * aR.x) / -mv.z;
  vC = vec3(0.11, 0.15, 0.17);
  vA = gAlpha * 0.14 * smoothstep(0.02, 0.35, h);
}`;
// A round drop; any that drift under the words fade out so the words stay easy to read.
const DROP_F = /* glsl */ `uniform vec4 uBox;
uniform float uDpr, uSoft;
varying vec3 vC;
varying float vA;
void main() {
  float a = vA * (1.0 - smoothstep(0.5 - uSoft, 0.5, length(gl_PointCoord - 0.5)));
  vec2 q = max(uBox.xy - gl_FragCoord.xy, gl_FragCoord.xy - uBox.zw);
  a *= smoothstep(0.0, 40.0 * uDpr, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0));
  if (a < 0.004) discard;
  gl_FragColor = vec4(vC, a);
}`;
// The sheet: paper with the outgoing print's ink where it has not lifted yet and the incoming
// print's ink where it has landed. Ink darkens the paper, the way it does on a real sheet.
const SHEET_V = /* glsl */ `varying vec2 vUv, vP;
void main() { vUv = uv; vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SHEET_F = /* glsl */ `uniform sampler2D uA, uB, uNoise;
uniform float uCA, uCB, uHasA, uHasB, uStirK, uFade;
uniform vec4 uStir[${WAKE}];
varying vec2 vUv, vP;
void main() {
  vec2 iu = vec2(vUv.x, 1.0 - vUv.y);
  float o = clamp(0.7 * length(iu - 0.5) / 0.70711 + 0.3 * texture2D(uNoise, iu).r, 0.0, 1.0);
  float w = 0.0;
  for (int j = 0; j < ${WAKE}; j++) { vec2 d = vP - uStir[j].xy; w += uStir[j].z * exp(-dot(d, d) * uStirK); }
  float va = uHasA * smoothstep(uCA, uCA + 0.02, o) * (1.0 - smoothstep(0.05, 0.28, w));
  float vb = uHasB * (1.0 - smoothstep(uCB, uCB + 0.02, o));
  vec3 ca = texture2D(uA, vUv).rgb, cb = texture2D(uB, vUv).rgb;
  gl_FragColor = vec4(vec3(0.984, 0.984, 0.98) * (1.0 - va * (1.0 - ca)) * (1.0 - vb * (1.0 - cb)), uFade);
}`;

if (webgl()) {
  try {
    view = build();
  } catch (err) {
    console.error(err);
    view = null;
  }
}
if (!view) {
  root.classList.add("no3d");
  $("#start").textContent = "See all prints";
}

// ---------- The 3D water ----------
function build() {
  const canvas = $("#scene");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lite ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0); // the water is the page itself, showing through
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  const rig = new THREE.Group(); // the sheet and its ink; it sways and leans toward the pointer
  scene.add(rig);

  const noiseTex = new THREE.DataTexture(NZ, NG, NG, THREE.RedFormat, THREE.UnsignedByteType);
  noiseTex.magFilter = noiseTex.minFilter = THREE.LinearFilter;
  noiseTex.needsUpdate = true;
  const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  blank.needsUpdate = true;
  const stir = Array.from({ length: WAKE }, () => new THREE.Vector4());
  const stirV = Array.from({ length: WAKE }, () => new THREE.Vector4());

  // ---------- The sheet ----------
  const shU = {
    uA: { value: blank }, uB: { value: blank }, uNoise: { value: noiseTex },
    uCA: { value: -1 }, uCB: { value: -1 }, uHasA: { value: 0 }, uHasB: { value: 0 },
    uStirK: { value: 18 }, uFade: { value: 1 }, uStir: { value: stir },
  };
  const TH = 0.016;
  const sheetGeo = new THREE.BoxGeometry(S, S, TH);
  sheetGeo.translate(0, 0, -TH / 2); // the printed face lies at z = 0
  const edgeM = new THREE.MeshBasicMaterial({ color: 0xd3d8d8, transparent: true });
  const backM = new THREE.MeshBasicMaterial({ color: 0xeef0f0, transparent: true });
  const faceM = new THREE.ShaderMaterial({ uniforms: shU, vertexShader: SHEET_V, fragmentShader: SHEET_F, transparent: true });
  const sheet = new THREE.Mesh(sheetGeo, [edgeM, edgeM, edgeM, edgeM, faceM, backM]);
  rig.add(sheet);
  // Its soft shadow on the water, down and to the right of a lamp at the upper left. Drawn here
  // rather than with a canvas blur, which some browsers cut off with a hard edge.
  const SN = 128, sh = new Uint8Array(SN * SN * 4);
  for (let y = 0; y < SN; y++)
    for (let x = 0; x < SN; x++) {
      const qx = Math.abs(x + 0.5 - SN / 2) - SN / 4, qy = Math.abs(y + 0.5 - SN / 2) - SN / 4;
      const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0);
      const a = 1 - ease.smooth(clamp((sd + 6) / 28, 0, 1));
      sh.set([20, 34, 42, Math.round(a * a * 255)], (y * SN + x) * 4);
    }
  const shadowTex = new THREE.DataTexture(sh, SN, SN);
  shadowTex.colorSpace = THREE.SRGBColorSpace;
  shadowTex.magFilter = shadowTex.minFilter = THREE.LinearFilter;
  shadowTex.needsUpdate = true;
  const shadowM = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.34, depthWrite: false, depthTest: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(S * 2, S * 2), shadowM);
  shadow.position.set(0.08, -0.11, -0.08);
  shadow.renderOrder = -1;
  rig.add(shadow);

  // ---------- The drops ----------
  const geo = new THREE.BufferGeometry();
  const rnd = new Float32Array(M * 4);
  for (let i = 0; i < rnd.length; i++) rnd[i] = Math.random();
  geo.setAttribute("aR", new THREE.BufferAttribute(rnd, 4));
  geo.setDrawRange(0, M);
  const drop = dropSet(), rings = ringSet();
  let boundA = null, boundB = null;
  const bind = (a, b) => {
    if (a !== boundA) {
      geo.setAttribute("aA", a.pos);
      geo.setAttribute("aAc", a.col);
      boundA = a;
    }
    if (b !== boundB) {
      geo.setAttribute("aB", b.pos);
      geo.setAttribute("aBc", b.col);
      boundB = b;
    }
  };
  bind(drop, drop);
  const inkU = {
    uF: { value: 0 }, uT: { value: 0 }, uF1: { value: F1 }, uF2: { value: F2 }, uSpin: { value: 2.4 }, uLift: { value: 1.3 },
    uFromP: { value: 0 }, uToP: { value: 1 }, uRingA: { value: 0 }, uRingB: { value: 0 }, uRing: { value: 1 },
    uStirK: shU.uStirK, uSize: { value: 20 }, uAlpha: { value: 1 }, uStir: { value: stir }, uStirV: { value: stirV },
    uBox: { value: new THREE.Vector4(-1e4, -1e4, -1e4, -1e4) }, uDpr: { value: 1 }, uSoft: { value: 0.16 },
    uLight: { value: new THREE.Vector2(0.3, -0.42) },
  };
  const dropM = (vert, soft) =>
    new THREE.ShaderMaterial({ uniforms: { ...inkU, uSoft: { value: soft } }, vertexShader: INK + vert, fragmentShader: DROP_F, transparent: true, depthTest: false, depthWrite: false });
  const shade = new THREE.Points(geo, dropM(SHADE_V, 0.5));
  const ink = new THREE.Points(geo, dropM(INK_V, 0.16));
  shade.frustumCulled = ink.frustumCulled = false;
  shade.renderOrder = 1;
  ink.renderOrder = 2;
  rig.add(shade, ink);

  // ---------- The prints ----------
  const sets = P.map(() => null); // each print as drops of ink
  const tex = P.map(() => null); // and as a picture on the sheet
  const asked = P.map(() => 0), have = P.map(() => 0);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const load = (k, big) => {
    const lv = big ? 2 : 1;
    if (k < 0 || k >= N || asked[k] >= lv) return;
    asked[k] = lv;
    image(pic(P[k].slug, !big))
      .then((im) => {
        if (!sets[k]) sets[k] = inkOf(im);
        if (have[k] >= lv) return;
        const t = new THREE.Texture(im); // raw colours: the shader shows them as they are
        t.anisotropy = aniso;
        t.needsUpdate = true;
        const old = tex[k];
        tex[k] = t;
        have[k] = lv;
        if (old) old.dispose();
      })
      .catch(() => {});
  };

  // ---------- Framing ----------
  const size = { w: 1, h: 1 };
  const TAN = Math.tan((36 * Math.PI) / 360);
  let D = 5, CX = 0.66, CY = 0.54;
  const buf = new THREE.Vector2();
  // Points the centre of view at (cx, cy) on screen, as fractions of its size, so the sheet can
  // sit beside the words instead of under them.
  const place = (cx, cy) => {
    const W = size.w, H = size.h, px = cx * W, py = cy * H;
    const FW = 2 * Math.max(px, W - px), FH = 2 * Math.max(py, H - py);
    camera.aspect = FW / FH;
    camera.fov = (2 * Math.atan(TAN * (FH / H)) * 180) / Math.PI;
    camera.setViewOffset(FW, FH, FW / 2 - px, FH / 2 - py, W, H);
  };
  const tall = () => size.w / size.h < 0.9;

  // The drops fade out under whichever words are showing.
  const boxes = { hero: $("#hero"), cap: $("#cap"), end: $("#end") };
  let state = "";
  const calm = new THREE.Vector4(), calmT = new THREE.Vector4();
  let calmSnap = true, remeasure = 0;
  const measure = () => {
    if (!state) return;
    const r = boxes[state].getBoundingClientRect(), s = stage.getBoundingClientRect();
    const k = inkU.uDpr.value, H = s.height, m = 16;
    calmT.set((r.left - s.left - m) * k, (H - (r.bottom - s.top) - m) * k, (r.right - s.left + m) * k, (H - (r.top - s.top) + m) * k);
  };

  const resize = () => {
    size.w = stage.clientWidth;
    size.h = stage.clientHeight;
    renderer.setSize(size.w, size.h, false);
    renderer.getDrawingBufferSize(buf);
    const asp = size.w / size.h;
    // How far back the camera stands so the sheet fills its share of the screen.
    D = tall()
      ? Math.max(S / (0.72 * asp * 2 * TAN), S / (0.38 * 2 * TAN))
      : Math.max(S / (0.54 * 2 * TAN), S / (0.34 * asp * 2 * TAN));
    CX = tall() ? 0.5 : 0.66;
    CY = tall() ? 0.31 : 0.54;
    const dpr = buf.x / size.w, perPx = (2 * D * TAN) / size.h; // world units per CSS pixel at the sheet
    inkU.uDpr.value = dpr;
    // A drop is about as wide as one spot of the print on screen.
    inkU.uSize.value = clamp((S / perPx / G) * 1.2, 1.3, 3.6) * dpr * D;
    // The rings at the end start just outside the words.
    inkU.uRing.value = Math.max(0.34 * Math.min(size.w, size.h), 150) * perPx;
    measure();
    calmSnap = compSnap = true;
  };
  // The view centres on the sheet, and on the middle of the screen once the prints are gone.
  const comp = { x: 0.66, y: 0.54 };
  let compSnap = true;
  const compose = (dt, end) => {
    const tx = end ? 0.5 : CX, ty = end ? 0.5 + (tall() ? 28 : 32) / size.h : CY;
    if (!compSnap && Math.abs(tx - comp.x) + Math.abs(ty - comp.y) < 1e-4) return;
    const kc = compSnap ? 1 : 1 - Math.exp(-dt * 3);
    compSnap = false;
    comp.x += (tx - comp.x) * kc;
    comp.y += (ty - comp.y) * kc;
    place(comp.x, comp.y);
  };
  addEventListener("resize", resize);

  // ---------- Pointer ----------
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, mouse: false };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3(), nrm = new THREE.Vector3(), plane = new THREE.Plane();
  // Where a point on screen meets the sheet, in the sheet's own units.
  const onSheet = (nx, ny) => {
    ndc.set(nx, ny);
    ray.setFromCamera(ndc, camera);
    rig.updateMatrixWorld();
    nrm.set(0, 0, 1).transformDirection(rig.matrixWorld);
    plane.setFromNormalAndCoplanarPoint(nrm, hit.setFromMatrixPosition(rig.matrixWorld));
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    return rig.worldToLocal(hit);
  };
  const inside = (h, m = 0) => h && Math.abs(h.x) <= S / 2 + m && Math.abs(h.y) <= S / 2 + m;
  // The pointer's wake: the last few places it crossed the sheet, each fading over a second or so.
  const trail = Array.from({ length: WAKE }, () => ({ x: 0, y: 0, vx: 0, vy: 0, s: 0 }));
  let head = 0, prev = null, canStir = false, canOpen = false, cur = 0;
  stage.addEventListener("pointermove", (e) => {
    const r = stage.getBoundingClientRect();
    ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    ptr.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    ptr.mouse = e.pointerType === "mouse";
    const h = canStir && onSheet(ptr.x, -ptr.y);
    if (!inside(h, 0.15)) return void (prev = null);
    if (!prev) return void (prev = { x: h.x, y: h.y });
    const dx = h.x - prev.x, dy = h.y - prev.y, d = Math.hypot(dx, dy);
    if (d < 0.07) return;
    const t = trail[head];
    head = (head + 1) % trail.length;
    Object.assign(t, { x: h.x, y: h.y, vx: (dx / d) * Math.min(0.3, d), vy: (dy / d) * Math.min(0.3, d), s: Math.min(1, 0.35 + d * 5) });
    prev.x = h.x;
    prev.y = h.y;
  });
  stage.addEventListener("pointerleave", () => {
    ptr.x = ptr.y = 0;
    ptr.mouse = false;
    prev = null;
  });
  canvas.addEventListener("click", (e) => {
    const r = canvas.getBoundingClientRect();
    if (canOpen && inside(onSheet(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2))) openAt(P[cur], e, canvas);
  });

  // ---------- The words ----------
  const capTitle = $("#c-title"), capQuote = $("#c-quote");
  const words = (sh, st) => {
    const was = state;
    shown = sh;
    state = st;
    if (st === "cap") {
      capTitle.textContent = P[sh].title;
      capQuote.textContent = P[sh].quote;
      if (was === "cap" && !reduce) {
        boxes.cap.classList.remove("in");
        void boxes.cap.offsetWidth;
        boxes.cap.classList.add("in");
      }
    }
    for (const n in boxes) boxes[n].classList.toggle("on", n === st);
    dots.forEach((d, i) => d.setAttribute("aria-current", String(st !== "end" && i === sh)));
    measure();
    clearTimeout(remeasure);
    remeasure = setTimeout(measure, 600); // again once any entrance has settled
  };

  // ---------- Each frame ----------
  const t0 = performance.now();
  let last = t0, T = 0, frameNo = 0, onScreen = true;
  let x = stopNow(); // the display position, in stops; it walks to the scroll's stop one swirl at a time
  let intro = reduce || x > 0 ? 1 : 0, introGo = false;
  let restT = 0, lastK = -1, hovering = false;
  const ok = (j) => j >= N || !!sets[j];
  new IntersectionObserver(([e]) => (onScreen = e.isIntersecting)).observe(flow);

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!onScreen) return;
    T += dt;
    frameNo++;

    // The opening: a drop of ink lands in the middle of a blank sheet and blooms into the first print.
    if (intro < 1) {
      if (!introGo && ((sets[0] && tex[0]) || now - t0 > 3000)) {
        introGo = true;
        stage.classList.replace("wait", "intro");
        setTimeout(() => stage.classList.remove("intro"), 2600);
      }
      if (introGo) intro = Math.min(1, intro + dt / 2.4);
    }

    // Walk toward the scroll's stop, but never into a print whose ink is not read yet.
    const k0 = Math.min(Math.floor(x), N);
    let hi = k0, lo = k0;
    if (ok(k0)) {
      while (hi < N && ok(hi + 1)) hi++;
      while (lo > 0 && ok(lo - 1)) lo--;
    }
    const want = clamp(stopNow(), lo, hi);
    if (reduce) x = want;
    else if (intro >= 1 && x !== want) {
      const gap = want - x, sp = ((1 + Math.max(0, Math.abs(gap) - 1) * 1.5) / 1.8) * dt;
      x = Math.abs(gap) <= sp ? want : x + Math.sign(gap) * sp;
    }
    const k = Math.min(Math.floor(x), N), f = k >= N ? 0 : x - k;
    const still = f === 0;
    if (k !== lastK) {
      lastK = k;
      restT = 0;
      for (let j = k - 1; j <= k + 3; j++) load(j, false);
    }
    if (intro >= 1 && frameNo % 20 === 0) load(asked.indexOf(0), false); // the rest, one at a time
    if (still && k < N) {
      restT += dt;
      if (!lite && restT > 0.7) load(k, true);
    }
    cur = k;
    canStir = still && k < N && intro >= 1 && !reduce && !!sets[k];
    canOpen = still && k < N && intro >= 1;

    // What the sheet and the drops show at this point.
    let fade = 1;
    shU.uHasA.value = shU.uHasB.value = 0;
    if (intro < 1 && k === 0) {
      bind(drop, sets[0] || drop);
      inkU.uF.value = intro;
      inkU.uF1.value = 0.12;
      inkU.uF2.value = 0.5;
      inkU.uFromP.value = 0;
      inkU.uToP.value = sets[0] ? 1 : 0;
      inkU.uRingA.value = inkU.uRingB.value = 0;
      if (tex[0]) {
        shU.uB.value = tex[0];
        shU.uHasB.value = 1;
        shU.uCB.value = ((intro - 0.5) / 0.5) * 1.03 - 0.02;
      }
      fade = ease.out(clamp(intro / 0.16, 0, 1));
    } else if (k >= N) {
      bind(rings, rings);
      inkU.uF.value = 0;
      inkU.uFromP.value = inkU.uToP.value = 0;
      inkU.uRingA.value = inkU.uRingB.value = 1;
      fade = 0;
    } else {
      const end = k + 1 >= N;
      bind(sets[k] || drop, end ? rings : sets[k + 1] || drop);
      inkU.uF.value = f;
      inkU.uF1.value = F1;
      inkU.uF2.value = F2;
      inkU.uFromP.value = 1;
      inkU.uToP.value = end ? 0 : 1;
      inkU.uRingA.value = 0;
      inkU.uRingB.value = end ? 1 : 0;
      if (tex[k]) {
        shU.uA.value = tex[k];
        shU.uHasA.value = 1;
        shU.uCA.value = (f / F1) * 1.03 - 0.02;
      }
      if (!end && tex[k + 1]) {
        shU.uB.value = tex[k + 1];
        shU.uHasB.value = 1;
        shU.uCB.value = ((f - F2) / (1 - F2)) * 1.03 - 0.02;
      }
      if (end) fade = 1 - ease.smooth(clamp((f - 0.15) / (F2 - 0.15), 0, 1)); // the empty sheet sinks away
    }
    inkU.uT.value = reduce ? 0 : T;
    inkU.uSpin.value = (k % 2 ? -1 : 1) * 2.4;
    inkU.uAlpha.value = intro < 1 && k === 0 ? ease.out(clamp(intro / 0.05, 0, 1)) : 1;
    shU.uFade.value = edgeM.opacity = backM.opacity = fade;
    shadowM.opacity = 0.34 * fade;
    sheet.visible = shadow.visible = fade > 0.002;
    sheet.position.z = -0.6 * (1 - fade);
    shadow.position.z = sheet.position.z - 0.08;

    // The pointer's wake fades; the drops it lifted settle back onto the sheet.
    let stirring = false;
    trail.forEach((t, j) => {
      t.s = t.s * Math.exp(-dt * 1.2);
      if (t.s < 0.004) t.s = 0;
      stirring = stirring || t.s > 0;
      stir[j].set(t.x, t.y, t.s, 0);
      stirV[j].set(t.vx, t.vy, 0, 0);
    });
    ink.visible = shade.visible = intro < 1 || k >= N || !still || stirring;

    // The sheet tips back while its ink is in the air, so the swirl shows its depth, and the
    // rings at the end lie on the water seen from a little above.
    const air = ease.smooth(still ? 0 : Math.sin(Math.PI * f));
    const endness = k >= N ? 1 : k + 1 >= N ? ease.smooth(clamp((f - 0.3) / 0.7, 0, 1)) : 0;
    const side = k % 2 ? -1 : 1;
    let sway = 0;
    if (!reduce) {
      sway = 1;
      const kk = 1 - Math.exp(-dt * 4);
      const tx = ptr.mouse ? clamp(ptr.x - (2 * comp.x - 1), -1, 1) : 0, ty = ptr.mouse ? clamp(ptr.y - (2 * comp.y - 1), -1, 1) : 0;
      ptr.sx += (tx - ptr.sx) * kk;
      ptr.sy += (ty - ptr.sy) * kk;
    }
    rig.rotation.x = -0.62 * air * (1 - endness) - 0.5 * endness + sway * (ptr.sy * 0.16 + Math.sin(T * 0.6) * 0.03);
    rig.rotation.y = side * 0.3 * air * (1 - endness) + sway * (ptr.sx * 0.22 + Math.sin(T * 0.43) * 0.04);
    rig.rotation.z = sway * Math.sin(T * 0.37) * 0.01;
    rig.position.y = sway * Math.sin(T * 0.8) * 0.03;
    camera.position.set(0, 0, D * (1 + 0.14 * air));
    compose(dt, endness > 0.5);
    calm.lerp(calmT, calmSnap ? 1 : 1 - Math.exp(-dt * 8));
    calmSnap = false;
    inkU.uBox.value.copy(calm);

    // The words follow the print that is landing.
    const sh = still ? k : f < 0.5 ? k : k + 1;
    const st = sh >= N ? "end" : sh === 0 ? "hero" : "cap";
    if (sh !== shown || st !== state) words(sh, st);

    if (ptr.mouse && frameNo % 3 === 0) {
      const h = canOpen && !!inside(onSheet(ptr.x, -ptr.y));
      if (h !== hovering) {
        hovering = h;
        canvas.classList.toggle("grab", h);
      }
    }
    renderer.render(scene, camera);
  }

  // ---------- Start ----------
  for (let j = 0; j < 3; j++) load(j, false);
  const x0 = Math.min(x, N);
  words(x0, x0 >= N ? "end" : x0 === 0 ? "hero" : "cap");
  resize();
  document.fonts && document.fonts.ready.then(measure);
  boxes.cap.hidden = boxes.end.hidden = false;
  stage.classList.add("ready");
  if (intro < 1) stage.classList.add("wait");
  requestAnimationFrame(tick);
  return {};
}
