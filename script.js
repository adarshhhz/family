/* =========================================================
   OurFamily – Forever Together
   All data lives here; edit FAMILY to change the tree.
   ========================================================= */

const IMG = (f) => `assets/img/${f}.jpg`;

// x / y are the card's centre as a % of the tree stage.
const FAMILY = [
  // Generation 1
  { id: "raman", name: "Raman Nair", short: "Raman Nair", born: 1920, died: 1990, x: 34.5, y: 20, gen: 1, role: "Great-Grandfather", photo: "raman" },
  { id: "lakshmi", name: "Lakshmi Amma", short: "Lakshmi Amma", born: 1922, died: 1995, x: 47.4, y: 20, gen: 1, role: "Great-Grandmother", photo: "lakshmi" },
  { id: "knair", name: "Krishnan Nair", short: "Krishnan Nair", born: 1921, died: 1993, x: 65.1, y: 20, gen: 1, role: "Great-Grandfather", photo: "krishnan-nair" },
  { id: "devaki", name: "Devaki Amma", short: "Devaki Amma", born: 1923, died: 1998, x: 77.8, y: 20, gen: 1, role: "Great-Grandmother", photo: "devaki" },
  // Generation 2
  { id: "sonan", name: "Sonan Nair", short: "Sonan Nair", born: 1950, died: 2010, x: 27.9, y: 41, gen: 2, role: "Grandfather", photo: "sonan", parents: ["raman", "lakshmi"] },
  { id: "meenakshi", name: "Meenakshi Amma", short: "Meenakshi Amma", born: 1952, died: 2018, x: 43.8, y: 41, gen: 2, role: "Grandmother", photo: "meenakshi" },
  { id: "ravi", name: "Ravi Nair", short: "Ravi Nair", born: 1951, died: 2015, x: 70.1, y: 41, gen: 2, role: "Grandfather", photo: "ravi", parents: ["knair", "devaki"] },
  { id: "anitha", name: "Anitha Amma", short: "Anitha Amma", born: 1953, x: 83.9, y: 41, gen: 2, role: "Grandmother", photo: "anitha" },
  // Generation 3
  { id: "krishnan", name: "Krishnan Nair", short: "Krishnan", born: 1978, x: 49.5, y: 62.5, gen: 3, role: "Father", photo: "krishnan", parents: ["sonan", "meenakshi"] },
  { id: "priya", name: "Priya Krishnan", short: "Priya", born: 1980, x: 63.6, y: 62.5, gen: 3, role: "Mother", photo: "priya", parents: ["ravi", "anitha"] },
  // Generation 4
  {
    id: "adarsh", name: "Adarsh Nair", short: "Adarsh", born: 2009, bornFull: "June 11, 2009", x: 38.6, y: 84, gen: 4, role: "Grandson", photo: "adarsh", large: "adarsh-large",
    parents: ["krishnan", "priya"], phone: "+91 98765 43210", email: "adarsh@gmail.com", address: "Thalassery, Kerala",
    about: "A tech enthusiast, gamer and lifelong learner. 💜",
  },
  { id: "ananya", name: "Ananya Nair", short: "Ananya", born: 2011, x: 56, y: 84, gen: 4, role: "Granddaughter", photo: "ananya", parents: ["krishnan", "priya"], address: "Thalassery, Kerala" },
  { id: "akhil", name: "Akhil Nair", short: "Akhil", born: 2014, x: 71.8, y: 84, gen: 4, role: "Grandson", photo: "akhil", parents: ["krishnan", "priya"], address: "Thalassery, Kerala" },
];

// Couples (drawn with a joining line) and the children that hang from them.
const UNIONS = [
  { a: "raman", b: "lakshmi", kids: ["sonan"] },
  { a: "knair", b: "devaki", kids: ["ravi"] },
  { a: "sonan", b: "meenakshi", kids: ["krishnan"] },
  { a: "ravi", b: "anitha", kids: ["priya"] },
  { a: "krishnan", b: "priya", kids: ["adarsh", "ananya", "akhil"] },
];

