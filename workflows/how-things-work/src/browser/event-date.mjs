// Browser side: the event end card's date in the Poster Studio's letters (Studio Sans, air mode), white on the
// ground, as stacked blocks (e.g. "5-6" large, "FEBRUARY 2027" below). Each block fills its own rect; its letters
// squash up into place (as the opener's rows), then keep the studio's elastic loop motion. The lockup and the
// supporting lines are HTML on top (compositions/end.html).
import { layoutTreatment, appendTreatmentArtwork } from "/studio/src/treatment.js";
import { drawPosterScene } from "/studio/src/scene.js";

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const backOut = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
let P, canvas, ctx;

/** p: { width, height, fps, loop, fg, bg, settings, blocks: [{ text, rect: {x,y,w,h}, at }], inDur } */
export function init(p) {
  P = p;
  canvas = document.createElement("canvas");
  canvas.width = p.width; canvas.height = p.height;
  ctx = canvas.getContext("2d", { alpha: false });
  return true;
}

export function frame(i) {
  const t = i / P.fps;
  const scene = { width: P.width, height: P.height, background: "rgba(0,0,0,0)", ops: [] };
  for (const b of P.blocks) {
    const L = layoutTreatment(b.text, b.rect, "air", (t / P.loop + b.at) % 1, 1, { font: "original", layout: "stack", ...P.settings }, "smooth");
    const n = Math.max(1, L.cells.length - 1);
    L.cells = L.cells.filter((c) => {
      const s = backOut(clamp((t - b.at - (c.index / n) * 0.16) / P.inDur));
      const h = c.h; c.h = h * s; c.y += h - c.h;
      return c.h > 1.5;
    });
    for (const lr of L.rows) lr.cells = L.cells.filter((c) => c.row === lr.index);
    appendTreatmentArtwork(scene, L, { fg: P.fg, bg: P.bg }, b.rect);
  }
  ctx.fillStyle = P.bg; ctx.fillRect(0, 0, P.width, P.height);
  drawPosterScene(ctx, scene);
  return canvas.toDataURL("image/png");
}
