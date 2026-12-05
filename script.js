/* =========================================================
   Family – Forever Together
   ---------------------------------------------------------
   • The admin (Adarsh) signs in with a PIN and can add,
     edit and remove members.
   • Everyone else signs in with their name + details and
     can only view.
   • Everything is saved in the browser. To share changes
     with everyone, the admin uses Settings → "Export
     family.json" and uploads that file to the repo.
   ========================================================= */

const CONFIG = {
  adminId: "adarsh",
  adminName: "Adarsh",
  // The person the tree is centred on (selected when the site opens)
  rootId: "rajan",
  // Bump this when BASE_FAMILY is replaced, so old browser copies are dropped
  dataVersion: 2,
  // Default admin PIN is 2580. Change it in Settings (as admin).
  adminPinHash: "87ffe1bb8a6ba",
};

/* ---------- Base family (used until a family.json exists) ---------- */
const BASE_FAMILY = [
  { id: "kunjikannan", name: "Kunjikannan", short: "Kunjikannan", role: "Father", spouse: "lakshmikutty" },
  { id: "lakshmikutty", name: "Lakshmi Kutty", short: "Lakshmi Kutty", role: "Mother", spouse: "kunjikannan" },
  // Children – Rajan sits in the middle so he is the centre of the tree
  { id: "savithri", name: "Savithri", short: "Savithri", role: "Daughter", parents: ["kunjikannan", "lakshmikutty"] },
  { id: "sathi", name: "Sathi", short: "Sathi", role: "Daughter", parents: ["kunjikannan", "lakshmikutty"] },
  { id: "sumathi", name: "Sumathi", short: "Sumathi", role: "Daughter", parents: ["kunjikannan", "lakshmikutty"] },
  { id: "rajan", name: "Rajan", short: "Rajan", role: "Son", parents: ["kunjikannan", "lakshmikutty"] },
  { id: "shyla", name: "Shyla", short: "Shyla", role: "Daughter", parents: ["kunjikannan", "lakshmikutty"] },
  { id: "sheela", name: "Sheela", short: "Sheela", role: "Daughter", parents: ["kunjikannan", "lakshmikutty"] },
  { id: "sheeja", name: "Sheeja", short: "Sheeja", role: "Daughter", parents: ["kunjikannan", "lakshmikutty"] },
];

const MEMORIES = [
  { title: "Onam Celebration", date: "Aug 26, 2025", img: "mem-onam", people: [] },
  { title: "Family Trip", date: "Dec 25, 2024", img: "mem-trip", people: [] },
  { title: "Birthday", date: "Jun 11, 2024", img: "mem-birthday", people: [] },
  { title: "Together Always", date: "Jan 1, 2024", img: "mem-together", people: [] },
];
const GEN_NAMES = ["", "Parents", "Rajan & his sisters", "Next generation", "Grandchildren", "Great-Grandchildren"];

let FAMILY = [];
let session = null;
let selected = CONFIG.rootId;

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const byId = (id) => FAMILY.find((p) => p.id === id);
const years = (p) => (p.born || p.died ? `(${p.born ?? "?"} – ${p.died ?? ""})` : "");
const firstName = (p) => (p ? String(p.short || p.name).split(" ")[0] : "");
const isAdmin = () => session?.type === "admin";
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { toast("Browser storage is full — try a smaller photo"); return false; } },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
function hash(str, seed = 7) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}
const pinHash = () => store.get("of-pin", null) || CONFIG.adminPinHash;

function initialsAvatar(name) {
  const ini = String(name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
  const hue = [...String(name)].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${20 + (hue % 28)},45%,34%)"/><stop offset="1" stop-color="hsl(${14 + (hue % 20)},55%,14%)"/></linearGradient></defs><rect width="120" height="90" fill="url(#g)"/><text x="60" y="58" text-anchor="middle" font-family="Poppins,Arial" font-size="34" font-weight="700" fill="#ffd98a">${esc(ini)}</text></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
const src = (key) => (!key ? null : key.startsWith("data:") || key.includes("/") ? key : `assets/img/${key}.jpg`);
const photoOf = (p) => src(p?.photo) || initialsAvatar(p?.name);
const largeOf = (p) => src(p?.large) || photoOf(p);

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2600);
}
const spouseOf = (p) => byId(p?.spouse);
const parentsOf = (p) => (p?.parents || []).map(byId).filter(Boolean);
function normalize() {
  FAMILY.forEach((p) => {
    if (p.parents) { p.parents = p.parents.filter(byId); if (!p.parents.length) delete p.parents; }
    if (p.spouse && !byId(p.spouse)) delete p.spouse;
  });
  FAMILY.forEach((p) => { const s = spouseOf(p); if (s && !s.spouse) s.spouse = p.id; });
}
function saveFamily() { normalize(); return store.set("of-family", FAMILY.map(({ x, y, gen, ...rest }) => rest)); }

/* =========================================================
   AUTO LAYOUT – places every card on the tree
   ========================================================= */
let stageMin = { w: 820, h: 560 };
function layout() {
  const memo = {};
  const gen = (p, depth = 0) => {
    if (memo[p.id]) return memo[p.id];
    if (depth > 30) return 1;
    let g = 1;
    const par = parentsOf(p);
    if (par.length) g = Math.max(...par.map((q) => gen(q, depth + 1))) + 1;
    else { const s = spouseOf(p); if (s && parentsOf(s).length) g = gen(s, depth + 1); }
    return (memo[p.id] = g);
  };
  FAMILY.forEach((p) => (p.gen = gen(p)));
  const G = Math.max(1, ...FAMILY.map((p) => p.gen));
  const order = (p) => FAMILY.indexOf(p);

  const rows = [];
  for (let g = 1; g <= G; g++) {
    const row = FAMILY.filter((p) => p.gen === g);
    const key = (p, viaSpouse) => {
      const par = parentsOf(p);
      if (par.length) return par.reduce((a, q) => a + q.x, 0) / par.length;
      const s = spouseOf(p);
      if (!viaSpouse && s && s.gen === g && parentsOf(s).length) return key(s, true) + 0.001;
      return 1000 + order(p);
    };
    const sorted = row.slice().sort((a, b) => key(a) - key(b) || order(a) - order(b));
    const seq = [], placed = new Set();
    sorted.forEach((p) => {
      if (placed.has(p.id)) return;
      seq.push(p); placed.add(p.id);
      const s = spouseOf(p);
      if (s && s.gen === g && !placed.has(s.id)) { seq.push(s); placed.add(s.id); }
    });
    // partners close together, other neighbours a bit wider
    const gaps = seq.slice(1).map((p, i) => (spouseOf(seq[i])?.id === p.id ? 1 : 1.25));
    rows.push({ seq, gaps, units: gaps.reduce((a, b) => a + b, 0) });
  }
  // make the stage big enough that cards never overlap
  const stage = $("#stage");
  const cardPx = Math.min(92, Math.max(74, window.innerWidth * 0.064));
  const step = cardPx + 18;
  const maxUnits = Math.max(1, ...rows.map((r) => r.units));
  stageMin = { w: Math.max(820, Math.ceil((maxUnits * step + cardPx) / 0.9)), h: Math.max(560, 190 + 150 * (G - 1)) };
  stage.style.minWidth = stageMin.w + "px";
  stage.style.minHeight = stageMin.h + "px";
  const W = stage.offsetWidth || stageMin.w, H = stage.offsetHeight || stageMin.h;
  const Smin = (step / W) * 100;
  // keep the outermost cards fully inside the stage, with a small margin
  const span = 100 - (2 * (cardPx / 2 + 18) / W) * 100;
  rows.forEach(({ seq, gaps, units }) => {
    // spacing: never more than about one card width plus a small gap
    const Smax = ((cardPx + 26) / W) * 100;
    const S = units ? Math.max(Smin, Math.min(Smax, span / units)) : 0;
    let x = 50 - (units * S) / 2;
    seq.forEach((p, i) => { if (i) x += gaps[i - 1] * S; p.x = x; });
  });
  const cardH = cardPx * 0.72 + 46;
  const topPx = Math.max(H * 0.2, cardH / 2 + 34), bottomPx = H - cardH / 2 - 34;
  // generations sit a comfortable distance apart (not stretched over the whole stage)
  const rowGap = G > 1 ? Math.min((bottomPx - topPx) / (G - 1), cardH + 110) : 0;
  const firstY = G > 1 ? (topPx + bottomPx) / 2 - (rowGap * (G - 1)) / 2 : H / 2;
  FAMILY.forEach((p) => (p.y = ((firstY + (p.gen - 1) * rowGap) / H) * 100));
}
function relayout() {
  if (!FAMILY.length) return;
  layout();
  $$("#cards .person").forEach((el) => { const p = byId(el.dataset.id); if (p) { el.style.left = p.x + "%"; el.style.top = p.y + "%"; } });
  drawLinks();
}

