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
const MARKS = new Set([".", ",", ":", "’", "'", "?"]);
const disc = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const tail = (cx, cy, r) => `M${cx + 0.98 * r} ${cy}L${cx + 0.25 * r} ${cy + 2.1 * r}L${cx - 0.55 * r} ${cy + 1.9 * r}L${cx - 0.3 * r} ${cy + 0.2 * r}Z`;
/** Punctuation the studio's air mode doesn't draw, as marks a letter stroke wide (as the motion posters draw them). */
function mark(c) {
  const r = Math.min(c.h * 0.11, c.w * 0.7), cx = c.x + c.w / 2, low = c.y + c.h - r * 1.9, high = c.y + r;
  if (c.char === ".") return [disc(cx, c.y + c.h - r, r)];
  if (c.char === ",") return [disc(cx, low, r), tail(cx, low, r)];
  if (c.char === ":") return [disc(cx, c.y + c.h * 0.36, r), disc(cx, c.y + c.h - r, r)];
  if (c.char === "’" || c.char === "'") return [disc(cx, high, r), tail(cx, high, r)];
  // A question mark: a hook a stroke wide over a dot (Studio Sans's air mode draws no punctuation).
  if (c.char === "?") { const s = c.w * 0.32, top = c.y + c.h * 0.08; return [`M${cx - s} ${top + s * 0.9}C${cx - s} ${top - s * 0.3} ${cx + s * 1.1} ${top - s * 0.3} ${cx + s * 1.1} ${top + s * 1.1}C${cx + s * 1.1} ${top + s * 2} ${cx + r * 0.9} ${top + s * 2.2} ${cx + r * 0.9} ${c.y + c.h * 0.66}L${cx - r * 0.9} ${c.y + c.h * 0.66}C${cx - r * 0.9} ${top + s * 1.9} ${cx + s * 0.45} ${top + s * 1.8} ${cx + s * 0.45} ${top + s * 1.1}C${cx + s * 0.45} ${top + s * 0.5} ${cx - s * 0.35} ${top + s * 0.5} ${cx - s * 0.35} ${top + s * 1.05}Z`, disc(cx, c.y + c.h - r, r)]; }
  return [];
}

/** Letters one Studio Sans canvas at loop phase `phase` (seconds / 8, the Studio's own loop). */
function drawStudio(el, phase) {
  // `*word*` (accent) and `~word~` (struck) marks, as in the copy (the awareness carousels' callouts): an accented
  // word takes data-acc for its colour, a struck word gets a bar in data-strike. A text without marks draws as before.
  const raw = el.dataset.studio.split("\n"), style = studioMarks(raw);
  const lines = raw.map((l) => l.replace(/[*~]/g, "")), box = el.parentElement.getBoundingClientRect();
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
      const st = style[r][k] || {}, fg = st.acc ? el.dataset.acc || el.dataset.fg : el.dataset.fg;
      appendTreatmentArtwork(scene, L, { fg, bg: el.dataset.bg || "rgba(0,0,0,0)" }, rect);
      for (const m of marks) for (const d of mark(m)) scene.ops.push({ kind: "path", d, fill: fg });
      if (st.strike) scene.ops.push({ kind: "path", d: strikeBar(rect), fill: el.dataset.strike || el.dataset.acc || fg });
      x += rect.w + GAP * unit;
    });
  });
  drawPosterScene(g, scene);
}

