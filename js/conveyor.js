/* ==========================================================================
   CONVEYOR — endless row of 3D cards drifting right → left.
   Cards turn to face the centre as they pass, bob gently, lean toward the
   cursor on hover, and can be dragged / flicked with inertia.

   Tune the feel with the CONFIG object below.
   ========================================================================== */

(function () {
  const CONFIG = {
    speed: 70,          // px / second drift at rest
    hoverSpeed: 12,     // drift while a card is hovered
    gap: 1.32,          // distance between card centres, in card widths
    turn: 34,           // max rotateY (deg) at the stage edge
    lean: 7,            // rotateZ (deg) change across the stage
    pitch: 10,          // base rotateX (deg) — looks slightly down on cards
    depth: 180,         // how far (px) edge cards sink back in Z
    bob: 10,            // vertical float amplitude (px)
    hoverTilt: 14,      // extra tilt (deg) toward the cursor on hover
    flipOnHover: true,  // hovering a card turns it over to show its back
    flipEase: 5.5,      // how quickly it turns (higher = snappier)
    shotDelay: 0.25,    // camera back: seconds after it faces you before the first shot
    shotEvery: 4.5,     // …and between shots while it stays flipped (time to see each print)
    friction: 3.2,      // inertia decay after a flick (higher = stops sooner)
    thickness: 6,       // card edge layers (0 to disable the slab)
  };

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function cardFace(card, side) {
    if (side === "back" && card.back && typeof card.back === "object") return collageBack(card.back);
    const src = side === "back" ? card.back : card.face;
    const html = side === "back" ? card.backHtml : card.html;
    if (html) return html;
    if (src && /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(src)) {
      return `<img src="${src}" alt="" draggable="false" />`;
    }
    if (src) return src; // raw html string passed via face/back
    // placeholder
    const n = String(card._index + 1).padStart(2, "0");
    if (side === "back") {
      // generated back: a short summary you see when the card flips on hover
      const intro = card.detail?.intro || card.title;
      return `
        <div class="cardback">
          <span class="cardback__strip"></span>
          <span class="cardback__label">${card.label || card.title}</span>
          <p class="cardback__text">${intro}</p>
          <span class="cardback__hint">${matchMedia("(hover: none)").matches ? "Tap again to open" : "Click to open"} <span aria-hidden="true">↗</span></span>
          <span class="cardback__mark" aria-hidden="true"></span>
        </div>`;
    }
    return `
      <div class="ph">
        <span class="ph__num">${card.label || n}</span>
        <span class="ph__title">${card.title}</span>
        <span class="ph__note">${n} · cards/${card.id}.png</span>
        <span class="ph__mark" aria-hidden="true"></span>
      </div>`;
  }

  /* collage back — back: { sky, skyBox, photos: [{ src, x, y, w, r, depth }] }
     Coordinates are in the 856 × 540 design frame (centre x/y, width, rotation).
     Each photo drifts in its own slow loop; while the card is flipped toward you
     the photos also shift with the cursor at their own depth (parallax). */
  function collageBack(b) {
    const W = 856, H = 540;
    const pct = (v, of) => (v / of * 100).toFixed(3) + "%";
    const sb = b.skyBox || [0, 0, W, H];
    const sky = b.sky
      ? `<img class="collage__sky" src="${b.sky}" alt="" draggable="false" style="left:${pct(sb[0], W)};top:${pct(sb[1], H)};width:${pct(sb[2], W)};height:${pct(sb[3], H)}" />`
      : "";
    const photos = (b.photos || []).map((p, i) => {
      // a different loop per photo: direction, reach, tilt, speed and phase
      const rnd = (k) => { const v = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
      const M = b.motion ?? 1;                              // overall amount of movement
      const sgn = (k) => (rnd(k) < 0.5 ? -1 : 1);
      const dx = (sgn(1) * (1.6 + rnd(2) * 1.6) * M).toFixed(2);   // % of card width
      const dy = (sgn(3) * (1.2 + rnd(4) * 1.4) * M).toFixed(2);
      const dr = (sgn(5) * (2.5 + rnd(6) * 3) * M).toFixed(2);     // degrees
      const dur = (4.8 + rnd(7) * 3.2).toFixed(2), delay = (-rnd(8) * 6).toFixed(2);
      return `<img class="collage__photo" src="${p.src}" alt="" draggable="false" style="left:${pct(p.x, W)};top:${pct(p.y, H)};width:${pct(p.w, W)};--r:${p.r}deg;--dx:${dx};--dy:${dy};--dr:${dr}deg;--depth:${p.depth ?? 1 + i * 0.5};animation-duration:${dur}s;animation-delay:${delay}s;z-index:${i + 1}" />`;
    }).join("");
    return `<div class="collage">${sky}${photos}</div>`;
  }
  window.collageBack = collageBack;

  /* ---------- textures ----------
     texture: "spiral" — fine grooves winding out from the card's centre (spun
     metal / a record), drawn once in the browser (nothing to download) and
     shared by every card through the --tex-spiral CSS variable. */
  const textures = {};
  function ensureTexture(name) {
    if (textures[name] || name !== "spiral") return;
    textures[name] = true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(856 * dpr), H = Math.round(540 * dpr), cx = W / 2, cy = H / 2;
    const spacing = 3.6 * dpr, b = spacing / (2 * Math.PI), rMax = Math.hypot(cx, cy) + spacing;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d");
    const spiral = (offset, style, width) => {
      g.beginPath();
      let th = 0.01;
      g.moveTo(cx + Math.cos(th) * (b * th + offset), cy + Math.sin(th) * (b * th + offset));
      while (b * th < rMax) {
        th += Math.min(0.2, (2.5 * dpr) / Math.max(b * th + offset, 1));
        const r = b * th + offset;
        g.lineTo(cx + Math.cos(th) * r, cy + Math.sin(th) * r);
      }
      g.strokeStyle = style; g.lineWidth = width; g.stroke();
    };
    spiral(0, "rgba(0,0,0,0.55)", 0.8 * dpr);               // groove
    spiral(spacing * 0.5, "rgba(255,255,255,0.75)", 0.6 * dpr); // ridge
    c.toBlob((blob) => {
      document.documentElement.style.setProperty("--tex-spiral", `url(${URL.createObjectURL(blob)})`);
    });
  }

  // the card's surface layers: all-over metal, or (with a metal mask) a matte
  // finish plus metal only where the mask is white/opaque. The matte finish is
  // a fine grain, or a texture (e.g. "spiral") when the card asks for one.
  // side "back" tags the metal layer so the row can animate the back's reflections too
  function cardSurface(mask, texture, side) {
    // full URL: a url() inside a CSS variable resolves against the stylesheet, not the page
    const abs = mask && new URL(mask, document.baseURI).href;
    const sideCls = side === "back" ? " card-metal--back" : "";
    if (texture) ensureTexture(texture);
    const finish = texture
      ? `<span class="card-texture card-texture--${texture}" aria-hidden="true"></span>${texture === "spiral" ? `<span class="card-spin" aria-hidden="true"></span>` : ""}`
      : `<span class="card-matte" aria-hidden="true"></span>`;
    return mask
      ? `${finish}<span class="card-metal card-metal--masked${sideCls}" aria-hidden="true" style="--metal-mask:url('${abs}')"></span>`
      : `${texture ? finish : ""}<span class="card-metal${sideCls}" aria-hidden="true"></span>`;
  }
  window.cardSurface = cardSurface;

  /* camera3d: { lens: { x, y, d, src }, layers } — a real 3D camera on the back.
     Lens x / y / d are in the 856 × 540 back design (as you see the back);
     the parts face the back, so x is mirrored into front-of-card coordinates. */
  function camera3dParts(cfg) {
    const n = cfg.layers || 18, L = cfg.lens;
    let body = "";
    for (let i = 1; i <= n; i++) body += `<span class="cam3d__layer" style="--t:${(i / n).toFixed(3)}"></span>`;
    const pos = `--lx:${((856 - L.x) / 856 * 100).toFixed(3)}%;--ly:${(L.y / 540 * 100).toFixed(3)}%;--ld:${(L.d / 856 * 100).toFixed(3)}%`;
    const ringKinds = ["", "", "", "--silver", "--silver", "", "", "", "--black", "--black", "--black"];
    const rings = ringKinds.map((k, i) => `<span class="cam3d__ring${k ? " cam3d__ring" + k : ""}" style="${pos};--t:${(i / (ringKinds.length - 1)).toFixed(3)}"></span>`).join("");
    const top = `<span class="cam3d__top" style="${pos}"><img src="${L.src}" alt="" draggable="false" /><span class="cam3d__iris"></span><span class="cam3d__flash"></span></span>`;
    return body + rings + top;
  }

  class Conveyor {
    constructor(root, cards) {
      this.root = root;
      this.source = cards.map((c, i) => ({ ...c, _index: i }));
      this.offset = 0;
      this.velocity = CONFIG.speed;
      this.targetSpeed = CONFIG.speed;
      this.hovered = null;
      this.tapped = null;      // touch: the card turned over by a first tap
      this.pointer = { x: 0, y: 0 };
      this.drag = null;
      this.time = 0;
      this.visible = true;
      this.build();
      this.bind();
      this.last = performance.now();
      requestAnimationFrame(this.tick.bind(this));
    }

    build() {
      this.measure();
      // Repeat the set until the loop is wider than ~2.5 stages, so cards never pop in.
      const minCount = Math.ceil((this.stageW * 2.5) / this.spacing);
      const reps = Math.max(1, Math.ceil(minCount / this.source.length));
      this.items = [];
      this.root.innerHTML = "";
      this.root.appendChild(this.probe);
      for (let r = 0; r < reps; r++) {
        this.source.forEach((card) => {
          const el = document.createElement("a");
          el.className = "card";
          el.href = card.detail ? `#card/${card.id}` : (card.href || "#");
          if (!card.detail && card.href && /^https?:/.test(card.href)) { el.target = "_blank"; el.rel = "noopener"; }
          el.setAttribute("aria-label", card.label ? `${card.label}: ${card.title}` : card.title);
          if (card.detail) el.setAttribute("aria-haspopup", "dialog");
          if (r > 0) { el.tabIndex = -1; el.setAttribute("aria-hidden", "true"); }
          if (card.metalMask) el.classList.add("is-matte");
          if (card.finish === "clear") el.classList.add("is-clear");
          if (card.camera3d) el.classList.add("is-cam3d");   // the back becomes a 3D camera   // see-through card (e.g. a laminated case)
          el.style.setProperty("--card-bg", card.color || "#ddd");
          el.style.setProperty("--card-ink", card.ink || "#111");
          el.dataset.card = card.id;

          let slab = "";
          for (let k = 1; k <= CONFIG.thickness; k++) {
            slab += `<span class="card__slab" style="--k:${k}"></span>`;
          }
          el.innerHTML = `
            <span class="card__inner">
              ${slab}
              <span class="card__face card__face--back${card.back || card.backHtml ? "" : " is-generated"}">${cardFace(card, "back")}${card.backMetalMask ? cardSurface(card.backMetalMask, card.texture, "back") : card.metalMask ? `<span class="card-matte" aria-hidden="true"></span>` : `<span class="card-metal card-metal--back" aria-hidden="true"></span>`}</span>
              <span class="card__face card__face--front">${cardFace(card, "front")}${card.finish === "clear" ? `<span class="card-glass" aria-hidden="true"></span>` : cardSurface(card.metalMask, card.texture)}</span>
              <span class="card__sheen card-light" aria-hidden="true"></span>
              ${card.camera3d ? camera3dParts(card.camera3d) : ""}
              ${card.backPrints ? `<span class="card__print" aria-hidden="true"><span class="print"><img alt="" draggable="false" src="${card.backPrints[0]}" /></span></span>` : ""}
            </span>`;
          this.root.appendChild(el);
          this.items.push({ el, inner: el.firstElementChild, light: el.querySelector(".card-light"), metal: el.querySelector(".card__face--front .card-metal"), metalBack: el.querySelector(".card-metal--back"), collage: el.querySelector(".collage"), texture: el.querySelector(".card__face--front .card-spin"), spinBack: el.querySelector(".card__face--back .card-spin"), glass: el.querySelector(".card__face--front .card-glass"), camera: el.querySelector(".card__face--back .cam"), print: el.querySelector(".card__print"), printN: 0, lensTop: el.querySelector(".cam3d__top"), card, seed: Math.random() * Math.PI * 2, hover: { x: 0, y: 0, a: 0 }, flip: 0 });
        });
      }
      this.loop = this.items.length * this.spacing;
    }

    measure() {
      // clientWidth ignores the stage's scroll-driven scale transform
      this.stageW = this.root.clientWidth || innerWidth;
      this.stageH = this.root.clientHeight || innerHeight;
      // --card-w can be any CSS length (min(), vw…), so measure it with a probe
      if (!this.probe) {
        this.probe = document.createElement("div");
        this.probe.style.cssText = "position:absolute;visibility:hidden;width:var(--card-w);height:0;pointer-events:none";
      }
      this.root.appendChild(this.probe);
      this.cardW = this.probe.offsetWidth || this.stageW * 0.46;
      this.spacing = this.cardW * CONFIG.gap;
    }

    bind() {
      const root = this.root;

      root.addEventListener("pointermove", (e) => {
        this.cursor = { x: e.clientX, y: e.clientY, type: e.pointerType };
        this.hoverAt(e.target);
        if (this.drag) this.onDragMove(e);
      });
      root.addEventListener("pointerleave", () => { this.hovered = null; this.cursor = null; });
      document.addEventListener("pointerdown", (e) => {
        if (this.tapped && !this.items.some((it) => it.el.contains(e.target))) this.tapped = null;
      });

      root.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        // remember which card was pressed; capture the pointer only once it
        // actually drags, otherwise the click would be retargeted to the
        // conveyor and the card would never open
        this.downItem = this.items.find((it) => it.el.contains(e.target)) || this.hovered || null;
        this.downType = e.pointerType;
        this.drag = { x: e.clientX, startX: e.clientX, t: performance.now(), moved: 0, v: 0, id: e.pointerId, captured: false };
      });
      const end = (e) => {
        if (!this.drag) return;
        // flick: keep the drag velocity and let friction ease back to drift
        this.velocity = this.drag.v;
        this.dragMoved = this.drag.moved;
        if (this.drag.moved > 6) this.tapped = null;      // swiping the row lets a tapped card turn back
        this.drag = null;
        root.classList.remove("is-dragging");
        try { root.releasePointerCapture(e.pointerId); } catch (_) {}
      };
      root.addEventListener("pointerup", end);
      root.addEventListener("pointercancel", end);

      // A drag should not count as a click on a card
      root.addEventListener("click", (e) => {
        if (this.dragMoved > 6) { e.preventDefault(); e.stopPropagation(); }
        this.dragMoved = 0;
      }, true);

      // Opening a card: hand the element + data to whoever listens (main.js)
      // On touch there is no hover: the first tap turns the card over (like
      // hovering it), a second tap on the same card opens it.
      root.addEventListener("click", (e) => {
        const item = this.items.find((it) => it.el.contains(e.target)) || this.downItem;
        // a finger (or any pointer on a screen with no hover) gets the tap-to-flip
        const touch = this.downType === "touch" || this.downType === "pen" ||
          (this.downType !== "mouse" && matchMedia("(hover: none)").matches);
        this.downItem = null;
        this.downType = null;
        if (!item || !item.card.detail) return;
        e.preventDefault();
        if (touch && CONFIG.flipOnHover && this.tapped !== item) {
          this.tapped = item;
          item.hover.x = item.hover.y = 0;
          return;
        }
        this.tapped = null;
        root.dispatchEvent(new CustomEvent("cardopen", { bubbles: true, detail: { card: item.card, el: item.el, conveyor: this } }));
      });

      // Keyboard: focus a card → bring it to centre
      root.addEventListener("focusin", (e) => {
        const item = this.items.find((it) => it.el === e.target);
        if (!item) return;
        const i = this.items.indexOf(item);
        this.offset = i * this.spacing;
      });

      new ResizeObserver(() => {
        const prevSpacing = this.spacing;
        this.measure();
        if (Math.abs(prevSpacing - this.spacing) > 1) {
          this.offset *= this.spacing / prevSpacing;
          this.build();
        }
      }).observe(root);

      new IntersectionObserver(([en]) => { this.visible = en.isIntersecting; }).observe(root);
      document.addEventListener("visibilitychange", () => { this.last = performance.now(); });
    }

    // which card is under the cursor (also re-checked as cards drift under a still cursor).
    // Judged by each card's flat footprint (the <a>, which only moves, never rotates),
    // not its rendered faces: a card turning edge-on mid-flip is paper-thin, and
    // hit-testing that made the flip lose hover, turn back, regain it — a flicker loop.
    hoverAt(target) {
      if (!this.cursor || this.cursor.type === "touch") { this.hovered = null; return; }
      // something else is on top (nav, detail sheet…): no card is hovered
      if (target && !this.root.contains(target)) { this.hovered = null; return; }
      const { x, y } = this.cursor;
      const inside = (it) => {
        if (it.hidden) return false;
        const b = it.el.getBoundingClientRect();
        return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
      };
      // keep the current card while the cursor is still on it (no hand-offs mid-flip)
      let item = this.hovered && inside(this.hovered) ? this.hovered : null;
      if (!item) {
        let bestZ = -Infinity;
        for (const it of this.items) {
          if (!inside(it)) continue;
          const z = Number(it.el.style.zIndex) || 0;
          if (z > bestZ) { bestZ = z; item = it; }
        }
      }
      this.hovered = item;
      if (item) {
        const b = item.el.getBoundingClientRect();
        item.hover.x = Math.max(-1, Math.min(1, ((this.cursor.x - b.left) / b.width) * 2 - 1));
        item.hover.y = Math.max(-1, Math.min(1, ((this.cursor.y - b.top) / b.height) * 2 - 1));
      }
    }

    onDragMove(e) {
      const now = performance.now();
      const dx = e.clientX - this.drag.x;
      const dt = Math.max(1, now - this.drag.t) / 1000;
      this.offset -= dx;
      this.drag.v = -dx / dt * 0.6 + this.drag.v * 0.4;
      this.drag.moved = Math.max(this.drag.moved, Math.abs(e.clientX - this.drag.startX));
      if (!this.drag.captured && this.drag.moved > 6) {
        this.drag.captured = true;
        try { this.root.setPointerCapture(this.drag.id); } catch (_) {}
        this.root.classList.add("is-dragging");
      }
      this.drag.x = e.clientX;
      this.drag.t = now;
    }

    tick(now) {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      requestAnimationFrame(this.tick.bind(this));
      if (!this.visible) return;
      this.time += dt;

      // a card drifting under a still cursor should still flip: re-hit-test every few frames
      if (this.cursor && !this.drag && (this.frame = (this.frame || 0) + 1) % 4 === 0) {
        this.hoverAt(document.elementFromPoint(this.cursor.x, this.cursor.y));
      }

      // speed easing: hover slows, flicks decay back to the drift speed
      this.targetSpeed = (reduceMotion || this.paused) ? 0 : (this.hovered || this.tapped ? CONFIG.hoverSpeed : CONFIG.speed);
      if (!this.drag) {
        this.velocity += (this.targetSpeed - this.velocity) * (1 - Math.exp(-CONFIG.friction * dt));
        this.offset += this.velocity * dt;
      }

      const half = this.stageW / 2;
      const L = this.loop;

      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        // position relative to stage centre, wrapped to [-L/2, L/2)
        let x = i * this.spacing - this.offset;
        x = ((x % L) + L) % L;
        if (x >= L / 2) x -= L;

        const off = Math.abs(x) > half + this.cardW;
        if (off) { if (!it.hidden) { it.el.style.visibility = "hidden"; it.hidden = true; } if (it.pose) it.pose.visible = false; continue; }
        if (it.hidden) { it.el.style.visibility = ""; it.hidden = false; }

        const nx = Math.max(-1.6, Math.min(1.6, x / half));  // -1 left edge … 1 right edge
        const bob = reduceMotion ? 0 : Math.sin(this.time * 1.1 + it.seed) * CONFIG.bob;
        const baseTilt = it.card.tilt ?? -5;

        // hover lean (smoothed)
        const isHover = this.hovered === it || this.tapped === it;
        const k = 1 - Math.exp(-10 * dt);
        it.hover.a += ((isHover ? 1 : 0) - it.hover.a) * k;
        // hover flip: the hovered card turns over (rotateY 180°) to show its back
        const flipTo = isHover && CONFIG.flipOnHover ? 1 : 0;
        it.flip += (flipTo - it.flip) * (1 - Math.exp(-CONFIG.flipEase * dt));
        if (Math.abs(flipTo - it.flip) < 0.001) it.flip = flipTo;
        const fe = it.flip * it.flip * (3 - 2 * it.flip);          // smoothstep
        const flipDeg = 180 * fe;

        // cursor lean; mirrored once the back is facing you
        const hx = it.hover.a * it.hover.x * CONFIG.hoverTilt * (1 - 2 * fe);
        const hy = it.hover.a * it.hover.y * CONFIG.hoverTilt;

        const ry = nx * CONFIG.turn + hx + flipDeg;
        const rx = CONFIG.pitch - hy;
        const rz = baseTilt + nx * CONFIG.lean;
        const z = -Math.abs(nx) * CONFIG.depth + it.hover.a * 40;

        it.el.style.transform =
          `translate3d(${x.toFixed(2)}px, ${bob.toFixed(2)}px, ${z.toFixed(1)}px)`;
        it.inner.style.transform =
          `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
        // the card's full 3D pose, for anything rendered in WebGL on top (camera3d.js)
        it.pose = { x, y: bob, z, rx, ry, rz, flip: fe, visible: true };
        // ---- light: a key light from the top-left ----
        // how squarely the card faces the light (cards turned toward the left catch more)
        const ryFace = ry - flipDeg;          // the front's own turn (flip handled by the back face)
        const facing = Math.max(0, Math.min(1, 0.55 + (ryFace / CONFIG.turn) * 0.4 + (CONFIG.pitch - rx) * 0.015));
        // the glare sweeps across the face as the card turns past the light;
        // on hover it moves toward the cursor, like tilting a real card under a lamp
        const lxTurn = 30 - ryFace * 1.6, lyTurn = 10 + (CONFIG.pitch - rx) * 2.2;
        const lxHover = (it.hover.x * 0.5 + 0.5) * 100, lyHover = (it.hover.y * 0.5 + 0.5) * 100;
        const a = it.hover.a;
        const ls = it.light.style;
        ls.setProperty("--lx", `${(lxTurn + (lxHover - lxTurn) * a).toFixed(1)}%`);
        ls.setProperty("--ly", `${(lyTurn + (lyHover - lyTurn) * a).toFixed(1)}%`);
        ls.setProperty("--glare", (0.08 + 0.16 * facing + 0.06 * a).toFixed(3));
        ls.setProperty("--sheen", `${(50 + ryFace * 1.6).toFixed(1)}%`);
        ls.setProperty("--shade", ((1 - facing) * 0.26).toFixed(3));
        // metal: the reflected environment slides as the card turns and tilts
        const ms = it.metal && it.metal.style;
        // (the sweep keeps running through the flip, so the turn glints across the card)
        const mxTurn = 50 - ry * 1.9, myTurn = 45 + (CONFIG.pitch - rx) * 3;
        // spun texture: its bow-tie highlight turns with the card
        if (it.texture) it.texture.style.setProperty("--spin", `${(ryFace * 2.2 + (CONFIG.pitch - rx) * 3 + it.hover.x * a * 40).toFixed(1)}deg`);
        if (it.spinBack) it.spinBack.style.setProperty("--spin", `${(-(ry - 180) * 2.2 + (CONFIG.pitch - rx) * 3 - it.hover.x * a * 40).toFixed(1)}deg`);
        // camera back: the lens shifts with the cursor (depth); once the camera
        // faces you it takes a shot — shutter blink + flash — then every few seconds
        if (it.camera) {
          if (it.card.camera3d) it.el.style.setProperty("--flip", fe.toFixed(3));
          it.camera.style.setProperty("--px", (it.hover.x * fe).toFixed(3));
          it.camera.style.setProperty("--py", (it.hover.y * fe).toFixed(3));
          if (fe > 0.97) {
            it.facingSince ??= this.time;
            const due = it.lastShot == null ? it.facingSince + CONFIG.shotDelay : it.lastShot + CONFIG.shotEvery;
            if (this.time >= due) {
              it.lastShot = this.time;
              it.camera.classList.remove("is-shot");
              void it.camera.offsetWidth;          // restart the animation
              it.camera.classList.add("is-shot");
              if (it.lensTop) { it.lensTop.classList.remove("is-shot"); void it.lensTop.offsetWidth; it.lensTop.classList.add("is-shot"); }
              // …and a print slides up out of the top, showing the next photo
              if (it.print) {
                const prints = it.card.backPrints;
                it.print.classList.remove("is-out");
                it.print.querySelector("img").src = prints[it.printN++ % prints.length];
                void it.print.offsetWidth;
                it.print.classList.add("is-out");
              }
            }
          } else if (fe < 0.5) {
            it.facingSince = null; it.lastShot = null;
            if (it.print) it.print.classList.remove("is-out");   // turned away: print tucks back in
          }
        }
        // collage back: photos shift with the cursor (parallax) while the back faces you
        if (it.collage) {
          it.collage.style.setProperty("--px", (it.hover.x * fe).toFixed(3));
          it.collage.style.setProperty("--py", (it.hover.y * fe).toFixed(3));
        }
        if (it.metalBack) {
          it.metalBack.style.setProperty("--mx", `${(50 + (ry - 180) * 1.9).toFixed(1)}%`);
          it.metalBack.style.setProperty("--my", `${myTurn.toFixed(1)}%`);
        }
        // reflective glass: the reflection band sweeps across as the card turns,
        // and follows (against) the cursor on hover
        if (it.glass) {
          const gTurn = 44 - ryFace * 1.5 - (CONFIG.pitch - rx) * 2;
          const gHover = 100 - (it.hover.x * 0.5 + 0.5) * 100;
          it.glass.style.setProperty("--gx", `${(gTurn + (gHover - gTurn) * a).toFixed(1)}%`);
        }
        if (ms) {   // clear (non-metal) cards have no metal layer
          ms.setProperty("--mx", `${(mxTurn + (100 - (it.hover.x * 0.5 + 0.5) * 100 - mxTurn) * a * 0.6).toFixed(1)}%`);
          ms.setProperty("--my", `${(myTurn + (100 - (it.hover.y * 0.5 + 0.5) * 100 - myTurn) * a * 0.6).toFixed(1)}%`);
        }
        it.el.style.zIndex = String(1000 - Math.round(Math.abs(x)));
      }
    }
  }

  window.Conveyor = Conveyor;
})();
