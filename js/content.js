/* ==========================================================================
   CONTENT — the only file you need to edit to change what the site shows.
   ========================================================================== */

window.SITE = {
  name: "Aditya Rajiv",
  wordmark: "aditya.rajiv",          // big wordmark bottom-left of the hero
  role: "Industrial designer",
  behance: "https://www.behance.net/adityarajiv1",
  email: "adityarajiv9@gmail.com",       // leave empty to hide
  portfolioPdf: "assets/portfolio.pdf",  // leave empty to hide the PDF buttons
};

/* --------------------------------------------------------------------------
   HERO CARDS — "me in a nutshell"
   Each card is one topic about you (about, industrial / graphic / UI-UX work, experience, interests…)
   and has its own unique design. Clicking a card lifts it out of the
   conveyor and opens its detail panel.

   Card design — use ONE of:
     face: "cards/about.png"            → an image (1712 × 1080 px, the 1.585 : 1 card ratio)
     html: `<div class="c-about">…</div>` → live markup; style it in css/cards.css
   With neither, a placeholder is drawn with `label`, `title`, `color`, `ink`.

   Detail panel (shown when the card is opened):
     detail: {
       intro: "One-line summary",
       body:  `<p>Any HTML</p>`,            // paragraphs, lists, images…
       items: [ { title, meta, text } ],    // optional list (internships, skills…)
                                            // each item can have its OWN card design,
                                            // shown on the big card when the line is hovered:
                                            //   face: "cards/internships-niyamtra.png"  (+ facePosition)
                                            //   or html: `…`, and color / ink for placeholders
                                            //   href: "https://…" makes the line title a link
       links: [ { text, href } ],           // optional buttons at the bottom
     }

   Surface (optional):
     metalMask: "cards/x-metal.png"  → only the white/opaque parts are metal, the rest matte
     texture: "spiral"               → matte areas get spun grooves from the centre
                                       (instead of the default fine grain)
     backMetalMask: "cards/x-back-metal.png" → same idea for the back design

   Optional per card:
     back:  image or html for the reverse side (seen when the card turns)
     tilt:  resting z-rotation in degrees
     href:  set instead of `detail` to make the card a plain link
   -------------------------------------------------------------------------- */
/* Interests card: an original landscape graded card. The card itself is a clear
   laminated case (finish: "clear"); sealed inside is a gold Messi card with a
   holographic panel (styles: .slab… in css/cards.css). Typographic only — swap a
   licensed photo into .slab__foil if you have one. */
const SLAB_MESSI = `
  <div class="slab">
    <div class="slab__case">
      <div class="slab__label">
        <span class="slab__badge">10<small>ARG</small></span>
        <span class="slab__lines">
          <b>FOOTBALL · INTERESTS</b>
          <span>Lionel Messi · Nº 10</span>
          <span>Argentina · Lifelong fan</span>
        </span>
        <span class="slab__grade">GEM MINT<b>10</b></span>
      </div>
      <div class="slab__window">
        <div class="slab__card">
          <span class="slab__num" aria-hidden="true">10</span>
          <span class="slab__streak" style="left:-6%;top:62%;width:24%"></span>
          <span class="slab__streak" style="left:-4%;top:72%;width:17%"></span>
          <span class="slab__streak" style="right:-6%;top:30%;width:22%"></span>
          <div class="slab__foil">
            <span class="slab__sun" aria-hidden="true"></span>
            <span class="slab__ten" aria-hidden="true">10</span>
            <span class="slab__tag slab__tag--tr">Interests</span>
            <span class="slab__name">MESSI</span>
            <span class="slab__tag slab__tag--bl">Lionel Messi</span>
            <span class="slab__tag slab__tag--br">Argentina · Nº 10</span>
          </div>
        </div>
      </div>
    </div>
  </div>`;

/* Features card back: the card turns over into your camera (the body fills the
   whole card); it takes a shot — shutter blink + flash — when it flips. */
const CAMERA_BACK = `
  <div class="cam">
    <img class="cam__body" src="cards/features-camera-back.webp" alt="" draggable="false" />
    <span class="cam__burst" aria-hidden="true"></span>
    <span class="cam__wash" aria-hidden="true"></span>
  </div>`;

