/* ==========================================================================
   ROOM 3D (WebGL) — the Skills & Tools card turns over into a 3D diorama of
   my room.

   · The room art (cards/skills-room-day.png, 856 × 540, seen from above) is
     the floor. The walls and every piece of furniture are cut out of the same
     art and rise up as solid blocks: their tops show that part of the drawing,
     their sides are the drawing's edge colours pulled down. The blocks grow
     as the card turns, so the flat card becomes a little room.
   · Drawn on a transparent canvas over the card row and locked to the card
     (same perspective as the CSS 3D scene, same pose — read from conveyor.js
     every frame), like js/camera3d.js.
   · If three.js can't load, the card simply shows the flat room art.
   ========================================================================== */

import * as THREE from "three";

const CARD_RATIO = 1.585;
const H = 1 / CARD_RATIO;            // model units: card width = 1
const Z0 = 0.004;                    // floor sits just off the card
const SHOW_FROM = 0.42;              // flip progress at which the model takes over
const ART = [856, 540];
const RADIUS = 43;                   // card corner radius (px in the art)

// px in the art (as you look at the back) → model units
const toLocal = (px, py) => [0.5 - px / ART[0], H / 2 - (py / ART[1]) * H];

/* ---------- the room, as blocks (px in the 856 × 540 art) ----------
   h = height × card width. Order doesn't matter; they all stand on the floor. */
const LIFT = 1.4;                    // scales every height below (more = deeper room)
const WALL = 0.075;
const PIECES = [
  // walls (the art's outer band) — window wall along the top, thin side walls
  { rect: [0, 0, 856, 34], h: WALL },
  { rect: [0, 34, 14, 540], h: WALL },
  { rect: [0, 34, 50, 181], h: WALL },              // pegboard wall, top-left
  { rect: [812, 34, 856, 540], h: WALL },
  // furniture
  { rect: [53, 34, 381, 134], h: 0.045 },           // workbench
  { rect: [62, 47, 133, 125], h: 0.085 },           // 3D printer
  { rect: [390, 34, 716, 137], h: 0.045 },          // computer desk
  { rect: [486, 34, 625, 75], h: 0.09 },            // monitor
  { rect: [500, 134, 603, 200], h: 0.03 },          // chair
  { rect: [712, 34, 799, 188], h: 0.06 },           // bookshelf / nightstand
  { circle: [769, 59, 44], h: 0.1 },                // red lamp
  { circle: [84, 177, 41], h: 0.055 },              // Washpod
  { rect: [16, 212, 119, 540], h: 0.07 },           // shelf / wardrobe
  { rect: [187, 219, 566, 540], h: 0.004 },         // rug
  { rect: [634, 231, 800, 540], h: 0.035 },         // bed
  { rect: [631, 217, 800, 231], h: 0.06 },          // headboard
];

const waitFor = (fn) => new Promise((res) => { const t = () => (fn() ? res(fn()) : setTimeout(t, 50)); t(); });