/* =========================================================
   SCENE – night sky, mountains, houses, the great tree
   ========================================================= */
function buildScene() {
  const svg = $("#sceneSvg");
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const f1 = (n) => n.toFixed(1);
  const parts = [];
  parts.push(`
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#03050c"/><stop offset=".4" stop-color="#0a1226"/>
      <stop offset=".7" stop-color="#16213a"/><stop offset="1" stop-color="#0a0f19"/>
    </linearGradient>
    <radialGradient id="moon" cx=".82" cy=".1" r=".45"><stop offset="0" stop-color="#8ea6d8" stop-opacity=".35"/><stop offset="1" stop-color="#8ea6d8" stop-opacity="0"/></radialGradient>
    <radialGradient id="lfLit" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#9cbf5a"/><stop offset=".45" stop-color="#4c7f2c"/><stop offset="1" stop-color="#163a14"/></radialGradient>
    <radialGradient id="lfA" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#6c9a3e"/><stop offset=".55" stop-color="#2f6024"/><stop offset="1" stop-color="#0f2a10"/></radialGradient>
    <radialGradient id="lfB" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#5d8f3a"/><stop offset=".6" stop-color="#2a5622"/><stop offset="1" stop-color="#0b220c"/></radialGradient>
    <radialGradient id="lfD" cx=".4" cy=".35" r=".85"><stop offset="0" stop-color="#21452a"/><stop offset="1" stop-color="#06140a"/></radialGradient>
    <linearGradient id="bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22140b"/><stop offset=".3" stop-color="#5b3b21"/><stop offset=".55" stop-color="#7d5532"/><stop offset=".8" stop-color="#4a2f1a"/><stop offset="1" stop-color="#1c1009"/></linearGradient>
    <linearGradient id="branch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3019"/><stop offset="1" stop-color="#2a1a0d"/></linearGradient>
    <radialGradient id="lamp"><stop offset="0" stop-color="#ffe6a6" stop-opacity=".95"/><stop offset=".35" stop-color="#ffb84d" stop-opacity=".45"/><stop offset="1" stop-color="#ff9a2e" stop-opacity="0"/></radialGradient>
    <radialGradient id="halo"><stop offset="0" stop-color="#ffc35e" stop-opacity=".42"/><stop offset=".5" stop-color="#ff9f3a" stop-opacity=".12"/><stop offset="1" stop-color="#ff9f3a" stop-opacity="0"/></radialGradient>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2c4a"/><stop offset="1" stop-color="#070b14"/></linearGradient>
    <linearGradient id="stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a7552"/><stop offset="1" stop-color="#2c2418"/></linearGradient>
    <filter id="blur8" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
    <filter id="blur3"><feGaussianBlur stdDeviation="3"/></filter>
  </defs>
  <rect width="1100" height="620" fill="url(#sky)"/>
  <rect width="1100" height="620" fill="url(#moon)"/>`);
  // stars
  for (let i = 0; i < 90; i++) {
    const x = rnd() * 1100, y = rnd() * 260, r = rnd() * 1.1 + 0.3;
    parts.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${r.toFixed(2)}" fill="#fff" opacity="${(0.25 + rnd() * 0.6).toFixed(2)}"><animate attributeName="opacity" values="1;.25;1" dur="${(2 + rnd() * 4).toFixed(1)}s" repeatCount="indefinite" begin="${(rnd() * 3).toFixed(1)}s"/></circle>`);
  }
  // soft night clouds
  const cloud = (x, y, w, o) => {
    let g = "";
    for (let i = 0; i < 6; i++) g += `<ellipse cx="${f1(x + (rnd() - 0.5) * w)}" cy="${f1(y + (rnd() - 0.5) * 18)}" rx="${f1(w * (0.25 + rnd() * 0.25))}" ry="${f1(12 + rnd() * 14)}"/>`;
    return `<g fill="#3a4a72" opacity="${o}" filter="url(#blur8)">${g}</g>`;
  };
  parts.push(cloud(140, 110, 260, 0.35), cloud(960, 80, 280, 0.4), cloud(760, 190, 220, 0.22), cloud(260, 230, 200, 0.2));
  // distant hills
  parts.push(`<path d="M0 400 L80 360 L170 380 L250 340 L340 375 L420 350 L520 385 L640 350 L740 380 L840 335 L930 370 L1020 340 L1100 360 L1100 620 L0 620Z" fill="#111a2c"/>`);
  // misty forest on both sides
  const forest = (x0, x1, base, hMin, hMax, col) => {
    let g = "";
    for (let x = x0; x < x1; x += 14 + rnd() * 16) {
      const h = hMin + rnd() * (hMax - hMin), w = h * (0.32 + rnd() * 0.18);
      g += rnd() < 0.5
        ? `<path d="M${f1(x - w)} ${base} Q${f1(x - w * 0.6)} ${f1(base - h * 0.6)} ${f1(x)} ${f1(base - h)} Q${f1(x + w * 0.6)} ${f1(base - h * 0.6)} ${f1(x + w)} ${base}Z"/>`
        : `<ellipse cx="${f1(x)}" cy="${f1(base - h * 0.55)}" rx="${f1(w)}" ry="${f1(h * 0.55)}"/><rect x="${f1(x - 2)}" y="${f1(base - h * 0.2)}" width="4" height="${f1(h * 0.2)}"/>`;
    }
    return `<g fill="${col}">${g}</g>`;
  };
  parts.push(forest(-10, 300, 470, 50, 110, "#0f1b1f"), forest(800, 1110, 470, 50, 110, "#0f1b1f"));
  parts.push(`<ellipse cx="160" cy="455" rx="260" ry="26" fill="#9fb3d6" opacity=".08" filter="url(#blur8)"/><ellipse cx="950" cy="450" rx="260" ry="26" fill="#9fb3d6" opacity=".08" filter="url(#blur8)"/>`);
  parts.push(forest(-10, 270, 500, 40, 90, "#08110f"), forest(830, 1110, 500, 40, 90, "#08110f"));
  // ground and lake
  parts.push(`<path d="M0 505 Q260 480 550 495 T1100 500 L1100 620 L0 620Z" fill="#0a150e"/>`);
  parts.push(`<path d="M0 548 Q120 532 260 540 Q330 548 300 566 Q200 590 0 596Z" fill="url(#water)" opacity=".7"/><path d="M1100 545 Q980 530 850 540 Q780 550 815 566 Q910 590 1100 594Z" fill="url(#water)" opacity=".7"/>`);
  for (let i = 0; i < 16; i++) {
    const left = i < 8, x = left ? 30 + rnd() * 240 : 840 + rnd() * 230, y = 552 + rnd() * 30;
    parts.push(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(10 + rnd() * 26)}" height="1.2" fill="#ffd27a" opacity="${(0.25 + rnd() * 0.35).toFixed(2)}"/>`);
  }
  // warm light behind the tree
  parts.push(`<ellipse cx="550" cy="300" rx="470" ry="300" fill="url(#halo)"/>`);

  // ---- the great tree ----
  const inDome = (x, y, k = 1) => ((x - 550) / (510 * k)) ** 2 + ((y - 245) / (205 * k)) ** 2 < 1 && y < 440;
  const pickIn = (k) => { for (;;) { const x = 40 + rnd() * 1020, y = 30 + rnd() * 420; if (inDome(x, y, k)) return [x, y]; } };
  // back canopy: big dark masses
  const back = [];
  for (let i = 0; i < 70; i++) { const [x, y] = pickIn(0.98); back.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(40 + rnd() * 45)}" fill="url(#lfD)"/>`); }
  parts.push(`<g>${back.join("")}</g>`);
  // trunk with flared roots
  parts.push(`
    <g>
      <path d="M462 604 C478 540 498 470 504 408 C506 380 498 352 486 334 L516 340 C528 354 540 366 550 372 C561 362 575 348 592 334 L616 342 C603 358 596 382 597 410 C601 474 622 540 640 604Z" fill="url(#bark)"/>
      <path d="M490 590 C440 596 390 604 318 614 L322 619 C392 615 450 609 505 600Z M500 596 C470 606 446 614 414 620 L470 620 C492 612 508 606 520 600Z" fill="#3a2414"/>
      <path d="M612 590 C662 596 712 604 784 614 L780 619 C710 615 652 609 598 600Z M602 596 C632 606 656 614 688 620 L632 620 C610 612 594 606 582 600Z" fill="#33200f"/>
      <path d="M512 420 C510 480 516 540 522 598 M540 400 C538 470 542 540 546 600 M572 400 C576 470 580 540 586 600 M598 430 C602 490 610 550 616 598" stroke="#1c1008" stroke-width="3" fill="none" opacity=".7"/>
      <path d="M526 430 C524 480 528 530 532 590 M586 430 C590 490 596 540 600 590" stroke="#a37446" stroke-width="1.6" fill="none" opacity=".35"/>
    </g>`);
  // branches spreading from the trunk
  const br = [
    [550, 400, 520, 300, 360, 250, 150, 300, 22], [545, 395, 470, 260, 330, 160, 250, 140, 16],
    [552, 380, 520, 250, 480, 150, 420, 80, 14], [555, 380, 590, 250, 640, 150, 690, 80, 14],
    [555, 395, 640, 260, 780, 160, 860, 140, 16], [552, 400, 600, 300, 760, 250, 960, 300, 22],
    [400, 255, 330, 250, 260, 230, 200, 210, 8], [710, 255, 790, 250, 850, 230, 910, 210, 8],
    [440, 190, 400, 150, 360, 110, 330, 90, 7], [670, 190, 710, 150, 750, 110, 790, 90, 7],
  ];
  parts.push(`<g fill="none" stroke="url(#branch)" stroke-linecap="round">${br.map(([x0, y0, c1x, c1y, c2x, c2y, x1, y1, w]) =>
    `<path d="M${x0} ${y0} C${c1x} ${c1y} ${c2x} ${c2y} ${x1} ${y1}" stroke-width="${w}"/><path d="M${x0} ${y0} C${c1x} ${c1y} ${c2x} ${c2y} ${x1} ${y1}" stroke="#8a6238" stroke-width="${f1(w * 0.18)}" opacity=".45" transform="translate(-${f1(w * 0.18)} -${f1(w * 0.12)})"/>`).join("")}</g>`);
  // leaf clusters, lit from above and from the warm centre
  const leaves = [];
  for (let i = 0; i < 170; i++) {
    const [cx, cy] = pickIn(1);
    if (Math.abs(cx - 552) < 95 && cy > 360) { i--; continue; }
    const R = 22 + rnd() * 26, n = 7 + Math.floor(rnd() * 6);
    const top = cy < 170, warm = Math.hypot(cx - 550, (cy - 300) * 1.6) < 230;
    for (let j = 0; j < n; j++) {
      const a = rnd() * Math.PI * 2, d = rnd() * R * 0.62;
      const g = top || (warm && rnd() < 0.5) ? "lfLit" : rnd() < 0.55 ? "lfA" : "lfB";
      leaves.push(`<circle cx="${f1(cx + Math.cos(a) * d)}" cy="${f1(cy + Math.sin(a) * d * 0.8)}" r="${f1(R * (0.32 + rnd() * 0.3))}" fill="url(#${g})"/>`);
    }
  }
  parts.push(`<g>${leaves.join("")}</g>`);
  // golden glow washing over the middle of the canopy
  parts.push(`<ellipse cx="550" cy="330" rx="300" ry="170" fill="#ffb347" opacity=".13" style="mix-blend-mode:screen"/>`);
  // fairy lights
  for (let i = 0; i < 170; i++) {
    const [x, y] = pickIn(0.97);
    parts.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(4 + rnd() * 5)}" fill="url(#lamp)" opacity=".55"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.9 + rnd() * 1.4)}" fill="#ffe08a"><animate attributeName="opacity" values="1;.3;1" dur="${(1.6 + rnd() * 3).toFixed(1)}s" begin="${(rnd() * 3).toFixed(1)}s" repeatCount="indefinite"/></circle>`);
  }
  parts.push(`    <ellipse cx="552" cy="470" rx="78" ry="70" fill="url(#lamp)" opacity=".6"><animate attributeName="opacity" values=".6;.35;.6" dur="4s" repeatCount="indefinite"/></ellipse>
    <g fill="none" stroke="#ffd27a" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" style="filter:drop-shadow(0 0 6px #ffb53d) drop-shadow(0 0 14px #ff9a2e)">
      <path d="M552 496 C516 470 518 440 537 440 C546 440 550 447 552 452 C554 447 558 440 567 440 C586 440 588 470 552 496Z"/>
      <path d="M528 470 C512 470 506 486 518 490 C530 494 540 478 552 470 C564 462 574 446 586 450 C598 454 592 470 576 470" stroke-width="2" opacity=".85"/>
    </g>`);
  // stone steps up to the trunk, rocks and moss
  parts.push(`
    <ellipse cx="552" cy="604" rx="150" ry="20" fill="url(#lamp)" opacity=".4"/>
    <path d="M512 590 L592 590 L600 598 L504 598Z" fill="url(#stone)"/>
    <path d="M500 600 L604 600 L614 609 L490 609Z" fill="url(#stone)"/>
    <path d="M486 611 L618 611 L630 620 L474 620Z" fill="url(#stone)"/>
    <path d="M512 590 L592 590 M500 600 L604 600 M486 611 L618 611" stroke="#ffd27a" stroke-width="1" opacity=".55"/>`);
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1, x = 552 + side * (100 + rnd() * 190), y = 596 + rnd() * 18, w = 14 + rnd() * 22;
    parts.push(`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(w)}" ry="${f1(w * 0.45)}" fill="#2a2a26"/><ellipse cx="${f1(x - w * 0.2)}" cy="${f1(y - w * 0.22)}" rx="${f1(w * 0.7)}" ry="${f1(w * 0.18)}" fill="#2f4a24" opacity=".8"/>`);
  }
  // glowing lights along the ground
  for (let i = 0; i <= 26; i++) {
    const t = i / 26, x = 70 + t * 960, y = 600 - Math.sin(t * Math.PI) * 26 + (rnd() - 0.5) * 4;
    parts.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="9" fill="url(#lamp)" opacity=".7"/><circle cx="${f1(x)}" cy="${f1(y)}" r="1.8" fill="#fff0c0"><animate attributeName="opacity" values="1;.55;1" dur="${(2 + rnd() * 2).toFixed(1)}s" begin="${(rnd() * 2).toFixed(1)}s" repeatCount="indefinite"/></circle>`);
  }
  // fireflies
  for (let i = 0; i < 30; i++) {
    const x = 120 + rnd() * 860, y = 140 + rnd() * 440;
    parts.push(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="1.8" fill="#fff3a6"><animate attributeName="opacity" values="0;1;0" dur="${(2 + rnd() * 3).toFixed(1)}s" begin="${(rnd() * 4).toFixed(1)}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;${(rnd() * 20 - 10).toFixed(0)} ${(rnd() * -20).toFixed(0)};0 0" dur="6s" repeatCount="indefinite"/></circle>`);
  }
  svg.innerHTML = parts.join("");
}

