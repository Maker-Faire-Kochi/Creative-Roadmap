// Browser side: everything drawn over the footage, on a transparent 1080×1920 canvas. The measures are BuilderInside's own
// overlay template: three viewfinder brackets with the record dot (the bottom-left corner is always open), the logo on a dark
// scrim, and the name card stepping out of that corner. Captions sit on the same scrim, white, with a *starred* word in lime.
import { W, H, canvas, image, fonts, box, baseline, runs, width, lay } from "./canvas.js";
const C = { lime: "#C9FA3C", red: "#E5493D", grey: "#CFCFCF", white: "#fff", scrim: "rgba(0,0,0,.72)" }, M = 56, TOP = 150, BOT = 1700, ARM = 66, S = 8, R = 24, CAP_Y = 1375, F = "Jakarta, Anek";
const CAP = { size: 56, line: 70, max: 832, px: 34, pt: 16, pb: 20 };
let out, frame, caps, cards, facts;
/** caption text → words, each [text, colour]; a phrase in *stars* makes all its words lime */
const wordsOf = (say) => { let on = false; return say.split(/\s+/).filter(Boolean).map((w) => { const a = w.startsWith("*"), b = /\*[.,!?…]*$/.test(w) && w.length > 1; if (a) on = true; const o = [w.replace(/\*/g, ""), on ? C.lime : C.white]; if (b) on = false; return o; }); };
/** the words in rows of at most `max` px, as even as they go */
function rowsOf(g, words, max) {
  const sp = g.measureText(" ").width, len = (a) => width(g, a) + sp * (a.length - 1); if (len(words) <= max) return [words];
  let best = null; for (let i = 1; i < words.length; i++) { const v = Math.max(len(words.slice(0, i)), len(words.slice(i))); if (v <= max && (!best || v < best.v)) best = { v, i }; }
  if (best) return [words.slice(0, best.i), words.slice(best.i)];
  const rows = [[]]; for (const w of words) { if (rows.at(-1).length && len([...rows.at(-1), w]) > max) rows.push([]); rows.at(-1).push(w); } return rows;
}
export async function init({ makers, captions, factCards, framed, scale }) {
  await fonts([["Jakarta", "/kit/fonts/PlusJakartaSans[wght].ttf", { weight: "200 800" }], ["Anek", "/kit/fonts/AnekMalayalam[wdth,wght].ttf", { weight: "100 800" }]]);
  out = canvas(scale); const { g } = out, problems = [];
  if (framed) { const f = canvas(scale); frame = f.c; const x0 = M + S / 2, x1 = W - M - S / 2, y0 = TOP + S / 2, y1 = BOT - S / 2, q = f.g;
    q.strokeStyle = C.white; q.lineWidth = S; for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1]]) { q.beginPath(); q.moveTo(x + dx * ARM, y); q.lineTo(x + dx * R, y); q.quadraticCurveTo(x, y, x, y + dy * R); q.lineTo(x, y + dy * ARM); q.stroke(); }
    q.fillStyle = C.red; q.beginPath(); q.arc(W - M - 55, TOP + 55, 15, 0, 2 * Math.PI); q.fill();
    const l = await image("/kit/logos/builderinside-wordmark-transparent.png"), lh = (300 * l.naturalHeight) / l.naturalWidth; box(q, M + 40, TOP + 40, 348, lh + 48, 28, C.scrim); q.drawImage(l, M + 64, TOP + 64, 300, lh); }
  g.font = `700 ${CAP.size}px ${F}`; const sp = g.measureText(" ").width;
  caps = captions.map((c, i) => { const rows = rowsOf(g, wordsOf(c.say), CAP.max); if (rows.length > 2) problems.push(`caption ${i + 1} runs to three lines: "${c.say}"`);
    const w = rows.map((r) => width(g, r) + sp * (r.length - 1)), bw = Math.max(...w) + 2 * CAP.px, bh = rows.length * CAP.line + CAP.pt + CAP.pb, y = CAP_Y - bh / 2, words = []; if (bw > W - 2 * M) problems.push(`caption ${i + 1} is too wide: "${c.say}"`);
    rows.forEach((r, k) => { let x = (W - w[k]) / 2; const by = baseline(g, y + CAP.pt + k * CAP.line, CAP.line); for (const [t, fill] of r) { words.push({ t, fill, x, y: by }); x += g.measureText(t).width + sp; } }); return { bw, bh, y, words }; });
  cards = []; for (const [i, m] of makers.entries()) { const { c, g } = canvas(scale), ph = await image(m.photo), h = 240, top = BOT + 40 - h, line = [[m.craft, C.lime], ...(m.line ? [[` · ${m.line}`, C.grey]] : [])]; let n = 66, q = 39, w;
    // long names get smaller until the card stays inside the frame, as in the kit's own generator
    for (;;) { g.font = `800 ${n}px ${F}`; w = g.measureText(m.name).width; g.font = `500 ${q}px ${F}`; w = 276 + Math.max(w, width(g, line)) + 12; if (w <= W - 2 * M || n <= 44) break; n -= 2; q = Math.max(30, q - 1); }
    if (w > W - 2 * M) problems.push(`name card ${i + 1} is too wide: shorten its line`); box(g, M, top, w, h, 36, C.scrim);
    g.save(); g.beginPath(); g.arc(M + 36 + 84, top + h / 2, 84, 0, 2 * Math.PI); g.clip(); g.fillStyle = "#000"; g.fill(); const k = Math.max(168 / ph.naturalWidth, 168 / ph.naturalHeight), [fx, fy] = m.focus || [0.5, 0.5], pw = ph.naturalWidth * k, py = ph.naturalHeight * k; g.imageSmoothingQuality = "high"; g.drawImage(ph, M + 36 - (pw - 168) * fx, top + 36 - (py - 168) * fy, pw, py); g.restore();
    const a = n * 1.18, b = q * 1.38, y = top + (h - a - 6 - b) / 2; g.font = `800 ${n}px ${F}`; runs(g, [[m.name, C.white]], M + 240, baseline(g, y, a)); g.font = `500 ${q}px ${F}`; runs(g, line, M + 240, baseline(g, y + a + 6, b)); cards.push(c); }
  facts = factCards.map((f, i) => { const { c, g } = canvas(scale), x = M + 40, y = 400, w = W - 2 * M - 80; g.font = `500 38px ${F}`; const rows = rowsOf(g, f.text.split(/\s+/).map((t) => [t, C.white]), w - 88), h = 36 + 62 + 10 + rows.length * 53 + 40; if (h > 330) problems.push(`fact card ${i + 1} is too tall: fewer words`);
    box(g, x, y, w, h, 28, C.scrim); rows.forEach((r, k) => runs(g, [[r.map(([t]) => t).join(" "), C.white]], x + 44, baseline(g, y + 108 + k * 53, 53))); g.font = `800 52px ${F}`; if (g.measureText(f.title).width > w - 88) problems.push(`the title of fact card ${i + 1} is too long`); runs(g, [[f.title, C.lime]], x + 44, baseline(g, y + 36, 62)); return c; });
  return problems;
}
/** state: { frame, cap: [index, words shown], card: [index, 0–1], fact: [index, 0–1] } → a PNG data URL */
export function draw(s) {
  const { c, g } = out; g.clearRect(0, 0, W, H); if (s.frame && frame) lay(g, frame);
  if (s.cap) { const p = caps[s.cap[0]]; box(g, (W - p.bw) / 2, p.y, p.bw, p.bh, 22, C.scrim); g.font = `700 ${CAP.size}px ${F}`; for (const w of p.words.slice(0, s.cap[1])) { g.fillStyle = w.fill; g.fillText(w.t, w.x, w.y); } }
  if (s.card) lay(g, cards[s.card[0]], s.card[1], (1 - s.card[1]) * -70); if (s.fact) lay(g, facts[s.fact[0]], s.fact[1], (1 - s.fact[1]) * 70);
  return c.toDataURL("image/png");
}
