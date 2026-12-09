// Print Bin: the shop as a browsing bin. Every print stands in a pine crate on cobalt studio
// paper, lit by late sun through a window. Scrolling, dragging, the arrow buttons or the arrow
// keys flip the front print toward you and lift the next one out, the way you flip through
// records. Without WebGL the same words sit beside one print.
import * as THREE from "three";
import { catalog, pic, reduce, small, esc, webgl, details, tab, ease, clamp, lerp, image } from "../shared/store.js";

const $ = (s) => document.querySelector(s);
const root = document.documentElement;

tab(4, "Print Bin");
const data = await catalog();
const P = data.posters;
const N = P.length;
const price = `A$${data.size.price}`;
document.querySelectorAll("[data-count]").forEach((e) => (e.textContent = data.word.toLowerCase()));
document.querySelectorAll("[data-price]").forEach((e) => (e.textContent = price));

$("#grid").innerHTML = P.map(
  (p, i) => `
  <li><button class="pick" type="button" data-i="${i}">
    <span class="art"><img src="${pic(p.slug, true)}" alt="" width="700" height="700" loading="lazy" decoding="async"></span>
    <span class="ledge" aria-hidden="true"></span>
    <span class="label"><b>${esc(p.title)}</b><span>${price}</span></span>
  </button></li>`
).join("");

// ---------- The bin in scroll terms ----------
const bin = $("#bin");
const stage = $("#stage");
bin.style.setProperty("--steps", N);
const span = () => Math.max(1, bin.offsetHeight - innerHeight);
const progress = () => clamp((scrollY - bin.offsetTop) / span(), 0, 1);
// Stops 0 to N-1 are the prints and N is the bin flipped all the way through. Each flip starts
// a little way into its stretch of scrolling, so it answers the first flick of the wheel.
const stopNow = () => Math.min(N, Math.floor(progress() * N + 0.7));
let pend = null; // the stop a button, key or drag asked for, while the page scrolls there
const base = () => (pend && performance.now() - pend.t < 900 ? pend.k : stopNow());
const go = (k) => {
  if (!view || k > N) return $("#prints").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  k = clamp(k, 0, N);
  pend = { k, t: performance.now() };
  scrollTo({ top: bin.offsetTop + (k / N) * span(), behavior: reduce ? "auto" : "smooth" });
};

