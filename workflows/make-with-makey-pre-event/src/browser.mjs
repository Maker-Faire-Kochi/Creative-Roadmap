// Runs inside the render page (headless Chrome). The page is plain HTML and CSS (src/compose.mjs writes it); this
// module does the three things CSS can't:
//   1. Studio Sans: every <canvas data-studio> (a callout or a CTA, nothing else) is lettered by the Poster Studio's
//      own engine (layoutTreatment / appendTreatmentArtwork / drawPosterScene, air mode, font "original"), unmodified.
//   2. Fit: every [data-fit] text is set at the largest size (one size per element) that fits its box.
//   3. QA: measures what was drawn and returns every problem (overflow, collisions, the logo, Makey, type roles).
import { layoutTreatment, appendTreatmentArtwork } from "/studio/src/treatment.js";
import { drawPosterScene } from "/studio/src/scene.js";

const CH = 0.74; // Studio Sans: average letter width per row height (design-system/type/studio-sans.md)
const GAP = 0.55; // a word gap, in letters (the carousels' Studio track uses 0.32 of a row; this reads as a space at poster scale)
const MARKS = new Set([".", ",", ":", "’", "'"]);
const disc = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const tail = (cx, cy, r) => `M${cx + 0.98 * r} ${cy}L${cx + 0.25 * r} ${cy + 2.1 * r}L${cx - 0.55 * r} ${cy + 1.9 * r}L${cx - 0.3 * r} ${cy + 0.2 * r}Z`;
/** Punctuation the studio's air mode doesn't draw, as marks a letter stroke wide (as the motion posters draw them). */
function mark(c) {
  const r = Math.min(c.h * 0.11, c.w * 0.7), cx = c.x + c.w / 2, low = c.y + c.h - r * 1.9, high = c.y + r;
  if (c.char === ".") return [disc(cx, c.y + c.h - r, r)];
  if (c.char === ",") return [disc(cx, low, r), tail(cx, low, r)];
  if (c.char === ":") return [disc(cx, c.y + c.h * 0.36, r), disc(cx, c.y + c.h - r, r)];
  if (c.char === "’" || c.char === "'") return [disc(cx, high, r), tail(cx, high, r)];
  return [];
}

/** Letters one Studio Sans canvas at loop phase `phase` (seconds / 8, the Studio's own loop). */
function drawStudio(el, phase) {
  const lines = el.dataset.studio.split("\n"), box = el.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1, maxH = parseFloat(el.dataset.maxh || box.height), tall = parseFloat(el.dataset.tall || 1.25);
  // A row's width in letters: its letters plus a real word gap (GAP letters) between words. The Studio's stack layout
  // closes word spaces up ("MAKEWITH"), so each word is laid out in its own cell (below).
  const letters = (l) => l.replace(/ /g, "").length + GAP * (l.split(" ").length - 1);
  let w = box.width; const longest = Math.max(...lines.map(letters));
  // Row height from the longest row at the Studio's letter width, made taller by the track's `tall` (the Studio's
  // letters stretch to their cell); capped by the box. Every row fills the width, as in the Studio.
  const rowH = Math.min((w / (longest * CH)) * tall, maxH / (lines.length * 1.06));
  // When the height is what limits, narrow the block to keep the letters' proportions (the Studio would stretch them).
  w = Math.min(w, (rowH / tall) * longest * CH * 1.04);
  const h = rowH * lines.length * 1.06;
  el.style.width = `${w}px`; el.style.height = `${h}px`;
  // A CTA plate hugs its letters.
  const plate = el.closest(".plate[data-shrink]");
  if (plate) { const cs = getComputedStyle(plate); plate.style.width = `${w + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)}px`; }
  el.width = Math.round(w * dpr); el.height = Math.round(h * dpr);
  const g = el.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const scene = { width: w, height: h, background: "rgba(0,0,0,0)", ops: [] };
  lines.forEach((line, r) => {
    // Every row fills the width; its words share it by their letter count, with one word gap between them.
    const words = line.split(" "), unit = w / letters(line);
    let x = 0;
    words.forEach((word, k) => {
      const rect = { x, y: r * rowH * 1.06, w: word.length * unit, h: rowH };
      const L = layoutTreatment(word, rect, "air", phase + (r * 0.37 + k * 0.21) % 1, 1, { font: "original", layout: "stack" }, "smooth");
      const marks = L.cells.filter((c) => MARKS.has(c.char));
      L.cells = L.cells.filter((c) => !marks.includes(c));
      for (const row of L.rows) row.cells = L.cells.filter((c) => c.row === row.index);
      appendTreatmentArtwork(scene, L, { fg: el.dataset.fg, bg: el.dataset.bg || "rgba(0,0,0,0)" }, rect);
      for (const m of marks) for (const d of mark(m)) scene.ops.push({ kind: "path", d, fill: el.dataset.fg });
      x += rect.w + GAP * unit;
    });
  });
  drawPosterScene(g, scene);
}

