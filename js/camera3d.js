/* ==========================================================================
   CAMERA 3D (WebGL) — a real 3D camera model that takes the Features card's
   place when it turns over.

   · Model (three.js): rounded metallic-red body with your camera photo on its
     face, a lens barrel (collar → red barrel → silver band → black barrel →
     glass with the lens photo), a shutter button, lit by a studio environment.
   · It is drawn on a transparent canvas over the card row and locked to the
     card: same perspective as the CSS 3D scene, same position and rotation as
     the card (read from conveyor.js every frame). Its depth grows with the
     flip, so the thin card becomes a solid camera as it turns.
   · Each shot (timed by conveyor.js): shutter blink in the lens, a flash from
     the flash window, then the camera turns around to show its back — your
     screen design (cards/features-camera-screen.webp) — holds, and turns back.
   · If three.js can't load, nothing here runs and the CSS 3D camera is used.
   ========================================================================== */

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const CARD_RATIO = 1.585;
const H = 1 / CARD_RATIO;            // model units: card width = 1
const DEPTH = 0.13;                  // body thickness (× card width)
const Z0 = 0.008;                    // gap between card plane and body
const SHOW_FROM = 0.42;              // flip progress at which the model takes over
// after each shot (seconds from the click): turn to the screen, hold, turn back
const SPIN = { out: 0.7, back: 3.4, dur: 0.95 };

// positions on the back design (856 × 540, as you look at the back)
const toLocal = (px, py) => [0.5 - px / 856, H / 2 - (py / 540) * H];
const LENS = { c: toLocal(598, 290.6), r: (424 / 856) / 2 };
const FLASH = toLocal(347, 81);
const SHUTTER_X = toLocal(225, 0)[0];

const waitFor = (fn) => new Promise((res) => { const t = () => (fn() ? res(fn()) : setTimeout(t, 50)); t(); });