let view = null; // the 3D bin, once it runs
let shown = 0; // the print the words are about
const panel = details(data, { open: () => view && view.pause(true), close: () => view && view.pause(false) });
document.addEventListener("click", (e) => {
  const c = e.target.closest(".pick");
  if (c) panel.open(P[+c.dataset.i]);
});
$("#start").addEventListener("click", () => go(1));
$("#h-open").addEventListener("click", () => panel.open(P[0]));
$("#c-open").addEventListener("click", () => panel.open(P[Math.min(shown, N - 1)]));
$("#again").addEventListener("click", () => go(0));
$("#prev").addEventListener("click", () => go(base() - 1));
$("#next").addEventListener("click", () => go(base() + 1));
addEventListener("keydown", (e) => {
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!d || !view || panel.isOpen() || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.target.closest && e.target.closest("input, textarea, select, [role=radiogroup], details")) return;
  const r = bin.getBoundingClientRect();
  if (r.top > innerHeight / 2 || r.bottom < innerHeight / 2) return;
  e.preventDefault();
  go(base() + d);
});
const hint = $("#hint");
const onScroll = () => hint.classList.toggle("off", scrollY > 40);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ---------- Painted textures ----------
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
// A pine board: warm bands, fine wavy grain along its length and now and then a knot.
function pine(w, h, seed) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  const r = seeded(seed * 7919 + 13);
  g.fillStyle = "#d9bb8b";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) {
    const y = r() * h, hh = h * (0.08 + r() * 0.3);
    g.fillStyle = r() < 0.5 ? `rgba(178,134,82,${0.1 + r() * 0.14})` : `rgba(238,216,174,${0.12 + r() * 0.16})`;
    g.fillRect(0, y, w, hh);
  }
  const knots = r() < 0.75 ? [[w * (0.12 + r() * 0.76), h * (0.3 + r() * 0.4)]] : [];
  const lines = Math.round(h * 0.9);
  for (let i = 0; i < lines; i++) {
    const y0 = r() * h, amp = 0.6 + r() * 2.6, fr = ((1 + r() * 2.5) * Math.PI * 2) / w, ph = r() * 6.283;
    g.strokeStyle = `rgba(146,100,54,${0.07 + r() * 0.2})`;
    g.lineWidth = 0.5 + r() * 1.3;
    g.beginPath();
    for (let x = 0; x <= w; x += 6) {
      let y = y0 + Math.sin(x * fr + ph) * amp + Math.sin(x * fr * 3.3 + ph * 2) * amp * 0.3;
      for (const [kx, ky] of knots) {
        const dx = (x - kx) / (h * 0.9), dy = y - ky, near = Math.exp(-dx * dx * 3);
        y += Math.sign(dy || 1) * near * Math.max(0, h * 0.22 - Math.abs(dy)) * 0.8; // grain bends round the knot
      }
      x ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
  for (const [kx, ky] of knots) {
    for (let k = 7; k >= 1; k--) {
      g.strokeStyle = `rgba(118,76,38,${0.12 + (7 - k) * 0.05})`;
      g.lineWidth = 1.2;
      g.beginPath();
      g.ellipse(kx, ky, k * 3.2, k * 1.3, 0, 0, 6.283);
      g.stroke();
    }
    g.fillStyle = "rgba(96,58,26,.7)";
    g.beginPath();
    g.ellipse(kx, ky, 3.5, 2, 0, 0, 6.283);
    g.fill();
  }
  return c;
}
// The crate's name, sprayed through a stencil onto the top front board.
function stencil(c, font) {
  const w = c.width, h = c.height;
  const L = document.createElement("canvas"); // the paint, on its own layer so wear only takes paint off
  L.width = w;
  L.height = h;
  const g = L.getContext("2d");
  const r = seeded(41);
  g.font = `700 ${Math.round(h * 0.74)}px ${font}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  if ("letterSpacing" in g) g.letterSpacing = `${Math.round(h * 0.08)}px`;
  g.fillStyle = "rgba(24,38,78,.16)"; // a little overspray round the letters
  for (let i = 0; i < 6; i++) g.fillText("KAMI", w / 2 + (r() - 0.5) * 3, h * 0.54 + (r() - 0.5) * 3);
  g.fillStyle = "rgba(24,38,78,.86)";
  g.fillText("KAMI", w / 2, h * 0.54);
  g.globalCompositeOperation = "destination-out"; // worn where hands have grabbed the crate
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(0,0,0,${0.2 + r() * 0.5})`;
    g.fillRect(w * (0.3 + r() * 0.4), r() * h, 1 + r() * 3, 1 + r() * 2);
  }
  c.getContext("2d").drawImage(L, 0, 0);
}
// The window the sun comes through: nine panes in a frame, cast across the paper and the crate.
function windowLight() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#fff";
  const xs = [[8, 40], [44, 84], [88, 120]], ys = [[10, 42], [46, 86], [90, 118]];
  for (const [x0, x1] of xs) for (const [y0, y1] of ys) g.fillRect(x0, y0, x1 - x0, y1 - y0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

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
  stage.classList.remove("wait");
  $("#start").textContent = "See all prints";
}