/** Largest font size (px, whole) at which the element's text fits its own box without overflow. */
function fit(el) {
  const max = parseFloat(el.dataset.fit), min = parseFloat(el.dataset.min || 12);
  let lo = min, hi = max;
  const fits = (s) => { el.style.fontSize = `${s}px`; return el.scrollHeight <= el.clientHeight + 0.5 && el.scrollWidth <= el.clientWidth + 0.5; };
  if (fits(hi)) return hi;
  while (hi - lo > 0.5) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
  fits(Math.floor(lo));
  return Math.floor(lo);
}

/** fonts: the direction's faces as CSS font shorthands; loaded up front so a face the page doesn't use is still checked. */
export async function setup(phase = 0, fonts = []) {
  await Promise.all(fonts.map((f) => document.fonts.load(f)));
  await document.fonts.ready;
  for (const img of document.images) await img.decode().catch(() => {});
  for (const el of document.querySelectorAll("[data-fit]")) fit(el);
  for (const el of document.querySelectorAll("canvas[data-studio]")) drawStudio(el, phase);
  // Malayalam sits beside its CTA at the CTA's height: equal presence.
  for (const el of document.querySelectorAll("[data-match]")) el.style.height = `${document.getElementById(el.dataset.match).getBoundingClientRect().height}px`;
  // Studio canvases change their own height; fit again what shares their column.
  for (const el of document.querySelectorAll("[data-fit]")) fit(el);
  for (const el of document.querySelectorAll("[data-hug]")) { el.style.height = "auto"; el.style.height = `${Math.ceil(el.scrollHeight) + 2}px`; }
  for (const img of document.querySelectorAll("img[data-art]")) placeArt(img);
  // Pictures compared side by side (the difference frame) are drawn at one figure height: the smaller one sets it.
  const groups = {};
  for (const img of document.querySelectorAll("img[data-same]")) (groups[img.dataset.same] ??= []).push(img);
  for (const list of Object.values(groups)) {
    const h = Math.min(...list.map((i) => parseFloat(i.dataset.figure || 1) * i.getBoundingClientRect().height));
    for (const i of list) { const k = h / (parseFloat(i.dataset.figure || 1) * i.getBoundingClientRect().height); if (k < 0.999) { i.dataset.fill = String(parseFloat(i.dataset.fill || 1) * k); placeArt(i); } }
  }
  // Speech bubble tails point at Makey's head (the top centre of the art they name).
  for (const t of document.querySelectorAll("[data-tail]")) placeTail(t);
  for (const r of document.querySelectorAll("svg[data-route]")) placeRoute(r);
  placeLeaders();
}

/** Desk to faire: the cyan route between two placed elements, along their floor (or, data-mode mid, between their
 *  centres), with a dot at each end. Drawn behind them: the svg comes first in its row. */
