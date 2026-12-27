// The pixel toolbox. One grid for everything: a world cell is 10 px on the 1080 px page (the kit's 8 px cell, enlarged),
// so the page is 108 cells wide and 135 (post) or 192 (story) tall; letters may sit on quarter cells (2.5 px), as the
// kit sets its own title finer than its scenes. Kit art is read down to one pixel per cell first, then drawn at a whole
// multiple with smoothing off, so every edge is hard. Coordinates are in cells unless a name says px.
export const CELL = 10, NAVY = "#0c1443", INK = "#141413", WHITE = "#ffffff", YEL = "#fee107", RED = "#f31d23";
// every canvas is drawn in software (willReadFrequently): on the GPU, about half the runs lost the graphics process and saved blank pictures (2026-12-27)
export const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, w); c.height = Math.max(1, h); c.getContext("2d", { willReadFrequently: true }); return c; };
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("the kit has no " + src)); i.src = src; });
const mini = async (src, cell) => { const i = await load(src), c = mk(Math.round(i.width / cell), Math.round(i.height / cell)), g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(i, 0, 0, c.width, c.height); return c; };
const cache = new Map(), once = (k, f) => cache.get(k) || cache.set(k, f()).get(k);
export const piece = (name) => once("p" + name, () => mini(`/kit/3-World/PNG/${name}.png`, 8));
export const type = (name, cell = 4) => once("t" + name, () => mini(`/kit/4-Text/${name}.png`, cell));

// ---- motions: 48, 24 or 8 frames of 87 × 64 cells, eight to a row, soles on row FEET ----
export const FRAMES = { Wave: ["01", 48], Cheer: ["02", 24], Walk: ["03", 8], Run: ["04", 8], Jump: ["05", 24], Sit: ["06", 48], Think: ["07", 48], Code: ["08", 24], Solder: ["09", 24], Fix: ["10", 24], "Coffee-break": ["11", 48], Carry: ["12", 48], Point: ["13", 48], "Thumbs-up": ["14", 48], "Blank-sign": ["15", 48], Sleep: ["16", 48], Hooray: ["17", 24], "Deep-breath": ["18", 48], "Air-monitor": ["19", 48], Microphone: ["20", 48], Press: ["21", 24] };
export const FW = 87, FH = 64, FEET = 59;
export const motion = (name, dir = "Front-right") => once(`m${name}/${dir}`, async () => { const [no, n] = FRAMES[name] || (() => { throw new Error(`no motion "${name}" (${Object.keys(FRAMES).join(", ")})`); })();
  const s = await mini(`/kit/2-Makey-in-motion/${dir}/Frames/${no}-${name}-${dir}-${n}-frames.png`, 4);
  return Array.from({ length: n }, (_, i) => { const c = mk(FW, FH); c.getContext("2d").drawImage(s, -(i % 8) * FW, -Math.floor(i / 8) * FH); return c; }); });

export async function fonts() {
  const F = { Jersey: "Pixel-fonts/Jersey-10" };
  await Promise.all(Object.entries(F).map(async ([k, f]) => { const x = new FontFace(k, `url(/kit/5-Fonts/${f}.ttf)`); await x.load(); document.fonts.add(x); }));
  const x = new FontFace("Plex", "url(/kit/5-Fonts/Subtext-font/IBM-Plex-Mono-SemiBold.ttf)", { weight: "600" }); await x.load(); document.fonts.add(x);
}
const PLEX_CAP = 0.698; // cap height of IBM Plex Mono, per em
// each font's own pixels: cells per em, cap height and the top of the caps, in font pixels
const EM = { Jersey: [1400 / 75, 10] };