/** Per row, per word: { acc, strike } from the `*` and `~` marks (a mark may span words and rows). */
function studioMarks(rows) {
  let acc = false, strike = false;
  return rows.map((row) => row.split(" ").map((word) => {
    const st = { acc: false, strike: false };
    for (const ch of word) {
      if (ch === "*") acc = !acc;
      else if (ch === "~") strike = !strike;
      else { st.acc ||= acc; st.strike ||= strike; }
    }
    return st;
  }));
}
/** A strike bar across a word cell: a stroke about a seventh of the row high, a little above the middle, tilted 3°. */
function strikeBar(c) {
  const x0 = c.x - c.w * 0.03, x1 = c.x + c.w * 1.03, y = c.y + c.h * 0.46, t = c.h * 0.14, d = ((x1 - x0) * Math.tan((3 * Math.PI) / 180)) / 2;
  return `M${x0} ${y + d}L${x1} ${y - d}L${x1} ${y - d + t}L${x0} ${y + d + t}Z`;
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
  placeLeaders();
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

/** Problems with the drawn page; [] when it passes. `rules` comes from compose.mjs (safe area, allowed fonts). */
export function qa(rules) {
  const problems = [], W = document.documentElement.clientWidth, H = document.documentElement.clientHeight;
  const els = [...document.querySelectorAll("[data-qa]")];
  const box = (el) => el.getBoundingClientRect();
  // An illustration is shown whole (inside its box) and stays off the frame: inside the border, clear of the cut corner.
  const frame = document.querySelector("[data-qa=frame]");
  for (const el of document.querySelectorAll("[data-window] > img[data-art]")) {
    const r = el.getBoundingClientRect(), c = el.parentElement.getBoundingClientRect();
    if (r.left < c.left - 0.5 || r.top < c.top - 0.5 || r.right > c.right + 0.5 || r.bottom > c.bottom + 0.5) problems.push(`art#${el.id}: cropped by its box`);
    if (frame) {
      const f = frame.getBoundingClientRect(), b = parseFloat(frame.dataset.border || 0), cut = parseFloat(frame.dataset.cut || 0), clear = 12;
      // The cut runs from (right - cut, top) to (right, top + cut); the art's top-right corner must sit below it.
      const d = (r.right - (f.right - cut)) - (r.top - f.top);
      if (d * Math.SQRT1_2 > -(b + clear)) problems.push(`art#${el.id}: on the frame's cut corner (${Math.round(-d * Math.SQRT1_2 - b)}px clear, need ${clear}px)`);
      if (r.left < f.left + b + clear || r.right > f.right - b - clear || r.top < f.top + b + clear || r.bottom > f.bottom - b - clear) problems.push(`art#${el.id}: on the frame's border`);
    }
  }
  const name = (el) => `${el.dataset.qa}${el.id ? `#${el.id}` : ""}`;
  for (const el of els) {
    const r = box(el), role = el.dataset.qa;
    if (r.width < 1 || r.height < 1) { problems.push(`${name(el)}: not drawn`); continue; }
    // Inside the page and its margin (the logo must never be cropped); text and logo inside the safe area.
    if (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5) problems.push(`${name(el)}: leaves the page`);
    if (!["art", "frame"].includes(role)) {
      const s = rules.safe;
      if (r.top < s.top - 0.5 || r.bottom > H - s.bottom + 0.5 || r.left < s.side - 0.5 || r.right > W - s.side + 0.5) problems.push(`${name(el)}: outside the safe area (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)})`);
    }
    // A text-only callout must fill its column, not sit small in the field.
    if (el.dataset.fillMin && r.width < parseFloat(el.dataset.fillMin) * (W - 2 * rules.safe.side)) problems.push(`${name(el)}: fills ${Math.round((100 * r.width) / (W - 2 * rules.safe.side))}% of the column, under ${Math.round(parseFloat(el.dataset.fillMin) * 100)}%`);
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
  const solid = els.filter((e) => ["callout", "cta", "head", "body", "label", "ml", "logo", "art"].includes(e.dataset.qa));
  const gap = rules.gap;
  for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
    const a = solid[i], b = solid[j];
    if (a.contains(b) || b.contains(a)) continue;
    if (a.dataset.qaWith === b.id || b.dataset.qaWith === a.id) continue;
    const p = box(a), q = box(b), g = a.dataset.qa === "logo" || b.dataset.qa === "logo" ? gap.logo : gap.any;
    const ox = Math.min(p.right, q.right) - Math.max(p.left, q.left) + g, oy = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) + g;
    if (ox > 0.5 && oy > 0.5) problems.push(`${name(a)} and ${name(b)} collide (need ${g}px clear)`);
  }
  return problems;
}