function placeRoute(svg) {
  const host = svg.parentElement.getBoundingClientRect(), a = document.getElementById(svg.dataset.from)?.getBoundingClientRect(), b = document.getElementById(svg.dataset.to)?.getBoundingClientRect();
  if (!a || !b) return;
  const w = parseFloat(svg.dataset.w || 6), col = svg.dataset.colour, mid = svg.closest("[data-route-mid]") || svg.dataset.mode === "mid";
  const diag = svg.dataset.mode === "diag";
  const y = mid ? (a.top + a.bottom + b.top + b.bottom) / 4 - host.top : Math.max(a.bottom, b.bottom) - host.top - w * 0.5;
  const x0 = (a.left + a.right) / 2 - host.left, x1 = (b.left + b.right) / 2 - host.left;
  // diag: from one floor to the other (the desk near, the tent far), so the route rises toward the faire.
  const y0 = diag ? a.bottom - host.top - w : y, y1 = diag ? b.bottom - host.top - w : y;
  svg.setAttribute("width", host.width); svg.setAttribute("height", host.height);
  svg.innerHTML = `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>` +
    (svg.dataset.dots === "0" ? "" : [[x0, y0], [x1, y1]].map(([x, yy]) => `<circle cx="${x}" cy="${yy}" r="${w * 1.9}" fill="${col}"/>`).join(""));
}

/** Part labels (the explainer's, Problem first's fault tag): each label sits at its offset from the part on the
 *  still (data-ax/ay of the art named by data-anchor), kept inside its host's margin, and a leader joins it to a dot
 *  on the part. One svg[data-leaders] per host; the labels it serves are the anchored ones inside the same host. */
function placeLeaders() {
  for (const svg of document.querySelectorAll("svg[data-leaders]")) {
    const hostEl = svg.parentElement, host = hostEl.getBoundingClientRect(), pad = parseFloat(svg.dataset.pad ?? 72), col = svg.dataset.colour || "#222";
    let out = "";
    for (const l of hostEl.querySelectorAll(":scope > [data-anchor]")) {
      const r = document.getElementById(l.dataset.anchor).getBoundingClientRect();
      const px = r.left + r.width * parseFloat(l.dataset.ax) - host.left, py = r.top + r.height * parseFloat(l.dataset.ay) - host.top;
      const lw = l.offsetWidth, lh = l.offsetHeight;
      const x = Math.max(pad, Math.min(host.width - pad - lw, px + parseFloat(l.dataset.dx) - lw / 2)), y = Math.max(svg.dataset.clampY ? pad : -1e9, Math.min(svg.dataset.clampY ? host.height - pad - lh : 1e9, py + parseFloat(l.dataset.dy) - lh / 2));
      l.style.left = `${x}px`; l.style.top = `${y}px`;
      const ex = Math.max(x, Math.min(x + lw, px)), ey = py < y ? y : py > y + lh ? y + lh : y + lh / 2;
      const ring = svg.dataset.ring ? `<circle cx="${px}" cy="${py}" r="${svg.dataset.ring}" fill="none" stroke="${col}" stroke-width="4"/>` : "";
      out += `<line x1="${ex}" y1="${ey}" x2="${px}" y2="${py}" stroke="${col}" stroke-width="3"/>${ring}<circle cx="${px}" cy="${py}" r="10" fill="#fff" stroke="${col}" stroke-width="3"/>`;
    }
    svg.setAttribute("width", host.width); svg.setAttribute("height", host.height);
    svg.innerHTML = out;
  }
}

export function redraw(phase) { for (const el of document.querySelectorAll("canvas[data-studio]")) drawStudio(el, phase); }

/** Art is contained in its parent box at `fill`, aligned by ax/ay, at its own proportions (never stretched or flipped). */
function placeArt(img) {
  const box = img.parentElement.getBoundingClientRect(), ratio = img.naturalWidth / img.naturalHeight, fill = parseFloat(img.dataset.fill || 1);
  let w = box.width * fill, h = w / ratio;
  if (h > box.height * fill) { h = box.height * fill; w = h * ratio; }
  img.style.width = `${w}px`; img.style.height = `${h}px`;
  img.style.left = `${(box.width - w) * parseFloat(img.dataset.ax ?? 0.5)}px`;
  img.style.top = `${(box.height - h) * parseFloat(img.dataset.ay ?? 1)}px`;
}