const MEMORIES = [
  { title: "Onam Celebration", date: "Aug 26, 2025", img: "mem-onam", people: ["krishnan", "priya", "adarsh", "ananya", "akhil", "anitha"] },
  { title: "Family Trip", date: "Dec 25, 2024", img: "mem-trip", people: ["krishnan", "priya", "adarsh", "ananya", "akhil"] },
  { title: "Birthday", date: "Jun 11, 2024", img: "mem-birthday", people: ["adarsh"] },
  { title: "Together Always", date: "Jan 1, 2024", img: "mem-together", people: ["krishnan", "priya", "anitha"] },
];

const GEN_NAMES = { 1: "Great-Grandparents", 2: "Grandparents", 3: "Parents", 4: "Children" };
const ME = "adarsh";

/* ---------- small helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const byId = (id) => FAMILY.find((p) => p.id === id);
const years = (p) => `(${p.born} – ${p.died ?? ""})`;
const firstName = (p) => p.short.split(" ")[0];
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2200);
}
function parentsOf(p) {
  if (p.parents) return p.parents.map(byId);
  return null;
}
function spouseOf(p) {
  const u = UNIONS.find((u) => u.a === p.id || u.b === p.id);
  return u ? byId(u.a === p.id ? u.b : u.a) : null;
}

// Apply any saved profile edits
const edits = store.get("of-edits", {});
Object.entries(edits).forEach(([id, e]) => Object.assign(byId(id) || {}, e));

/* =========================================================
   SCENE – night sky, mountains, houses, the great tree
   ========================================================= */
