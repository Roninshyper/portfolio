/* ==========================================================================
   ROOM — the "How I work" view: an illustration of my room with a glowing
   spot at each station of my design process. Click a spot (or its step in
   the side panel) and the scene changes to show me at that station; the
   panel lists the tools and skills for that step.
   Data: CARDS → skills → detail.room (js/content.js).
   ========================================================================== */

(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");

  function create(roomEl, panelEl, card) {
    const R = card.detail.room;
    const [W, H] = R.size || [1003, 849];
    const scenes = [{ id: "idle", scene: R.idle }, ...R.steps, ...(R.overview ? [{ id: "overview", ...R.overview }] : [])];
    const visited = new Set();
    let active = "idle";
    const projects = (R.shelf && R.shelf.projects) || [];
    let activeProj = null;
    // where a project's dot is in a scene (null = not on the shelf there)
    const DAY = R.day || {};
    let mode = Object.keys(DAY).length ? (create.mode || "day") : "night";   // remembered while the page is open
    const hasDay = (scene) => !!DAY[scene];
    const projSpot = (p, scene) => {
      const s = p.spots || {};
      if (mode === "day" && hasDay(scene)) {
        if ("day:" + scene in s) return s["day:" + scene];
        if ("day:*" in s) return s["day:*"];
      }
      return s[scene] || s["*"] || null;
    };

    /* ---------- the room ---------- */
    roomEl.style.setProperty("--room-ratio", `${W} / ${H}`);
    roomEl.innerHTML = `
      <div class="room__scenes">
        ${scenes.map((s) => `<img class="room__scene" data-scene="${s.id}" data-mode="night" src="${s.scene}" alt="" draggable="false" />` +
          (hasDay(s.id) ? `<img class="room__scene" data-scene="${s.id}" data-mode="day" src="${DAY[s.id]}" alt="" draggable="false" />` : "")).join("")}
      </div>
      ${Object.keys(DAY).length ? `
        <button class="room__mode" type="button" role="switch" aria-label="Night" title="Morning / night">
          <span class="room__mode-opt" data-m="day"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M21.5 12h-2.6M5.1 12H2.5M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8M18.7 18.7l-1.8-1.8M7.1 7.1 5.3 5.3"/></svg></span>
          <span class="room__mode-opt" data-m="night"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.6A8.2 8.2 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6Z"/></svg></span>
        </button>` : ""}
      ${R.steps.map((s) => `
        <button class="room__spot" type="button" data-step="${s.id}"
          style="left:${(s.spot[0] / W) * 100}%;top:${(s.spot[1] / H) * 100}%"
          aria-label="${esc(s.title)}">
          <span class="room__pulse" aria-hidden="true"></span>
          <span class="room__tip" aria-hidden="true">${esc(s.title)}</span>
        </button>`).join("")}
      ${projects.map((p) => `
        <button class="room__spot room__spot--proj" type="button" data-proj="${p.id}" aria-label="${esc(p.title)}">
          <span class="room__pulse" aria-hidden="true"></span>
          <span class="room__tip" aria-hidden="true">${esc(p.title)}</span>
        </button>`).join("")}`;
    // the artwork says which scene is shown, so describe it for screen readers
    roomEl.setAttribute("role", "group");
    roomEl.setAttribute("aria-label", "My room — choose a step of my design process");

    /* ---------- the side panel ---------- */
    const d = card.detail;
    panelEl.innerHTML = `
      <span class="detail__label">${esc(card.label || "")}</span>
      <h2 class="detail__title" id="sheet-title">${esc(card.title)}</h2>
      ${d.intro ? `<p class="detail__intro">${esc(d.intro)}</p>` : ""}
      <ul class="room-rows">
        ${[...R.steps, ...(R.overview ? [{ id: "overview", ...R.overview, all: true }] : [])].map((s, i) => `
          <li><button type="button" class="room-row${s.all ? " room-row--all" : ""}" data-step="${s.id}" aria-pressed="false">
            <span class="room-row__title"><span class="room-row__n">${s.all ? "✦" : pad(i + 1)}</span>${esc(s.title || "All together")}</span>
            <span class="room-row__meta">${esc(s.all ? "Every station, start to finish" : (s.tools || []).join(" · "))}</span>
            <span class="room-row__more"><span>
              ${s.text ? `<span class="room-row__text">${esc(s.text)}</span>` : ""}
              ${(s.skills || []).length ? `<span class="room-row__skills"><b>Skills</b> ${s.skills.map(esc).join(" · ")}</span>` : ""}
            </span></span>
          </button></li>`).join("")}
      </ul>
      ${projects.length ? `
        <span class="room-rows__head">${esc(R.shelf.title || "Projects")}</span>
        <ul class="room-rows room-rows--proj">
          ${projects.map((p) => `
            <li class="room-proj" data-proj-row="${p.id}">
              <button type="button" class="room-row room-row--proj" data-proj="${p.id}" aria-expanded="false">
                <span class="room-row__title">${esc(p.title)}</span>
                ${p.meta ? `<span class="room-row__meta">${esc(p.meta)}</span>` : ""}
              </button>
              <div class="room-proj__more"><div>
                ${p.cover ? `<img class="room-proj__cover" src="${p.cover}" alt="" loading="lazy" />` : ""}
                ${p.text ? `<p class="room-row__text">${esc(p.text)}</p>` : ""}
                ${p.href
                  ? `<a class="room-proj__link" href="${p.href}" target="_blank" rel="noopener">View project <span aria-hidden="true">↗</span></a>`
                  : `<span class="room-proj__soon">Link coming soon</span>`}
              </div></div>
            </li>`).join("")}
        </ul>` : ""}`;

    function show(id) {
      if (!scenes.some((s) => s.id === id)) return;
      // the same spot again goes back to the room at rest
      if (id === active && id !== "idle") id = "idle";
      active = id;
      if (R.steps.some((s) => s.id === id)) visited.add(id);
      paintScene();
      roomEl.querySelectorAll(".room__spot").forEach((b) => {
        const on = b.dataset.step === id;
        b.classList.toggle("is-active", on);
        b.classList.toggle("is-visited", visited.has(b.dataset.step));
        b.setAttribute("aria-pressed", on);
      });
      roomEl.classList.toggle("is-overview", id === "overview");
      placeShelf();
      panelEl.querySelectorAll(".room-row").forEach((b) => {
        const on = b.dataset.step === id;
        b.classList.toggle("is-active", on);
        b.classList.toggle("is-visited", visited.has(b.dataset.step));
        b.setAttribute("aria-pressed", on);
      });
      // once every station has been seen, invite the overview
      panelEl.querySelector(".room-row--all")?.classList.toggle("is-ready", visited.size === R.steps.length && id !== "overview");
    }

    function paintScene() {
      const m = hasDay(active) ? mode : "night";
      roomEl.querySelectorAll(".room__scene").forEach((img) =>
        img.classList.toggle("is-on", img.dataset.scene === active && img.dataset.mode === m));
      roomEl.classList.toggle("is-day", mode === "day");
      const sw = roomEl.querySelector(".room__mode");
      if (sw) sw.setAttribute("aria-checked", mode === "night");
    }

    function setMode(m) {
      mode = create.mode = m;
      paintScene();
      placeShelf();
    }

    function placeShelf() {
      roomEl.querySelectorAll(".room__spot--proj").forEach((b) => {
        const p = projects.find((x) => x.id === b.dataset.proj);
        const at = projSpot(p, active);
        b.hidden = !at;
        if (at) { b.style.left = (at[0] / W) * 100 + "%"; b.style.top = (at[1] / H) * 100 + "%"; }
      });
    }

    // a project on the shelf: highlight its dot (with its name) and open its row
    function pick(id, fromRoom) {
      activeProj = activeProj === id ? null : id;
      roomEl.querySelectorAll(".room__spot--proj").forEach((b) => {
        const on = b.dataset.proj === activeProj;
        b.classList.toggle("is-picked", on);
        b.setAttribute("aria-pressed", on);
      });
      panelEl.querySelectorAll(".room-proj").forEach((li) => {
        const on = li.dataset.projRow === activeProj;
        li.classList.toggle("is-active", on);
        li.querySelector("button").setAttribute("aria-expanded", on);
        if (on && fromRoom) setTimeout(() => li.scrollIntoView({ block: "nearest", behavior: "smooth" }), 60);
      });
    }

    const onClick = (e) => {
      if (e.target.closest(".room__mode")) return setMode(mode === "day" ? "night" : "day");
      const p = e.target.closest("button[data-proj]");
      if (p) return pick(p.dataset.proj, roomEl.contains(p));
      const b = e.target.closest("[data-step]");
      if (b) show(b.dataset.step);
    };
    roomEl.addEventListener("click", onClick);
    panelEl.addEventListener("click", onClick);
    show("idle");

    return {
      show,
      destroy() {
        roomEl.removeEventListener("click", onClick);
        panelEl.removeEventListener("click", onClick);
        roomEl.innerHTML = "";
      },
    };
  }

  window.Room = { create };
})();
