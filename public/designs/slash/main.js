// Slash: the shop as a manga fight scene. Each print stands in 3D on a burst of speed lines.
// Scrolling cuts it in two along a diagonal: the halves slip apart and tumble away with an
// impact flash, and the next print slams in out of the burst. Scrolling back rewinds the cut.
// Without WebGL the same words sit beside a still print.
import * as THREE from "three";
import { catalog, pic, reduce, small, esc, webgl, details, tab, ease, clamp, lerp, image } from "../shared/store.js";

const $ = (s) => document.querySelector(s);
const root = document.documentElement;
const two = (n) => String(n).padStart(2, "0");

tab(2, "Slash");
const data = await catalog();
const P = data.posters;
const N = P.length;
const price = `A$${data.size.price}`;
document.querySelectorAll("[data-count]").forEach((e) => (e.textContent = e.dataset.count === "cap" ? data.word : data.word.toLowerCase()));
document.querySelectorAll("[data-price]").forEach((e) => (e.textContent = price));

$("#grid").innerHTML = P.map(
  (p, i) => `
  <li><button class="panel" type="button" data-i="${i}">
    <span class="frame"><img src="${pic(p.slug, true)}" alt="" width="700" height="700" loading="lazy" decoding="async"></span>
    <span class="label"><b>${esc(p.title)}</b><span>${price}</span></span>${i ? "" : `
    <span class="say">${esc(p.quote)}</span>`}
  </button></li>`
).join("");

// ---------- The fight in scroll terms ----------
const cut = $("#cut");
const stage = $("#stage");
cut.style.setProperty("--steps", N);
const span = () => Math.max(1, cut.offsetHeight - innerHeight);
const progress = () => clamp((scrollY - cut.offsetTop) / span(), 0, 1);
// Stops 0 to N-1 are the prints and N is the empty page after the last cut. Each cut starts a
// little way into its stretch of scrolling, so it answers the first flick of the wheel.
const stopNow = () => Math.min(N, Math.floor(progress() * N + 0.72));
const go = (k) => {
  if (!view || k > N) return $("#prints").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  scrollTo({ top: cut.offsetTop + (Math.max(0, k) / N) * span(), behavior: reduce ? "auto" : "smooth" });
};

let view = null; // the 3D fight, once it runs
let shown = 0; // the print the words are about
const panel = details(data);
document.addEventListener("click", (e) => {
  const c = e.target.closest(".panel");
  if (c) panel.open(P[+c.dataset.i]);
});
$("#start").addEventListener("click", () => go(1));
$("#h-open").addEventListener("click", () => panel.open(P[0]));
$("#c-open").addEventListener("click", () => panel.open(P[Math.min(shown, N - 1)]));
$("#prev").addEventListener("click", () => go(stopNow() - 1));
$("#next").addEventListener("click", () => go(stopNow() + 1));
const hint = $("#hint");
const onScroll = () => hint.classList.toggle("off", scrollY > 40);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ---------- Geometry helpers ----------
const IMP = 0.06; // how far into a cut the blade connects
const LAND = 0.52; // how far into a cut the next print lands
const SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];
// The part of a polygon on one side of a line through p with normal n (sg picks the side).
function clip(poly, p, n, sg) {
  const out = [];
  const side = (v) => sg * ((v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1]);
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b);
    if (sa >= 0) out.push(a);
    if (sa >= 0 !== sb >= 0) {
      const t = sa / (sa - sb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}
function centroid(poly) {
  let A = 0, cx = 0, cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length], c = x0 * y1 - x1 * y0;
    A += c;
    cx += (x0 + x1) * c;
    cy += (y0 + y1) * c;
  }
  return [cx / (3 * A), cy / (3 * A)];
}