window.CARDS = [
  {
    id: "about", label: "About me", title: "Hi, I’m Aditya",
    color: "#3C7FD9", ink: "#F2F2F2",          // edge / slab colour picked from the sky in the design
    face: "cards/about.webp",
    metalMask: "cards/about-metal.png",       // only the logo + text are metal; the rest is matte
    // back (seen when the card flips on hover): sky + photos that drift around.
    // x / y = photo centre, w = width, r = rotation, all in the 856 × 540 design frame;
    // listed bottom → top. depth = how far it shifts with the cursor.
    back: {
      sky: "cards/about-back-sky.webp",
      skyBox: [-29, 0, 888, 567],
      motion: 1,                               // how much the photos move (0 = still, 1.5 = livelier)
      photos: [
        { src: "cards/about-photos/baby-smile.png",   x: 98,  y: 172, w: 225, r: -18.5, depth: 1.2 },
        { src: "cards/about-photos/baby-red.png",     x: 301, y: 86,  w: 234, r: 20.5,  depth: 2.0 },
        { src: "cards/about-photos/baby-stripes.png", x: 141, y: 416, w: 273, r: 18,    depth: 1.6 },
        { src: "cards/about-photos/festival.png",     x: 683, y: 107, w: 276, r: -11.5, depth: 1.4 },
        { src: "cards/about-photos/friends.png",      x: 625, y: 469, w: 324, r: -12,   depth: 1.8 },
        { src: "cards/about-photos/portrait.png",     x: 736, y: 316, w: 289, r: 14.5,  depth: 2.4 },
      ],
    },
    detail: {
      intro: "An industrial designer with a strong passion for creating products that are as functional as they are beautiful.",
      body: `
        <p>I believe in solving problems with intention and wrapping those inventions in art.</p>
        <p>Design isn’t just my job, it’s how I think. The same intent and care shows up whether I’m being paid or just chasing an idea for myself.</p>`,
      links: [
        { text: "Portfolio PDF ↓", href: "assets/portfolio.pdf" },
        { text: "Behance ↗", href: "https://www.behance.net/adityarajiv1" },
      ],
    },
  },
  {
    id: "internships", label: "Experience", title: "Where I’ve worked",
    color: "#D9D9D9", ink: "#1A1A1A",          // neutral grey edge to match the black & white art
    face: "cards/experience.png",
    metalMask: "cards/experience-metal.png",  // text + logo are metal
    texture: "spiral",                        // the rest: spun grooves from the centre
    back: "cards/experience-back.png",        // seen when the card flips on hover
    backMetalMask: "cards/experience-back-metal.png",  // back text is metal too (same spiral texture)
    detail: {
      intro: "Internships and freelance work across product, visual and 3D design.",
      items: [
        { title: "Niyamtra AI",        meta: "Industrial Designer · Internship" },
        { title: "Lil Zoomies",        meta: "Industrial Designer · Internship" },
        { title: "Persist Ventures",   meta: "Game Asset Designer · Internship" },
        { title: "The No Cap Store",   meta: "Product Visualizer · Internship" },
        { title: "Perhire AI",         meta: "Visual Designer · Internship" },
        { title: "Raven Crest",        meta: "3D Visual Artist · Freelance" },
      ],
    },
  },
  {
    id: "industrial", label: "Industrial design", title: "Objects you can hold",
    color: "#FF6B2C", ink: "#1A1A1A",
    detail: {
      intro: "Products from research to CAD, CMF and working prototype.",
      items: [
        { title: "Pippin V2", meta: "Graduation project · 6 months",
          face: "assets/projects/pippin-v2.webp", facePosition: "50% 55%",
          href: "https://www.behance.net/gallery/249859389/Pippin-V2-An-Apple-Handheld-Console",
          text: "A modular handheld gaming console for the Apple ecosystem: a detachable screen, a controller “brain” that plugs into any display, and an ergonomic battery grip. Prototyped, user-tested and refined." },
        { title: "Nothing Watch (1)", meta: "Passion project · 2 weeks",
          face: "assets/projects/nothing-watch.webp",
          href: "https://www.behance.net/gallery/232486077/NOTHING-watch-(1)",
          text: "A concept smartwatch built around calm technology: Nothing’s transparent aesthetic, a dot-matrix interface and tactile controls instead of a constant stream of notifications." },
        { title: "Vesta Lamp", meta: "Academic project · 4 months",
          face: "assets/projects/vesta-lamp.webp", facePosition: "50% 45%",
          href: "https://www.behance.net/gallery/236309039/VESTA-LAMP",
          text: "A sculpted mood lamp shaped like a mother holding her child. It follows the day–night cycle to support sleep and calm during pregnancy. Prototyped in wood and 3D-printed PLA." },
        { title: "Aero Gun", meta: "Academic project · 4 months",
          face: "assets/projects/aero-gun.webp", facePosition: "50% 40%",
          href: "https://www.behance.net/gallery/234190497/AERO-GUN-HEAT-GUN",
          text: "An industrial heat gun made approachable for DIY makers: precise, compact and good-looking." },
        { title: "Washpod", meta: "Portable washing machine",
          href: "https://www.behance.net/gallery/256944847/WASHPOD-A-Portable-Washing-Machine" },
        { title: "Plico Chair", meta: "Furniture",
          href: "https://www.behance.net/gallery/220928247/Plico-Chair" },
        { title: "Glove Box", meta: "Product",
          href: "https://www.behance.net/gallery/222546315/Glove-Box" },
      ],
      links: [{ text: "Full case studies (PDF) ↓", href: "assets/portfolio.pdf" }],
    },
  },
  {
    id: "graphic", label: "Graphic design", title: "Things you can see",
    color: "#7C5CFF", ink: "#FFFFFF",
    detail: {
      intro: "Branding, art direction and visual identity.",
      // add your graphic design projects here — each line can have its own card design (face: …)
      items: [
        { title: "Project name", meta: "Branding · Year", text: "One line about the brief and what you made." },
        { title: "Project name", meta: "Art direction · Year", text: "One line about the brief and what you made." },
      ],
      links: [{ text: "Behance ↗", href: "https://www.behance.net/adityarajiv1" }],
    },
  },
  {
    id: "uiux", label: "UI / UX", title: "Things you can tap",
    color: "#1F8A70", ink: "#FFFFFF",
    detail: {
      intro: "Apps and interfaces, from user flows to high-fidelity screens.",
      items: [
        { title: "Soul AI", meta: "24-hour designathon",
          href: "https://www.behance.net/gallery/238160657/Soul-AI-24hr-Designathon-project" },
        { title: "Chuk Chuk", meta: "Railway snack delivery app",
          href: "https://www.behance.net/gallery/221199483/Chuk-Chuk-Railway-Snack-Delivery-App" },
        { title: "ParkIt", meta: "Smart parking assistance app",
          href: "https://www.behance.net/gallery/224718051/ParkIt-Smart-Parking-Assistance-App" },
      ],
      links: [{ text: "Behance ↗", href: "https://www.behance.net/adityarajiv1" }],
    },
  },
  {
    id: "features", label: "Features", title: "In the press",
    color: "#E4F222", ink: "#111111",
    face: "cards/features.png",                // typewriter design
    back: CAMERA_BACK,                        // flip it: a camera that takes a shot
    camera3d: {                                // when it turns over it becomes a solid 3D camera
      lens: { x: 598, y: 290.6, d: 424, src: "cards/features-camera-lens.png" },   // lens centre + size on the back design
      layers: 18,                              // body slices (more = smoother sides)
      screen: "cards/features-camera-screen.webp",   // the camera's back (LCD + buttons): shown after each shot
    },
    detail: {
      intro: "Articles, features and design challenges.",
      items: [
        { title: "Pippin V2 on Yanko Design", meta: "Feature · Graduation project",
          face: "assets/projects/pippin-v2.webp", facePosition: "50% 55%",
          // href: "https://www.yankodesign.com/…",   ← paste the article link
          text: "My modular handheld console for the Apple ecosystem, featured by Yanko Design." },
        // The Pippin page in the PDF shows two more “Featured on” logos (an “RW.” mark and
        // an “F” mark) — add them like this once you have the names and links:
        { title: "Pippin V2 on [publication]", meta: "Feature · add name + link" },
        { title: "Nothing Watch (1) in the Nothing Community", meta: "Community feature · Passion project",
          face: "assets/projects/nothing-watch.webp",
          // href: "https://nothing.community/…",       ← paste the post link
          text: "A calm-technology smartwatch concept for Nothing, shared and featured in the Nothing Community." },
        { title: "CMF × Gully Labs — CMF Kicks", meta: "Design challenge · 3 days",
          text: "A sneaker inspired by the CMF Phone 2 Pro, with interchangeable screw caps borrowed from the phone." },
        { title: "Soul AI", meta: "24-hour designathon",
          href: "https://www.behance.net/gallery/238160657/Soul-AI-24hr-Designathon-project" },
      ],
      links: [{ text: "Behance ↗", href: "https://www.behance.net/adityarajiv1" }],
    },
  },
  {
    id: "interests", label: "Interests", title: "What I’m into",
    color: "#C9D3F5", ink: "#111111",          // edge: pale acrylic
    html: SLAB_MESSI,                          // graded Messi card in a clear case (built in CSS)
    finish: "clear",                           // see-through card: the case is clear plastic
    detail: {
      intro: "What I’m into when I’m not designing.",
      items: [
        { title: "Football", meta: "Lifelong Messi fan",
          sameAsCard: true,                      // the Interests card already is the football card
          text: "Messi’s my all-time favourite — so football gets its own graded card." },
        { title: "Gaming", meta: "Games, consoles and handhelds" },
        { title: "Art & doodle", meta: "Sketching and doodling" },
        { title: "Movies & Series", meta: "Films and shows" },
      ],
    },
  },
  {
    id: "skills", label: "Skills & tools", title: "How I work",
    color: "#D7261E", ink: "#FFFFFF",
    face: "cards/skills.webp",                 // binoculars design
    metalMask: "cards/skills-metal.png",       // logo + "Skills & Tools" metallic, the rest matte
    back: "cards/skills-room-day.png",         // my room from above (flat fallback for the 3D room)
    room3d: {                                  // flip it: the room rises up as a 3D diorama (js/room3d.js)
      art: "cards/skills-room-day.png",
    },
    detail: {
      intro: "Step into my room — click a glowing spot to see each part of my process.",
      /* The room replaces the card deck for this topic. Every scene is a full
         illustration (1003 × 849); `spot` is where that station's dot sits in it
         (px in the 1003 × 849 artwork). Clicking a dot (or its step in the list)
         shows that scene, with its tools + skills in the side panel.
         ⚠ The tools / skills below are a first draft — edit them to match yours. */
      room: {
        size: [1003, 849],
        idle: "cards/room/idle.webp",                 // before you pick a step: asleep, night
        /* Morning versions of each scene — the switch at the top left of the room
           flips between these and the night ones above / in steps. The room opens
           in the morning. */
        day: {
          idle: "cards/room/day/idle.webp",
          research: "cards/room/day/research.webp",
          "problem-solving": "cards/room/day/problem-solving.webp",
          sketching: "cards/room/day/sketching.webp",
          cad: "cards/room/day/cad.webp",
          prototype: "cards/room/day/prototype.webp",
          overview: "cards/room/overview.webp",       // lying on the rug, stations labelled
        },
        overview: {                                   // "All together": every station labelled
          scene: "cards/room/overview-night.webp",    // night: asleep, lamps on
          title: "All together",
          text: "Five stations, one loop — I move between them until the idea holds up.",
        },
        /* The shelf on the left wall holds my projects (top → bottom). Things move
           around between scenes, so each one says where its dot is per scene:
           "*" = every scene; a scene left out (and no "*") = not on the shelf there.
           "day:*" / "day:<scene>" = where it is in the morning scenes instead. */
        shelf: {
          title: "Projects in my room",
          projects: [
            { id: "washpod", title: "Washpod", meta: "Portable washing machine",
              spots: { "*": [89, 226] },                                  // the round machine by the shelf
              href: "https://www.behance.net/gallery/256944847/WASHPOD-A-Portable-Washing-Machine" },
            { id: "vesta", title: "Vesta Lamp", meta: "Academic project · 4 months",
              spots: { cad: [88, 293], overview: [333, 72], "day:*": [333, 72], "day:overview": [88, 293] },  // shelf or workbench
              href: "https://www.behance.net/gallery/236309039/VESTA-LAMP",
              text: "A sculpted mood lamp shaped like a mother holding her child, following the day–night cycle." },
            { id: "aero-gun", title: "Aero Gun", meta: "Academic project · 4 months",
              spots: { "*": [89, 318], prototype: [89, 329], cad: [89, 329], "day:*": [89, 318], "day:overview": [89, 329] },
              href: "https://www.behance.net/gallery/234190497/AERO-GUN-HEAT-GUN",
              text: "An industrial heat gun made approachable for DIY makers." },
            { id: "flip-fan", title: "Flip Fan", meta: "Daily Objects project",
              spots: { "*": [89, 366] } },                                // add href / text
            { id: "nothing-buddy", title: "Nothing Buddy (1)", meta: "Nothing concept",
              spots: { "*": [89, 411] } },                                // add href / text
            { id: "nothing-watch", title: "Nothing Watch (1)", meta: "Passion project · 2 weeks",
              spots: { "*": [89, 456] },
              href: "https://www.behance.net/gallery/232486077/NOTHING-watch-(1)",
              text: "A calm-technology smartwatch with Nothing’s transparent look and a dot-matrix interface." },
            { id: "ideo", title: "IDEO — a tool for designers", meta: "IDEO project",
              spots: { "*": [88, 522] },
              href: "https://www.behance.net/gallery/254559299/IDEO-A-tool-for-designers" },
            { id: "jeep-brush", title: "Jeep Brush", meta: "Jeep project",
              spots: { "*": [88, 560] } },                                // add href / text
            { id: "pippin", title: "Pippin V2", meta: "Graduation project · 6 months",
              spots: { "*": [88, 605] },
              href: "https://www.behance.net/gallery/249859389/Pippin-V2-An-Apple-Handheld-Console",
              text: "A modular handheld console for the Apple ecosystem — detachable screen, controller ‘brain’ and battery grip." },
          ],
        },
        steps: [
          {
            id: "research", title: "Research",
            scene: "cards/room/research.webp", spot: [501, 84],
            text: "Understanding people, products and the market so the design answers a real need.",
            tools: ["User interviews", "Surveys", "Competitor teardown"],
            skills: ["User research", "Market analysis", "Trend research", "Personas"],
          },
          {
            id: "problem-solving", title: "Problem Identification",
            scene: "cards/room/problem-solving.webp", spot: [96, 111],
            text: "Framing the real problem before designing anything — who it’s for and what’s getting in their way.",
            tools: ["Notebook & pen", "3D printer", "Quick mock-ups"],
            skills: ["Design thinking", "Problem framing", "Ergonomics", "User needs"],
          },
          {
            id: "sketching", title: "Ideation",
            scene: "cards/room/sketching.webp", spot: [248, 97],
            text: "Fast ideation on paper — lots of forms, then narrowing down to the few worth building.",
            tools: ["Sketchbook", "Fineliners & markers", "Inspiration boards", "Sketch analysis"],
            skills: ["Ideation", "Form exploration", "Mood boards", "Storyboarding"],
          },
          {
            id: "cad", title: "CAD & Visualization",
            scene: "cards/room/cad.webp", spot: [791, 84],
            text: "Turning the chosen direction into precise 3D models and photoreal renders.",
            tools: ["Fusion 360", "Blender", "KeyShot"],
            skills: ["3D modelling", "Rendering", "CMF", "Animation"],
          },
          {
            id: "prototype", title: "Prototype",
            scene: "cards/room/prototype.webp", spot: [378, 84],
            text: "Getting it into my hands — rough models first, then refined prototypes to test and iterate.",
            tools: ["3D printing (PLA)", "Foam & card", "Wood", "Hand tools"],
            skills: ["Model making", "Testing & iteration", "Fit & finish"],
          },
        ],
      },
    },
  },
  {
    id: "education", label: "Education", title: "Where I’m learning",
    color: "#C9B79C", ink: "#1A1A1A",
    detail: {
      intro: "Industrial design, in India and the US.",
      items: [
        { title: "Vellore Institute of Technology, Vellore", meta: "B.Des Industrial Design · 2022 – 2026" },
        { title: "Offsite — Chicago, USA", meta: "Industrial Design course · Summer ’26" },
      ],
    },
  },
  {
    id: "contact", label: "Say hi", title: "Let’s talk",
    color: "#3B3D40", ink: "#F4F4F4",
    detail: {
      intro: "Available for freelance work and full-time roles.",
      body: `<p><a href="mailto:adityarajiv9@gmail.com">adityarajiv9@gmail.com</a></p>`,
      links: [
        { text: "Email ↗", href: "mailto:adityarajiv9@gmail.com" },
        { text: "Behance ↗", href: "https://www.behance.net/adityarajiv1" },
        { text: "Portfolio PDF ↓", href: "assets/portfolio.pdf" },
      ],
    },
  },
];