/* =========================================================
   TREE CARDS + CONNECTORS
   ========================================================= */
function buildCards() {
  layout();
  $("#cards").innerHTML = FAMILY.map((p) => `
    <button class="person ${p.died ? "deceased" : ""} ${p.id === selected ? "selected" : ""}" data-id="${p.id}" style="left:${p.x}%;top:${p.y}%" aria-label="${esc(p.name)}">
      <img src="${photoOf(p)}" alt="" draggable="false" />
      <div class="nm${String(p.short || p.name).length > 12 ? " long" : ""}">${esc(p.short || p.name)}</div>
      <div class="yr">${years(p)}</div>
    </button>`).join("");
  $$("#cards .person").forEach((el) => el.addEventListener("click", () => select(el.dataset.id)));
  requestAnimationFrame(drawLinks);
}

function drawLinks() {
  const stage = $("#stage"), svg = $("#links");
  const W = stage.offsetWidth, H = stage.offsetHeight;
  if (!W) return;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const card = $(".person");
  const halfH = card ? card.offsetHeight / 2 : 40;
  const halfW = card ? card.offsetWidth / 2 : 45;
  const pt = (p) => ({ x: (p.x / 100) * W, y: (p.y / 100) * H });

  // group children by their parent pair (or single parent)
  const groups = new Map();
  FAMILY.forEach((c) => {
    const par = parentsOf(c);
    if (!par.length) return;
    let a = par[0], b = par[1];
    if (!b) { const s = spouseOf(a); if (s) b = s; }
    const key = b ? [a.id, b.id].sort().join("+") : a.id;
    if (!groups.has(key)) groups.set(key, { a, b, kids: [] });
    groups.get(key).kids.push(c);
  });

  // photos are circles at the top of each card
  const img = card && card.querySelector("img");
  const imgR = img ? img.offsetWidth / 2 : halfW;
  const cy = (p) => pt(p).y - halfH + imgR;

  let d = "";
  const drawn = new Set();
  FAMILY.forEach((p) => {
    const s = spouseOf(p);
    if (!s || drawn.has(s.id) || s.gen !== p.gen) return;
    drawn.add(p.id);
    const [L, R] = p.x < s.x ? [p, s] : [s, p];
    d += `M${pt(L).x + imgR + 4} ${cy(L)} H${pt(R).x - imgR - 4} `;
  });
  groups.forEach(({ a, b, kids }) => {
    const A = pt(a);
    let mx, startY;
    if (b && b.gen === a.gen) { mx = (A.x + pt(b).x) / 2; startY = cy(a); }
    else { mx = A.x; startY = A.y + halfH; }
    const K = kids.map(pt);
    const kidTop = Math.min(...K.map((k) => k.y)) - halfH;
    const busY = (A.y + halfH + kidTop) / 2 + 4;
    // each child gets its own softly curved branch
    K.forEach((k) => {
      const top = k.y - halfH - 3, dx = k.x - mx, sg = Math.sign(dx);
      const r = Math.max(0, Math.min(14, Math.abs(dx) / 2, (top - busY) / 2, (busY - startY) / 2));
      if (Math.abs(dx) < 1) { d += `M${mx} ${startY} V${top} `; return; }
      d += `M${mx} ${startY} V${busY - r} Q${mx} ${busY} ${mx + sg * r} ${busY} H${k.x - sg * r} Q${k.x} ${busY} ${k.x} ${busY + r} V${top} `;
    });
  });
  // "Our Ancestors" sits just under the eldest generation
  const lab = $("#ancestorsLabel");
  const eldest = FAMILY.filter((p) => p.gen === 1);
  if (lab) {
    const show = eldest.length && FAMILY.some((p) => p.gen > 1);
    lab.hidden = !show;
    if (show) {
      lab.style.left = eldest.reduce((t, p) => t + pt(p).x, 0) / eldest.length + "px";
      lab.style.top = pt(eldest[0]).y + halfH + 16 + "px";
    }
  }
  svg.innerHTML = `<path d="${d}" pathLength="1" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function setupTilt() {
  const stage = $("#stage");
  const layers = [$("#cards"), $("#links")];
  const scene = $("#scene");
  stage.addEventListener("mousemove", (e) => {
    if (!settings.tilt) return;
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
  const p = byId(id) || byId(CONFIG.rootId) || FAMILY[0];
  if (!p) return;
  selected = p.id;
  $$(".person").forEach((el) => el.classList.toggle("selected", el.dataset.id === p.id));
  showFullInfo(p);
  $("#pPhoto").src = largeOf(p);
  $("#pPhoto").alt = p.name;
  $("#pName").textContent = p.name;
  $("#pRole").textContent = p.role || "Family";
  $("#pBorn").textContent = p.bornFull || (p.died ? `${p.born} – ${p.died}` : `${p.born ?? "—"}`);
  $("#pPhone").textContent = p.phone || "—";
  $("#pEmail").textContent = p.email || "—";
  $("#pAddress").textContent = p.address || "Kerala";
  const par = parentsOf(p), sp = spouseOf(p);
  $("#pParentsLabel").textContent = par.length ? "Parents" : "Spouse";
  $("#pParents").textContent = par.length ? par.map(firstName).join(" & ") : sp ? sp.name : "—";
  $("#pAboutTitle").textContent = `About ${firstName(p)}`;
  $("#pAbout").textContent = p.about || (p.died
    ? `${p.name} (${p.born}–${p.died}). Forever in our hearts. 🕯️`
    : `${p.role || "Member"} of the family${sp ? `, married to ${sp.name}` : ""}. 💛`);
  $$(".copy").forEach((b) => (b.style.visibility = $("#" + b.dataset.copy).textContent === "—" ? "hidden" : "visible"));
  if (scroll && window.innerWidth < 1280) $("#profile").scrollIntoView({ behavior: "smooth", block: "start" });
}

/* =========================================================
   PANELS & OTHER VIEWS
   ========================================================= */
function timelineEvents() {
  const ev = [];
  FAMILY.forEach((p) => {
    if (p.born) ev.push([+p.born, `${p.name} was born${p.id === CONFIG.rootId ? " ❤️" : ""}`]);
    if (p.died) ev.push([+p.died, `${p.name} passed away`]);
  });
  return ev;
}

function buildPanels() {
  $("#memRow").innerHTML = MEMORIES.map((m, i) => `
    <div class="mem" data-i="${i}"><img src="${src(m.img)}" alt="${esc(m.title)}" /><b>${esc(m.title)}</b><span>${m.date}</span></div>`).join("");
  $$("#memRow .mem").forEach((el) => el.addEventListener("click", () => openLightbox(MEMORIES[el.dataset.i])));

  const ev = timelineEvents().sort((a, b) => b[0] - a[0]).slice(0, 4).reverse();
  $("#tlShort").innerHTML = ev.map(([y, t]) => `<li><b>${y}</b>${esc(t)}</li>`).join("");

  $("#memCount").textContent = FAMILY.length;
  $("#stMembers").textContent = FAMILY.length;
  $("#stGens").textContent = FAMILY.length ? Math.max(...FAMILY.map((p) => p.gen || 1)) : 0;
  const show = FAMILY.slice().sort((a, b) => b.gen - a.gen || a.x - b.x).slice(0, 5).sort((a, b) => a.gen - b.gen || a.x - b.x);
  $("#membersRow").innerHTML = show.map((p) => `
    <button class="member" data-id="${p.id}"><img src="${photoOf(p)}" alt="" />${esc(firstName(p))}</button>`).join("") +
    (FAMILY.length > show.length ? `<button class="member" data-goto="tree"><div class="more">+${FAMILY.length - show.length}</div>More</button>` : "");
  $$("#membersRow .member[data-id]").forEach((el) => el.addEventListener("click", () => select(el.dataset.id, true)));

  const G = Math.max(1, ...FAMILY.map((p) => p.gen));
  $("#genList").innerHTML = Array.from({ length: G }, (_, i) => i + 1).map((g) => `
    <div class="gen"><h3>${GEN_NAMES[g] || "Generation " + g}</h3><div class="gen-row">
      ${FAMILY.filter((p) => p.gen === g).sort((a, b) => a.x - b.x).map((p) => `
        <div class="mcard" data-id="${p.id}"><img src="${photoOf(p)}" alt="" />
        <div><b>${esc(p.name)}</b><small>${esc(p.role || "Member")} · ${p.born ?? "?"}${p.died ? "–" + p.died : ""}</small></div>
        <button class="mini admin-only" data-edit="${p.id}" title="Edit">✎</button></div>`).join("")}
    </div></div>`).join("");
  $$("#genList .mcard").forEach((el) => el.addEventListener("click", (e) => {
    if (e.target.closest("[data-edit]")) { openMemberForm(el.dataset.id); return; }
    go("home"); select(el.dataset.id, true);
  }));

  $("#faceGrid").innerHTML = FAMILY.map((p) => `
    <figure data-id="${p.id}"><img src="${largeOf(p)}" alt="${esc(p.name)}" /><figcaption>${esc(p.name)}<span>${esc(p.role || "")}</span></figcaption></figure>`).join("");
  $$("#faceGrid figure").forEach((el) => el.addEventListener("click", () => { go("home"); select(el.dataset.id, true); }));

  $("#tlFull").innerHTML = timelineEvents().sort((a, b) => b[0] - a[0]).map(([y, t]) => `<li><b>${y}</b>${esc(t)}</li>`).join("");

  const items = [];
  FAMILY.filter((p) => p.bornFull && !p.died).forEach((p) => {
    const d = new Date(p.bornFull);
    if (!isNaN(d)) items.push({ d: d.getDate(), m: d.toLocaleString("en", { month: "short" }), t: `${firstName(p)}'s birthday`, s: `Born ${p.bornFull}` });
  });
  items.push({ d: 26, m: "Aug", t: "Onam with the family", s: "Tharavad, Thalassery" }, { d: 25, m: "Dec", t: "Family trip", s: "Yearly beach trip" }, { d: 1, m: "Jan", t: "New Year get-together", s: "Together Always" });
  FAMILY.filter((p) => p.died).forEach((p) => items.push({ d: "🕯️", m: p.died, t: `Remembering ${p.name}`, s: `${p.born} – ${p.died}` }));
  $("#calGrid").innerHTML = items.map((i) => `<div class="cal-item"><div class="cal-date"><b>${i.d}</b><small>${i.m}</small></div><p>${esc(i.t)}<br><small>${esc(i.s)}</small></p></div>`).join("");
}