function buildScene() {
  const svg = $("#sceneSvg");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const parts = [];

  parts.push(`
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#140f3a"/><stop offset=".45" stop-color="#2a1d62"/>
      <stop offset=".72" stop-color="#5a3f8c"/><stop offset="1" stop-color="#2a1f4a"/>
    </linearGradient>
    <radialGradient id="leafA" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#9fd46a"/><stop offset=".55" stop-color="#4f9a3a"/><stop offset="1" stop-color="#245a26"/></radialGradient>
    <radialGradient id="leafB" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#7cc256"/><stop offset=".6" stop-color="#3a7f30"/><stop offset="1" stop-color="#1a4520"/></radialGradient>
    <radialGradient id="leafD" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#3f7f2e"/><stop offset="1" stop-color="#173a1a"/></radialGradient>
    <radialGradient id="leafC" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#b8e07a"/><stop offset=".5" stop-color="#5ea842"/><stop offset="1" stop-color="#2d6a2a"/></radialGradient>
    <linearGradient id="bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3b2516"/><stop offset=".45" stop-color="#7a5232"/><stop offset=".7" stop-color="#5a3a22"/><stop offset="1" stop-color="#2e1c10"/></linearGradient>
    <radialGradient id="lamp"><stop offset="0" stop-color="#ffe3a0" stop-opacity=".95"/><stop offset=".35" stop-color="#ffb84d" stop-opacity=".45"/><stop offset="1" stop-color="#ff9a2e" stop-opacity="0"/></radialGradient>
    <radialGradient id="halo"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".22"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
    <linearGradient id="stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a7fa0"/><stop offset="1" stop-color="#3d3552"/></linearGradient>
  </defs>
  <rect width="1100" height="620" fill="url(#sky)"/>`);

  // stars
  for (let i = 0; i < 110; i++) {
    const x = rnd() * 1100, y = rnd() * 300, r = rnd() * 1.3 + 0.3;
    parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" opacity="${(0.3 + rnd() * 0.7).toFixed(2)}"><animate attributeName="opacity" values="1;.25;1" dur="${(2 + rnd() * 4).toFixed(1)}s" repeatCount="indefinite" begin="${(rnd() * 3).toFixed(1)}s"/></circle>`);
  }
  // soft clouds
  parts.push(`<g fill="#b9a2ff" opacity=".10"><ellipse cx="180" cy="250" rx="200" ry="26"/><ellipse cx="930" cy="230" rx="220" ry="30"/><ellipse cx="560" cy="330" rx="300" ry="22"/></g>`);
  // mountains
  parts.push(`<path d="M0 420 L90 360 L170 395 L260 330 L360 400 L440 370 L520 410 L620 360 L720 400 L820 340 L920 390 L1010 350 L1100 380 L1100 620 L0 620Z" fill="#3a2d63" opacity=".85"/>`);
  parts.push(`<path d="M0 455 L120 410 L230 445 L330 405 L450 450 L560 425 L680 455 L800 415 L920 450 L1030 420 L1100 440 L1100 620 L0 620Z" fill="#2a2148"/>`);
  // ground & hedges
  parts.push(`<rect y="480" width="1100" height="140" fill="#18233a"/>`);
  parts.push(`<path d="M0 500 Q140 470 280 505 T560 495 T840 505 T1100 495 L1100 620 L0 620Z" fill="#1c3326"/>`);

  // houses
  const house = (x, y, s, lit) => `
    <g transform="translate(${x} ${y}) scale(${s})">
      <path d="M-70 0 L0 -55 L70 0Z" fill="#2b2540"/><rect x="-58" y="0" width="116" height="70" fill="#3a3256"/>
      <path d="M-80 4 L0 -62 L80 4" fill="none" stroke="#1d1830" stroke-width="10"/>
      ${lit.map(([wx, wy]) => `<rect x="${wx}" y="${wy}" width="18" height="22" fill="#ffc768"/><rect x="${wx - 6}" y="${wy - 6}" width="30" height="34" fill="url(#lamp)" opacity=".6"/>`).join("")}
    </g>`;
  parts.push(house(110, 470, 0.75, [[-40, 18], [20, 18]]));
  parts.push(house(1000, 440, 1.15, [[-44, 12], [-12, 12], [24, 12], [-44, 44], [24, 44]]));

  // trees in the distance
  for (let i = 0; i < 16; i++) {
    const x = rnd() * 1100; if (x > 300 && x < 800) continue;
    const h = 30 + rnd() * 40;
    parts.push(`<ellipse cx="${x}" cy="${480 - h / 2}" rx="${h / 3}" ry="${h / 2}" fill="#16301f" opacity=".9"/>`);
  }

  // halo behind tree
  parts.push(`<ellipse cx="550" cy="270" rx="430" ry="300" fill="url(#halo)"/>`);

  // trunk & roots
  parts.push(`
    <path d="M500 600 C510 520 520 440 515 360 C505 320 470 290 420 270 L430 258 C480 272 515 290 530 320 C535 280 530 240 520 200 L540 196 C552 240 556 285 552 320 C570 285 610 262 665 250 L672 262 C620 280 585 310 575 350 C572 440 590 520 605 600Z" fill="url(#bark)"/>
    <path d="M500 600 C470 600 430 606 400 612 L700 612 C670 606 630 600 605 600Z" fill="#3b2516"/>
    <path d="M530 400 C528 450 535 520 540 590 M560 380 C566 450 570 520 575 595" stroke="#2c1a0e" stroke-width="3" fill="none" opacity=".6"/>`);

  // canopy – layered leaf clusters
  const leaves = [];
  // big dark base clumps, then many small bright leaf tufts on top
  for (let i = 0; i < 1400; i++) {
    const a = rnd() * Math.PI * 2, d = Math.pow(rnd(), 0.6);
    const x = 550 + Math.cos(a) * d * 390 * (0.85 + rnd() * 0.2);
    const y = 255 + Math.sin(a) * d * 210 * (0.85 + rnd() * 0.2);
    if (y > 430) continue;
    const base = i < 220;
    leaves.push({ x, y, r: base ? 20 + rnd() * 22 : 5 + rnd() * 10, g: base ? "leafD" : ["leafA", "leafB", "leafC"][Math.floor(rnd() * 3)], o: base ? 1 : 0.95 });
  }
  parts.push(`<g>${leaves.map((l) => `<circle cx="${l.x.toFixed(1)}" cy="${l.y.toFixed(1)}" r="${l.r.toFixed(1)}" fill="url(#${l.g})" opacity="${l.o}"/>`).join("")}</g>`);
  // sparkle highlights on canopy
  for (let i = 0; i < 60; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd());
    parts.push(`<circle cx="${(550 + Math.cos(a) * d * 360).toFixed(1)}" cy="${(250 + Math.sin(a) * d * 190).toFixed(1)}" r="${(1 + rnd() * 2).toFixed(1)}" fill="#e9ffb0" opacity=".55"/>`);
  }

  // stone platform
  parts.push(`
    <ellipse cx="550" cy="606" rx="440" ry="30" fill="#2a2440"/>
    <ellipse cx="550" cy="596" rx="430" ry="28" fill="url(#stone)"/>
    <ellipse cx="550" cy="590" rx="400" ry="20" fill="#5d5478"/>
    <ellipse cx="550" cy="588" rx="380" ry="16" fill="#2b3d2a"/>`);
  // flowers
  const flowerCols = ["#ff7ab6", "#ffd36b", "#c48bff", "#ff8a5c", "#ffffff"];
  for (let i = 0; i < 90; i++) {
    const side = rnd() < 0.5 ? -1 : 1;
    const x = 550 + side * (120 + rnd() * 300), y = 570 + rnd() * 30;
    parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.6 + rnd() * 2).toFixed(1)}" fill="${flowerCols[Math.floor(rnd() * 5)]}" opacity=".85"/>`);
  }
  // lanterns
  const lantern = (x, y) => `
    <g transform="translate(${x} ${y})">
      <circle r="70" fill="url(#lamp)" opacity=".7"><animate attributeName="opacity" values=".7;.5;.7" dur="3s" repeatCount="indefinite"/></circle>
      <rect x="-3" y="10" width="6" height="40" fill="#2d2418"/>
      <path d="M-14 -16 L14 -16 L10 12 L-10 12Z" fill="#ffd98a"/><path d="M-18 -16 L0 -30 L18 -16Z" fill="#3a2c1c"/><rect x="-12" y="12" width="24" height="5" fill="#3a2c1c"/>
    </g>`;
  parts.push(lantern(265, 540), lantern(835, 540));

  // fireflies
  for (let i = 0; i < 26; i++) {
    const x = 200 + rnd() * 700, y = 150 + rnd() * 400;
    parts.push(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="1.8" fill="#fff3a6"><animate attributeName="opacity" values="0;1;0" dur="${(2 + rnd() * 3).toFixed(1)}s" begin="${(rnd() * 4).toFixed(1)}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;${(rnd() * 20 - 10).toFixed(0)} ${(rnd() * -20).toFixed(0)};0 0" dur="6s" repeatCount="indefinite"/></circle>`);
  }

  svg.innerHTML = parts.join("");
}

/* =========================================================
   TREE CARDS + CONNECTORS
   ========================================================= */
let selected = ME;

function buildCards() {
  const wrap = $("#cards");
  wrap.innerHTML = FAMILY.map((p) => `
    <button class="person ${p.died ? "deceased" : ""}" data-id="${p.id}" style="left:${p.x}%;top:${p.y}%" aria-label="${p.name}">
      <img src="${IMG(p.photo)}" alt="" draggable="false" />
      <div class="nm${p.short.length > 12 ? " long" : ""}">${p.short}</div>
      <div class="yr">${years(p)}</div>
    </button>`).join("");
  $$(".person", wrap).forEach((el) => el.addEventListener("click", () => select(el.dataset.id)));
}

function drawLinks() {
  const stage = $("#stage"), svg = $("#links");
  const W = stage.offsetWidth, H = stage.offsetHeight;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const card = $(".person");
  const halfH = card ? card.offsetHeight / 2 : 40;
  const halfW = card ? card.offsetWidth / 2 : 45;
  const pt = (id) => { const p = byId(id); return { x: (p.x / 100) * W, y: (p.y / 100) * H }; };

  let d = "";
  UNIONS.forEach((u) => {
    const A = pt(u.a), B = pt(u.b);
    // couple line between the two cards
    d += `M${A.x + halfW} ${A.y} H${B.x - halfW} `;
    const mx = (A.x + B.x) / 2;
    const kids = u.kids.map(pt);
    const kidTop = Math.min(...kids.map((k) => k.y)) - halfH;
    const busY = (A.y + halfH + kidTop) / 2 + 4;
    d += `M${mx} ${A.y} V${busY} `;
    const xs = kids.map((k) => k.x).concat(mx);
    d += `M${Math.min(...xs)} ${busY} H${Math.max(...xs)} `;
    kids.forEach((k) => { d += `M${k.x} ${busY} V${k.y - halfH} `; });
  });
  svg.innerHTML = `<path d="${d}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/* 3D tilt / parallax */
function setupTilt() {
  const stage = $("#stage");
  const layers = [$("#cards"), $("#links")];
  const scene = $("#scene");
  stage.addEventListener("mousemove", (e) => {
    if (!settings.tilt || stage.classList.contains("mode-2d")) return;
    const r = stage.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
    layers.forEach((l) => (l.style.transform = `rotateY(${nx * 6}deg) rotateX(${-ny * 5}deg)`));
    scene.style.transform = `scale(1.04) translate(${-nx * 10}px, ${-ny * 8}px)`;
  });
  stage.addEventListener("mouseleave", () => {
    layers.forEach((l) => (l.style.transform = ""));
    scene.style.transform = "";
  });
}

/* =========================================================
   PROFILE
   ========================================================= */
function select(id, scroll) {
  const p = byId(id); if (!p) return;
  selected = id;
  $$(".person").forEach((el) => el.classList.toggle("selected", el.dataset.id === id));

  $("#pPhoto").src = IMG(p.large || p.photo);
  $("#pPhoto").alt = p.name;
  $("#pName").textContent = p.name;
  $("#pRole").textContent = p.role;
  $("#pBorn").textContent = p.bornFull || (p.died ? `${p.born} – ${p.died}` : `${p.born}`);
  $("#pPhone").textContent = p.phone || "—";
  $("#pEmail").textContent = p.email || "—";
  $("#pAddress").textContent = p.address || "Kerala";
  const par = parentsOf(p);
  const sp = spouseOf(p);
  $("#pParents").textContent = par ? par.map(firstName).join(" & ") : (sp ? `Spouse: ${sp.short}` : "—");
  $("#pAboutTitle").textContent = `About ${firstName(p)}`;
  $("#pAbout").textContent = p.about || (p.died
    ? `${p.name} (${p.born}–${p.died}). Forever in our hearts. 🕯️`
    : `${p.role} in the Nair family${sp ? `, married to ${sp.short}` : ""}. 💜`);
  $$(".copy").forEach((b) => (b.style.visibility = $("#" + b.dataset.copy).textContent === "—" ? "hidden" : "visible"));

  if (scroll && window.innerWidth < 1280) $("#profile").scrollIntoView({ behavior: "smooth", block: "start" });
}

/* =========================================================
   HOME PANELS & OTHER VIEWS
   ========================================================= */
function buildPanels() {
  $("#memRow").innerHTML = MEMORIES.map((m, i) => `
    <div class="mem" data-i="${i}"><img src="${IMG(m.img)}" alt="${m.title}" /><b>${m.title}</b><span>${m.date}</span></div>`).join("");
  $$("#memRow .mem").forEach((el) => el.addEventListener("click", () => openLightbox(MEMORIES[el.dataset.i])));

  const highlights = [[2009, "Adarsh was born ❤️"], [2011, "Ananya was born"], [2015, "Ravi Nair passed away"], [2018, "Meenakshi Amma passed away"]];
  $("#tlShort").innerHTML = highlights.map(([y, t]) => `<li><b>${y}</b>${t}</li>`).join("");

  $("#memCount").textContent = FAMILY.length;
  const show = ["krishnan", "priya", "adarsh", "ananya", "akhil"].map(byId);
  $("#membersRow").innerHTML = show.map((p) => `
    <button class="member" data-id="${p.id}"><img src="${IMG(p.photo)}" alt="" />${firstName(p)}</button>`).join("") +
    `<button class="member" data-goto="tree"><div class="more">+${FAMILY.length - show.length}</div>More</button>`;
  $$("#membersRow .member[data-id]").forEach((el) => el.addEventListener("click", () => select(el.dataset.id, true)));

  // Members page
  $("#genList").innerHTML = [1, 2, 3, 4].map((g) => `
    <div class="gen"><h3>${GEN_NAMES[g]}</h3><div class="gen-row">
      ${FAMILY.filter((p) => p.gen === g).map((p) => `
        <div class="mcard" data-id="${p.id}"><img src="${IMG(p.photo)}" alt="" />
        <div><b>${p.name}</b><small>${p.role} · ${p.born}${p.died ? "–" + p.died : ""}</small></div></div>`).join("")}
    </div></div>`).join("");
  $$("#genList .mcard").forEach((el) => el.addEventListener("click", () => { go("home"); select(el.dataset.id, true); }));

  // Gallery
  $("#faceGrid").innerHTML = FAMILY.map((p) => `
    <figure data-id="${p.id}"><img src="${IMG(p.large || p.photo)}" alt="${p.name}" /><figcaption>${p.name}<span>${p.role}</span></figcaption></figure>`).join("");
  $$("#faceGrid figure").forEach((el) => el.addEventListener("click", () => { go("home"); select(el.dataset.id, true); }));

  // Full timeline
  const events = [];
  FAMILY.forEach((p) => {
    events.push([p.born, `${p.name} was born`]);
    if (p.died) events.push([p.died, `${p.name} passed away 🕯️`]);
  });
  MEMORIES.forEach((m) => events.push([+m.date.slice(-4), `${m.title} 📸`]));
  events.sort((a, b) => b[0] - a[0]);
  $("#tlFull").innerHTML = events.map(([y, t]) => `<li><b>${y}</b>${t}</li>`).join("");

  // Calendar (anniversaries by year only, except Adarsh)
  const items = [{ d: 11, m: "Jun", t: "Adarsh's birthday", s: `Turns ${new Date().getFullYear() - 2009 + (new Date() > new Date(new Date().getFullYear(), 5, 11) ? 1 : 0)}` },
    { d: 26, m: "Aug", t: "Onam with the family", s: "Tharavad, Thalassery" },
    { d: 25, m: "Dec", t: "Family trip", s: "Yearly beach trip" },
    { d: 1, m: "Jan", t: "New Year get-together", s: "Together Always" }];
  FAMILY.filter((p) => p.died).forEach((p) => items.push({ d: "🕯️", m: p.died, t: `Remembering ${p.short}`, s: `${p.born} – ${p.died}` }));
  $("#calGrid").innerHTML = items.map((i) => `<div class="cal-item"><div class="cal-date"><b>${i.d}</b><small>${i.m}</small></div><p>${i.t}<br><small>${i.s}</small></p></div>`).join("");
}

function renderMemories(personId) {
  const list = personId ? MEMORIES.filter((m) => m.people.includes(personId)) : MEMORIES;
  $("#memFilterNote").innerHTML = personId
    ? `Memories with <b>${byId(personId).short}</b> · <a href="#" id="clearMem" style="color:#a487ff">show all</a>`
    : "Moments we never want to forget.";
  $("#memGrid").innerHTML = list.length ? list.map((m) => `
    <figure data-i="${MEMORIES.indexOf(m)}"><img src="${IMG(m.img)}" alt="${m.title}" /><figcaption>${m.title}<span>${m.date}</span></figcaption></figure>`).join("")
    : `<p class="muted">No memories with ${byId(personId).short} yet.</p>`;
  $$("#memGrid figure").forEach((el) => el.addEventListener("click", () => openLightbox(MEMORIES[el.dataset.i])));
  const c = $("#clearMem"); if (c) c.onclick = (e) => { e.preventDefault(); renderMemories(); };
}

function openLightbox(m) {
  $("#lbImg").src = IMG(m.img);
  $("#lbCap").innerHTML = `<b>${m.title}</b> · ${m.date}<br><small class="muted">With ${m.people.map((id) => firstName(byId(id))).join(", ")}</small>`;
  $("#lightbox").showModal();
}

/* =========================================================
   NAVIGATION
   ========================================================= */
function go(view) {
  if (!$("#view-" + view)) view = "home";
  $$(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + view));
  $$("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.view === view));
  if (view === "memories" && !go._keepFilter) renderMemories();
  if (view === "messages") { $("#msgBadge").classList.add("hide"); }
  $("#sidebar").classList.remove("open");
  if (location.hash !== "#" + view) history.replaceState(null, "", "#" + view);
  if (view === "home") requestAnimationFrame(drawLinks);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* =========================================================
   SEARCH
   ========================================================= */
function setupSearch() {
  const input = $("#search"), list = $("#searchResults");
  let idx = 0, results = [];
  const render = () => {
    const q = input.value.trim().toLowerCase();
    $$(".person").forEach((el) => {
      const p = byId(el.dataset.id);
      el.classList.toggle("dim", !!q && !(p.name + " " + p.role).toLowerCase().includes(q));
    });
    if (!q) { list.classList.remove("show"); return; }
    results = FAMILY.filter((p) => (p.name + " " + p.role).toLowerCase().includes(q));
    idx = 0;
    list.innerHTML = results.length
      ? results.map((p, i) => `<li data-id="${p.id}" class="${i === 0 ? "sel" : ""}"><img src="${IMG(p.photo)}" alt="" /><div>${p.name}<br><small>${p.role} · ${p.born}</small></div></li>`).join("")
      : `<li><small>No family member found</small></li>`;
    list.classList.add("show");
    $$("li[data-id]", list).forEach((li) => li.addEventListener("mousedown", (e) => { e.preventDefault(); pick(li.dataset.id); }));
  };
  const pick = (id) => {
    go("home"); select(id, true);
    const el = $(`.person[data-id="${id}"]`);
    el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit");
    el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    input.value = ""; render(); input.blur();
  };
  input.addEventListener("input", render);
  input.addEventListener("keydown", (e) => {
    if (!results.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      idx = (idx + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
      $$("li", list).forEach((li, i) => li.classList.toggle("sel", i === idx));
    } else if (e.key === "Enter") { e.preventDefault(); pick(results[idx].id); }
    else if (e.key === "Escape") { input.value = ""; render(); }
  });
  input.addEventListener("blur", () => setTimeout(() => list.classList.remove("show"), 120));
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") { e.preventDefault(); input.focus(); }
  });
}

/* =========================================================
   EDIT PROFILE
   ========================================================= */
function setupEdit() {
  const modal = $("#editModal"), form = $("#editForm");
  const open = () => {
    const p = byId(selected);
    form.full.value = p.name; form.phone.value = p.phone || ""; form.email.value = p.email || "";
    form.address.value = p.address || ""; form.about.value = p.about || "";
    modal.showModal();
  };
  $("#editBtn").onclick = open; $("#penBtn").onclick = open;
  modal.addEventListener("close", () => {
    if (modal.returnValue !== "save") return;
    const p = byId(selected);
    const e = { name: form.full.value.trim() || p.name, phone: form.phone.value.trim(), email: form.email.value.trim(), address: form.address.value.trim(), about: form.about.value.trim() };
    if (p.short.split(" ").length > 1 || p.short === p.name) e.short = e.name; // keep short labels like "Adarsh"
    Object.assign(p, e);
    const all = store.get("of-edits", {}); all[p.id] = e; store.set("of-edits", all);
    buildCards(); buildPanels(); select(p.id); drawLinks();
    toast("Profile saved ✓");
  });
}

/* =========================================================
   CHAT
   ========================================================= */
function setupChat() {
  const seedMsgs = [
    { from: "priya", t: "Don't forget, Onam lunch at the tharavad this year! 🌼", time: "9:12 AM" },
    { from: "krishnan", t: "I'll bring the banana leaves 😄", time: "9:20 AM" },
    { from: "anitha", t: "Adarsh, please send me the trip photos.", time: "10:02 AM" },
  ];
  const msgs = store.get("of-chat", seedMsgs);
  const log = $("#chatLog");
  const render = () => {
    log.innerHTML = msgs.map((m) => `<div class="msg ${m.from === ME ? "mine" : ""}"><img src="${IMG(byId(m.from).photo)}" alt="" /><p><small>${byId(m.from).short} · ${m.time}</small>${m.t.replace(/</g, "&lt;")}</p></div>`).join("");
    log.scrollTop = log.scrollHeight;
  };
  render();
  $("#chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = $("#chatInput").value.trim(); if (!v) return;
    msgs.push({ from: ME, t: v, time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) });
    store.set("of-chat", msgs); $("#chatInput").value = ""; render();
  });
}