/* --------------------------------------------------------------------------
   WORK GRID — tiles below the hero. `cover` is an optional image path;
   `coverPosition` (CSS object-position, e.g. "50% 30%") picks which part shows.
   `span` controls tile width in the 12-column grid (defaults alternate).
   -------------------------------------------------------------------------- */
window.PROJECTS = [
  { title: "Washpod",                 kind: "Product",   year: "2026", href: "https://www.behance.net/gallery/256944847/WASHPOD-A-Portable-Washing-Machine" },
  { title: "IDEO — a tool for designers", kind: "Product", year: "2026", href: "https://www.behance.net/gallery/254559299/IDEO-A-tool-for-designers" },
  { title: "Pippin V2",               kind: "Product",   year: "2026", href: "https://www.behance.net/gallery/249859389/Pippin-V2-An-Apple-Handheld-Console", cover: "assets/projects/pippin-v2.webp", coverPosition: "50% 55%" },
  { title: "Aero Gun",                kind: "Product",   year: "2025", href: "https://www.behance.net/gallery/234190497/AERO-GUN-HEAT-GUN", cover: "assets/projects/aero-gun.webp", coverPosition: "50% 35%" },
  { title: "Vesta Lamp",              kind: "Product",   year: "2025", href: "https://www.behance.net/gallery/236309039/VESTA-LAMP", cover: "assets/projects/vesta-lamp.webp", coverPosition: "50% 45%" },
  { title: "Nothing Watch",           kind: "Product",   year: "2025", href: "https://www.behance.net/gallery/232486077/NOTHING-watch-(1)", cover: "assets/projects/nothing-watch.webp" },
  { title: "Plico Chair",             kind: "Furniture", year: "2025", href: "https://www.behance.net/gallery/220928247/Plico-Chair" },
  { title: "Glove Box",               kind: "Product",   year: "2025", href: "https://www.behance.net/gallery/222546315/Glove-Box" },
  { title: "Soul AI",                 kind: "UI / UX",   year: "2025", href: "https://www.behance.net/gallery/238160657/Soul-AI-24hr-Designathon-project" },
  { title: "Chuk Chuk",               kind: "UI / UX",   year: "2025", href: "https://www.behance.net/gallery/221199483/Chuk-Chuk-Railway-Snack-Delivery-App" },
  { title: "ParkIt",                  kind: "UI / UX",   year: "2025", href: "https://www.behance.net/gallery/224718051/ParkIt-Smart-Parking-Assistance-App" },
  { title: "Design Portfolio 2025",   kind: "Portfolio", year: "2025", href: "https://www.behance.net/gallery/231303093/Design-Portfolio-2025" },
];
