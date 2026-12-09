// Thousand Gates: the shop as a climb up a mountain path through a tunnel of vermilion
// gates. Scrolling walks the camera up the steps; each print hangs from a gate and swings
// aside as you pass under it. Without WebGL the same words sit over a still print.
import * as THREE from "three";
import { catalog, pic, reduce, small, esc, webgl, details, tab, clamp, lerp } from "../shared/store.js";

const $ = (s) => document.querySelector(s);
const smooth = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));
const root = document.documentElement;

tab(1, "Thousand Gates");
const data = await catalog();
const P = data.posters;
const N = P.length;
const price = `A$${data.size.price}`;
document.querySelectorAll("[data-count]").forEach((e) => (e.textContent = data.word.toLowerCase()));
document.querySelectorAll("[data-price]").forEach((e) => (e.textContent = price));

$("#grid").innerHTML = P.map(
  (p, i) => `
  <li><button class="card" type="button" data-i="${i}">
    <span class="frame"><img src="${pic(p.slug, true)}" alt="${esc(p.title)} print: ${esc(p.quote)}" width="700" height="700" loading="lazy" decoding="async"></span>
    <span class="cap"><b>${esc(p.title)}</b><span class="num">${price}</span></span>
  </button></li>`
).join("");
$("#gauge").innerHTML = P.map(
  (p, i) => `<li><button type="button" data-stop="${i}" aria-label="Go to ${esc(p.title)}"><i></i><span aria-hidden="true">${esc(p.title)}</span></button></li>`
).join("");

// ---------- The climb in scroll terms ----------
const climb = $("#climb");
const stage = $("#stage");
const SEG = N + 1; // foot of the path to the first print, print to print, last print to the summit
climb.style.setProperty("--seg", SEG);
const span = () => Math.max(1, climb.offsetHeight - innerHeight);
const progress = () => clamp((scrollY - climb.offsetTop) / span(), 0, 1);
// Scroll position to a place on the climb, counted in stops: -1 is the foot of the path,
// 0 to N-1 are the prints and N is the summit. The walk pauses for a moment at every stop.
const along = (p) => {
  const x = p * SEG;
  const k = Math.min(SEG - 1, Math.floor(x));
  return k - 1 + smooth((x - k - 0.26) / 0.74);
};
const go = (k) => {
  if (root.classList.contains("no3d")) return $("#prints").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  scrollTo({ top: climb.offsetTop + ((k + 1 + 0.12) / SEG) * span(), behavior: reduce ? "auto" : "smooth" });
};

let view = null; // the 3D climb, once it runs
let cur = -1; // the print the plaque is showing
const panel = details(data, {
  open: (p) => {
    // Over the climb the 3D print stays in view beside the sheet; on a tall phone screen the
    // sheet would cover it, so there the sheet shows its own picture.
    const wide = innerWidth / innerHeight >= 0.9;
    const inClimb = view && wide && scrollY >= climb.offsetTop - 4 && scrollY <= climb.offsetTop + span() + 4;
    root.classList.toggle("d-3d", !!inClimb);
    if (inClimb) view.focus(P.indexOf(p));
  },
  close: () => {
    view && view.focus(-1);
    setTimeout(() => root.classList.remove("d-3d"), 450);
  },
});
document.addEventListener("click", (e) => {
  const c = e.target.closest(".card");
  if (c) return panel.open(P[+c.dataset.i]);
  const s = e.target.closest("[data-stop]");
  if (s) go(+s.dataset.stop);
});
$("#pl-open").addEventListener("click", () => cur >= 0 && panel.open(P[cur]));

const bar = $(".top");
const onScroll = () => {
  bar.classList.toggle("solid", root.classList.contains("no3d") ? scrollY > 40 : scrollY > climb.offsetTop + span() + 8);
  $("#hint").classList.toggle("off", scrollY > 40);
};
addEventListener("scroll", onScroll, { passive: true });
onScroll();

if (webgl()) {
  try {
    view = build();
    stage.classList.add("ready");
  } catch (err) {
    console.error(err);
    root.classList.add("no3d");
  }
} else root.classList.add("no3d");
onScroll();