function renderMemories(personId) {
  const list = personId ? MEMORIES.filter((m) => m.people.includes(personId)) : MEMORIES;
  const who = byId(personId);
  $("#memFilterNote").innerHTML = personId
    ? `Memories with <b>${esc(who?.short)}</b> · <a href="#" id="clearMem" style="color:#f2c66b">show all</a>`
    : "Moments we never want to forget.";
  $("#memGrid").innerHTML = list.length ? list.map((m) => `
    <figure data-i="${MEMORIES.indexOf(m)}"><img src="${src(m.img)}" alt="${esc(m.title)}" /><figcaption>${esc(m.title)}<span>${m.date}</span></figcaption></figure>`).join("")
    : `<p class="muted">No memories with ${esc(who?.short)} yet.</p>`;
  $$("#memGrid figure").forEach((el) => el.addEventListener("click", () => openLightbox(MEMORIES[el.dataset.i])));
  const c = $("#clearMem"); if (c) c.onclick = (e) => { e.preventDefault(); renderMemories(); };
}
function openLightbox(m) {
  $("#lbImg").src = src(m.img);
  const names = m.people.map(byId).filter(Boolean).map(firstName).join(", ");
  $("#lbCap").innerHTML = `<b>${esc(m.title)}</b> · ${m.date}${names ? `<br><small class="muted">With ${esc(names)}</small>` : ""}`;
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
  if (view === "messages") $("#msgBadge").classList.add("hide");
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
  const match = (p, q) => (p.name + " " + p.short + " " + (p.role || "")).toLowerCase().includes(q);
  const render = () => {
    const q = input.value.trim().toLowerCase();
    $$(".person").forEach((el) => el.classList.toggle("dim", !!q && !match(byId(el.dataset.id), q)));
    if (!q) { list.classList.remove("show"); return; }
    results = FAMILY.filter((p) => match(p, q));
    idx = 0;
    list.innerHTML = results.length
      ? results.map((p, i) => `<li data-id="${p.id}" class="${i === 0 ? "sel" : ""}"><img src="${photoOf(p)}" alt="" /><div>${esc(p.name)}<br><small>${esc(p.role || "")} · ${p.born ?? ""}</small></div></li>`).join("")
      : `<li><small>No family member found</small></li>`;
    list.classList.add("show");
    $$("li[data-id]", list).forEach((li) => li.addEventListener("mousedown", (e) => { e.preventDefault(); pick(li.dataset.id); }));
  };
  const pick = (id) => {
    go("home"); select(id, true);
    const el = $(`.person[data-id="${id}"]`);
    if (el) { el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit"); el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); }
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
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); input.focus(); }
  });
}