/** A speech bubble's tail: from the bubble edge that faces Makey (bottom or left) to just short of Makey's head. */
function placeTail(svg) {
  const b = svg.parentElement.getBoundingClientRect(), t = document.getElementById(svg.dataset.tail)?.getBoundingClientRect();
  if (!t) return;
  const sw = parseFloat(svg.querySelector("path").getAttribute("stroke-width") || 3);
  const hx = t.left + t.width * parseFloat(svg.dataset.tx || 0.5) - b.left, hy = t.top + t.height * parseFloat(svg.dataset.ty || 0.16) - b.top;
  const base = Math.min(110, b.height * 0.42, b.width * 0.3), inset = sw / 2 + 0.5;
  let d;
  if (hy < 0) { // the speaker is above (a subtitle bubble over footage): the tail leaves the top edge
    const x0 = Math.max(b.width * 0.12, Math.min(b.width * 0.88 - base, hx - base * 0.6));
    const bx = x0 + base / 2, dx = hx - bx, dy = hy + 20, len = Math.hypot(dx, dy) || 1, L = Math.min(90, len);
    const tip = [bx + (dx / len) * L, (dy / len) * L];
    d = `M${x0} ${inset}L${tip[0]} ${tip[1]}L${x0 + base} ${inset}`;
  } else if (hy > b.height) { // Makey is below: the tail leaves the bottom edge
    const x0 = Math.max(b.width * 0.12, Math.min(b.width * 0.88 - base, hx - base * 0.6));
    // A short wedge toward the head: at most 90 px long, and it stops short of Makey.
    const bx = x0 + base / 2, dx = hx - bx, dy = hy - 20 - b.height, len = Math.hypot(dx, dy) || 1, L = Math.min(90, len);
    const tip = [bx + (dx / len) * L, b.height + (dy / len) * L];
    d = `M${x0} ${b.height - inset}L${tip[0]} ${tip[1]}L${x0 + base} ${b.height - inset}`;
  } else { // Makey is to the left: the tail leaves the left edge
    const y0 = Math.max(b.height * 0.2, Math.min(b.height * 0.8 - base, hy - base * 0.5));
    // The tip stops a little short of the head, never on Makey.
    const tip = [Math.min(-24, hx + 26), hy];
    d = `M${inset} ${y0}L${tip[0]} ${tip[1]}L${inset} ${y0 + base}`;
  }
  svg.setAttribute("width", b.width); svg.setAttribute("height", b.height);
  svg.querySelector("path").setAttribute("d", d);
}