/* =========================================================
   SETTINGS + MISC
   ========================================================= */
const settings = store.get("of-settings", { three: true, tilt: true, years: true });
function setMode(mode) {
  const stage = $("#stage");
  stage.classList.toggle("mode-3d", mode === "3d");
  stage.classList.toggle("mode-2d", mode === "2d");
  $$("#viewToggle button").forEach((b) => b.classList.toggle("on", b.dataset.mode === mode));
  $("#cards").style.transform = ""; $("#links").style.transform = "";
}
function setupSettings() {
  $("#set3d").checked = settings.three;
  $("#setTilt").checked = settings.tilt;
  $("#setYears").checked = settings.years;
  document.body.classList.toggle("hide-years", !settings.years);
  const save = () => store.set("of-settings", settings);
  $("#set3d").onchange = (e) => { settings.three = e.target.checked; save(); setMode(settings.three ? "3d" : "2d"); };
  $("#setTilt").onchange = (e) => { settings.tilt = e.target.checked; save(); };
  $("#setYears").onchange = (e) => { settings.years = e.target.checked; save(); document.body.classList.toggle("hide-years", !settings.years); drawLinks(); };
  $("#resetBtn").onclick = () => { store.del("of-edits"); store.del("of-chat"); toast("Saved edits cleared — reloading…"); setTimeout(() => location.reload(), 800); };
}