/* =========================================================
   SIGN IN / SIGN OUT
   ========================================================= */
function applySession() {
  document.body.classList.toggle("is-admin", isAdmin());
  const me = session?.id ? byId(session.id) : null;
  $("#roleLabel").textContent = isAdmin() ? "Family Admin" : "Signed in as";
  $("#roleIcon").textContent = isAdmin() ? "👑" : "🙂";
  $("#adminName").textContent = me ? firstName(me) : session?.name || "";
  $("#meImg").src = me ? photoOf(me) : initialsAvatar(session?.name || "?");
}

// The admin sign-in is hidden; it only appears at  /admin  (or ?admin)
const ADMIN_URL = /[?&]admin\b/.test(location.search) || /\/admin\/?$/.test(location.pathname);
function cleanAdminUrl() {
  if (!ADMIN_URL) return;
  history.replaceState(null, "", location.pathname.replace(/admin\/?$/, "") + location.hash);
}

function setupLogin() {
  const overlay = $("#login");
  const showTab = (t) => {
    $("#memberLogin").hidden = t !== "member";
    $("#adminLogin").hidden = t !== "admin";
    $("#loginErr").textContent = "";
  };
  const fillNames = () => ($("#memberNames").innerHTML = FAMILY.filter((p) => !p.died && p.id !== CONFIG.adminId).map((p) => `<option value="${esc(p.name)}"></option>`).join(""));
  fillNames();

  const finishLogin = (msg) => {
    overlay.classList.remove("show");
    $("#memberLogin").reset(); $("#adminLogin").reset();
    applySession(); buildPanels(); renderVisitors(); renderChat();
    select(session.id && byId(session.id) ? session.id : CONFIG.rootId);
    toast(msg);
  };
  $("#memberLogin").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const name = f.mname.value.trim();
    if (!name) return;
    const match = FAMILY.find((p) => [p.name, p.short].some((n) => n.toLowerCase() === name.toLowerCase()));
    session = { type: "member", id: match?.id || null, name: match?.name || name, relation: f.mrel.value.trim(), phone: f.mphone.value.trim(), email: f.memail.value.trim(), at: Date.now() };
    store.set("of-session", session);
    const visitors = store.get("of-visitors", []);
    visitors.unshift({ ...session }); store.set("of-visitors", visitors.slice(0, 50));
    finishLogin(`Welcome, ${session.name.split(" ")[0]}! 💛`);
  });
  $("#adminLogin").addEventListener("submit", (e) => {
    e.preventDefault();
    if (hash("family:" + e.target.pin.value.trim()) !== pinHash()) { $("#loginErr").textContent = "Wrong PIN. Try again."; e.target.pin.select(); return; }
    session = { type: "admin", id: byId(CONFIG.adminId) ? CONFIG.adminId : null, name: byId(CONFIG.adminId)?.name || CONFIG.adminName, at: Date.now() };
    store.set("of-session", session);
    cleanAdminUrl();
    finishLogin("Signed in as admin 👑");
  });
  $("#logoutBtn").onclick = () => {
    session = null; store.del("of-session");
    applySession(); fillNames(); showTab("member");
    $("#memberModal").open && $("#memberModal").close();
    overlay.classList.add("show");
  };
  session = store.get("of-session", null);
  if (session && session.type === "member" && session.id && !byId(session.id)) session.id = null;
  if (ADMIN_URL) {
    if (isAdmin()) cleanAdminUrl();
    else { showTab("admin"); overlay.classList.add("show"); setTimeout(() => $("#adminLogin [name=pin]").focus(), 50); }
  } else {
    showTab("member");
    if (!session) overlay.classList.add("show");
  }
  $("#toMember").onclick = (e) => { e.preventDefault(); cleanAdminUrl(); showTab("member"); if (session) overlay.classList.remove("show"); };
  applySession();
}