/** Problems with the drawn page; [] when it passes. `rules` comes from compose.mjs (safe area, allowed fonts). */
export function qa(rules) {
  const problems = [], W = document.documentElement.clientWidth, H = document.documentElement.clientHeight;
  const els = [...document.querySelectorAll("[data-qa]")];
  const box = (el) => el.getBoundingClientRect();
  const name = (el) => `${el.dataset.qa}${el.id ? `#${el.id}` : ""}`;
  for (const el of els) {
    const r = box(el), role = el.dataset.qa;
    if (r.width < 1 || r.height < 1) { problems.push(`${name(el)}: not drawn`); continue; }
    // Inside the page and its margin (the logo must never be cropped); text and logo inside the safe area.
    if ((r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5) && !(role === "art" && el.closest("[data-clip]"))) problems.push(`${name(el)}: leaves the page`);
    if (!["art", "frame", "card", "footage", "tiles", "seal"].includes(role)) {
      const s = rules.safe;
      if (r.top < s.top - 0.5 || r.bottom > H - s.bottom + 0.5 || r.left < s.side - 0.5 || r.right > W - s.side + 0.5) problems.push(`${name(el)}: outside the safe area (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)})`);
    }
    // A highlight cover is shown as a circle: nothing that matters may sit outside it.
    if (rules.circle && ["callout", "cta", "head", "body", "label", "ml", "logo", "art"].includes(role)) {
      const { cx, cy, r: R } = rules.circle, k = role === "art" ? (el.closest("[data-clip]") ? 0.5 : 0.12) : 0;
      const xs = [r.left + r.width * k, r.right - r.width * k], ys = [r.top + r.height * k, r.bottom - r.height * k];
      if (xs.some((x) => ys.some((y) => Math.hypot(x - cx, y - cy) > R + 0.5))) problems.push(`${name(el)}: outside the highlight circle`);
    }
    for (const z of rules.keepOut || []) if (["callout", "cta", "head", "body", "label", "ml", "logo"].includes(role) && r.left < z.x + z.w && r.right > z.x && r.top < z.y + z.h && r.bottom > z.y) problems.push(`${name(el)}: in the keep-out corner (${z.why})`);
    if (el.matches("[data-fit]") && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) problems.push(`${name(el)}: text overflows its box`);
    if (el.matches("[data-fit]")) {
      const size = parseFloat(getComputedStyle(el).fontSize), min = rules.minSize[role];
      if (min && size < min) problems.push(`${name(el)}: ${size}px is under the ${role} minimum of ${min}px`);
    }
    // Type roles: Studio Sans only on callouts and CTAs; every other text in its direction's faces.
    if (el.tagName === "CANVAS" && el.dataset.studio != null && !["callout", "cta"].includes(role)) problems.push(`${name(el)}: Studio Sans outside a callout or CTA`);
    if (["head", "body", "label", "ml"].includes(role)) {
      const fam = getComputedStyle(el).fontFamily.split(",")[0].replace(/["']/g, "").trim();
      if (!rules.fonts[role].includes(fam)) problems.push(`${name(el)}: ${fam} is not the ${role} face (${rules.fonts[role].join(" or ")})`);
      const weight = getComputedStyle(el).fontWeight;
      if (rules.weights[role] && !rules.weights[role].includes(weight)) problems.push(`${name(el)}: weight ${weight} is not the ${role} weight (${rules.weights[role].join(" or ")})`);
    }
    if (role === "logo") {
      const ratio = el.naturalWidth / el.naturalHeight, drawn = r.width / r.height;
      if (Math.abs(drawn / ratio - 1) > 0.01) problems.push(`${name(el)}: proportions changed (${drawn.toFixed(3)} vs ${ratio.toFixed(3)})`);
      if (getComputedStyle(el).filter !== "none" || getComputedStyle(el).mixBlendMode !== "normal") problems.push(`${name(el)}: logo filtered or blended`);
    }
    if (role === "art") {
      const m = new DOMMatrixReadOnly(getComputedStyle(el).transform === "none" ? undefined : getComputedStyle(el).transform);
      if (m.a < 0 || m.d < 0) problems.push(`${name(el)}: mirrored`);
    }
  }
  for (const f of rules.fontsLoaded) if (!document.fonts.check(f)) problems.push(`font not loaded: ${f}`);
  // Collisions: no two of these may touch, except a box and what it holds. Art may sit behind the ground panel it is
  // framed by (role frame), never on letters or the logo.
  const solid = els.filter((e) => ["callout", "cta", "head", "body", "label", "ml", "logo", "art", "bubble"].includes(e.dataset.qa));
  const gap = rules.gap;
  for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
    const a = solid[i], b = solid[j];
    if (a.contains(b) || b.contains(a)) continue;
    if (a.dataset.qaWith === b.id || b.dataset.qaWith === a.id) continue;
    // One scene: stills composed in depth (Desk to faire's route) may overlap each other, never letters or the logo.
    if (a.dataset.qa === "art" && b.dataset.qa === "art" && a.closest("[data-scene]") && a.closest("[data-scene]") === b.closest("[data-scene]")) continue;
    const p = box(a), q = box(b), g = a.dataset.qa === "logo" || b.dataset.qa === "logo" ? gap.logo : gap.any;
    const ox = Math.min(p.right, q.right) - Math.max(p.left, q.left) + g, oy = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) + g;
    if (ox > 0.5 && oy > 0.5) problems.push(`${name(a)} and ${name(b)} collide (need ${g}px clear)`);
  }
  return problems;
}