/** The page: a canvas in page px × dpr, with cell-based drawing */
export function page(W, H, dpr) {
  const cv = mk(W * dpr, H * dpr), g = cv.getContext("2d"); g.scale(dpr, dpr); g.imageSmoothingEnabled = false;
  const P = { cv, g, W, H, w: W / CELL, h: H / CELL, dpr };
  P.rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x) * CELL, Math.round(y) * CELL, Math.round(w) * CELL, Math.round(h) * CELL); };
  /** kit art at (x, y) in cells, top left; k: whole enlargement; flip: mirrored */
  P.put = (c, x, y, { k = 1, flip = false } = {}) => { const q = k % 1 ? 4 : 1; x = Math.round(x * q) / q; y = Math.round(y * q) / q; g.save(); g.translate((x + (flip ? c.width * k : 0)) * CELL, y * CELL); if (flip) g.scale(-1, 1); g.drawImage(c, 0, 0, c.width * k * CELL, c.height * k * CELL); g.restore(); };
  /** Makey (or any 87 × 64 frame) by the middle of his feet */
  P.actor = (c, cx, feet, o = {}) => { const k = o.k || 1; P.put(c, cx - Math.floor(FW / 2) * k, feet - FEET * k, o); };
  const setF = (font, u) => { g.font = `${EM[font][0] * u}px ${font}`; g.fontKerning = "none"; g.textBaseline = "alphabetic"; };
  P.width = (s, font, u) => { setF(font, u); return g.measureText(s).width; };
  /** the largest font pixel (steps of 2.5 px) at which every line fits `w` px */
  P.fit = (lines, font, w, max) => { let u = max; while (u > 2.5 && Math.max(...lines.map((l) => P.width(l, font, u))) > w) u -= 2.5; return u; };
  /** letters: u is the size of one font pixel in page px; (x, y) px is the top left of the capitals; drop: shadow steps */
  P.text = (s, x, y, u, { font = "Jersey", col = WHITE, drop = 0, dropCol = NAVY, align = "left", outline = null } = {}) => { setF(font, u); const w = g.measureText(s).width, X = Math.round((align === "center" ? x - w / 2 : align === "right" ? x - w : x) / 2.5) * 2.5, Y = Math.round((y + EM[font][1] * u) / 2.5) * 2.5;
    if (outline) { const e = Math.max(2.5, Math.round(u / 5) * 2.5), d = [-e, 0, e]; g.fillStyle = outline; for (const o of [0, e]) for (const a of d) for (const b of d) g.fillText(s, X + a + o, Y + b + o); }
    g.fillStyle = dropCol; for (let i = drop; i > 0; i--) g.fillText(s, X + i * u, Y + i * u); g.fillStyle = col; g.fillText(s, X, Y); return w; };
  /** small text: the real IBM Plex Mono SemiBold (the kit's own choice, version 2), smooth, never pixelated (the user, 2026-12-27); y is the top of the capitals, size in px */
  P.plex = (s, x, y, size, { col = NAVY, align = "left" } = {}) => { g.font = `600 ${size}px Plex`; g.fontKerning = "auto"; g.textBaseline = "alphabetic"; g.fillStyle = col; const w = g.measureText(s).width; g.fillText(s, align === "center" ? x - w / 2 : align === "right" ? x - w : x, y + size * PLEX_CAP); return w; };
  /** a yellow label in Plex: black edge, hard shadow; x is its left edge (align "right": its right edge). Returns its size in px */
  P.tag = (s, x, y, size, { bg = YEL, align = "left" } = {}) => { g.font = `600 ${size}px Plex`; const e = 5, d = 7.5, w = Math.round((g.measureText(s).width + size * 0.6) / 5) * 5 + e * 2, h = Math.ceil((size * PLEX_CAP + size * 0.36) / 5) * 5 + e * 2, X = align === "right" ? x - w - d : x; g.fillStyle = INK; g.fillRect(X + d, y + d, w, h); g.fillRect(X, y, w, h); g.fillStyle = bg; g.fillRect(X + e, y + e, w - e * 2, h - e * 2); P.plex(s, X + w / 2, y + (h - size * PLEX_CAP) / 2, size, { col: INK, align: "center" }); return [w, h]; };
  return P;
}