// ---------- The 3D bin ----------
function build() {
  const canvas = $("#scene");
  const lite = small() || (navigator.hardwareConcurrency || 8) <= 4;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lite ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1d3570);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  let dirty = true; // something changed that the next frame has to show

  // ---------- Light ----------
  // Late sun through a window up on the left, with the window's frame in it, and a cool fill
  // from the room. A white print facing the sun comes out white.
  const sun = new THREE.SpotLight(0xfff0de, 1, 0, 0.42, 0.2, 2);
  sun.position.set(-6.2, 8.2, 7.4);
  sun.target.position.set(0.3, 0.6, -0.5);
  sun.map = windowLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  sun.shadow.camera.near = 5;
  sun.shadow.camera.far = 32;
  const far = sun.position.distanceTo(sun.target.position);
  sun.intensity = Math.PI * far * far * 0.7;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(0xf0f3ff, 0x7084ba, 2.05));

  // ---------- The paper ----------
  // One sheet of cobalt studio paper: a floor that curves up into a wall behind the crate.
  const R = 2.8, ZW = -5.4, WIDE = 40;
  const prof = [[24, 0, 0, 1]];
  for (let i = 0; i <= 14; i++) {
    const f = (i / 14) * (Math.PI / 2);
    prof.push([ZW + R - R * Math.sin(f), R - R * Math.cos(f), Math.sin(f), Math.cos(f)]);
  }
  prof.push([ZW, 26, 1, 0]);
  const bp = [], bn = [], bi = [];
  prof.forEach(([z, y, nz, ny], i) => {
    bp.push(-WIDE, y, z, WIDE, y, z);
    bn.push(0, ny, nz, 0, ny, nz);
    if (i) {
      const a = (i - 1) * 2;
      bi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const sweepGeo = new THREE.BufferGeometry();
  sweepGeo.setAttribute("position", new THREE.Float32BufferAttribute(bp, 3));
  sweepGeo.setAttribute("normal", new THREE.Float32BufferAttribute(bn, 3));
  sweepGeo.setIndex(bi);
  const sweep = new THREE.Mesh(sweepGeo, new THREE.MeshLambertMaterial({ color: 0x2b4c9b }));
  sweep.receiveShadow = true;
  scene.add(sweep);

  // ---------- The crate ----------
  const IW = 2.36, ID = 3.0, T = 0.1, SL = 0.3, GAP = 0.05;
  const crate = new THREE.Group();
  scene.add(crate);
  const woodTex = (c) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    return t;
  };
  const boards = [1, 2, 3, 4].map((s) => pine(1024, 120, s));
  const woodM = boards.map((c) => new THREE.MeshLambertMaterial({ map: woodTex(c) }));
  const plank = (w, h, d, m, x, y, z) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    p.position.set(x, y, z);
    p.castShadow = p.receiveShadow = true;
    crate.add(p);
    return p;
  };
  plank(IW + 2 * T, T, ID + 2 * T, woodM[3], 0, T / 2, 0); // the bottom
  for (let i = 0; i < 3; i++) {
    const y = T + i * (SL + GAP) + SL / 2;
    plank(T, SL, ID + 2 * T, woodM[i % 4], -(IW / 2 + T / 2), y, 0);
    plank(T, SL, ID + 2 * T, woodM[(i + 1) % 4], IW / 2 + T / 2, y, 0);
    plank(IW, SL, T, woodM[(i + 2) % 4], 0, y, -(ID / 2 + T / 2));
  }
  plank(IW, SL, T, woodM[1], 0, T + SL / 2, ID / 2 + T / 2);
  const frontC = pine(1024, 120, 9);
  const frontM = new THREE.MeshLambertMaterial({ map: woodTex(frontC) });
  const wm = woodM[1]; // the name only on the board's face, not on its edges
  plank(IW, SL, T, [wm, wm, wm, wm, frontM, wm], 0, T + SL + GAP + SL / 2, ID / 2 + T / 2);
  const postH = [T + 2 * SL + GAP, T + 3 * SL + 2 * GAP];
  for (const sx of [-1, 1]) {
    plank(0.09, postH[0], 0.09, woodM[2], sx * (IW / 2 - 0.045), postH[0] / 2, ID / 2 - 0.045);
    plank(0.09, postH[1], 0.09, woodM[2], sx * (IW / 2 - 0.045), postH[1] / 2, -(ID / 2 - 0.045));
  }
  const font = '"Big Shoulders Stencil"';
  const paintName = () => {
    stencil(frontC, `${font}, "Arial Narrow", sans-serif`);
    frontM.map.needsUpdate = true;
    dirty = true;
  };
  document.fonts && document.fonts.load(`700 80px ${font}`).then(paintName, paintName);

  // A soft shadow where the crate stands on the paper, for the light from the room.
  const CN = 64, cs = new Uint8Array(CN * CN * 4);
  for (let y = 0; y < CN; y++)
    for (let x = 0; x < CN; x++) {
      const qx = Math.abs(x + 0.5 - CN / 2) - CN * 0.36, qy = Math.abs(y + 0.5 - CN / 2) - CN * 0.38;
      const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0);
      const a = 1 - ease.smooth(clamp((sd + 3) / 9, 0, 1));
      cs.set([13, 26, 61, Math.round(a * 200)], (y * CN + x) * 4);
    }
  const contactTex = new THREE.DataTexture(cs, CN, CN);
  contactTex.magFilter = contactTex.minFilter = THREE.LinearFilter;
  contactTex.needsUpdate = true;
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry((IW + 2 * T) * 1.3, (ID + 2 * T) * 1.26),
    new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false })
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.004;
  contact.renderOrder = -1;
  scene.add(contact);

  // ---------- The prints ----------
  // Each print is mounted on thin board and pivots on its bottom edge. Those you have flipped
  // past lean toward you against the front of the crate, the one you are looking at is lifted a
  // little and leans back, and the rest wait behind it.
  const S = 2, TH = 0.035;
  const AB = -0.34, AC = -0.18, AF = 0.62, LIFT = 0.6, DZ = 0.13;
  const Z0 = ID / 2 - 0.46; // the first print, flipped, rests on the top of the front board
  const zOf = (j) => Z0 - j * DZ;
  const printGeo = new THREE.BoxGeometry(S, S, TH);
  printGeo.translate(0, S / 2, 0);
  const edgeM = new THREE.MeshLambertMaterial({ color: 0xf2f0ea });
  const backM = new THREE.MeshLambertMaterial({ color: 0xe8e5dd });
  const blank = new THREE.DataTexture(new Uint8Array([236, 234, 228, 255]), 1, 1);
  blank.colorSpace = THREE.SRGBColorSpace;
  blank.needsUpdate = true;
  const faceM = P.map(() => new THREE.MeshStandardMaterial({ map: blank, roughness: 0.66, metalness: 0 }));
  const have = P.map(() => 0), asked = P.map(() => 0);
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
        dirty = true;
        if (old !== blank) old.dispose();
      })
      .catch(() => {});
  };
  // Where print j should be with the display position at x: its lean and how far it is lifted.
  const aim = (j, x) => {
    const d = x - j;
    if (d >= 1) return [AF, 0];
    if (d <= -1) return [AB, 0];
    if (d >= 0) {
      const s = ease.inOut(d);
      return [lerp(AC, AF, s), LIFT * (1 - s)];
    }
    const s = ease.inOut(d + 1);
    return [lerp(AB, AC, s), LIFT * s];
  };
  const prints = P.map((p, j) => {
    const m = new THREE.Mesh(printGeo, [edgeM, edgeM, edgeM, edgeM, faceM[j], backM]);
    m.castShadow = m.receiveShadow = true;
    m.position.set(0, T, zOf(j));
    crate.add(m);
    return { m, a: AB, va: 0, h: 0, vh: 0, rest: false };
  });
  // A print swings on a stiff spring: it flops onto the stack, bounces a little and settles.
  const swing = (pr, ta, th, dt) => {
    if (reduce) {
      const moved = pr.a !== ta || pr.h !== th;
      pr.a = ta;
      pr.h = th;
      pr.va = pr.vh = 0;
      return moved;
    }
    const n = 2, h = dt / n;
    for (let i = 0; i < n; i++) {
      pr.va += (170 * (ta - pr.a) - 15 * pr.va) * h;
      pr.a += pr.va * h;
      if (pr.a > AF) (pr.a = AF), pr.va > 0 && (pr.va *= -0.3);
      if (pr.a < AB) (pr.a = AB), pr.va < 0 && (pr.va *= -0.3);
      pr.vh += (120 * (th - pr.h) - 21 * pr.vh) * h;
      pr.h += pr.vh * h;
    }
    const still = Math.abs(pr.va) < 2e-3 && Math.abs(ta - pr.a) < 2e-4 && Math.abs(pr.vh) < 2e-3 && Math.abs(th - pr.h) < 2e-4;
    if (still) {
      pr.a = ta;
      pr.h = th;
      pr.va = pr.vh = 0;
    }
    return !still;
  };

  // ---------- Framing ----------
  const size = { w: 1, h: 1 };
  const TAN = Math.tan((30 * Math.PI) / 360);
  let D = 9, CX = 0.64, CY = 0.56, tall = false;
  // Points the centre of view at (cx, cy) on screen, as fractions of its size, so the crate can
  // sit beside the words instead of under them.
  const place = (cx, cy) => {
    const W = size.w, H = size.h, px = cx * W, py = cy * H;
    const FW = 2 * Math.max(px, W - px), FH = 2 * Math.max(py, H - py);
    camera.aspect = FW / FH;
    camera.fov = (2 * Math.atan(TAN * (FH / H)) * 180) / Math.PI;
    camera.setViewOffset(FW, FH, FW / 2 - px, FH / 2 - py, W, H);
  };
  const resize = () => {
    size.w = stage.clientWidth;
    size.h = stage.clientHeight;
    renderer.setSize(size.w, size.h, false);
    const asp = size.w / size.h;
    tall = asp < 0.9;
    // How far back the camera stands: the print fills its share of the height, and the crate
    // fits its share of the width.
    D = tall
      ? Math.max(3.1 / (0.86 * asp * 2 * TAN), S / (0.34 * 2 * TAN))
      : Math.max(S / (0.42 * 2 * TAN), 3.1 / (0.44 * asp * 2 * TAN));
    CX = tall ? 0.5 : 0.64;
    CY = tall ? 0.28 : 0.45;
    stage.style.setProperty("--cx", `${CX * 100}%`);
    place(CX, CY);
    dirty = true;
  };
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
  const over = (nx, ny, j) => {
    if (j < 0 || j >= N) return false;
    ndc.set(nx, ny);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObject(prints[j].m, false).length > 0;
  };
  // Drag a print down to flip it toward you, up to bring the last one back; a plain click on the
  // print in front opens it.
  let drag = null, dragged = false, cur = 0, canOpen = false;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag = { y: e.clientY };
    dragged = false;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add("grabbing");
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dy = e.clientY - drag.y;
    if (Math.abs(dy) > 6) dragged = true;
    if (Math.abs(dy) >= 48) {
      go(base() + (dy > 0 ? 1 : -1));
      drag.y = e.clientY;
    }
  });
  const letGo = () => {
    drag = null;
    canvas.classList.remove("grabbing");
  };
  canvas.addEventListener("pointerup", letGo);
  canvas.addEventListener("pointercancel", letGo);
  canvas.addEventListener("click", (e) => {
    if (dragged) return;
    const r = canvas.getBoundingClientRect();
    if (canOpen && over(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, cur)) panel.open(P[cur]);
  });

  // ---------- The words ----------
  const boxes = { hero: $("#hero"), cap: $("#cap"), end: $("#end") };
  const tagEl = $("#tag"), cNo = $("#c-no"), cTitle = $("#c-title"), cQuote = $("#c-quote"), count = $("#count"), prev = $("#prev");
  let state = "";
  const words = (sh, st) => {
    shown = sh;
    state = st;
    if (st === "cap") {
      cNo.textContent = `No. ${P[sh].no}`;
      cTitle.textContent = P[sh].title;
      cQuote.textContent = P[sh].quote;
      if (!reduce) {
        tagEl.classList.remove("swing");
        void tagEl.offsetWidth;
        tagEl.classList.add("swing");
      }
    }
    for (const n in boxes) boxes[n].classList.toggle("on", n === st);
    count.textContent = `${Math.min(sh, N - 1) + 1} of ${N}`;
    prev.disabled = sh <= 0;
  };

  // ---------- Each frame ----------
  const t0 = performance.now();
  let last = t0, frameNo = 0, onScreen = true, paused = false;
  let x = stopNow(); // the display position, in stops; it walks to the scroll's stop a flip at a time
  let intro = reduce || x > 0 ? 1 : 0, introGo = false;
  const RIF = Math.min(6.5, N - 1); // the opening riffle starts with this many prints flipped forward
  let restT = 0, lastK = -1, hovering = false, hoverLift = 0;
  const look = new THREE.Vector3(), lookT = new THREE.Vector3();
  let dist = 0, snap = true;
  prints.forEach((pr, j) => ([pr.a, pr.h] = aim(j, intro < 1 ? RIF : x)));
  new IntersectionObserver(([e]) => (onScreen = e.isIntersecting)).observe(bin);

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!onScreen || paused) return;
    frameNo++;
    let busy = dirty;

    // The opening: a thumb riffles back through the front of the bin to the first print.
    if (intro < 1) {
      if (!introGo && ((have[0] && have[1]) || now - t0 > 1500)) {
        introGo = true;
        stage.classList.replace("wait", "intro");
        setTimeout(() => stage.classList.remove("intro"), 2400);
      }
      if (introGo) intro = Math.min(1, intro + dt / 1.5);
      busy = true;
    }

    const want = stopNow();
    if (intro < 1) x = RIF * (1 - ease.out(intro));
    else if (reduce) x = want;
    else if (x !== want) {
      const gap = want - x, sp = ((1 + Math.max(0, Math.abs(gap) - 1) * 1.6) / 0.55) * dt;
      x = Math.abs(gap) <= sp ? want : x + Math.sign(gap) * sp;
      busy = true;
    }
    if (pend && want === pend.k) pend = null;
    const k = Math.min(Math.floor(x), N), f = x - k;
    const still = f === 0 && intro >= 1;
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
    canOpen = still && k < N;

    // The prints swing toward where they should be.
    for (let j = 0; j < N; j++) {
      const pr = prints[j];
      const [ta, th] = aim(j, x);
      if (swing(pr, ta, th + (j === k && still ? hoverLift : 0), dt)) busy = true;
      pr.m.rotation.x = pr.a;
      pr.m.position.y = T + pr.h;
    }

    // The camera follows the print in front, a little above and to the right, and leans with
    // the pointer. Past the last print it steps back to show the whole bin.
    const endness = clamp(x - (N - 1), 0, 1);
    const zc = zOf(Math.min(x, N - 1));
    // (it follows most of the way back, so the crate stays put on screen)
    lookT.set(0, lerp(T + LIFT + 0.98, 0.7, endness), lerp(Z0 + (zc - Z0) * 0.65 - 0.18, 0, endness));
    const distT = D * (1 + 0.16 * endness);
    if (!reduce) {
      const kk = 1 - Math.exp(-dt * 4);
      const tx = ptr.mouse ? clamp(ptr.x - (2 * CX - 1), -1, 1) : 0, ty = ptr.mouse ? clamp(ptr.y - (2 * CY - 1), -1, 1) : 0;
      if (Math.abs(tx - ptr.sx) + Math.abs(ty - ptr.sy) > 2e-3) {
        ptr.sx += (tx - ptr.sx) * kk; // still easing toward the pointer
        ptr.sy += (ty - ptr.sy) * kk;
        busy = true;
      }
    }
    const kc = snap || reduce ? 1 : 1 - Math.exp(-dt * 5);
    snap = false;
    // ease toward the framing, and stop once the rest would be under a pixel
    if (look.distanceToSquared(lookT) > 1e-6 || Math.abs(distT - dist) > 1e-3) {
      look.lerp(lookT, kc);
      dist += (distT - dist) * kc;
      busy = true;
    }
    const az = 0.26 + ptr.sx * 0.08, el = 0.6 - ptr.sy * 0.05;
    camera.position.set(look.x + dist * Math.sin(az) * Math.cos(el), look.y + dist * Math.sin(el), look.z + dist * Math.cos(az) * Math.cos(el));
    camera.lookAt(look);

    // The words follow the print that is coming up.
    const sh = intro < 1 ? 0 : still ? k : f < 0.45 ? k : k + 1;
    const st = sh >= N ? "end" : sh === 0 ? "hero" : "cap";
    if (sh !== shown || st !== state) words(sh, st);

    if (ptr.mouse && frameNo % 3 === 0) {
      const h = canOpen && over(ptr.x, -ptr.y, k);
      if (h !== hovering) {
        hovering = h;
        canvas.classList.toggle("grab", h);
      }
    }
    const hl = hovering && !drag ? 0.08 : 0;
    if (Math.abs(hl - hoverLift) > 5e-4) {
      hoverLift += (hl - hoverLift) * (1 - Math.exp(-dt * 10));
      busy = true;
    }
    if (busy) {
      renderer.render(scene, camera);
      dirty = false;
    }
  }

  // ---------- Start ----------
  for (let j = 0; j < 4; j++) load(j, false);
  const x0 = Math.min(x, N);
  words(x0, x0 >= N ? "end" : x0 === 0 ? "hero" : "cap");
  resize();
  boxes.cap.hidden = boxes.end.hidden = false;
  stage.classList.add("ready");
  if (intro >= 1) stage.classList.remove("wait");
  requestAnimationFrame(tick);
  return {
    pause: (p) => {
      paused = p;
      dirty = true;
    },
  };
}