/* =========================================================
   ADD / EDIT MEMBER (admin only)
   ========================================================= */
let editingId = null;
let pendingPhoto;

function resizeImage(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const max = 360, r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL("image/jpeg", 0.82));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

function openMemberForm(id) {
  if (!isAdmin()) return;
  editingId = id || null;
  pendingPhoto = undefined;
  const p = id ? byId(id) : {};
  const f = $("#memberForm");
  f.reset();
  $("#mfTitle").textContent = id ? `Edit ${p.name}` : "Add Family Member";
  $("#mfSave").textContent = id ? "Save" : "Add to tree";
  $("#mfDelete").hidden = !id || id === CONFIG.rootId;

  const others = FAMILY.filter((q) => q.id !== id);
  const couples = [], seen = new Set();
  others.forEach((q) => {
    const s = spouseOf(q);
    if (s && s.id !== id && !seen.has(s.id)) { couples.push([q, s]); seen.add(q.id); }
  });
  $("#mfParents").innerHTML = `<option value="">— none (top of a branch) —</option>` +
    `<optgroup label="Couples">${couples.map(([a, b]) => `<option value="${a.id},${b.id}">${esc(a.name)} &amp; ${esc(b.name)}</option>`).join("")}</optgroup>` +
    `<optgroup label="One parent">${others.map((q) => `<option value="${q.id}">${esc(q.name)}</option>`).join("")}</optgroup>`;
  $("#mfSpouse").innerHTML = `<option value="">— none —</option>` +
    others.filter((q) => !q.spouse || q.spouse === id).map((q) => `<option value="${q.id}">${esc(q.name)}</option>`).join("");

  f.name.value = p.name || "";
  f.short.value = p.short && p.short !== p.name ? p.short : "";
  f.role.value = p.role || "";
  f.born.value = p.born || "";
  f.bornFull.value = p.bornFull || "";
  f.died.value = p.died || "";
  f.phone.value = p.phone || ""; f.email.value = p.email || "";
  f.address.value = p.address || ""; f.about.value = p.about || "";
  if (p.parents) {
    const v = p.parents.join(","), rev = p.parents.slice().reverse().join(",");
    const opt = [...$("#mfParents").options].find((o) => o.value === v || o.value === rev);
    $("#mfParents").value = opt ? opt.value : p.parents[0];
  }
  $("#mfSpouse").value = p.spouse || "";
  $("#mfPreview").src = id ? photoOf(p) : initialsAvatar("?");
  $("#memberModal").showModal();
}

