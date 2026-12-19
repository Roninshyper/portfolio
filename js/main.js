/* ==========================================================================
   MAIN — page wiring: wordmark, work grid, hero → tile scroll transition,
   section nav, reveal-on-scroll.
   ========================================================================== */

(function () {
  const S = window.SITE;
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];

  /* ---------- text + links from content.js ---------- */
  $$("[data-behance]").forEach((a) => (a.href = S.behance));
  $$("[data-name]").forEach((el) => (el.textContent = S.name));
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
  if (S.email) $$("[data-email]").forEach((a) => { a.href = "mailto:" + S.email; a.hidden = false; });
  if (S.portfolioPdf) $$("[data-pdf]").forEach((a) => { a.href = S.portfolioPdf; a.hidden = false; });

  // wordmark, split into letters for the staggered intro
  const wm = $("[data-wordmark]");
  wm.setAttribute("aria-label", S.wordmark);
  wm.innerHTML = [...S.wordmark]
    .map((ch, i) => `<span aria-hidden="true" style="--i:${i}">${ch === " " ? "&nbsp;" : ch}</span>`)
    .join("");

  /* ---------- work grid ---------- */
  const grid = $("[data-grid]");
  // repeating rhythm of tile widths (12-col grid), like an editorial layout
  // first tile shares the row with the 7-col hero tile, then rows sum to 12
  const rhythm = [5, 7, 5, 5, 7, 12, 4, 8, 8, 4, 6, 6];
  window.PROJECTS.forEach((p, i) => {
    const a = document.createElement("a");
    a.className = "tile reveal";
    a.href = p.href;
    a.target = "_blank";
    a.rel = "noopener";
    a.style.setProperty("--span", p.span || rhythm[i % rhythm.length]);
    a.style.setProperty("--delay", `${(i % 2) * 80}ms`);
    a.innerHTML = `
      <span class="tile__media">
        ${p.cover ? `<img src="${p.cover}" alt="${p.title}" loading="lazy"${p.coverPosition ? ` style="object-position:${p.coverPosition}"` : ""} />` : `<span class="tile__ph">${String(i + 1).padStart(2, "0")}</span>`}
      </span>
      <span class="tile__meta">
        <span class="tile__title">${p.title}</span>
        <span class="tile__kind">${p.kind} · ${p.year}</span>
      </span>`;
    grid.appendChild(a);
  });

  /* ---------- hero conveyor ---------- */
  const conveyor = new window.Conveyor($("[data-conveyor]"), window.CARDS);
  window.portfolioConveyor = conveyor;   // read by js/camera3d.js (WebGL camera)
  requestAnimationFrame(() => document.body.classList.add("is-loaded"));

  /* ---------- card detail sheet ----------
     Click a card → it lifts out of the conveyor and flies into the sheet
     (FLIP animation), with its detail text beside it. ←/→ step through
     cards, Esc / backdrop / ✕ closes and the card flies back. */
  const sheet = $("[data-sheet]");
  const sheetCard = $("[data-sheet-card]");
  const sheetBody = $("[data-sheet-body]");
  const sheetRoom = $("[data-sheet-room]");   // "How I work": the room illustration (js/room.js)
  let room = null;
  const openable = window.CARDS.filter((c) => c.detail);
  let current = null;      // { card, el }
  let busy = false;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function renderDetail(card) {
    const d = card.detail || {};
    room?.destroy(); room = null;
    if (d.room && window.Room) {               // the room view has its own side panel
      room = window.Room.create(sheetRoom, sheetBody, card);
      $("[data-count]").textContent = `${openable.findIndex((c) => c.id === card.id) + 1} / ${openable.length}`;
      return;
    }
    const items = (d.items || []).map((it, i) => `
      <li class="detail__item" data-item="${i}" tabindex="0">
        ${it.href
          ? `<a class="detail__item-title detail__item-link" href="${it.href}"${/^https?:/.test(it.href) ? ' target="_blank" rel="noopener"' : ""}>${it.title || ""} <span aria-hidden="true">↗</span></a>`
          : `<span class="detail__item-title">${it.title || ""}</span>`}
        ${it.meta ? `<span class="detail__item-meta">${it.meta}</span>` : ""}
        ${it.text ? `<p class="detail__item-text">${it.text}</p>` : ""}
      </li>`).join("");
    const links = (d.links || []).map((l) => {
      const onPage = l.href.startsWith("#");
      const newTab = !onPage && !l.href.startsWith("mailto:");
      return `<a class="pill pill--ghost" href="${l.href}" ${onPage ? "data-internal" : newTab ? 'target="_blank" rel="noopener"' : ""}>${l.text}</a>`;
    }).join("");
    sheetBody.innerHTML = `
      <span class="detail__label">${card.label || ""}</span>
      <h2 class="detail__title" id="sheet-title">${card.title}</h2>
      ${d.intro ? `<p class="detail__intro">${d.intro}</p>` : ""}
      ${d.body ? `<div class="detail__body">${d.body}</div>` : ""}
      ${items ? `<ul class="detail__items">${items}</ul>` : ""}
      ${links ? `<div class="detail__links">${links}</div>` : ""}`;
    const i = openable.findIndex((c) => c.id === card.id);
    $("[data-count]").textContent = `${i + 1} / ${openable.length}`;
  }

  /* ---------- card deck inside the sheet ----------
     A rolodex / flip-clock stack (modelled on the Revolut onboarding deck):
     every card hangs from the same hinge along its bottom edge. Cards behind
     stand upright, each lifted so only its top strip shows. On a flip the
     front card tips toward you and folds down onto the hinge until it lies
     below the stack as a short band; the next card slides down into front,
     the rest move up a place and a new card fades in at the back. The card
     lying below fades away when the next one falls onto it.
     The topic card comes first, then one card per line in the detail list.
     Hovering / focusing / tapping a line riffles to that line's card.
     Tune the feel in DECK. */
  const DECK = {
    interval: 1700,   // ms between automatic flips (flip + hold)
    flip: 620,        // ms for one flip
    fastFlip: 200,    // ms per flip when riffling to a hovered line
    resume: 1400,     // ms after leaving the list before autoplay resumes
    visible: 3,       // cards standing in the stack (front + behind)
    lift: 13,         // % of card height each card behind sits higher
    depth: 18,        // px each card behind sits further back
    shrink: 0.015,    // scale lost per card behind
    fallBand: 0.26,   // height of the band the fallen card makes below the stack (share of a card)
    fallNarrow: 0.965,// the fallen card is a touch narrower than the front card
    ease: "cubic-bezier(.55,.05,.35,1)",   // smooth in-out, like the reference
  };
  const ITEM_PALETTE = ["#111111", "#2B59FF", "#E9E6DF", "#F2D94E", "#D7261E", "#3B3D40", "#C9B79C", "#7C5CFF", "#1F8A70"];
  const inkFor = (hex) => {
    const n = parseInt(hex.replace("#", ""), 16);
    const l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return l > 0.6 ? "#1A1A1A" : "#F4F4F4";
  };

  function itemDesign(card, it, i) {
    // palette colour for placeholders, skipping the topic card's own colour
    const pal = ITEM_PALETTE.filter((c) => c.toLowerCase() !== (card.color || "").toLowerCase());
    const bg = it.color || pal[i % pal.length];
    const ink = it.ink || inkFor(bg);
    let html;
    if (it.html) html = it.html;
    else if (it.face) html = `<img src="${it.face}" alt="" draggable="false"${it.facePosition ? ` style="object-position:${it.facePosition}"` : ""} />`;
    else html = `
      <div class="ph">
        <span class="ph__num">${card.label || ""}</span>
        <span class="ph__title">${it.title || ""}</span>
        <span class="ph__note">${String(i + 1).padStart(2, "0")} · ${it.meta || ""}</span>
        <span class="ph__mark" aria-hidden="true"></span>
      </div>`;
    return { html, bg, ink, back: backMarkup(it.back), metalMask: it.metalMask, texture: it.texture, finish: it.finish };
  }

  // a card's reverse side: your own (back: "cards/x-back.png" or html) or a
  // generic light card back tinted with the card's colour
  function backMarkup(back) {
    if (!back) return null;
    if (typeof back === "object") return window.collageBack(back);
    return /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(back) ? `<img src="${back}" alt="" draggable="false" />` : back;
  }
  function cardBack() {
    return `
      <div class="cb">
        <span class="cb__lines"><i></i><i></i><i></i></span>
        <span class="cb__mark"></span>
      </div>`;
  }

  // move a deck card's metal reflection over ms (null = back to its resting spot)
  function metalTo(card, mx, my, ms) {
    const m = card && card.querySelector(".card-metal");
    if (!m) return;
    m.style.transitionDuration = ms + "ms";
    if (mx == null) m.style.removeProperty("--mx"); else m.style.setProperty("--mx", mx);
    if (my == null) m.style.removeProperty("--my"); else m.style.setProperty("--my", my);
  }

  const deck = {
    layers: [],      // DOM cards; index 0 = topic card, i+1 = line i
    order: [],       // layer indices, front first (includes the fallen card, last)
    fallen: null,    // layer index lying below the stack
    timer: null,
    hovering: false,
    running: false,
    target: null,

    build(card, el) {
      this.stop();
      sheetCard.innerHTML = "";
      sheetCard.style.setProperty("--card-w", sheetCard.offsetWidth + "px");
      const front = el ? el.querySelector(".card__face--front") : null;
      const designs = [{ html: front ? front.innerHTML : "", bg: card.color || "#ddd", ink: card.ink || "#111", back: backMarkup(card.back), metalMask: card.metalMask, texture: card.texture, backMetalMask: card.backMetalMask, finish: card.finish }]
        .concat((card.detail?.items || []).filter((it) => !it.sameAsCard).map((it, i) => itemDesign(card, it, i)));
      // which deck layer each line shows (a sameAsCard line points at the topic card, layer 0)
      let nextLayer = 1;
      this.itemLayer = (card.detail?.items || []).map((it) => (it.sameAsCard ? 0 : nextLayer++));
      this.layers = designs.map((d) => {
        const n = document.createElement("div");
        n.className = "deck__card" + (d.metalMask ? " is-matte" : "") + (d.finish === "clear" ? " is-clear" : "");
        n.style.setProperty("--card-bg", d.bg);
        n.style.setProperty("--card-ink", d.ink);
        n.innerHTML = `
          <div class="card__face deck__front">${d.html.replace(/<span class="card-(metal|matte|texture|spin|glass)[^"]*"[^>]*><\/span>/g, "")}${d.finish === "clear" ? `<span class="card-glass" aria-hidden="true"></span>` : window.cardSurface(d.metalMask, d.texture)}<span class="card-light" aria-hidden="true"></span><span class="deck__shade" aria-hidden="true"></span></div>
          <div class="card__face deck__back" aria-hidden="true">${d.back || cardBack(d)}${d.backMetalMask ? window.cardSurface(d.backMetalMask, d.texture, "back") : ""}</div>`;
        sheetCard.appendChild(n);
        return n;
      });
      sheetCard.classList.toggle("is-deck", this.layers.length > 1);
      this.order = this.layers.map((_, i) => i);
      this.fallen = null; this.target = null; this.hovering = false; this.running = false;
      this.layout(true);
      this.syncHighlight();
      this.schedule();
    },

    // standing pose for stack position p (0 = front)
    pose(p) {
      const q = Math.min(p, DECK.visible);
      return {
        transform: `translateY(${-q * DECK.lift}%) translateZ(${-q * DECK.depth}px) rotateX(0deg) scale(${1 - q * DECK.shrink}) scaleX(1) scaleY(1)`,
        opacity: p >= DECK.visible ? 0 : 1,
        shade: q * 0.06,
      };
    },
    fallenPose(z = 1) {
      // swung all the way over on the hinge: the card lies below the stack, back side up
      return { transform: `translateY(0%) translateZ(${z}px) rotateX(-180deg) scale(1) scaleX(${DECK.fallNarrow}) scaleY(${DECK.fallBand})`, opacity: 1, shade: 0 };
    },

    apply(n, s, transition) {
      n.style.transition = transition;
      n.style.transform = s.transform;
      n.style.opacity = s.opacity;
      n.style.setProperty("--shade", s.shade);
      n.style.pointerEvents = Number(s.opacity) === 0 ? "none" : "";   // hidden cards can't be clicked
    },

    stackOrder() { return this.order.filter((i) => i !== this.fallen); },

    layout(instant) {
      this.stackOrder().forEach((li, p) => {
        const n = this.layers[li];
        this.apply(n, this.pose(p), instant ? "none" : "");
        n.style.zIndex = String(100 - p);
      });
      if (this.fallen != null) this.apply(this.layers[this.fallen], this.fallenPose(), instant ? "none" : "");
    },

    flipOnce(ms) {
      if (this.layers.length < 2) return Promise.resolve();
      const f = this.order[0];
      const pf = this.fallen;
      this.order.push(this.order.shift());
      this.fallen = f;
      const t = (props) => props.map((p) => `${p} ${ms}ms ${DECK.ease}`).join(", ");

      // 1. the front card swings down around its bottom hinge
      const fn = this.layers[f];
      fn.style.zIndex = "200";
      metalTo(fn, null, "96%", ms);   // its reflection runs down the card as it swings over
      this.apply(fn, this.fallenPose(), t(["transform", "--shade"]));

      // 2. the stack steps forward; 3. the previously fallen card fades away
      //    and later re-enters at the back of the stack
      this.stackOrder().forEach((li, p) => {
        const n = this.layers[li];
        n.style.zIndex = String(100 - p);
        if (li === pf) {
          // the old band stays where it is; the falling card lands on top of it
          this.apply(n, this.fallenPose(0), "none");
          n.style.zIndex = "150";
          return;
        }
        this.apply(n, this.pose(p), t(["transform", "opacity", "--shade"]));
      });
      this.syncHighlight();

      return new Promise((res) => setTimeout(() => {
        if (pf != null && pf !== this.fallen) {
          const n = this.layers[pf];
          const p = this.stackOrder().indexOf(pf);
          const s = this.pose(p);
          metalTo(n, null, null, 0);
          // now covered: jump (invisible) to the back of the stack, then fade in there
          this.apply(n, { ...s, opacity: 0 }, "none");
          n.offsetWidth;
          n.style.transition = `opacity ${Math.max(220, ms * 0.6)}ms ease`;
          n.style.opacity = s.opacity;
          n.style.pointerEvents = Number(s.opacity) === 0 ? "none" : "";
        }
        res();
      }, ms));
    },

    // the reverse: the card lying below unfolds back up to the front, the
    // stack steps back a place, and the card before it returns as the band
    flipBack(ms) {
      if (this.layers.length < 2) return Promise.resolve();
      const t = (props) => props.map((p) => `${p} ${ms}ms ${DECK.ease}`).join(", ");
      const r = this.order[this.order.length - 1];           // card coming back up
      const wasFallen = this.fallen === r;
      this.order.unshift(this.order.pop());
      // the new band is the card before it, if the deck is deep enough to spare one
      const nf = this.layers.length >= DECK.visible + 2 ? this.order[this.order.length - 1] : null;
      this.fallen = nf;

      const rn = this.layers[r];
      rn.style.zIndex = "200";
      // coming back up, its reflection sweeps the other way
      metalTo(rn, null, "8%", 0); rn.offsetWidth; metalTo(rn, null, null, ms);
      if (!wasFallen) this.apply(rn, { ...this.fallenPose(), opacity: 0 }, "none"), rn.offsetWidth;
      this.apply(rn, this.pose(0), t(["transform", "opacity", "--shade"]));

      this.stackOrder().forEach((li, p) => {
        if (li === r) return;
        const n = this.layers[li];
        n.style.zIndex = String(100 - p);
        this.apply(n, this.pose(p), t(["transform", "opacity", "--shade"]));
      });

      if (nf != null) {
        const n = this.layers[nf];
        n.style.zIndex = "150";
        // it was already lying underneath: revealed as the top card lifts off
        this.apply(n, this.fallenPose(0), "none");
      }
      this.syncHighlight();
      return new Promise((res) => setTimeout(res, ms));
    },

    async goTo(layerIdx) {
      if (this.layers.length < 2 || layerIdx == null) return;
      this.target = layerIdx;
      if (this.running) return;
      this.running = true;
      while (this.target != null && this.order[0] !== this.target && current) {
        // the card one step back (lying below / last) comes back with a reverse flip
        if (this.order[this.order.length - 1] === this.target) {
          await this.flipBack(reduce ? 0 : DECK.flip * 0.75);
          continue;
        }
        const dist = this.order.indexOf(this.target);
        await this.flipOnce(reduce ? 0 : (dist > 1 ? DECK.fastFlip : DECK.flip * 0.75));
      }
      this.running = false;
      const p = this.pending; this.pending = null;
      if (p && current) this.step(p.dir, p.ms);
    },

    // one step forward / back; a step asked for mid-flip is queued (max one)
    step(dir, ms = DECK.flip) {
      if (this.layers.length < 2) return;
      if (this.running) { this.pending = { dir, ms }; this.target = null; return; }
      this.running = true;
      this.target = null;
      (dir > 0 ? this.flipOnce(reduce ? 0 : ms) : this.flipBack(reduce ? 0 : ms)).then(() => {
        this.running = false;
        const p = this.pending; this.pending = null;
        if (p && current) this.step(p.dir, p.ms);
        else if (this.target != null && current) this.goTo(this.target);   // a hover arrived mid-flip
      });
    },
    next(ms) { this.step(1, ms); },
    prev(ms) { this.step(-1, ms); },

    schedule() {
      clearTimeout(this.timer);
      if (reduce || this.layers.length < 2) return;
      this.timer = setTimeout(() => {
        if (!current) return;
        if (!this.hovering) { this.target = null; this.next(); }
        this.schedule();
      }, DECK.interval);
    },

    stop() { clearTimeout(this.timer); this.target = null; },

    // the line whose card is in front gets the highlight
    syncHighlight() {
      const front = this.order[0];
      $$(".detail__item", sheetBody).forEach((n) => {
        const on = this.itemLayer[Number(n.dataset.item)] === front;
        n.classList.toggle("is-active", on);
        // when the deck is being driven by hand, bring that line into view
        if (on && this.manual) {
          const b = n.getBoundingClientRect(), box = sheetBody.getBoundingClientRect();
          if (b.top < box.top || b.bottom > box.bottom) {
            sheetBody.scrollTo({ top: sheetBody.scrollTop + (b.top - box.top) - box.height / 3, behavior: "smooth" });
          }
        }
      });
      if (this.manual && front === 0) sheetBody.scrollTo({ top: 0, behavior: "smooth" });
    },

    // topic card back in front, nothing fallen, no animation (before closing)
    reset() {
      this.stop();
      this.order = this.layers.map((_, i) => i);
      this.fallen = null;
      this.layout(true);
      this.syncHighlight();
    },
  };

  function fillSheetCard(card, el) { deck.build(card, el); }

  let resumeTimer = null;
  function hoverItem(li) {
    if (!current) return;
    clearTimeout(resumeTimer);
    if (!li) {
      // leave the list: keep the card that's showing, resume cycling shortly
      resumeTimer = setTimeout(() => { deck.hovering = false; deck.schedule(); }, DECK.resume);
      return;
    }
    deck.hovering = true;
    deck.stop();
    deck.goTo(deck.itemLayer[Number(li.dataset.item)]);
  }
  sheetBody.addEventListener("pointerover", (e) => {
    const li = e.target.closest(".detail__item");
    if (li) hoverItem(li);
  });
  sheetBody.addEventListener("pointerleave", () => hoverItem(null));
  sheetBody.addEventListener("focusin", (e) => {
    const li = e.target.closest(".detail__item");
    if (li) hoverItem(li);
  });
  sheetBody.addEventListener("focusout", (e) => {
    if (!sheetBody.contains(e.relatedTarget)) hoverItem(null);
  });
  /* ---------- driving the deck by hand ----------
     wheel / trackpad over the deck : down = next card, up = previous
     drag or swipe on the deck      : pull down = next, push up = previous
     click the front card / band    : next / previous
     click a card peeking behind    : bring it to the front
     ↑ / ↓ keys                     : previous / next
     Autoplay pauses while you use it and picks up again after a short idle. */
  const MANUAL = { flip: 420, wheelStep: 60, dragStep: 60, idle: 3500 };
  let manualTimer = null;
  function manual() {
    deck.manual = true;
    deck.hovering = true;
    deck.stop();
    clearTimeout(manualTimer);
    clearTimeout(resumeTimer);
    manualTimer = setTimeout(() => { deck.manual = false; deck.hovering = false; deck.schedule(); }, MANUAL.idle);
  }
  const step1 = (dir) => {
    if (deck.layers.length < 2) return;
    manual();
    dir > 0 ? deck.next(MANUAL.flip) : deck.prev(MANUAL.flip);
  };

  let wheelAcc = 0, wheelReset = null;
  sheetCard.addEventListener("wheel", (e) => {
    if (deck.layers.length < 2) return;
    e.preventDefault();
    manual();
    wheelAcc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    clearTimeout(wheelReset);
    wheelReset = setTimeout(() => (wheelAcc = 0), 220);
    if (deck.running && deck.pending) return;   // one step already queued
    if (wheelAcc >= MANUAL.wheelStep) { wheelAcc = 0; step1(1); }
    else if (wheelAcc <= -MANUAL.wheelStep) { wheelAcc = 0; step1(-1); }
  }, { passive: false });

  let drag = null;
  sheetCard.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || deck.layers.length < 2) return;
    drag = { y: e.clientY, id: e.pointerId, moved: 0, captured: false };
  });
  // the light on the front card follows the cursor, like tilting it under a lamp
  let litLayer = null;
  function lightAt(e) {
    const front = deck.layers[deck.order[0]];
    const light = front && front.querySelector(".card-light");
    if (litLayer && litLayer !== light) { litLayer.style.removeProperty("--lx"); litLayer.style.removeProperty("--ly"); litLayer.style.removeProperty("--glare"); }
    litLayer = light;
    if (!light) return;
    const r = sheetCard.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    light.style.setProperty("--lx", (x * 100).toFixed(1) + "%");
    light.style.setProperty("--ly", (y * 100).toFixed(1) + "%");
    light.style.setProperty("--glare", "0.26");
    // the reflection moves against the cursor, like tilting metal under studio lights
    metalTo(front, `${(80 - x * 60).toFixed(1)}%`, `${(75 - y * 60).toFixed(1)}%`, 450);
    const glass = front.querySelector(".card-glass");
    if (glass) glass.style.setProperty("--gx", `${(95 - x * 90).toFixed(1)}%`);
  }
  sheetCard.addEventListener("pointerleave", () => {
    deck.layers.forEach((n) => { metalTo(n, null, null, 700); n.querySelector(".card-glass")?.style.removeProperty("--gx"); });
    if (litLayer) { litLayer.style.removeProperty("--lx"); litLayer.style.removeProperty("--ly"); litLayer.style.removeProperty("--glare"); litLayer = null; }
  });
  sheetCard.addEventListener("pointermove", (e) => {
    lightAt(e);
    if (!drag) return;
    const dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.abs(dy));
    if (!drag.captured && drag.moved > 6) {
      drag.captured = true;
      try { sheetCard.setPointerCapture(drag.id); } catch (_) {}
      sheetCard.classList.add("is-dragging");
    }
    if (deck.running && deck.pending) return;
    if (dy >= MANUAL.dragStep) { drag.y = e.clientY; step1(1); }
    else if (dy <= -MANUAL.dragStep) { drag.y = e.clientY; step1(-1); }
  });
  const endDrag = () => {
    if (!drag) return;
    sheetCard.classList.remove("is-dragging");
    drag.done = true;
    setTimeout(() => (drag = null), 0);   // let the click handler see it was a drag
  };
  sheetCard.addEventListener("pointerup", endDrag);
  sheetCard.addEventListener("pointercancel", endDrag);

  sheetCard.addEventListener("click", (e) => {
    if (deck.layers.length < 2 || (drag && drag.moved > 6)) return;
    const card = e.target.closest(".deck__card");
    const idx = deck.layers.indexOf(card);
    if (idx < 0 || idx === deck.order[0]) return step1(1);
    if (idx === deck.fallen) return step1(-1);
    manual();
    deck.goTo(idx);
  });

  // the card's on-screen box (3D-projected) → a 2D transform from the sheet card
  function flipFrom(rect, rot) {
    const t = sheetCard.getBoundingClientRect();
    const sx = rect.width / t.width;
    const dx = rect.left + rect.width / 2 - (t.left + t.width / 2);
    const dy = rect.top + rect.height / 2 - (t.top + t.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${sx}) rotate(${rot}deg)`;
  }

  /* ---------- the room opens out of the card ----------
     The card flies in as usual, then the room grows out of the card's box
     (a clip-path reveal) and the card hides behind it. Closing reverses it. */
  const ROOM_R = 0;   // the room has square corners
  function roomClipFromCard() {
    const c = sheetCard.getBoundingClientRect(), r = sheetRoom.getBoundingClientRect();
    const i = [c.top - r.top, r.right - c.right, r.bottom - c.bottom, c.left - r.left].map((v) => Math.max(0, v).toFixed(1) + "px");
    const cr = parseFloat(getComputedStyle(sheetCard).borderRadius) || ROOM_R;
    return `inset(${i.join(" ")} round ${cr}px)`;
  }
  function showRoom(animate) {
    sheet.classList.add("room-on");
    if (!animate || reduce) { sheet.classList.add("room-settled"); return; }
    sheetRoom.animate(
      [{ clipPath: roomClipFromCard(), opacity: 0 }, { opacity: 1, offset: 0.3 }, { clipPath: `inset(0px 0px 0px 0px round ${ROOM_R}px)`, opacity: 1 }],
      { duration: 760, easing: "cubic-bezier(.2,.9,.2,1)" }
    ).onfinish = () => sheet.classList.add("room-settled");
  }
  function hideRoom(animate, then) {
    if (!sheet.classList.contains("room-on")) return then && then();
    sheet.classList.remove("room-settled");
    const end = () => { sheet.classList.remove("room-on"); then && then(); };
    if (!animate || reduce) return end();
    sheetRoom.animate(
      [{ clipPath: `inset(0px 0px 0px 0px round ${ROOM_R}px)`, opacity: 1 }, { opacity: 1, offset: 0.7 }, { clipPath: roomClipFromCard(), opacity: 0 }],
      { duration: 420, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }
    ).onfinish = (e) => { end(); e.target.cancel(); };
  }

  function openCard(card, el) {
    if (busy) return;
    current = { card, el };
    conveyor.paused = true;
    sheet.hidden = false;
    document.documentElement.classList.add("is-sheet-open");
    sheet.classList.toggle("is-room", !!card.detail?.room);
    renderDetail(card);
    fillSheetCard(card, el);
    const from = el.querySelector(".card__face--front").getBoundingClientRect();
    el.classList.add("is-lifted");
    if (!reduce) {
      busy = true;
      const a = sheetCard.animate(
        [{ transform: flipFrom(from, card.tilt ?? -5) }, { transform: "none" }],
        { duration: 650, easing: "cubic-bezier(.2,.9,.2,1)" }
      );
      a.onfinish = () => { busy = false; if (room) showRoom(true); };
    } else if (room) showRoom(false);
    sheet.classList.add("is-open");
    history.replaceState(null, "", `#card/${card.id}`);
    $("[data-close].sheet__btn").focus({ preventScroll: true });
  }

  function closeSheet() {
    if (!current || busy) return;
    if (sheet.classList.contains("room-on")) {      // fold the room back into the card, then fly home
      busy = true;
      return hideRoom(true, () => { busy = false; closeSheet(); });
    }
    const { el } = current;
    sheet.classList.remove("is-open");
    clearTimeout(resumeTimer);
    deck.reset();          // topic card back in front so it flies home as itself
    let done = () => {
      sheet.hidden = true;
      el && el.classList.remove("is-lifted");
      document.documentElement.classList.remove("is-sheet-open");
      conveyor.paused = false;
      busy = false;
      el && el.focus({ preventScroll: true });
      current = null;
    };
    history.replaceState(null, "", location.pathname + location.search);
    const finish = done;
    done = () => { finish(); sheet.classList.remove("is-room"); room?.destroy(); room = null; };
    if (reduce || !el) return done();
    busy = true;
    const to = el.querySelector(".card__face--front").getBoundingClientRect();
    const onScreen = el.style.visibility !== "hidden" &&
      to.right > 0 && to.left < innerWidth && to.bottom > 0 && to.top < innerHeight;
    const frames = onScreen
      ? [{ transform: "none" }, { transform: flipFrom(to, current.card.tilt ?? -5) }]
      : [{ transform: "none", opacity: 1 }, { transform: "translateY(40px) scale(.92)", opacity: 0 }];
    sheetCard.animate(frames, { duration: 500, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" })
      .onfinish = (e) => { e.target.cancel(); done(); };
  }

  function step(dir) {
    if (!current || busy) return;
    const i = openable.findIndex((c) => c.id === current.card.id);
    const next = openable[(i + dir + openable.length) % openable.length];
    // the matching conveyor item (first copy) so close can fly back to it
    const match = conveyor.items.find((it) => it.card.id === next.id);
    const card = match ? match.card : next, el = match?.el;
    current.el && current.el.classList.remove("is-lifted");
    el && el.classList.add("is-lifted");
    current = { card, el };
    busy = true;
    sheet.classList.add("is-switching");
    setTimeout(() => {
      hideRoom(false);
      sheet.classList.toggle("is-room", !!card.detail?.room);
      renderDetail(card);
      fillSheetCard(card, el);
      if (room) showRoom(false);
      sheet.classList.remove("is-switching");
      history.replaceState(null, "", `#card/${card.id}`);
      busy = false;
    }, reduce ? 0 : 220);
  }

  document.addEventListener("cardopen", (e) => openCard(e.detail.card, e.detail.el));
  // the stack and the fallen band reach outside the card's box, so a click just
  // above / below the front card (or on a card mid-fade) must not close the view
  function inDeckZone(e) {
    const r = sheetCard.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right &&
      e.clientY >= r.top - r.height * 0.5 && e.clientY <= r.bottom + r.height * 0.35;
  }
  $$("[data-close]", sheet).forEach((b) => b.addEventListener("click", (e) => {
    if (b.classList.contains("sheet__backdrop") && deck.layers.length > 1 && inDeckZone(e)) return;
    closeSheet();
  }));
  $("[data-prev]").addEventListener("click", () => step(-1));
  $("[data-next]").addEventListener("click", () => step(1));
  sheetBody.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-internal]");
    if (!a) return;
    e.preventDefault();
    const target = a.getAttribute("href");
    closeSheet();
    setTimeout(() => $(target)?.scrollIntoView({ behavior: "smooth" }), 520);
  });
  addEventListener("keydown", (e) => {
    if (sheet.hidden) return;
    if (e.key === "Escape") closeSheet();
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowDown") { e.preventDefault(); step1(1); }
    if (e.key === "ArrowUp") { e.preventDefault(); step1(-1); }
  });

  // deep link: /#card/about opens that card on load
  const deep = location.hash.match(/^#card\/(.+)$/);
  if (deep) {
    const it = conveyor.items.find((x) => x.card.id === deep[1] && x.card.detail);
    if (it) setTimeout(() => openCard(it.card, it.el), 900);
  }

  /* ---------- hero → first tile on scroll ----------
     The stage is position:fixed. Its rect is interpolated from the full
     viewport to the live rect of the hero slot in the grid. Because the slot
     rect is read every frame, the stage keeps following the tile after the
     transition finishes. */
  const stage = $("[data-stage]");
  const slot = $("[data-hero-slot]");
  const spacer = $(".intro-spacer");
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  let lastP = -1;

  function setAspect() {
    document.documentElement.style.setProperty("--vw-aspect", `${innerWidth} / ${innerHeight}`);
  }
  setAspect();
  addEventListener("resize", setAspect);

  function frame() {
    const dist = spacer.offsetHeight;
    const raw = Math.min(1, Math.max(0, scrollY / dist));
    const p = ease(raw);
    const r = slot.getBoundingClientRect();
    const vw = innerWidth, vh = innerHeight;

    // interpolate rect (uniform scale: slot has the viewport aspect ratio)
    const s = 1 + (r.width / vw - 1) * p;
    const x = r.left * p;
    const y = r.top * p + (raw >= 1 ? 0 : 0);
    stage.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s})`;
    stage.style.setProperty("--radius", `${(28 / s) * p}px`);
    stage.classList.toggle("is-docked", raw >= 1);
    if (raw !== lastP) {
      document.body.style.setProperty("--intro", raw.toFixed(3));
      lastP = raw;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // When docked, clicking the empty part of the stage scrolls back to the hero
  stage.addEventListener("click", (e) => {
    if (stage.classList.contains("is-docked") && !e.target.closest(".card")) {
      scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver(
    (entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
    }),
    { rootMargin: "0px 0px -10% 0px" }
  );
  $$(".reveal").forEach((el) => io.observe(el));

  /* ---------- section nav highlight ---------- */
  const links = $$(".nav__sections a");
  const sections = links.map((a) => $(a.getAttribute("href")));
  function activeSection() {
    let current = "home";
    if (scrollY > spacer.offsetHeight * 0.6) {
      sections.forEach((sec) => {
        if (sec && sec.getBoundingClientRect().top < innerHeight * 0.45) current = sec.id;
      });
    }
    links.forEach((a) => a.classList.toggle("is-active", a.dataset.section === current));
  }
  addEventListener("scroll", activeSection, { passive: true });
  activeSection();

  /* ---------- nav morph (ramp.design style) ----------
     --p goes 0 → 1 over the first 448px of scroll; the frosted bar appears
     once content starts passing under the docked nav. */
  const NAV_MORPH = 448;
  const navEl = $(".nav");
  let navTick = false;
  function navMorph() {
    navTick = false;
    const p = Math.min(1, Math.max(0, scrollY / NAV_MORPH));
    navEl.style.setProperty("--p", p.toFixed(4));
    navEl.classList.toggle("has-bar", scrollY > NAV_MORPH + 60);
  }
  addEventListener("scroll", () => { if (!navTick) { navTick = true; requestAnimationFrame(navMorph); } }, { passive: true });
  navMorph();

  // "Home" link should scroll to the very top, not to the fixed stage
  $$('a[href="#home"]').forEach((a) =>
    a.addEventListener("click", (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); })
  );
})();