(async function init() {
  const conveyor = await waitFor(() => window.portfolioConveyor);
  const stage = document.querySelector("[data-stage]");
  const root = conveyor.root;
  const camItems = () => conveyor.items.filter((it) => it.card.camera3d);
  if (!camItems().length) return;

  /* ---------- renderer / scene ---------- */
  const canvas = document.createElement("canvas");
  canvas.className = "gl-cards";
  canvas.setAttribute("aria-hidden", "true");
  stage.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;     // keep the photo's true colours

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.8;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x404048, 0.35);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 1.1);
  key.position.set(-600, 700, 900);           // key light from the top-left, like the CSS light
  scene.add(key);
  const flashLight = new THREE.PointLight(0xfff6e0, 0, 0, 2);
  scene.add(flashLight);

  const cam = new THREE.Camera();              // custom projection = CSS perspective

  /* ---------- textures ---------- */
  const loader = new THREE.TextureLoader();
  const tex = (url) => new Promise((res) => loader.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res(t); }, undefined, () => res(null)));
  const cfg = camItems()[0].card.camera3d;
  const [faceTex, lensTex, screenTex] = await Promise.all([
    tex(cfg.face || "cards/features-camera-back.webp"),
    tex(cfg.lens.src),
    tex(cfg.screen || "cards/features-camera-screen.webp"),
  ]);

  /* ---------- the camera model (built once, cloned per card copy) ---------- */
  const mat = {
    body: new THREE.MeshPhysicalMaterial({ color: 0x9c1724, metalness: 0.55, roughness: 0.33, clearcoat: 0.9, clearcoatRoughness: 0.18 }),
    face: new THREE.MeshPhysicalMaterial({ map: faceTex, transparent: true, alphaTest: 0.4, metalness: 0, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.35 }),
    redMetal: new THREE.MeshPhysicalMaterial({ color: 0x8a1420, metalness: 0.7, roughness: 0.28, clearcoat: 0.8 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xd9d9de, metalness: 1, roughness: 0.18 }),
    black: new THREE.MeshStandardMaterial({ color: 0x141416, metalness: 0.4, roughness: 0.45 }),
    glassPhoto: new THREE.MeshPhysicalMaterial({ map: lensTex, transparent: true, metalness: 0.1, roughness: 0.3, clearcoat: 0.4, envMapIntensity: 0.3 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, metalness: 0, roughness: 0.08, clearcoat: 0.5, envMapIntensity: 0.6 }),
    iris: new THREE.MeshBasicMaterial({ color: 0x050506 }),
    screen: new THREE.MeshPhysicalMaterial({ map: screenTex, transparent: true, alphaTest: 0.4, metalness: 0, roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 0.3 }),
    lcdOff: new THREE.MeshPhysicalMaterial({ color: 0x08090b, transparent: true, opacity: 1, depthWrite: false, metalness: 0, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.9 }),
  };

  function buildCamera() {
    const g = new THREE.Group();
    const zFront = -(Z0 + DEPTH);              // camera front (lens side) faces -z (the card's back)

    const body = new THREE.Mesh(new RoundedBoxGeometry(1, H, DEPTH, 5, 0.03), mat.body);
    body.position.z = -(Z0 + DEPTH / 2);
    g.add(body);

    const face = new THREE.Mesh(new THREE.PlaneGeometry(1, H), mat.face);
    face.rotation.y = Math.PI;                 // face the back of the card
    face.position.z = zFront - 0.0008;
    g.add(face);

    // lens barrel along -z
    const lens = new THREE.Group();
    lens.position.set(LENS.c[0], LENS.c[1], zFront);
    const R = LENS.r;
    const seg = (r, len, m, at) => {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 64, 1), m);
      s.rotation.x = Math.PI / 2;
      s.position.z = -(at + len / 2);
      lens.add(s);
      return at + len;
    };
    let at = 0;
    at = seg(R * 1.0, 0.012, mat.redMetal, at);     // collar
    at = seg(R * 0.93, 0.05, mat.redMetal, at);     // barrel
    at = seg(R * 0.955, 0.009, mat.silver, at);     // polished band
    at = seg(R * 0.87, 0.032, mat.black, at);       // front barrel
    const glassPhoto = new THREE.Mesh(new THREE.CircleGeometry(R * 0.86, 64), mat.glassPhoto);
    glassPhoto.rotation.y = Math.PI;
    glassPhoto.position.z = -(at + 0.0006);
    lens.add(glassPhoto);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(R * 0.42, 48), mat.iris);
    iris.rotation.y = Math.PI;
    iris.position.z = -(at + 0.0012);
    iris.scale.setScalar(0.0001);
    lens.add(iris);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(R * 0.86, 64), mat.glass);
    glass.rotation.y = Math.PI;
    glass.position.z = -(at + 0.002);
    lens.add(glass);
    g.add(lens);

    // shutter button on the top edge
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.02, 40), mat.silver);
    btn.position.set(SHUTTER_X, H / 2 + 0.008, -(Z0 + DEPTH * 0.45));
    g.add(btn);

    // flash glow (sprite) at the flash window
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xfff6dc, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.position.set(FLASH[0], FLASH[1], zFront - 0.004);
    glow.renderOrder = 3;
    // the flash window itself lights up (the small black circle, top-middle)
    const flashCore = new THREE.Mesh(new THREE.CircleGeometry(0.019, 40), new THREE.MeshBasicMaterial({ color: 0xfffdf2, transparent: true, opacity: 0, depthWrite: false }));
    flashCore.rotation.y = Math.PI;
    flashCore.position.set(FLASH[0], FLASH[1], zFront - 0.0016);
    flashCore.renderOrder = 2;
    g.add(flashCore);
    g.add(glow);

    // the camera's back: your screen design on the other face of the body
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1, H), mat.screen);
    screen.position.z = -Z0 + 0.0008;          // faces +z: seen once the camera turns around
    g.add(screen);
    // the LCD (x 54–589, y 80–497 of the 856×540 design) starts switched off: a glossy black
    // glass panel over it, which powers on (backlight glow, then the photo fades in)
    const LCD = { x: 54, y: 80, w: 535, h: 417 };
    const lcd = new THREE.Mesh(new THREE.PlaneGeometry(LCD.w / 856, (LCD.h / 540) * H), mat.lcdOff.clone());
    lcd.position.set(-0.5 + (LCD.x + LCD.w / 2) / 856, H / 2 - ((LCD.y + LCD.h / 2) / 540) * H, -Z0 + 0.0016);
    lcd.renderOrder = 2;                       // always drawn over the (also transparent) screen design
    g.add(lcd);

    // everything turns about the middle of the body, not the card plane
    const zc = Z0 + DEPTH / 2;
    const pivot = new THREE.Group();
    pivot.position.z = -zc;
    for (const child of [...g.children]) { child.position.z += zc; pivot.add(child); }
    g.add(pivot);

    g.userData = { iris, glow, flashCore, pivot, lcd };
    return g;
  }

  function glowTexture() {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d");
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.15, "rgba(255,252,235,.9)");
    gr.addColorStop(0.45, "rgba(255,248,225,.3)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  /* ---------- one model per copy of the card in the row ----------
     The row rebuilds its cards on resize, so re-link whenever its list changes. */
  const models = new Map();       // item → { group, shot, shotAt }
  let linkedItems = null;
  function sync() {
    if (conveyor.items === linkedItems) return;
    linkedItems = conveyor.items;
    for (const m of models.values()) scene.remove(m.group);
    models.clear();
    for (const it of camItems()) {
      const group = buildCamera();
      group.visible = false;
      scene.add(group);
      models.set(it, { group, shot: null, shotAt: -1 });
      it.el.classList.add("has-gl-cam");          // hide the CSS camera parts for this card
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

  /* ---------- per-frame ---------- */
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
      const show = p && p.visible && p.flip > SHOW_FROM && !it.el.classList.contains("is-lifted");
      m.group.visible = !!show;
      it.el.classList.toggle("gl-cam-on", !!show);
      if (!show) { if (m.shot !== null && (!p || p.flip < 0.2)) { m.shot = null; m.shotAt = -1; } continue; }
      any = true;

      // place exactly where the CSS card is: centre at (50%, 43%) of the row + its translate
      const cx = W / 2 + p.x, cy = Hs * 0.43 + p.y;
      m.group.position.set(cx - ox, -(cy - oy), p.z);
      m.group.rotation.set(-p.rx * deg, p.ry * deg, -p.rz * deg, "XYZ");
      const grow = ease((p.flip - SHOW_FROM) / (1 - SHOW_FROM));      // depth grows with the flip
      m.group.scale.set(cardW, cardW, cardW * Math.max(0.05, grow));

      // a new shot from conveyor.js → shutter + flash, then the camera turns to show its screen
      if (it.lastShot != null && it.lastShot !== m.shot) { m.shot = it.lastShot; m.shotAt = t; }
      const ud = m.group.userData, e = m.shotAt < 0 ? -1 : t - m.shotAt;
      // shutter blink: iris closes and reopens in ~0.32s
      const blink = e >= 0 && e < 0.32 ? Math.sin((e / 0.32) * Math.PI) : 0;
      ud.iris.scale.setScalar(Math.max(0.0001, blink));
      // flash: burst at the flash window + a light that lights up the whole camera
      const fl = e >= 0.06 && e < 0.7 ? Math.exp(-(e - 0.06) * 7) * (e < 0.1 ? (e - 0.06) / 0.04 : 1) : 0;
      // burst centred on the flash window: bright core + a tight glow around it
      ud.flashCore.material.opacity = Math.min(1, fl * 1.4);
      ud.glow.material.opacity = fl;
      ud.glow.scale.setScalar(fl > 0 ? 0.07 + 0.3 * (1 - Math.exp(-(e - 0.06) * 9)) : 0.0001);
      // the flash light sits just in front of the flash window (camera front = local -z)
      const wp = new THREE.Vector3(); ud.glow.getWorldPosition(wp);
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(m.group.quaternion).multiplyScalar(cardW * 0.05);   // just in front of the window, so the hotspot stays on it
      flashLight.position.copy(wp).add(fwd);
      flashLight.intensity = fl * 1.2e5;
      hemi.intensity = 0.35 + fl * 0.9;
      // after the flash, turn around to the screen, hold, then turn back for the next shot
      const inOut = (a) => { a = Math.min(1, Math.max(0, a)); return a < 0.5 ? 4 * a * a * a : 1 - Math.pow(-2 * a + 2, 3) / 2; };
      const spin = e < 0 ? 0 : inOut((e - SPIN.out) / SPIN.dur) - inOut((e - SPIN.back) / SPIN.dur);
      ud.pivot.rotation.y = spin * Math.PI;
      // the LCD: dark until the camera has come round, then it powers on (a quick
      // backlight glow, then the photo fades up); it switches off as it turns back
      const on = e < 0 ? 0 : e - (SPIN.out + SPIN.dur * 0.85);
      const glowUp = on <= 0 ? 0 : Math.min(1, on / 0.12);                     // backlight
      const reveal = on <= 0.12 ? 0 : Math.min(1, (on - 0.12) / 0.5);          // image
      const off = e < SPIN.back ? 0 : Math.min(1, (e - SPIN.back) / 0.18);      // power off
      const lit = glowUp * (1 - off);
      ud.lcd.material.color.setRGB(0.03 + 0.16 * lit, 0.035 + 0.19 * lit, 0.045 + 0.24 * lit);
      const shown = (1 - (1 - reveal) * (1 - reveal)) * (1 - off);             // eased fade-in
      ud.lcd.material.opacity = 1 - shown;
    }

    if (any || drewLast) renderer.render(scene, cam);
    drewLast = any;
  }
  requestAnimationFrame(frame);
  document.documentElement.classList.add("gl-cam-ready");
})().catch((err) => console.warn("3D camera unavailable, using the CSS version:", err));