// ---------- Shaders ----------
const SCREEN = /* glsl */ `varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const VERT = /* glsl */ `varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// Manga focus lines: wedges of ink radiating from the print, starting at varied distances just
// outside it, with screentone dots in the corners and calm paper under the words.
const LINES = /* glsl */ `uniform vec2 uRes, uC;
uniform vec4 uBox;
uniform float uDpr, uPow, uSeed, uFade, uR;
varying vec2 vUv;
float hash(float n) { return fract(sin(n * 12.9898 + uSeed * 78.233) * 43758.5453); }
void main() {
  vec2 px = vUv * uRes, d = px - uC;
  float len = length(d), r = len / uR, rd = len / (0.5 * length(uRes));
  const float N = 140.0;
  float u = (atan(d.y, d.x) / 6.2831853 + 0.5) * N;
  float id = mod(floor(u), N), f = abs(fract(u) - 0.5);
  float h1 = hash(id), h2 = hash(id + 31.7), h3 = hash(id + 63.1);
  float inner = mix(1.1, 2.0, h2) - uPow * 0.9;
  float t = smoothstep(inner, inner + 1.4, r);
  float hw = 0.5 * mix(0.08, 0.66, h1 * h1) * (0.8 + 0.45 * uPow) * t;
  float aa = N / (6.2831853 * max(len, 1.0));
  float line = clamp((hw - f) / aa + 0.5, 0.0, 1.0) * smoothstep(0.0, 0.3, t) * step(0.2 - 0.18 * uPow, h3);
  float cell = 7.0 * uDpr;
  float dr = smoothstep(0.74, 1.3, rd) * 0.56;
  float dots = clamp((dr - length(fract(px / cell) - 0.5)) * cell / 1.2 + 0.5, 0.0, 1.0) * smoothstep(0.0, 0.12, dr);
  vec2 q = max(uBox.xy - px, px - uBox.zw);
  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float ink = max(line, dots) * smoothstep(0.0, 96.0 * uDpr, sd) * uFade;
  gl_FragColor = vec4(mix(vec3(0.961, 0.961, 0.945), vec3(0.0), ink), 1.0);
}`;
// The sword streak: swells in the middle, sharp at both ends, white with an ink edge.
const STREAK = /* glsl */ `uniform float uP, uA, uW;
varying vec2 vUv;
void main() {
  float x = vUv.x, head = uP * 1.3, tail = head - 0.75;
  float k = clamp((x - tail) / (head - tail), 0.0, 1.0);
  float th = pow(max(sin(3.14159265 * k), 0.0), 0.7) * uW;
  float y = abs(vUv.y - 0.5) * 2.0;
  float aa = fwidth(y) * 1.2;
  float body = (1.0 - smoothstep(th - aa, th + aa, y)) * step(tail, x) * step(x, head);
  float core = 1.0 - smoothstep(th * 0.45 - aa, th * 0.45 + aa, y);
  gl_FragColor = vec4(vec3(core), body * uA);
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

// ---------- The 3D fight ----------
function build() {
  const canvas = $("#scene");
  const lite = small() || (navigator.hardwareConcurrency || 8) <= 4;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lite ? 1.5 : 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  // Ambient plus a key light from the upper left add up to about pi, so a print facing the
  // camera shows its true colours and only darkens a little as it turns.
  scene.add(new THREE.AmbientLight(0xffffff, 2.3));
  const key = new THREE.DirectionalLight(0xffffff, 0.9);
  key.position.set(-2, 3, 5);
  scene.add(key);

  // The burst of speed lines behind everything, drawn straight onto the screen. It leaves calm
  // paper under the words, and rushes inward on every impact.
  const bgU = {
    uRes: { value: new THREE.Vector2(1, 1) },
    uC: { value: new THREE.Vector2() },
    uBox: { value: new THREE.Vector4(-1e4, -1e4, -1e4, -1e4) },
    uDpr: { value: 1 },
    uPow: { value: 0 },
    uSeed: { value: 3 },
    uFade: { value: reduce ? 1 : 0 },
    uR: { value: 200 }, // half the print's size on screen: the lines start just outside it
  };
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ uniforms: bgU, vertexShader: SCREEN, fragmentShader: LINES, depthTest: false, depthWrite: false })
  );
  bg.frustumCulled = false;
  bg.renderOrder = -1;
  scene.add(bg);

  // ---------- The prints ----------
  const S = 2, TH = 0.05; // a print is 2 units square and as thick as card
  const blank = new THREE.DataTexture(new Uint8Array([226, 226, 220, 255]), 1, 1);
  blank.colorSpace = THREE.SRGBColorSpace;
  blank.needsUpdate = true;
  const edgeM = new THREE.MeshLambertMaterial({ color: 0x0c0c0c });
  const backM = new THREE.MeshLambertMaterial({ color: 0xedede8 });
  const faceM = P.map(() => new THREE.MeshLambertMaterial({ map: blank }));
  const have = P.map(() => 0), asked = P.map(() => 0);
  const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const load = (k, big) => {
    const lv = big ? 2 : 1;
    if (k < 0 || k >= N || asked[k] >= lv) return;
    asked[k] = lv;
    image(pic(P[k].slug, !big))
      .then((im) => {
        if (have[k] >= lv) return;
        const t = new THREE.Texture(im);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = aniso;
        t.needsUpdate = true;
        const old = faceM[k].map;
        faceM[k].map = t;
        have[k] = lv;
        if (old !== blank) old.dispose();
      })
      .catch(() => {});
  };

  // Everything on stage hangs from one rig that sways a little and leans toward the pointer.
  const rig = new THREE.Group();
  scene.add(rig);
  const whole = new THREE.Mesh(new THREE.BoxGeometry(S, S, TH), [edgeM, edgeM, edgeM, edgeM, faceM[0], backM]);
  rig.add(whole);
  let wearing = 0;
  const wear = (k) => {
    if (wearing === k) return;
    wearing = k;
    whole.material[4] = faceM[k];
  };

  // The two halves of the print being cut, rebuilt for every cut along its own line.
  const halves = [1, -1].map((sg) => {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), [faceM[0], edgeM, backM]);
    m.scale.setScalar(S);
    m.visible = false;
    m.userData = { sg, c: [0.5, 0.5] };
    rig.add(m);
    return m;
  });
  const cutL = { a: 0, d: [1, 0], n: [0, 1], p: [0.5, 0.5] };
  let cutK = -1;
  // Each print has its own cut, the same every time: strokes alternate between / and \.
  const lineFor = (k) => {
    const h = (s) => {
      const v = Math.sin(k * 127.1 + s * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    return { a: (k % 2 ? -1 : 1) * (0.4 + 0.55 * h(1)), off: (h(2) - 0.5) * 0.2 };
  };
  const makeHalves = (k) => {
    cutK = k;
    const { a, off } = lineFor(k);
    const d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
    const p = [0.5 + n[0] * off, 0.5 + n[1] * off];
    Object.assign(cutL, { a, d, n, p });
    halves.forEach((m) => {
      const poly = clip(SQUARE, p, n, m.userData.sg);
      const c = centroid(poly);
      // Shape coordinates run 0 to 1 across the print, so the lids' UVs are the picture's own.
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y))), { depth: TH / S, bevelEnabled: false });
      const lids = { ...g.groups[0] }, sides = { ...g.groups[1] }, half = lids.count / 2;
      g.clearGroups();
      g.addGroup(lids.start, half, 2); // underside: plain paper
      g.addGroup(lids.start + half, half, 0); // top: the picture
      g.addGroup(sides.start, sides.count, 1); // the cut edges: ink
      g.translate(-c[0], -c[1], -TH / S / 2); // pivot on the piece's own centre
      m.geometry.dispose();
      m.geometry = g;
      m.material[0] = faceM[k];
      m.userData.c = c;
    });
  };
  // The halves at a point of the cut: the upper piece slips down along the line, then both fly
  // apart, tumbling, the upper one toward the camera and the lower one down and away.
  const axis = new THREE.Vector3();
  const fly = (f) => {
    const q = clamp((f - IMP) / (1 - IMP), 0, 1);
    const slip = ease.out(clamp(q / 0.3, 0, 1)) * 0.07, fl = q * q;
    const { d, n } = cutL, down = d[1] < 0 ? 1 : -1;
    axis.set(d[0], d[1], 0);
    halves.forEach((m) => {
      const { c, sg } = m.userData, up = sg > 0;
      const sl = slip * down * (up ? 1 : -0.35);
      const out = fl * (up ? 3.2 : 2.6) * sg;
      const x = c[0] - 0.5 + d[0] * sl + n[0] * out;
      const y = c[1] - 0.5 + d[1] * sl + n[1] * out - fl * (up ? 1.1 : 2.2);
      m.position.set(x * S, y * S, fl * (up ? 2.2 : -1.6));
      m.quaternion.setFromAxisAngle(axis, sg * fl * 2.6);
      m.rotateZ(sg * fl * 0.9);
    });
  };

  // The sword stroke: a white streak edged in ink that runs along the cut and thins away.
  const stU = { uP: { value: 0 }, uA: { value: 0 }, uW: { value: 1 } };
  const streak = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({ uniforms: stU, vertexShader: VERT, fragmentShader: STREAK, transparent: true, depthTest: false, depthWrite: false })
  );
  streak.scale.set(S * 3.6, S * 0.14, 1);
  streak.renderOrder = 4;
  streak.visible = false;
  rig.add(streak);
  const slash = (f) => {
    const fade = 1 - clamp((f - 0.12) / 0.24, 0, 1);
    streak.visible = fade > 0;
    stU.uP.value = clamp(f / 0.1, 0, 1);
    stU.uA.value = fade;
    stU.uW.value = 0.3 + 0.7 * fade;
    streak.position.set((cutL.p[0] - 0.5) * S, (cutL.p[1] - 0.5) * S, TH * 0.5 + 0.02);
    streak.rotation.set(0, 0, cutL.a);
  };

  // Scraps of paper and flecks of ink thrown out of the cut.
  const NB = lite ? 36 : 72;
  const bitGeo = new THREE.BufferGeometry();
  bitGeo.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.18, 0, 0.5, 0.04, 0, -0.2, 0.24, 0], 3));
  const bits = new THREE.InstancedMesh(bitGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NB);
  bits.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bits.frustumCulled = false;
  bits.renderOrder = 3;
  const tint = new THREE.Color();
  const none = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < NB; i++) {
    bits.setColorAt(i, tint.set(i % 4 ? 0x0a0a0a : 0xffffff));
    bits.setMatrixAt(i, none);
  }
  rig.add(bits);
  const bp = new Float32Array(NB * 3), bv = new Float32Array(NB * 3), br = new Float32Array(NB * 3), bw = new Float32Array(NB * 3);
  const life = new Float32Array(NB), span_ = new Float32Array(NB), big = new Float32Array(NB);
  let bitsLive = false;
  const spawn = () => {
    const { d, n, p } = cutL;
    for (let i = 0; i < NB; i++) {
      const o = i * 3, t = (Math.random() - 0.5) * 1.1, sg = Math.random() < 0.5 ? 1 : -1, sp = 1 + Math.random() * 3.6;
      bp[o] = (p[0] - 0.5 + d[0] * t) * S;
      bp[o + 1] = (p[1] - 0.5 + d[1] * t) * S;
      bp[o + 2] = TH;
      bv[o] = n[0] * sg * sp + d[0] * (Math.random() - 0.5) * 2.6;
      bv[o + 1] = n[1] * sg * sp + d[1] * (Math.random() - 0.5) * 2.6 + 1.2;
      bv[o + 2] = 0.5 + Math.random() * 3;
      for (let j = 0; j < 3; j++) {
        br[o + j] = Math.random() * 6;
        bw[o + j] = (Math.random() - 0.5) * 22;
      }
      life[i] = 1;
      span_[i] = 0.55 + Math.random() * 0.6;
      big[i] = 0.05 + Math.random() * 0.13;
    }
    bitsLive = true;
  };
  const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
  const stepBits = (dt) => {
    if (!bitsLive) return;
    let any = false;
    for (let i = 0; i < NB; i++) {
      if (life[i] <= 0) {
        bits.setMatrixAt(i, none);
        continue;
      }
      any = true;
      const o = i * 3;
      life[i] -= dt / span_[i];
      bv[o + 1] -= 9 * dt;
      for (let j = 0; j < 3; j++) {
        bp[o + j] += bv[o + j] * dt;
        br[o + j] += bw[o + j] * dt;
      }
      const s = big[i] * Math.max(0, life[i]);
      m4.compose(pv.set(bp[o], bp[o + 1], bp[o + 2]), qt.setFromEuler(eu.set(br[o], br[o + 1], br[o + 2])), sv.set(s, s, s));
      bits.setMatrixAt(i, m4);
    }
    bits.instanceMatrix.needsUpdate = true;
    bitsLive = any;
  };

  // ---------- Framing ----------
  const size = { w: 1, h: 1 };
  const TAN = Math.tan((36 * Math.PI) / 360);
  let D = 5, CX = 0.66, CY = 0.54;
  const buf = new THREE.Vector2();
  // Points the centre of view at (cx, cy) on screen, as fractions of its size, so the print can
  // sit beside the words instead of under them.
  const place = (cx, cy) => {
    const W = size.w, H = size.h, px = cx * W, py = cy * H;
    const FW = 2 * Math.max(px, W - px), FH = 2 * Math.max(py, H - py);
    camera.aspect = FW / FH;
    camera.fov = (2 * Math.atan(TAN * (FH / H)) * 180) / Math.PI;
    camera.setViewOffset(FW, FH, FW / 2 - px, FH / 2 - py, W, H);
  };

  // The calm patch of paper under the words follows whichever words are showing.
  const boxes = { hero: $("#hero"), cap: $("#cap"), end: $("#end") };
  let state = "";
  const calm = new THREE.Vector4(), calmT = new THREE.Vector4();
  let calmSnap = true, remeasure = 0;
  const measure = () => {
    if (!state) return;
    const r = boxes[state].getBoundingClientRect(), s = stage.getBoundingClientRect();
    const k = bgU.uDpr.value, H = s.height, m = 24;
    calmT.set((r.left - s.left - m) * k, (H - (r.bottom - s.top) - m) * k, (r.right - s.left + m) * k, (H - (r.top - s.top) + m) * k);
  };

  const resize = () => {
    size.w = stage.clientWidth;
    size.h = stage.clientHeight;
    renderer.setSize(size.w, size.h, false);
    renderer.getDrawingBufferSize(buf);
    const asp = size.w / size.h, tall = asp < 0.9;
    // How far back the camera stands so a print fills its share of the screen.
    D = tall
      ? Math.max(S / (0.72 * asp * 2 * TAN), S / (0.38 * 2 * TAN))
      : Math.max(S / (0.56 * 2 * TAN), S / (0.36 * asp * 2 * TAN));
    CX = tall ? 0.5 : 0.66;
    CY = tall ? 0.31 : 0.54;
    bgU.uRes.value.copy(buf);
    bgU.uDpr.value = buf.x / size.w;
    bgU.uR.value = ((0.5 * S) / (2 * D * TAN)) * buf.y;
    measure();
    calmSnap = compSnap = true;
  };
  // The burst centres on the print, and on the middle of the screen once the prints are gone.
  const comp = { x: 0.66, y: 0.54 };
  let compSnap = true;
  const compose = (dt) => {
    const end = state === "end", tx = end ? 0.5 : CX, ty = end ? 0.5 + (tall() ? 28 : 32) / size.h : CY;
    if (!compSnap && Math.abs(tx - comp.x) + Math.abs(ty - comp.y) < 1e-4) return;
    const kc = compSnap ? 1 : 1 - Math.exp(-dt * 4);
    compSnap = false;
    comp.x += (tx - comp.x) * kc;
    comp.y += (ty - comp.y) * kc;
    place(comp.x, comp.y);
    bgU.uC.value.set(comp.x * buf.x, (1 - comp.y) * buf.y);
  };
  const tall = () => size.w / size.h < 0.9;
  addEventListener("resize", resize);

  // ---------- Pointer ----------
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, mouse: false };
  stage.addEventListener("pointermove", (e) => {
    const r = stage.getBoundingClientRect();
    ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    ptr.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    ptr.mouse = e.pointerType === "mouse";
  });
  stage.addEventListener("pointerleave", () => {
    ptr.x = ptr.y = 0;
    ptr.mouse = false;
  });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const over = (nx, ny) => {
    ndc.set(nx, ny);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObject(whole, false).length > 0;
  };
  let still = true; // a print stands at rest, so it can be clicked
  canvas.addEventListener("click", (e) => {
    const r = canvas.getBoundingClientRect();
    if (still && whole.visible && over(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2)) panel.open(P[wearing]);
  });

  // ---------- The words ----------
  const capTitle = $("#c-title"), capQuote = $("#c-quote"), count = $("#count");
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
    count.textContent = `${two(Math.min(sh, N - 1) + 1)} / ${two(N)}`;
    measure();
    clearTimeout(remeasure);
    remeasure = setTimeout(measure, 480); // again once any entrance has settled
  };

  // ---------- Impacts ----------
  const sfx = $("#sfx");
  const SFX = ["ズバッ", "ザンッ", "シュパッ", "ズシャッ"];
  const v3 = new THREE.Vector3();
  let pow = 0, shake = 0, lastFlash = 0;
  const impact = (k) => {
    if (cutK !== k) makeHalves(k);
    pow = 1;
    shake = 1;
    spawn();
    const now = performance.now();
    if (now - lastFlash > 450) {
      // One inverted frame, the way manga marks a hit; never more than twice a second.
      lastFlash = now;
      stage.classList.add("flash");
      setTimeout(() => stage.classList.remove("flash"), 70);
    }
    rig.updateMatrixWorld(true);
    const { p, n } = cutL;
    v3.set((p[0] - 0.5 + n[0] * 0.32) * S, (p[1] - 0.5 + n[1] * 0.32) * S, 0).applyMatrix4(rig.matrixWorld).project(camera);
    sfx.textContent = SFX[k % SFX.length];
    sfx.style.left = `${(((v3.x + 1) / 2) * size.w).toFixed(0)}px`;
    sfx.style.top = `${(((1 - v3.y) / 2) * size.h).toFixed(0)}px`;
    sfx.style.setProperty("--r", `${((-cutL.a * 180) / Math.PI / 2).toFixed(1)}deg`);
    sfx.classList.remove("pop");
    void sfx.offsetWidth;
    sfx.classList.add("pop");
  };
  const land = () => {
    pow = Math.max(pow, 0.6);
    shake = Math.max(shake, 0.5);
  };
  const fuse = () => {
    pow = Math.max(pow, 0.45);
    shake = Math.max(shake, 0.4);
  };
  // Fire the moments the display position crosses on its way: the hit, the landing, and on the
  // way back the two halves meeting again.
  const events = (a, b) => {
    if (b > a) {
      if (Math.floor(b - IMP) > Math.floor(a - IMP)) impact(Math.floor(b - IMP));
      const l = Math.floor(b - LAND);
      if (l > Math.floor(a - LAND) && l + 1 < N) land();
    } else if (Math.floor(b - IMP) < Math.floor(a - IMP)) fuse();
  };

  // ---------- Each frame ----------
  const t0 = performance.now();
  let last = t0, T = 0, frameNo = 0, onScreen = true;
  let x = stopNow(); // the display position, in stops; it walks to the scroll's stop one cut at a time
  let intro = reduce || x > 0 ? 1 : 0, introGo = false;
  let boil = 0, hoverLift = 0, hovering = false, restT = 0, lastK = -1;
  new IntersectionObserver(([e]) => (onScreen = e.isIntersecting)).observe(cut);

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!onScreen) return;
    T += dt;
    frameNo++;

    // The opening: the lines draw in and the first print slams out of the burst.
    if (intro < 1) {
      if (!introGo) introGo = have[0] > 0 || now - t0 > 1500;
      if (introGo) {
        const a = intro;
        intro = Math.min(1, intro + dt / 1.1);
        if (a < 0.8 && intro >= 0.8) land();
      }
    }

    const want = stopNow();
    if (reduce) x = want;
    else if (intro >= 0.8 && x !== want) {
      const gap = want - x, sp = ((1 + Math.max(0, Math.abs(gap) - 1) * 1.4) / 0.95) * dt;
      const a = x;
      x = Math.abs(gap) <= sp ? want : x + Math.sign(gap) * sp;
      events(a, x);
    }
    const k = Math.floor(x), f = x - k;
    still = f === 0;
    if (k !== lastK) {
      lastK = k;
      restT = 0;
      for (let j = k - 1; j <= k + 3; j++) load(j, false);
    }

    // What is on stage at this point of the fight.
    let s = 1, side = k % 2 ? -1 : 1;
    if (still) {
      halves[0].visible = halves[1].visible = streak.visible = false;
      whole.visible = k < N;
      if (k < N) wear(k);
      if (intro < 1) (s = clamp((intro - 0.15) / 0.65, 0, 1)), (side = 1);
      restT += dt;
      if (!lite && k < N && restT > 0.7) load(k, true);
    } else {
      if (cutK !== k) makeHalves(k);
      halves[0].visible = halves[1].visible = true;
      fly(f);
      slash(f);
      s = clamp((f - 0.22) / 0.34, 0, 1);
      whole.visible = k + 1 < N && s > 0;
      if (k + 1 < N) wear(k + 1);
    }
    // The incoming print flies out of the burst, overshoots toward you and settles.
    const e = ease.back(s), r = 1 - ease.out(s);
    whole.position.set(0, 0, lerp(-18, 0, e) + hoverLift);
    whole.rotation.set(0.55 * r, side * 1.2 * r, side * 0.45 * r);
    stepBits(dt);

    if (!reduce) {
      const kk = 1 - Math.exp(-dt * 5);
      const tx = ptr.mouse ? clamp(ptr.x - (2 * CX - 1), -1, 1) : 0, ty = ptr.mouse ? clamp(ptr.y - (2 * CY - 1), -1, 1) : 0;
      ptr.sx += (tx - ptr.sx) * kk;
      ptr.sy += (ty - ptr.sy) * kk;
      rig.rotation.set(ptr.sy * 0.18 + Math.sin(T * 0.7) * 0.025, ptr.sx * 0.24 + Math.sin(T * 0.5) * 0.04, Math.sin(T * 0.45) * 0.012);
      rig.position.y = Math.sin(T * 0.9) * 0.035;
    }

    // Impact: the camera shakes and the lines rush in, then both settle.
    shake *= Math.exp(-dt * 9);
    pow *= Math.exp(-dt * 2.2);
    const j = reduce ? 0 : shake;
    camera.position.set((Math.random() - 0.5) * 0.16 * j, (Math.random() - 0.5) * 0.16 * j, D);
    camera.rotation.set(0, 0, (Math.random() - 0.5) * 0.035 * j);
    bgU.uPow.value = pow;
    bgU.uFade.value = reduce ? 1 : ease.out(clamp(intro / 0.4, 0, 1));
    if (pow > 0.15 && !reduce && (boil += dt) > 1 / 12) {
      boil = 0; // the lines redraw a few times a second while the action lasts
      bgU.uSeed.value = (bgU.uSeed.value + 1.618) % 89;
    }
    compose(dt);
    calm.lerp(calmT, calmSnap ? 1 : 1 - Math.exp(-dt * 8));
    calmSnap = false;
    bgU.uBox.value.copy(calm);

    // The words follow the print that is landing.
    const sh = still ? k : f < 0.42 ? k : k + 1;
    const st = sh >= N ? "end" : sh === 0 ? "hero" : "cap";
    if (sh !== shown || st !== state) words(sh, st);

    if (ptr.mouse && frameNo % 3 === 0) {
      const h = still && whole.visible && intro >= 1 && over(ptr.x, -ptr.y);
      if (h !== hovering) {
        hovering = h;
        canvas.classList.toggle("grab", h);
      }
    }
    hoverLift += ((hovering ? 0.14 : 0) - hoverLift) * (1 - Math.exp(-dt * 10));
    renderer.render(scene, camera);
  }

  // ---------- Start ----------
  for (let j = 0; j < 4; j++) load(j, false);
  const x0 = Math.min(x, N);
  words(x0, x0 >= N ? "end" : x0 === 0 ? "hero" : "cap");
  resize();
  document.fonts && document.fonts.ready.then(measure);
  boxes.cap.hidden = boxes.end.hidden = false;
  stage.classList.add("ready");
  if (intro < 1) {
    stage.classList.add("intro");
    setTimeout(() => stage.classList.remove("intro"), 2400);
  }
  requestAnimationFrame(tick);
  return {};
}