/** a frame for the dark worlds: the motion marks (sparks, ?, speed lines) in another colour. The microphone's navy handle would
 *  vanish too: it turns the kit's own mid lavender, and the bit of it below the fist (a loose block there) is left out. */
export const marks = (frame, col) => { const c = mk(FW, FH), g = c.getContext("2d"); g.drawImage(frame, 0, 0); const im = g.getImageData(0, 0, FW, FH), d = im.data, n = parseInt(col.slice(1), 16), is = (i, [r, q, b]) => d[i + 3] > 128 && d[i] === r && d[i + 1] === q && d[i + 2] === b, set = (i, [r, q, b]) => { d[i] = r; d[i + 1] = q; d[i + 2] = b; };
  const MIC = [31, 47, 102], LAV = [113, 118, 175], PALE = [205, 208, 242], seen = new Set();
  for (let p = 0; p < FW * FH; p++) { if (seen.has(p) || !is(p * 4, MIC)) continue; const part = [p]; seen.add(p); // one connected part of the microphone: its head and collar, or the stub under the fist
    for (let q = 0; q < part.length; q++) for (const v of [part[q] - 1, part[q] + 1, part[q] - FW, part[q] + FW]) if (!seen.has(v) && [MIC, LAV, PALE].some((k) => is(v * 4, k))) { seen.add(v); part.push(v); }
    const stub = !part.some((q) => is(q * 4, PALE)); for (const q of part) if (stub) d[q * 4 + 3] = 0; else if (is(q * 4, MIC)) set(q * 4, LAV); }
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128 && d[i] < 40 && d[i + 1] < 40 && d[i + 2] < 40) set(i, [n >> 16, (n >> 8) & 255, n & 255]); g.putImageData(im, 0, 0); return c; };
/** another of the kit's 16 expressions on a front frame: the domes are the same 31 × 21 cells */
export const EXPR = ["Happy", "Neutral", "Curious", "Look-left", "Look-right", "Thinking", "Surprised", "Wink", "Laughing", "Starry", "Love", "Proud", "Focused", "Sad", "Dizzy", "Asleep"];
export const face = async (frame, name) => { const i = EXPR.indexOf(name) + 1; if (!i) throw new Error(`no expression "${name}" (${EXPR.join(", ")})`); const e = await once("e" + name, () => mini(`/kit/1-Makey/3-Expressions/${String(i).padStart(2, "0")}-${name}.png`, 12)), d = frame.getContext("2d").getImageData(0, 0, FW, FH).data;
  let y = 0, x = -1; for (; y < FH && x < 0; y++) { let n = 0, a = -1; for (let q = 0; q < FW; q++) if (d[(y * FW + q) * 4 + 3] > 128 && d[(y * FW + q) * 4] > 240) { if (a < 0) a = q; n++; } if (n >= 8) x = a; } const c = mk(FW, FH), g = c.getContext("2d"); g.drawImage(frame, 0, 0); g.drawImage(e, 1, 1, 31, 21, x - 9, y - 1, 31, 21); return c; };

/** an expression on a three-quarter frame: the kit draws them straight on, so the eyes move as its own turned frames do
 *  (near eye 5 cells over, far eye 3 and two cells narrower) */