function setupMemberForm() {
  const f = $("#memberForm"), modal = $("#memberModal");
  f.photo.addEventListener("change", async () => {
    const file = f.photo.files[0]; if (!file) return;
    try { pendingPhoto = await resizeImage(file); $("#mfPreview").src = pendingPhoto; }
    catch { toast("Couldn't read that image"); }
  });
  f.name.addEventListener("input", () => { if (!editingId && pendingPhoto === undefined) $("#mfPreview").src = initialsAvatar(f.name.value || "?"); });
  $("#mfCancel").onclick = () => modal.close();
  $("#mfDelete").onclick = () => {
    const p = byId(editingId);
    if (!p || !confirm(`Remove ${p.name} from the family tree?`)) return;
    FAMILY = FAMILY.filter((q) => q.id !== p.id);
    saveFamily(); modal.close(); refreshAll(CONFIG.rootId);
    toast(`${p.name} removed`);
  };
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const name = f.name.value.trim(); if (!name) return;
    let p = editingId ? byId(editingId) : null;
    const isNew = !p;
    if (!p) {
      let id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "member";
      while (byId(id)) id += "-2";
      p = { id }; FAMILY.push(p);
    }
    const num = (v) => (String(v).trim() === "" ? undefined : parseInt(v, 10));
    Object.assign(p, {
      name, short: f.short.value.trim() || name, role: f.role.value.trim() || "Family Member",
      born: num(f.born.value), died: num(f.died.value), bornFull: f.bornFull.value.trim() || undefined,
      phone: f.phone.value.trim(), email: f.email.value.trim(), address: f.address.value.trim(), about: f.about.value.trim(),
    });
    if (pendingPhoto) { p.photo = pendingPhoto; delete p.large; }
    const pv = $("#mfParents").value;
    if (pv) p.parents = pv.split(","); else delete p.parents;
    const old = spouseOf(p);
    const sv = $("#mfSpouse").value;
    if (old && old.id !== sv) delete old.spouse;
    if (sv) { p.spouse = sv; byId(sv).spouse = p.id; } else delete p.spouse;
    const isAncestor = (anc, q, d = 0) => !!q && d < 40 && parentsOf(q).some((r) => r.id === anc || isAncestor(anc, r, d + 1));
    if (p.parents && p.parents.some((pid) => pid === p.id || isAncestor(p.id, byId(pid)))) { delete p.parents; toast("Those parents would create a loop — parents removed"); }
    Object.keys(p).forEach((k) => (p[k] === undefined || p[k] === "") && delete p[k]);
    if (!saveFamily()) return;
    modal.close();
    refreshAll(p.id);
    toast(isNew ? `${p.name} added to the tree 🌱` : "Saved ✓");
  });
  $("#editBtn").onclick = () => openMemberForm(selected);
  $("#penBtn").onclick = () => openMemberForm(selected);
  $$("[data-add-member]").forEach((b) => (b.onclick = (e) => { e.preventDefault(); openMemberForm(null); }));
}

function refreshAll(sel) {
  normalize();
  buildCards(); buildPanels(); applySession();
  select(sel || selected);
  renderVisitors();
}

/* =========================================================
   CHAT
   ========================================================= */
const seedMsgs = [];
const myChatKey = () => (session?.id ? session.id : "guest:" + (session?.name || "Guest"));
function renderChat() {
  const msgs = store.get("of-chat", seedMsgs);
  const log = $("#chatLog");
  log.innerHTML = msgs.map((m) => {
    const p = byId(m.from);
    const nm = p ? p.short : String(m.from).replace(/^guest:/, "");
    const pic = p ? photoOf(p) : initialsAvatar(nm);
    return `<div class="msg ${m.from === myChatKey() ? "mine" : ""}"><img src="${pic}" alt="" /><p><small>${esc(nm)} · ${esc(m.time)}</small>${esc(m.t)}</p></div>`;
  }).join("");
  log.scrollTop = log.scrollHeight;
}
function setupChat() {
  renderChat();
  $("#chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = $("#chatInput").value.trim(); if (!v || !session) return;
    const msgs = store.get("of-chat", seedMsgs);
    msgs.push({ from: myChatKey(), t: v, time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) });
    store.set("of-chat", msgs.slice(-200)); $("#chatInput").value = ""; renderChat();
  });
}

/* =========================================================
   SETTINGS
   ========================================================= */
const settings = store.get("of-settings", { tilt: true, years: true });
function renderVisitors() {
  const v = store.get("of-visitors", []);
  $("#visitorList").innerHTML = v.length
    ? v.map((s) => `<li><b>${esc(s.name)}</b>${s.relation ? " · " + esc(s.relation) : ""}${s.phone ? " · " + esc(s.phone) : ""}${s.email ? " · " + esc(s.email) : ""}<br><small>${new Date(s.at).toLocaleString()}</small></li>`).join("")
    : `<li class="muted">No member sign-ins on this device yet.</li>`;
}
function setupSettings() {
  $("#setTilt").checked = settings.tilt;
  $("#setYears").checked = settings.years;
  document.body.classList.toggle("hide-years", !settings.years);
  const save = () => store.set("of-settings", settings);
  $("#setTilt").onchange = (e) => { settings.tilt = e.target.checked; save(); };
  $("#setYears").onchange = (e) => { settings.years = e.target.checked; save(); document.body.classList.toggle("hide-years", !settings.years); drawLinks(); };

  $("#pinForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const f = e.target;
    if (hash("family:" + f.oldPin.value.trim()) !== pinHash()) return toast("Current PIN is wrong");
    const np = f.newPin.value.trim();
    if (np.length < 4) return toast("New PIN needs at least 4 characters");
    store.set("of-pin", hash("family:" + np)); f.reset();
    toast("PIN changed — export family.json to use it on every device");
  });
  $("#exportBtn").onclick = () => {
    const data = { version: 1, exported: new Date().toISOString(), adminPinHash: pinHash(), family: FAMILY.map(({ x, y, gen, ...rest }) => rest) };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = "family.json"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast("family.json downloaded");
  };
  $("#importInput").onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.family)) throw new Error();
      FAMILY = data.family; if (data.adminPinHash) store.set("of-pin", data.adminPinHash);
      saveFamily(); refreshAll(CONFIG.rootId); toast("Family imported ✓");
    } catch { toast("That file isn't a valid family.json"); }
    e.target.value = "";
  };
  $("#discardBtn").onclick = () => {
    if (!confirm("Discard members you added or edited on this device?")) return;
    store.del("of-family"); toast("Local changes discarded — reloading…"); setTimeout(() => location.reload(), 700);
  };
  $("#clearVisitors").onclick = () => { store.del("of-visitors"); renderVisitors(); };
}

/* =========================================================
   ZOOM – zoom the tree out to see everyone, or in for detail
   ========================================================= */
const ZOOM = { min: 0.15, max: 1.6, step: 0.1, z: 1 };
function setZoom(z) {
  const sc = $(".stage-scroll"), stage = $("#stage");
  z = Math.round(Math.min(ZOOM.max, Math.max(ZOOM.min, z)) * 100) / 100;
  // keep the middle of the view in the middle while zooming
  const cx = (sc.scrollLeft + sc.clientWidth / 2) / Math.max(1, sc.scrollWidth);
  ZOOM.z = z;
  stage.style.setProperty("--zoom", z);
  $("#zoomPct").textContent = Math.round(z * 100) + "%";
  $("#zoomOut").disabled = z <= ZOOM.min;
  $("#zoomIn").disabled = z >= ZOOM.max;
  sc.scrollLeft = cx * sc.scrollWidth - sc.clientWidth / 2;
}
function fitZoom() {
  const sc = $(".stage-scroll"), stage = $("#stage");
  const cs = getComputedStyle(sc);
  const availW = sc.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const availH = sc.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const z = Math.min(1, availW / stage.offsetWidth, availH / stage.offsetHeight);
  setZoom(Math.floor(z * 100) / 100);
}
function setupZoom() {
  $("#zoomOut").onclick = () => setZoom(ZOOM.z - ZOOM.step);
  $("#zoomIn").onclick = () => setZoom(ZOOM.z + ZOOM.step);
  $("#zoomPct").onclick = () => setZoom(1);
  $("#zoomFit").onclick = fitZoom;
  // Ctrl / ⌘ + mouse wheel (or trackpad pinch) zooms the tree
  $(".stage-scroll").addEventListener("wheel", (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    setZoom(ZOOM.z * (e.deltaY > 0 ? 0.9 : 1.1));
  }, { passive: false });
  setZoom(1);
}