// ---------- The 3D climb ----------
function build() {
  const canvas = $("#scene");
  const lite = small() || (navigator.hardwareConcurrency || 8) <= 4;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const MIST = new THREE.Color("#e6d9c2");
  scene.background = MIST;
  scene.fog = new THREE.Fog(MIST, 2, 58);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 700);
  const UP = new THREE.Vector3(0, 1, 0);
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // The path: rises and bends gently up the mountain.
  const pts = [];
  for (let i = 0; i <= 13; i++) pts.push(new THREE.Vector3(Math.sin(i * 0.8) * 3.2 + Math.sin(i * 0.33) * 2, i * 2.2, -i * 16));
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const L = curve.getLength();
  const frame = (s) => {
    const u = clamp(s / L, 0, 1);
    const t = curve.getTangentAt(u);
    const f = new THREE.Vector3(t.x, 0, t.z).normalize();
    const p = curve.getPointAt(u);
    if (s < 0 || s > L) p.addScaledVector(f, s < 0 ? s : s - L); // level ground past either end
    return { p, f, r: new THREE.Vector3(-f.z, 0, f.x), yaw: Math.atan2(f.x, f.z) };
  };
  const E = frame(L);

  // Height of the path at a given depth, for the ground on either side.
  const M = 900;
  const Zs = [], Xs = [], Ys = [];
  for (let i = 0; i <= M; i++) {
    const q = curve.getPointAt(i / M);
    Zs.push(q.z), Xs.push(q.x), Ys.push(q.y);
  }
  const pathAt = (z) => {
    if (z >= Zs[0]) return [Xs[0], Ys[0]];
    if (z <= Zs[M]) return [Xs[M], Ys[M] - Math.max(0, Zs[M] - z - 5) * 0.7]; // past the summit the mountain falls away
    let lo = 0, hi = M;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (Zs[mid] > z) lo = mid;
      else hi = mid;
    }
    const t = (Zs[lo] - z) / (Zs[lo] - Zs[hi]);
    return [lerp(Xs[lo], Xs[hi], t), lerp(Ys[lo], Ys[hi], t)];
  };
  const wav = (x, z) => Math.sin(x * 0.21 + z * 0.13) * 0.6 + Math.sin(x * 0.07 - z * 0.19) * 0.9 + Math.sin((x - z) * 0.43) * 0.25;
  const ground = (x, z) => {
    const [px, py] = pathAt(z);
    const open = z < Zs[M] ? 1 - smooth((Zs[M] - z) / 30) : 1;
    const bank = Math.max(0, Math.abs(x - px) - 2.0);
    return py - 0.3 + (bank * 0.4 + wav(x, z) * Math.min(1, bank / 5) * 1.5) * open;
  };

  // Stone steps: one tread every STEP along the path, with risers and sides.
  const STEP = 0.9, HW = 1.5;
  const treadY = (s) => frame(Math.floor(clamp(s, 0, L) / STEP) * STEP).p.y;
  {
    const pos = [], col = [];
    const quad = (a, b, c, d, k) => {
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
      for (let i = 0; i < 6; i++) col.push(k.r, k.g, k.b);
    };
    const at = (F, side, y) => {
      const v = F.p.clone().addScaledVector(F.r, side * HW);
      v.y = y;
      return v;
    };
    const stone = new THREE.Color(), riser = new THREE.Color("#4b463e"), wall = new THREE.Color("#3d3932");
    let prev = null;
    for (let s = -9; s < L + 4; s += STEP) {
      const A = frame(s), B = frame(s + STEP);
      const y = A.p.y;
      const l0 = at(A, -1, y), r0 = at(A, 1, y), l1 = at(B, -1, y), r1 = at(B, 1, y);
      stone.set("#7a736b").offsetHSL(0, 0, (rand() - 0.5) * 0.07);
      quad(l0, r0, r1, l1, stone);
      if (prev !== null && y - prev > 0.002) quad(at(A, -1, prev), at(A, 1, prev), r0, l0, riser);
      quad(at(B, -1, y - 0.55), at(A, -1, y - 0.55), l0, l1, wall);
      quad(at(A, 1, y - 0.55), at(B, 1, y - 0.55), r1, r0, wall);
      prev = y;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    m.receiveShadow = true;
    scene.add(m);
  }

  // The gates, as instanced parts: two pillars with black sleeves, the tie beam, the top
  // beams with their upturned ends, and the small strut between them.
  const GAP = lite ? 1.05 : 0.8;
  const gs = [];
  for (let s = 2.4; s < L - 11; s += GAP) gs.push(s);
  const G = gs.length;
  const bend = (g, k) => {
    const p = g.attributes.position;
    const hw = g.parameters.width / 2;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / hw;
      p.setY(i, p.getY(i) + k * x * x * x * x);
    }
    g.computeVertexNormals();
    return g;
  };
  const mVer = new THREE.MeshStandardMaterial({ color: "#cf3f27", roughness: 0.52 });
  const mBlk = new THREE.MeshStandardMaterial({ color: "#1c1613", roughness: 0.46 });
  const lacquered = [];
  const inst = (g, m, n) => {
    const im = new THREE.InstancedMesh(g, m, n);
    im.castShadow = im.receiveShadow = true;
    scene.add(im);
    if (m === mVer) lacquered.push(im);
    return im;
  };
  const pil = inst(new THREE.CylinderGeometry(0.1, 0.115, 2.9, 14).translate(0, 1.45, 0), mVer, G * 2);
  const slv = inst(new THREE.CylinderGeometry(0.124, 0.13, 0.42, 14).translate(0, 0.21, 0), mBlk, G * 2);
  const nuk = inst(new THREE.BoxGeometry(2.84, 0.12, 0.1).translate(0, 2.3, 0), mVer, G);
  const shi = inst(bend(new THREE.BoxGeometry(2.9, 0.15, 0.2, 24, 1, 1), 0.04).translate(0, 2.86, 0), mVer, G);
  const kas = inst(bend(new THREE.BoxGeometry(3.32, 0.13, 0.3, 28, 1, 1), 0.12).translate(0, 3.0, 0), mBlk, G);
  const str = inst(new THREE.BoxGeometry(0.12, 0.44, 0.09).translate(0, 2.57, 0), mVer, G);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), S3 = new THREE.Vector3();
  gs.forEach((s, j) => {
    const F = frame(s), y = treadY(s);
    Q.setFromAxisAngle(UP, F.yaw);
    const put = (im, i, side) => {
      V.copy(F.p).addScaledVector(F.r, side);
      V.y = y;
      im.setMatrixAt(i, M4.compose(V, Q, S1));
    };
    put(pil, j * 2, -1.2), put(pil, j * 2 + 1, 1.2), put(slv, j * 2, -1.2), put(slv, j * 2 + 1, 1.2);
    put(nuk, j, 0), put(shi, j, 0), put(kas, j, 0), put(str, j, 0);
  });
  // On the first visit the gates light up one after another, up the mountain.
  const lit = new Float32Array(G).fill(reduce ? 1 : 0);
  const DARK = new THREE.Color(0.08, 0.06, 0.055), WHITE = new THREE.Color(1, 1, 1), C = new THREE.Color();
  const paint = (j, v) => {
    C.copy(DARK).lerp(WHITE, v);
    pil.setColorAt(j * 2, C), pil.setColorAt(j * 2 + 1, C), nuk.setColorAt(j, C), shi.setColorAt(j, C), str.setColorAt(j, C);
  };
  for (let j = 0; j < G; j++) paint(j, lit[j]);
  let waving = !reduce;

  // The prints, each hanging from a gate on a black rod, about one twelfth of the way apart.
  const loader = new THREE.TextureLoader();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const sheetGeo = new THREE.BoxGeometry(1.28, 1.28, 0.016);
  const rodGeo = new THREE.BoxGeometry(1.4, 0.04, 0.04);
  const mPaper = new THREE.MeshStandardMaterial({ color: "#f3efe6", roughness: 0.9 });
  const prints = P.map((p, k) => {
    const want = 9 + (k * (L - 31)) / (N - 1);
    let j = 0;
    for (let i = 1; i < G; i++) if (Math.abs(gs[i] - want) < Math.abs(gs[j] - want)) j = i;
    const s = gs[j], F = frame(s), y = treadY(s);
    const hinge = new THREE.Group();
    hinge.position.set(F.p.x, y + 2.235, F.p.z);
    hinge.rotation.y = F.yaw;
    const pivot = new THREE.Group();
    const rod = new THREE.Mesh(rodGeo, mBlk);
    rod.position.y = -0.03;
    rod.castShadow = true;
    // A touch of its own light keeps the paper reading as paper in the shade of the gates.
    const face = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85, emissive: "#ffffff", emissiveIntensity: 0.22 });
    // The face that looks back down the path (-z) carries the print.
    const sheet = new THREE.Mesh(sheetGeo, [mPaper, mPaper, mPaper, mPaper, mPaper, face]);
    sheet.position.y = -0.7;
    sheet.castShadow = sheet.receiveShadow = true;
    sheet.userData.k = k;
    pivot.add(rod, sheet);
    hinge.add(pivot);
    scene.add(hinge);
    return { s, pivot, sheet, face, center: new THREE.Vector3(F.p.x, y + 1.535, F.p.z), ang: 0, vel: 0, big: false };
  });
  const sheets = prints.map((q) => q.sheet);
  const texture = (k, big) =>
    loader.load(pic(P[k].slug, !big), (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = aniso;
      const old = prints[k].face.map;
      prints[k].face.map = t;
      prints[k].face.emissiveMap = t;
      prints[k].face.needsUpdate = true;
      old && old.dispose();
    });
  prints.forEach((q, k) => texture(k, false));

  // Cedars on the slopes either side.
  const TREES = lite ? 200 : 420;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.24, 7.4, 6).translate(0, 3.7, 0), new THREE.MeshStandardMaterial({ color: "#352a22", roughness: 1 }), TREES);
  const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(1.3, 7.6, 7).translate(0, 7.6, 0), new THREE.MeshStandardMaterial({ color: "#2a4233", roughness: 1, flatShading: true }), TREES);
  for (let i = 0; i < TREES; i++) {
    const F = frame(-6 + rand() * (L + 2));
    const side = rand() < 0.5 ? -1 : 1;
    const d = 3.3 + Math.pow(rand(), 1.7) * 28;
    const x = F.p.x + F.r.x * side * d, z = F.p.z + F.r.z * side * d;
    const sc = 0.75 + rand() * 0.65;
    M4.compose(V.set(x, ground(x, z) - 0.3, z), Q.setFromAxisAngle(UP, rand() * 6.3), S3.set(sc, sc * (0.8 + rand() * 0.5), sc));
    trunk.setMatrixAt(i, M4), crown.setMatrixAt(i, M4);
  }
  trunk.castShadow = crown.castShadow = crown.receiveShadow = true;
  scene.add(trunk, crown);

  // The mountainside, following the path.
  {
    const W = 90, Lz = L + 150;
    const g = new THREE.PlaneGeometry(W, Lz, lite ? 60 : 100, lite ? 150 : 240);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, 30 - Lz / 2);
    const p = g.attributes.position, col = [];
    const earth = new THREE.Color("#4b3f31"), moss = new THREE.Color("#33432f"), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i), px = pathAt(z)[0], x = p.getX(i) + px;
      p.setX(i, x);
      p.setY(i, ground(x, z));
      c.copy(earth).lerp(moss, smooth((Math.abs(x - px) - 2) / 6)).offsetHSL(0, 0, wav(x * 3, z * 3) * 0.012);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    m.receiveShadow = true;
    scene.add(m);
  }

  // The view from the top: ridges fading into the haze, and a low sun.
  const INK = new THREE.Color("#2b3a33");
  const ridge = (dist, h, mix, sd) => {
    const w = 560, sh = new THREE.Shape();
    sh.moveTo(-w / 2, -90);
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      sh.lineTo(-w / 2 + w * t, h * (0.5 + 0.28 * Math.sin(t * 9 + sd) + 0.14 * Math.sin(t * 23 + sd * 2) + 0.06 * Math.sin(t * 61 + sd)));
    }
    sh.lineTo(w / 2, -90);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: MIST.clone().lerp(INK, mix), fog: false }));
    m.position.copy(E.p).addScaledVector(E.f, dist);
    m.position.y -= 30;
    m.rotation.y = E.yaw + Math.PI;
    scene.add(m);
  };
  ridge(90, 30, 0.42, 1), ridge(150, 42, 0.3, 2.3), ridge(230, 54, 0.19, 4.1), ridge(330, 66, 0.1, 5.7);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(13, 48), new THREE.MeshBasicMaterial({ color: "#fff8ee", fog: false, toneMapped: false }));
  disc.position.copy(E.p).addScaledVector(E.f, 430);
  disc.position.y += 40;
  disc.rotation.y = E.yaw + Math.PI;
  scene.add(disc);
  // One last gate on its own at the edge of the summit, framing the view.
  {
    const lone = new THREE.Group();
    const add = (g, m, x = 0) => {
      const mesh = new THREE.Mesh(g, m);
      mesh.position.x = x;
      mesh.castShadow = true;
      lone.add(mesh);
    };
    [-1.2, 1.2].forEach((x) => (add(pil.geometry, mVer, x), add(slv.geometry, mBlk, x)));
    add(nuk.geometry, mVer), add(shi.geometry, mVer), add(kas.geometry, mBlk), add(str.geometry, mVer);
    const F = frame(L + 2.6);
    lone.position.set(F.p.x, E.p.y, F.p.z);
    lone.rotation.y = F.yaw;
    lone.scale.setScalar(1.4);
    scene.add(lone);
  }

  // Light: sky and ground fill, and a low sun behind your right shoulder that throws the
  // stripes of the gates across the steps.
  const hemi = new THREE.HemisphereLight("#fff0da", "#36382a", 1.3);
  const sun = new THREE.DirectionalLight("#ffdcae", 2.5);
  const SM = lite ? 1024 : 2048;
  sun.castShadow = true;
  sun.shadow.mapSize.set(SM, SM);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 140 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 2;
  scene.add(hemi, sun, sun.target);
  const SUN = new THREE.Vector3(0.75, 1.0, 0.5).normalize();

  // Dust drifting in the sunlight around the climber.
  const MOTES = lite ? 200 : 460;
  const mp = new Float32Array(MOTES * 3), ms = new Float32Array(MOTES);
  for (let i = 0; i < MOTES; i++) {
    mp[i * 3] = (rand() - 0.5) * 10;
    mp[i * 3 + 1] = rand() * 4;
    mp[i * 3 + 2] = (rand() - 0.5) * 18;
    ms[i] = rand() * 6.3;
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  const dot = document.createElement("canvas");
  dot.width = dot.height = 32;
  {
    const x = dot.getContext("2d");
    const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 32, 32);
  }
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ size: 0.045, map: new THREE.CanvasTexture(dot), color: "#fff3dc", transparent: true, opacity: 0.75, depthWrite: false }));
  motes.frustumCulled = false;
  if (!reduce) scene.add(motes);

  // ---------- Framing ----------
  const size = { w: 1, h: 1 };
  let portrait = false, VF = 50, D = 2.6;
  const resize = () => {
    size.w = stage.clientWidth;
    size.h = stage.clientHeight;
    renderer.setSize(size.w, size.h, false);
    portrait = size.w / size.h < 0.9;
    VF = portrait ? 56 : 50;
    D = portrait ? 3.3 : 2.6; // how far in front of a print the climber stops
  };
  resize();
  addEventListener("resize", resize);
  // Points the camera's centre of view at (cx, cy) on screen, as fractions of its size, so a
  // print can sit beside the words instead of under them.
  const place = (cx, cy) => {
    const W = size.w, H = size.h, px = cx * W, py = cy * H;
    const FW = 2 * Math.max(px, W - px), FH = 2 * Math.max(py, H - py);
    camera.aspect = FW / FH;
    camera.fov = (2 * Math.atan(Math.tan((VF * Math.PI) / 360) * (FH / H)) * 180) / Math.PI;
    camera.setViewOffset(FW, FH, FW / 2 - px, FH / 2 - py, W, H);
  };
  const stopS = (k) => (k < 0 ? 0.4 : k >= N ? L - 2.5 : prints[k].s - D);
  const sAt = (x) => {
    const a = Math.floor(x);
    return lerp(stopS(a), stopS(a + 1), x - a);
  };

  // ---------- Pointer ----------
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, mouse: false };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hover = -1;
  const hit = (nx, ny) => {
    ndc.set(nx, ny);
    ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(sheets, false)[0];
    return h && h.distance < 9 ? h.object.userData.k : -1;
  };
  stage.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    ptr.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    ptr.mouse = e.pointerType === "mouse";
  });
  stage.addEventListener("pointerleave", () => {
    ptr.x = ptr.y = 0;
    ptr.mouse = false;
  });
  canvas.addEventListener("click", (e) => {
    const r = canvas.getBoundingClientRect();
    const k = hit(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    if (k >= 0) panel.open(P[k]);
  });

  // ---------- Each frame ----------
  const hero = $("#hero"), plaque = $("#plaque"), summit = $("#summit");
  const ticks = [...document.querySelectorAll("#gauge li")];
  let shownK = -1, tickK = -2;
  const setPlaque = (k) => {
    shownK = k;
    $("#pl-no").textContent = `No. ${P[k].no}`;
    $("#pl-title").textContent = P[k].title;
    $("#pl-quote").textContent = P[k].quote;
  };
  const vis = (el, v) => {
    el.style.opacity = v.toFixed(3);
    el.style.transform = v > 0.999 ? "" : `translateY(${((1 - v) * 16).toFixed(1)}px)`;
    el.style.visibility = v < 0.01 ? "hidden" : "visible";
  };
  let focusK = -1, lastFocus = 0, focusAmt = 0;
  const t0 = performance.now();
  let last = t0, frameNo = 0, onScreen = true;
  let xs = along(progress());
  if (reduce) xs = Math.round(xs);
  new IntersectionObserver(([e]) => (onScreen = e.isIntersecting)).observe(climb);
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), tmp = new THREE.Vector3();

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!onScreen || document.hidden) return;
    const T = (now - t0) / 1000;
    frameNo++;

    // Where the scroll, or an open print, wants the climber to be.
    const xt = along(progress());
    xs = reduce ? Math.round(xt) : xs + (xt - xs) * (1 - Math.exp(-dt * 3.2));
    focusAmt = reduce ? (focusK >= 0 ? 1 : 0) : focusAmt + ((focusK >= 0 ? 1 : 0) - focusAmt) * (1 - Math.exp(-dt * 4));
    const k = Math.round(xs);
    const dwell = k >= 0 && k < N ? 1 - smooth((Math.abs(xs - k) - 0.05) / 0.3) : 0;
    let s = sAt(xs);
    if (focusAmt > 0.001) s = lerp(s, prints[lastFocus].s - D * 0.74, focusAmt);
    const up = smooth((xs - (N - 0.6)) / 0.6); // out of the gates and up onto the summit

    const F = frame(s);
    const intro = reduce ? 0 : 1 - smooth((T - 0.15) / 2.6);
    eye.copy(F.p).addScaledVector(F.f, -3.6 * intro);
    eye.y = F.p.y + 1.55 + 0.6 * intro + up * 1.2 + (reduce ? 0 : Math.sin(T * 0.8) * 0.012);

    // Look up the path while walking, at the print while stopped, out at the view on top.
    const A = frame(s + 7);
    look.copy(A.p);
    look.y += 1.75;
    const pk = focusAmt > 0.001 ? lastFocus : k;
    const wv = pk === k ? Math.max(dwell, focusAmt) : focusAmt;
    if (pk >= 0 && pk < N) look.lerp(prints[pk].center, wv);
    if (up > 0) {
      tmp.copy(E.p).addScaledVector(E.f, 90);
      tmp.y += 4;
      look.lerp(tmp, up);
    }
    ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-dt * 3));
    ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-dt * 3));
    if (!reduce) look.addScaledVector(F.r, ptr.sx * 0.45).addScaledVector(UP, -ptr.sy * 0.28);
    camera.position.copy(eye);
    camera.lookAt(look);

    // Where on screen the centre of view sits: middle while walking, beside the words when
    // stopped at a print, left of the details sheet when it is open.
    const dw = portrait ? [0.5, 0.34] : [0.64, 0.47];
    const fc = portrait ? [0.5, 0.27] : [(size.w - Math.min(460, size.w)) / 2 / size.w, 0.5];
    let cx = lerp(0.5, dw[0], dwell), cy = lerp(0.42, dw[1], dwell);
    cx = lerp(cx, fc[0], focusAmt);
    cy = lerp(lerp(cy, fc[1], focusAmt), 0.45, up);
    place(cx, cy);

    // Prints swing up and away as the climber walks under them, and stir in the wind.
    prints.forEach((q, i) => {
      let target = -1.5 * smooth((s - (q.s - 1.9)) / 1.4);
      if (i === hover) target += 0.07;
      if (reduce) q.ang = target;
      else {
        target += Math.sin(T * 0.9 + i * 1.7) * 0.03;
        q.vel += ((target - q.ang) * 38 - q.vel * 6.5) * dt;
        q.ang += q.vel * dt;
      }
      q.pivot.rotation.x = q.ang;
      q.pivot.rotation.z = reduce ? 0 : Math.sin(T * 0.6 + i) * 0.012;
    });
    if (!lite && k >= 0 && k < N && dwell > 0.5 && !prints[k].big) {
      prints[k].big = true;
      texture(k, true);
    }

    if (waving) {
      let done = true;
      for (let j = 0; j < G; j++) {
        if (lit[j] >= 1) continue;
        lit[j] = smooth((T - 0.5 - j * 0.028) / 0.5);
        paint(j, lit[j]);
        if (lit[j] < 1) done = false;
      }
      lacquered.forEach((im) => (im.instanceColor.needsUpdate = true));
      waving = !done;
    }
    if (!reduce) scene.fog.far = lerp(14, 58, smooth((T - 0.2) / 2.8));

    sun.target.position.copy(eye).addScaledVector(F.f, 7);
    sun.position.copy(sun.target.position).addScaledVector(SUN, 50);

    if (!reduce) {
      const a = mg.attributes.position.array;
      for (let i = 0; i < MOTES; i++) {
        const o = i * 3;
        a[o] += Math.sin(T * 0.4 + ms[i]) * dt * 0.06;
        a[o + 1] += (0.03 + Math.sin(T * 0.3 + ms[i] * 2) * 0.02) * dt;
        a[o + 2] += Math.cos(T * 0.35 + ms[i]) * dt * 0.05;
        let d = a[o] - eye.x;
        if (d > 5) a[o] -= 10;
        else if (d < -5) a[o] += 10;
        d = a[o + 1] - eye.y + 0.6;
        if (d > 2.6) a[o + 1] -= 4.4;
        else if (d < -1.8) a[o + 1] += 4.4;
        d = a[o + 2] - eye.z;
        if (d > 9) a[o + 2] -= 18;
        else if (d < -9) a[o + 2] += 18;
      }
      mg.attributes.position.needsUpdate = true;
    }

    if (ptr.mouse && frameNo % 3 === 0) {
      camera.updateMatrixWorld();
      const h = hit(ptr.x, -ptr.y);
      if (h !== hover) {
        hover = h;
        canvas.classList.toggle("grab", h >= 0);
      }
    }

    // The words over the scene.
    const pv = focusAmt > 0.5 ? 0 : dwell;
    if (pv > 0.02 && shownK !== k) setPlaque(k);
    vis(plaque, pv);
    cur = pv > 0.5 ? k : -1;
    vis(hero, 1 - smooth((xs + 1) / 0.3));
    vis(summit, focusAmt > 0.5 ? 0 : up);
    const tk = dwell > 0.5 ? k : -1;
    if (tk !== tickK) {
      tickK = tk;
      ticks.forEach((li, i) => li.classList.toggle("on", i === tk));
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);
  return {
    focus: (k) => {
      if (k >= 0) lastFocus = k;
      focusK = k;
    },
  };
}