/* card outline (rounded rect) as a convex polygon, px */
function cardOutline() {
  const [W, Hh] = ART, r = RADIUS, pts = [], seg = 10;
  const arc = (cx, cy, a0) => { for (let i = 0; i <= seg; i++) { const a = a0 + (i / seg) * Math.PI / 2; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  arc(W - r, Hh - r, 0); arc(r, Hh - r, Math.PI / 2); arc(r, r, Math.PI); arc(W - r, r, -Math.PI / 2);
  return pts;
}
// clip a convex polygon by a convex polygon (Sutherland–Hodgman)
function clip(subject, clipper) {
  let out = subject;
  for (let i = 0; i < clipper.length; i++) {
    const a = clipper[i], b = clipper[(i + 1) % clipper.length];
    const inside = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0;
    const cross = (p, q) => {
      const d1 = [q[0] - p[0], q[1] - p[1]], d2 = [b[0] - a[0], b[1] - a[1]];
      const t = ((a[0] - p[0]) * d2[1] - (a[1] - p[1]) * d2[0]) / (d1[0] * d2[1] - d1[1] * d2[0]);
      return [p[0] + t * d1[0], p[1] + t * d1[1]];
    };
    const input = out; out = [];
    for (let j = 0; j < input.length; j++) {
      const p = input[j], q = input[(j + 1) % input.length];
      if (inside(q)) { if (!inside(p)) out.push(cross(p, q)); out.push(q); }
      else if (inside(p)) out.push(cross(p, q));
    }
    if (!out.length) break;
  }
  return out;
}

(async function init() {
  const conveyor = await waitFor(() => window.portfolioConveyor);
  const stage = document.querySelector("[data-stage]");
  const root = conveyor.root;
  const roomItems = () => conveyor.items.filter((it) => it.card.room3d);
  if (!roomItems().length) return;
  const cfg = roomItems()[0].card.room3d;

  /* ---------- renderer / scene ---------- */
  const canvas = document.createElement("canvas");
  canvas.className = "gl-cards";
  canvas.setAttribute("aria-hidden", "true");
  stage.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xffffff, 0xf2efea, 1.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3dd, 1.5);      // daylight from the window side
  sun.position.set(-150, 700, 900);
  scene.add(sun);
  const cam = new THREE.Camera();

  /* ---------- texture ---------- */
  const loader = new THREE.TextureLoader();
  const tex = (url) => new Promise((res, rej) => loader.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res(t); }, undefined, rej));
  const artTex = await tex(cfg.art);
  function roomMaterial(shade) {
    return new THREE.MeshLambertMaterial({ map: artTex, color: new THREE.Color(shade, shade, shade), alphaTest: 0.5 });
  }
  const matTop = roomMaterial(1);
  const matSide = roomMaterial(0.7);        // block sides: the edge colours, in shadow

  // caps show the art right where they sit; sides stretch their edge pixel downwards
  const uvOf = (x, y) => new THREE.Vector2(0.5 - x, (y + H / 2) / H);
  const UV = {
    generateTopUV(g, v, a, b, c) { return [a, b, c].map((i) => uvOf(v[i * 3], v[i * 3 + 1])); },
    generateSideWallUV(g, v, a, b, c, d) { return [a, b, c, d].map((i) => uvOf(v[i * 3], v[i * 3 + 1])); },
  };
  const outline = cardOutline();
  function pieceGeometry(p) {
    let poly;
    if (p.circle) {
      const [cx, cy, r] = p.circle; poly = [];
      for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; poly.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    } else {
      const [x0, y0, x1, y1] = p.rect;
      poly = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    }
    poly = clip(poly, outline);                 // stay inside the card's rounded corners
    if (poly.length < 3) return null;
    const shape = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(...toLocal(x, y))));
    return new THREE.ExtrudeGeometry(shape, { depth: p.h * LIFT, bevelEnabled: false, curveSegments: 1, UVGenerator: UV });
  }
  const geos = PIECES.map(pieceGeometry).filter(Boolean);
  const floorGeo = new THREE.PlaneGeometry(1, H);

  function buildRoom() {
    const g = new THREE.Group();
    // floor: the whole art, facing the back of the card
    const floor = new THREE.Mesh(floorGeo, matTop);
    floor.rotation.y = Math.PI;
    floor.position.z = -Z0;
    g.add(floor);
    // blocks rise out of the card's back (−z)
    const blocks = new THREE.Group();
    blocks.scale.z = -1;
    blocks.position.z = -Z0;
    for (const geo of geos) blocks.add(new THREE.Mesh(geo, [matTop, matSide]));
    g.add(blocks);
    return g;
  }

  /* ---------- one model per copy of the card in the row ---------- */
  const models = new Map();
  let linked = null;
  function sync() {
    if (conveyor.items === linked) return;
    linked = conveyor.items;
    for (const m of models.values()) scene.remove(m.group);
    models.clear();
    for (const it of roomItems()) {
      const group = buildRoom();
      group.visible = false;
      scene.add(group);
      models.set(it, { group });
      it.el.classList.add("has-gl-room");
    }
  }
  sync();

  /* ---------- size + projection (mirror the CSS perspective) ---------- */
  let W = 0, Hs = 0, dpr = 0;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight, r = Math.min(2, window.devicePixelRatio || 1);
    if (w === W && h === Hs && r === dpr) return;
    W = w; Hs = h; dpr = r;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, Hs, false);
  }
  function project() {
    const cs = getComputedStyle(root);
    const d = parseFloat(cs.perspective) || 1600;
    const [ox, oy] = cs.perspectiveOrigin.split(" ").map(parseFloat);
    const n = 1, f = 20000;
    cam.position.set(0, 0, d);
    cam.updateMatrixWorld();
    cam.projectionMatrix.makePerspective(-ox * n / d, (W - ox) * n / d, oy * n / d, -(Hs - oy) * n / d, n, f);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    return { ox, oy };
  }

  const deg = Math.PI / 180;
  const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  let drewLast = false;
  function frame(now) {
    requestAnimationFrame(frame);
    sync();
    resize();
    const t = now / 1000;
    let any = false;
    const { ox, oy } = project();
    const cardW = conveyor.cardW;

    for (const [it, m] of models) {
      const p = it.pose;
      const lifted = it.el.classList.contains("is-lifted");
      const show = p && p.visible && p.flip > SHOW_FROM && !lifted;
      m.group.visible = !!show;
      it.el.classList.toggle("gl-room-on", !!show);
      if (!show) continue;
      any = true;
      const cx = W / 2 + p.x, cy = Hs * 0.43 + p.y;
      m.group.position.set(cx - ox, -(cy - oy), p.z);
      m.group.rotation.set(-p.rx * deg, p.ry * deg, -p.rz * deg, "XYZ");
      const grow = ease((p.flip - SHOW_FROM) / (1 - SHOW_FROM));      // the room rises with the flip
      m.group.scale.set(cardW, cardW, cardW * Math.max(0.02, grow));
    }
    if (any || drewLast) renderer.render(scene, cam);
    drewLast = any;
  }
  requestAnimationFrame(frame);
  document.documentElement.classList.add("gl-room-ready");
})().catch((err) => console.warn("3D room unavailable, using the flat card:", err));
