// Browser side: the opener headline in the Poster Studio's letters (Studio Sans, air mode), as live-action v1's
// opener, with one change: a landing letter is its finished shape squashed (drawn scaled from the full layout),
// not the studio's layout re-run at a smaller height. Re-running it squashed closes the counters, so a landing R
// drew as a solid white block (user, 2026-11-28: "we don't need that white block").
import { layoutTreatment, appendTreatmentArtwork } from "/studio/src/treatment.js";
import { drawPosterScene } from "/studio/src/scene.js";

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const backOut = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
const disc = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
let P, canvas, ctx, full, fctx;

export function init(p) {
  P = p;
  canvas = document.createElement("canvas"); canvas.width = p.width; canvas.height = p.height;
  ctx = canvas.getContext("2d", { alpha: false });
  full = document.createElement("canvas"); full.width = p.width; full.height = p.height;
  fctx = full.getContext("2d");
  return true;
}

export function frame(i) {
  const t = i / P.fps, rect = P.rect;
  const L = layoutTreatment(P.text, rect, "air", (t / P.loop) % 1, P.energy, { font: "original", layout: "stack", ...P.settings }, P.curve);
  const scene = { width: P.width, height: P.height, background: "rgba(0,0,0,0)", ops: [] };
  appendTreatmentArtwork(scene, L, { fg: P.fg, bg: P.bg }, rect); // counters may be painted in the ground colour
  for (const c of L.cells.filter((c) => c.char === "?")) {
    const d = Math.min(c.h * 0.075, c.w * 0.32);
    scene.ops.push({ kind: "path", d: disc(c.x + c.w / 2, c.y + c.h + d * 0.2, d), fill: P.fg });
  }
  fctx.fillStyle = P.bg; fctx.fillRect(0, 0, P.width, P.height);
  drawPosterScene(fctx, scene);
  ctx.fillStyle = P.bg; ctx.fillRect(0, 0, P.width, P.height);
  const n = Math.max(1, L.cells.length - 1);
  const s = L.cells.map((c) => backOut(clamp((t - (c.row * P.rowGap + (c.index / n) * 0.18)) / P.inDur)));
  if (s.every((k) => Math.abs(k - 1) < 1e-4)) ctx.drawImage(full, 0, 0);
  else L.cells.forEach((c, k) => {
    if (s[k] * c.h < 1.5) return;
    // the cell's finished letter, squashed onto its baseline (overshoot above 1 stretches it a little)
    const x = Math.floor(c.x), w = Math.ceil(c.x + c.w) - x, y = Math.floor(c.y) - 2, h = Math.ceil(c.y + c.h) - y + 2;
    ctx.drawImage(full, x, y, w, h, x, y + h * (1 - s[k]), w, h * s[k]);
  });
  return canvas.toDataURL("image/png");
}