export const faceTurned = async (frame, name, turn) => { const i = EXPR.indexOf(name) + 1; if (!i) throw new Error(`no expression "${name}" (${EXPR.join(", ")})`); const e = await once("e" + name, () => mini(`/kit/1-Makey/3-Expressions/${String(i).padStart(2, "0")}-${name}.png`, 12)), E = mk(31, 21), eg = E.getContext("2d"); eg.imageSmoothingEnabled = false; eg.drawImage(e, 1, 1, 31, 21, 0, 0, 31, 21);
  const c = mk(FW, FH), g = c.getContext("2d"); g.drawImage(frame, 0, 0); const d = g.getImageData(0, 0, FW, FH).data, white = (D, k) => D[k + 3] > 128 && D[k] > 240 && D[k + 1] > 240; let top = 0, x0 = FW; for (let y = 0; y < FH && !top; y++) for (let x = 0; x < FW; x++) { const k = (y * FW + x) * 4; if (d[k + 3] > 128 && d[k] > 240 && d[k + 1] > 100 && d[k + 1] < 160) { top = y; break; } } for (let x = 0; x < FW; x++) if (d[((top + 9) * FW + x) * 4 + 3] > 128) { x0 = x; break; }
  g.fillStyle = RED; for (let y = top; y < top + 17; y++) for (let x = x0; x < x0 + 31; x++) if (white(d, (y * FW + x) * 4)) g.fillRect(x, y, 1, 1);
  const q = eg.getImageData(0, 0, 31, 21).data, cols = [[], []]; for (let x = 0; x < 31; x++) for (let y = 0; y < 21; y++) if (white(q, (y * 31 + x) * 4)) { cols[x < 15 ? 0 : 1].push(x); break; }
  cols.forEach((C, n) => { if (!C.length) return; const a = Math.min(...C), w = Math.max(...C) - a + 1, far = (n === 1) === turn > 0, W2 = far ? w - 2 : w, at = far ? (turn > 0 ? a + 3 : a - 1) : a + 5 * turn; for (let x = 0; x < W2; x++) { const sx = a + (far && x >= W2 >> 1 ? x + 2 : x); for (let y = 0; y < 21; y++) if (white(q, (y * 31 + sx) * 4)) { g.fillStyle = WHITE; g.fillRect(x0 + at + x, top + y, 1, 1); } } }); return c; };

// ---- the villain in the 2D world: Makey's own frames, re-dressed cell by cell ----
/** which way a frame looks: Front-right 1, Front-left -1, straight on 0 */
export const turnOf = (dir) => ({ "Front-right": 1, "Front-left": -1 })[dir] || 0;
/** Evil Makey from any front or three-quarter frame (`turn`: turnOf(dir)): hood over the dome, an iron faceplate with slit eyes, a tunic, steel limbs, a cloak.
 *  His hands are steel gauntlets, like his arms (the user, 2026-12-27); the M patch stays white, so he still reads as Makey in a costume. */
