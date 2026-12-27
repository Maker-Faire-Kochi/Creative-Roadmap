// Browser side: the ending, one canvas picture per moment. Timing and layout are the December 2026 reels'.
import { W, H, canvas, image, fonts, box, baseline, lay } from "./canvas.js";
const RED = "#EA002A", LIME = "#C9FA3C", logo = (n) => image(`/repo/brand/logo/official/MF_Kochi_Logo_${n}.png`);
let out, last, bi, mf, tag, glow, red, blocks, SWEEP, CALL;
const layer = (scale, paint) => { const { c, g } = canvas(scale); paint(g); return c; };
export async function init({ cta, scale, sweep, call }) {
  SWEEP = sweep; CALL = call; const problems = [];
  await fonts([["Jakarta", "/kit/fonts/PlusJakartaSans[wght].ttf", { weight: "200 800" }], ["Anton", "/repo/guidelines/brand-guidelines/fonts/Anton-Regular.ttf"], ["Plex", "/repo/guidelines/brand-guidelines/fonts/IBMPlexMono-Medium.ttf"]]);
  const [f, w, sq, bo] = await Promise.all([image("/tmp/last.png"), image("/kit/logos/builderinside-wordmark-transparent.png"), logo("square"), logo("border")]), put = (i, x, y, wd) => (g) => { g.imageSmoothingQuality = "high"; g.drawImage(i, x, y, wd, (wd * i.naturalHeight) / i.naturalWidth); };
  out = canvas(scale); last = layer(scale, (g) => g.drawImage(f, 0, 0, W, H)); bi = layer(scale, put(w, 128, 870, 400)); mf = layer(scale, put(sq, 680, 795, 270));
  glow = layer(scale, (g) => { for (const [x, y, r, c] of [[0, 0, 330, "#345200"], [W, H, 400, "#416600"]]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, `${c}00`); g.fillStyle = q; g.fillRect(0, 0, W, H); } });
  tag = layer(scale, (g) => { g.font = "700 30px Jakarta"; g.letterSpacing = "7.8px"; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText("STORIES OF BUILDERS", W / 2, baseline(g, 1420, 38)); });
  red = layer(scale, (g) => { g.fillStyle = RED; g.fillRect(0, 0, W, H); });
  if (!cta.headline) { blocks = null; return problems; }
  const words = (text, top, h, font, plate) => ({ y: top + h / 2, paint: (g) => { g.font = font; const w = g.measureText(text).width; if (plate) box(g, (W - w) / 2 - 28, top, w + 56, h, 0, "#fff"); g.fillStyle = plate ? RED : "#fff"; g.fillText(text, (W - w) / 2, baseline(g, top + (plate ? 16 : 0), plate ? 64 : h)); if (w + (plate ? 56 : 0) > 992) problems.push(`end card: "${text}" is wider than the frame`); } });
  const ls = cta.linkSize || 64, lh = (560 * bo.naturalHeight) / bo.naturalWidth;
  blocks = [[words(cta.kicker, 270, 100, "400 64px Anton", true), 0.55], [words(cta.block, 1130, 100, "400 64px Anton", true), 0.75], [words(cta.link, ls < 50 ? 1275 : 1262, Math.round(ls * 1.3), `500 ${ls}px Plex`), 0.95], [{ y: 1395 + lh / 2, paint: put(bo, 260, 1395, 560) }, 1.1]];
  layer(scale, (g) => blocks.forEach(([b]) => b.paint(g))); return problems;
}
const k = (t, a, d) => Math.min(1, Math.max(0, (t - a) / d)), eo = (x) => 1 - (1 - x) ** 3, back = (x) => (x <= 0 ? 0 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2);
/** { t, call }: the time in the ending, and the lettering's own picture for that time (a data URL) */
export async function draw({ t, call }) {
  const { c, g } = out, letters = call && (await image(call)); g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  if (t < 0.3) lay(g, last, 1 - k(t, 0, 0.3)); lay(g, glow, k(t, 0.3, 0.5));
  for (const [l, a, dx] of [[bi, 0.35, -40], [mf, 0.45, 40]]) { const e = eo(k(t, a, 0.45)); lay(g, l, e, dx * (1 - e)); }
  const s = back(k(t, 0.75, 0.35)); if (s > 0) { g.save(); g.translate(600, 933); g.scale(s, s); g.rotate((Math.PI / 2) * (1 - eo(k(t, 0.75, 0.35)))); g.strokeStyle = LIME; g.lineWidth = 13; g.beginPath(); g.moveTo(-17, -17); g.lineTo(17, 17); g.moveTo(17, -17); g.lineTo(-17, 17); g.stroke(); g.restore(); }
  lay(g, tag, eo(k(t, 0.95, 0.4)));
  if (blocks && t > SWEEP) { lay(g, red, 1, 0, H * (1 - k(t, SWEEP, 0.3) ** 3)); g.save(); g.translate(0, 2 * Math.round((H * (1 - k(t, SWEEP, 0.3) ** 3)) / 2)); if (letters) g.drawImage(letters, 0, 0, W, H);
    for (const [b, a] of blocks) { const z = back(k(t, CALL + a, 0.35)); if (z > 0) { g.save(); g.translate(W / 2, b.y); g.scale(z, z); g.translate(-W / 2, -b.y); b.paint(g); g.restore(); } } g.restore(); }
  return c.toDataURL("image/png");
}