function init() {
  buildScene();
  buildCards();
  buildPanels();
  renderMemories();
  select(ME);
  setupTilt();
  setupSearch();
  setupEdit();
  setupChat();
  setupSettings();
  setMode(settings.three ? "3d" : "2d");

  $$("#viewToggle button").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  $$("#nav a").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); go(a.dataset.view); }));
  document.addEventListener("click", (e) => {
    const g = e.target.closest("[data-goto]");
    if (g) { e.preventDefault(); go(g.dataset.goto); }
  });
  $("#viewMemBtn").onclick = () => { go._keepFilter = true; go("memories"); go._keepFilter = false; renderMemories(selected); };
  $$(".copy").forEach((b) => b.addEventListener("click", () => {
    const txt = $("#" + b.dataset.copy).textContent;
    (navigator.clipboard?.writeText(txt) || Promise.reject()).then(() => toast("Copied: " + txt), () => toast(txt));
  }));
  $("#bellBtn").onclick = (e) => { e.stopPropagation(); $("#notif").classList.toggle("show"); $("#bellBtn").classList.add("read"); };
  document.addEventListener("click", (e) => { if (!e.target.closest("#notif")) $("#notif").classList.remove("show"); });
  $("#meBtn").onclick = () => { go("home"); select(ME, true); };
  $("#menuBtn").onclick = () => $("#sidebar").classList.toggle("open");
  $("#logoutBtn").onclick = () => toast("You've been logged out (demo) 👋");
  $("#adminName").textContent = firstName(byId(ME));

  new ResizeObserver(drawLinks).observe($("#stage"));
  window.addEventListener("load", drawLinks);
  go((location.hash || "#home").slice(1));
  // on narrow screens, start the scrollable tree centred
  const sc = $(".stage-scroll");
  requestAnimationFrame(() => (sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2));
}

init();