export function evil(frame, VC, { eyes = "glare", turn = 0 } = {}) {
  const w = FW, h = FH, src = frame.getContext("2d").getImageData(0, 0, w, h).data, at = (x, y) => { if (x < 0 || y < 0 || x >= w || y >= h) return null; const i = (y * w + x) * 4; return src[i + 3] < 128 ? null : "#" + [0, 1, 2].map((j) => src[i + j].toString(16).padStart(2, "0")).join(""); };
  const LIGHT = "#fa8674", SHADE = "#ac0422", SEAM = "#7c0019", body = (c) => [RED, LIGHT, SHADE, SEAM].includes(c), c = mk(w, h), g = c.getContext("2d"), dot = (x, y, col, a = 1, b = 1) => { g.fillStyle = col; g.fillRect(x, y, a, b); };
  let top = 0, run = null; for (; top < h && !run; top++) { let a = -1, n = 0; for (let x = 0; x < w; x++) if (at(x, top) === LIGHT) { if (a < 0) a = x; n++; } if (n >= 8) run = [a, n]; } top--; 
  const m0 = Math.round(run[0] + run[1] / 2), r = top + 8; let a = m0, b = m0; while (at(a - 1, r)) a--; while (at(b + 1, r)) b++; const x0 = a, x1 = b, mid = Math.round((a + b + 1) / 2); // the dome's own width, at its eye line
  const neck = top + 21, soles = (() => { for (let y = h - 1; y > neck; y--) for (let x = mid - 9; x < mid + 9; x++) if (body(at(x, y))) return y; return FEET; })();
  for (let y = neck - 1; y < soles; y++) { const half = 10 + Math.floor((y - neck) / 2), back = mid - turn * 3; dot(back - half, y, VC.greenShade, half * 2); dot(turn < 0 ? back + half - 1 : back - half, y, VC.green, 1); } // the cloak, behind everything
  const tone = { [RED]: 0, [LIGHT]: 1, [SHADE]: 2, [SEAM]: 3 }, HOOD = [VC.green, VC.hoodLight, VC.greenShade, VC.inner], STEEL = [VC.steel, "#e6eaee", VC.steelShade, VC.dark];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = at(x, y); if (!p) continue; const inDome = y >= top && y < neck && x >= x0 && x <= x1, dx = x - mid;
    if (!body(p)) { if (inDome && p === "#ffffff") dot(x, y, HOOD[0]); else if (p !== INK) dot(x, y, p); continue; }
    const k = tone[p]; dot(x, y, inDome ? HOOD[k] : y >= neck && dx >= (turn < 0 ? -7 : -6) && dx <= 6 && y < soles - 7 ? HOOD[k] : STEEL[k]); }
  const D = (col, x, y, a = 1, b = 1) => dot(x0 + (turn < 0 ? 31 - x - a : x), top + 1 + y, col, a, b); // the faceplate, on the dome (31 × 21 cells); drawn turned right, mirrored for left
  if (turn) { // three-quarter: the plate slides to the far side, the far eye is narrower, the near edge shows the hood's dark inside
    D(VC.inner, 9, 5, 2, 10); D(VC.inner, 11, 3, 1, 14); D(VC.steel, 11, 5, 17, 10); D(VC.steel, 12, 4, 15, 12); D(VC.steel, 14, 3, 11, 1); D(VC.steel, 14, 16, 11, 1); D(VC.steelShade, 11, 7, 1, 7); D(VC.steelShade, 20, 6, 2, 7);
    if (eyes === "glare") { D(INK, 12, 6, 3); D(INK, 14, 7, 5); D(INK, 25, 6, 3); D(INK, 23, 7, 3); D(VC.glowPx, 13, 8, 6, 2); D(VC.glowPx, 23, 8, 4, 2); } else { D(INK, 15, 6, 3); D(INK, 12, 7, 4); D(INK, 23, 6, 2); D(INK, 25, 7, 3); D(VC.glowPx, 13, 9, 6); D(VC.glowPx, 23, 9, 4); }
    for (const x of [17, 19, 22, 24]) D(INK, x, 13, 1, 2); for (const [x, y] of [[13, 11], [26, 11], [14, 15], [25, 15]]) D(VC.steelShade, x, y); D(YEL, 15, 4, 3); D(YEL, 14, 5, 2); // vent, screws, tape
    return c; }
  D(VC.steel, 6, 4, 18, 12); D(VC.steel, 5, 6, 20, 8); D(VC.steel, 8, 3, 14, 1); D(VC.steel, 8, 16, 14, 1); D(VC.steelShade, 14, 6, 2, 7);
  if (eyes === "glare") { D(INK, 7, 6, 3); D(INK, 9, 7, 4); D(INK, 20, 6, 3); D(INK, 17, 7, 4); D(VC.glowPx, 8, 8, 5, 2); D(VC.glowPx, 17, 8, 5, 2); } else { D(INK, 10, 6, 3); D(INK, 7, 7, 4); D(INK, 17, 6, 3); D(INK, 19, 7, 4); D(VC.glowPx, 8, 9, 5); D(VC.glowPx, 17, 9, 5); }
  for (const x of [11, 13, 16, 18]) D(INK, x, 13, 1, 2); for (const [x, y] of [[6, 11], [23, 11], [8, 15], [21, 15]]) D(VC.steelShade, x, y); D(YEL, 20, 4, 3); D(YEL, 22, 5, 2); // vent, screws, tape
  return c;
}