/* =========================================================
   INTRO ANIMATION – people appear generation by generation,
   then the golden lines grow from parents to children
   ========================================================= */
let introTimer;
function playIntro() {
  const stage = $("#stage");
  const order = FAMILY.slice().sort((a, b) => a.gen - b.gen || a.x - b.x);
  const seen = {};
  order.forEach((p) => {
    const n = (seen[p.gen] = (seen[p.gen] || 0) + 1) - 1;
    const el = $(`#cards .person[data-id="${CSS.escape(p.id)}"]`);
    if (el) el.style.setProperty("--d", ((p.gen - 1) * 0.35 + n * 0.05).toFixed(2) + "s");
  });
  stage.classList.remove("intro");
  void stage.offsetWidth; // restart the animation
  stage.classList.add("intro");
  const maxGen = Math.max(1, ...FAMILY.map((p) => p.gen || 1));
  clearTimeout(introTimer);
  introTimer = setTimeout(() => stage.classList.remove("intro"), 2200 + maxGen * 350);
}

/* =========================================================
   BIG TREE – the tree fills the whole screen
   ========================================================= */
let zoomBeforeFull = 1;
const isFull = () => document.body.classList.contains("tree-full");
function fitIfWide() {
  const sc = $(".stage-scroll"), stage = $("#stage");
  if (stage.offsetWidth > sc.clientWidth || stage.offsetHeight > sc.clientHeight) fitZoom(); else setZoom(1);
}
function openFull() {
  if (isFull()) return;
  zoomBeforeFull = ZOOM.z;
  history.pushState({ treeFull: true }, "");
  document.body.classList.add("tree-full");
  $("#treeFull").textContent = "✕";
  $("#treeFull").title = "Close big tree"; $("#treeFull").setAttribute("aria-label", "Close big tree");
  setZoom(1);
  requestAnimationFrame(() => { relayout(); fitIfWide(); playIntro(); });
}
function exitFull() {
  if (!isFull()) return;
  $("#fullInfo").hidden = true;
  document.body.classList.add("tree-closing");
  setTimeout(() => {
    document.body.classList.remove("tree-full", "tree-closing");
    $("#treeFull").textContent = "⛶";
    $("#treeFull").title = "Open big tree"; $("#treeFull").setAttribute("aria-label", "Open big tree");
    requestAnimationFrame(() => { relayout(); setZoom(zoomBeforeFull); });
  }, 260);
}
function closeFull() { history.state?.treeFull ? history.back() : exitFull(); }
function showFullInfo(p) {
  if (!isFull() || !p) return;
  $("#fiPhoto").src = photoOf(p);
  $("#fiName").textContent = p.name;
  $("#fiMeta").textContent = [p.role, years(p)].filter(Boolean).join(" · ");
  const box = $("#fullInfo");
  box.hidden = false; box.style.animation = "none"; void box.offsetWidth; box.style.animation = "";
}
function setupFull() {
  $("#treeFull").onclick = () => (isFull() ? closeFull() : openFull());
  $("#fiOpen").onclick = () => { const id = selected; closeFull(); setTimeout(() => select(id, true), 320); };
  window.addEventListener("popstate", () => { if (isFull()) exitFull(); });
  // tap empty space in the big tree to hide the person card
  $("#stage").addEventListener("click", (e) => { if (isFull() && !e.target.closest(".person")) $("#fullInfo").hidden = true; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isFull()) closeFull(); });
  // double-click empty sky to open the big tree
  $("#stage").addEventListener("dblclick", (e) => { if (!e.target.closest(".person") && !isFull()) openFull(); });
}

/* =========================================================
   START
   ========================================================= */
async function loadFamily() {
  let fromFile = null;
  try {
    const r = await fetch("family.json", { cache: "no-store" });
    if (r.ok) {
      const data = await r.json();
      if (data.adminPinHash) CONFIG.adminPinHash = data.adminPinHash;
      if (Array.isArray(data.family) && data.family.length) fromFile = data.family;
    }
  } catch {}
  // Drop copies of the old sample family saved in this browser
  if (store.get("of-data-version", 0) !== CONFIG.dataVersion) {
    store.del("of-family"); store.del("of-chat");
    store.set("of-data-version", CONFIG.dataVersion);
  }
  const local = store.get("of-family", null);
  if (Array.isArray(local) && local.length) return local;
  return fromFile || JSON.parse(JSON.stringify(BASE_FAMILY));
}

async function init() {
  FAMILY = await loadFamily();
  normalize();
  buildScene();
  buildCards();
  setupLogin();
  buildPanels();
  renderMemories();
  select(session?.id && byId(session.id) ? session.id : CONFIG.rootId);
  setupTilt();
  setupZoom();
  setupFull();
  playIntro();
  setupSearch();
  setupMemberForm();
  setupChat();
  setupSettings();
  renderVisitors();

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
  $("#bellBtn").onclick = (e) => { e.stopPropagation(); $("#meMenu").classList.remove("show"); $("#notif").classList.toggle("show"); $("#bellBtn").classList.add("read"); };
  document.addEventListener("click", (e) => { if (!e.target.closest("#notif")) $("#notif").classList.remove("show"); });
  // profile picture menu: who is signed in, my profile, log out
  const meMenu = $("#meMenu");
  const closeMeMenu = () => { meMenu.classList.remove("show"); $("#meBtn").setAttribute("aria-expanded", "false"); };
  $("#meBtn").onclick = (e) => {
    e.stopPropagation();
    $("#notif").classList.remove("show");
    const inTree = !!(session?.id && byId(session.id));
    $("#meWho").textContent = session ? session.name + (session.type === "admin" ? " (admin)" : session.relation ? " (" + session.relation + ")" : "") : "—";
    $("#meProfile").hidden = !inTree;
    const open = meMenu.classList.toggle("show");
    $("#meBtn").setAttribute("aria-expanded", String(open));
  };
  $("#meProfile").onclick = () => { closeMeMenu(); go("home"); select(session.id, true); };
  $("#meLogout").onclick = () => { closeMeMenu(); $("#logoutBtn").click(); };
  document.addEventListener("click", (e) => { if (!e.target.closest("#meMenu")) closeMeMenu(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMeMenu(); });
  $("#menuBtn").onclick = () => $("#sidebar").classList.toggle("open");

  let lastW = 0;
  new ResizeObserver(() => { const w = $("#stage").offsetWidth; if (Math.abs(w - lastW) > 2) { lastW = w; relayout(); } else drawLinks(); }).observe($("#stage"));
  window.addEventListener("load", drawLinks);
  go((location.hash || "#home").slice(1));
  const sc = $(".stage-scroll");
  requestAnimationFrame(() => (sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2));
}

init();
