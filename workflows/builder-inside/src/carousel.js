// Browser side: one carousel slide on a canvas, 1080×1350, in the reel's look (overlay.js): the picture full bleed, the viewfinder
// brackets with the record dot, BuilderInside's logo, words on the dark scrim with a *starred* phrase in lime. The last slide is
// the reel's red call to action, laid out for the feed. carousel.mjs drives it.
import { image, fonts, box, baseline, runs, width } from "./canvas.js";
const W = 1080, H = 1350, C = { lime: "#C9FA3C", dot: "#E5493D", red: "#EA002A", grey: "#CFCFCF", white: "#fff", scrim: "rgba(0,0,0,.72)" }, M = 56, S = 8, ARM = 66, R = 24, F = "Jakarta, Anek";
export async function init() {
  await fonts([["Jakarta", "/kit/fonts/PlusJakartaSans[wght].ttf", { weight: "200 800" }], ["Anek", "/kit/fonts/AnekMalayalam[wdth,wght].ttf", { weight: "100 800" }], ["Anton", "/repo/guidelines/brand-guidelines/fonts/Anton-Regular.ttf"], ["Plex", "/repo/guidelines/brand-guidelines/fonts/IBMPlexMono-Medium.ttf"]]);
}
const wordsOf = (say) => { let on = false; return say.split(/\s+/).filter(Boolean).map((w) => { const a = w.startsWith("*"), b = /\*[.,!?…]*$/.test(w) && w.length > 1; if (a) on = true; const o = [w.replace(/\*/g, ""), on ? C.lime : C.white]; if (b) on = false; return o; }); };
const rowsOf = (g, words, max) => { const sp = g.measureText(" ").width, len = (a) => width(g, a) + sp * (a.length - 1), rows = [[]]; for (const w of words) { if (rows.at(-1).length && len([...rows.at(-1), w]) > max) rows.push([]); rows.at(-1).push(w); } return rows; };
const spaced = (row) => row.flatMap((w, i) => (i ? [[" ", w[1]], w] : [w]));
/** text on a scrim whose bottom-left corner is (x, y); returns its top. Sizes step down from `size` until it fits `rows` rows. */
function words(g, say, x, y, { size, min, rows, weight = 700, bad }) {
  let n = size, r; for (; ; n -= 2) { g.font = `${weight} ${n}px ${F}`; r = rowsOf(g, wordsOf(say), W - 2 * x - 88); if ((r.length <= rows && Math.max(...r.map((a) => width(g, spaced(a)))) <= W - 2 * x - 88) || n <= min) break; }
  if (r.length > rows || Math.max(...r.map((a) => width(g, spaced(a)))) > W - 2 * x - 88) bad.push(`"${say}" is too long: ${r.length} rows, room for ${rows}`);
  const line = Math.round(n * 1.24), h = r.length * line + 56, w = Math.max(...r.map((a) => width(g, spaced(a)))) + 88, top = y - h; box(g, x, top, w, h, 28, C.scrim);
  r.forEach((a, i) => runs(g, spaced(a), x + 44, baseline(g, top + 28 + i * line, line))); return top;
}
/** s: { kind: "cover"|"point"|"cta", pic, focus, say, name, craft, line, cta, letters, qr } → { url, problems } */
export async function draw(s, scale) {
  const c = document.createElement("canvas"); c.width = W * scale; c.height = H * scale; const g = c.getContext("2d", { willReadFrequently: true }), bad = []; g.scale(scale, scale); g.imageSmoothingQuality = "high";
  if (s.kind === "cta") {
    g.fillStyle = C.red; g.fillRect(0, 0, W, H); const mid = (text, top, h, font, plate) => { g.font = font; const w = g.measureText(text).width; if (w + (plate ? 56 : 0) > W - 2 * M) bad.push(`"${text}" is wider than the slide`); if (plate) box(g, M, top, w + 56, h, 0, "#fff"); g.fillStyle = plate ? C.red : "#fff"; g.fillText(text, M + (plate ? 28 : 0), baseline(g, top + (plate ? 16 : 0), plate ? h - 36 : h)); };
    g.drawImage(await image(s.letters), 0, 0, W, 1920); mid(s.cta.kicker, 84, 100, "400 64px Anton", true); mid(s.cta.block, 815, 100, "400 64px Anton", true); mid(s.cta.link, 935, 70, `500 ${Math.min(s.cta.linkSize || 64, 56)}px Plex`);
    const q = await image(s.qr), lo = await image("/repo/brand/logo/official/MF_Kochi_Logo_border.png"), bi = await image("/kit/logos/builderinside-wordmark-transparent.png"); g.imageSmoothingEnabled = false; g.drawImage(q, M, 1034, 260, 260); g.imageSmoothingEnabled = true;
    const lw = 470, lh = (lw * lo.naturalHeight) / lo.naturalWidth, bw = 240, bh = (bw * bi.naturalHeight) / bi.naturalWidth; g.drawImage(lo, W - M - lw, 1294 - lh, lw, lh); box(g, W - M - lw, 1294 - lh - 30 - bh - 36, bw + 56, bh + 36, 20, "#000"); g.drawImage(bi, W - M - lw + 28, 1294 - lh - 30 - bh - 18, bw, bh);
    return { url: c.toDataURL("image/png"), problems: bad };
  }
  const p = await image(s.pic), k = Math.max(W / p.naturalWidth, H / p.naturalHeight), [fx, fy] = s.focus || [0.5, 0.4], pw = p.naturalWidth * k, ph = p.naturalHeight * k; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.drawImage(p, -(pw - W) * fx, -(ph - H) * fy, pw, ph);
  const x0 = M + S / 2, x1 = W - x0, y1 = H - x0; g.strokeStyle = C.white; g.lineWidth = S; for (const [x, y, dx, dy] of [[x0, x0, 1, 1], [x1, x0, -1, 1], [x1, y1, -1, -1]]) { g.beginPath(); g.moveTo(x + dx * ARM, y); g.lineTo(x + dx * R, y); g.quadraticCurveTo(x, y, x, y + dy * R); g.lineTo(x, y + dy * ARM); g.stroke(); }
  g.fillStyle = C.dot; g.beginPath(); g.arc(W - M - 55, M + 55, 15, 0, 2 * Math.PI); g.fill();
  const l = await image("/kit/logos/builderinside-wordmark-transparent.png"), lh = (270 * l.naturalHeight) / l.naturalWidth; box(g, M + 40, M + 40, 318, lh + 44, 26, C.scrim); g.drawImage(l, M + 64, M + 62, 270, lh);
  const x = M + 40; let y = H - M - 40;
  if (s.kind === "cover") { const line = [[s.craft, C.lime], ...(s.line ? [[` · ${s.line}`, C.grey]] : [])]; let n = 40; for (; n > 28; n -= 1) { g.font = `500 ${n}px ${F}`; if (width(g, line) <= W - 2 * x - 88) break; } const w = Math.max((g.font = `800 60px ${F}`, g.measureText(s.name).width), (g.font = `500 ${n}px ${F}`, width(g, line))) + 88; if (w > W - 2 * x) bad.push(`the name card is too wide: shorten its line`);
    box(g, x, y - 176, w, 176, 28, C.scrim); g.font = `800 60px ${F}`; runs(g, [[s.name, C.white]], x + 44, baseline(g, y - 152, 72)); g.font = `500 ${n}px ${F}`; runs(g, line, x + 44, baseline(g, y - 76, 52)); y -= 176 + 18; }
  words(g, s.say, x, y, s.kind === "cover" ? { size: 92, min: 60, rows: 3, weight: 800, bad } : { size: 68, min: 44, rows: 4, bad }); return { url: c.toDataURL("image/png"), problems: bad };
}
