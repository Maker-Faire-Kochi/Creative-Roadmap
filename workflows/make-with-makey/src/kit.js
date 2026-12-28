// Small browser-side helpers shared by the composers: a 2× canvas, an image loader, the tight box of an image's
// opaque pixels, and a five-point star path. Served at /src/kit.js.
function canvas(W, H) { const c = document.createElement("canvas"); c.width = W * 2; c.height = H * 2; c.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px`; const g = c.getContext("2d"); g.scale(2, 2); return [c, g]; }
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
function alphaBox(img) { // tight box of the opaque pixels, in image px
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 100) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0, y0, x1, y1 };
}
const starPath = (x, y, r, rot) => { let d = ""; for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.46 : r; d += `${i ? "L" : "M"}${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`; } return d + "Z"; };
export { canvas, load, alphaBox, starPath };
// the moon behind Makey for a night event (backdrop "moon", in place of the burst): the burst's yellow halftone page as
// a disc with an ink edge, an orange shadow side and a few craters
export function moonSVG(cx, cy, R) {
  const craters = [[-0.62, -0.42, 0.15], [-0.74, 0.12, 0.09], [0.5, -0.66, 0.11], [0.74, -0.2, 0.15], [0.66, 0.36, 0.08], [-0.5, 0.58, 0.12], [-0.22, -0.8, 0.07]];
  return `<defs><pattern id="mn" width="11" height="11" patternUnits="userSpaceOnUse"><rect width="11" height="11" fill="#fdc902"/><circle cx="5.5" cy="5.5" r="1.7" fill="#f39200"/></pattern><pattern id="mn2" width="11" height="11" patternUnits="userSpaceOnUse"><rect width="11" height="11" fill="#fdc902"/><circle cx="5.5" cy="5.5" r="4.2" fill="#f39200"/></pattern></defs>`
    + `<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#mn2)"/><path d="M${cx - R * 0.5},${cy + R * 0.866} A${R},${R} 0 1 1 ${cx + R * 0.866},${cy + R * 0.5} A${R * 1.05},${R * 1.05} 0 0 1 ${cx - R * 0.5},${cy + R * 0.866}Z" fill="url(#mn)"/>`
    + craters.map(([x, y, s]) => `<circle cx="${cx + x * R}" cy="${cy + y * R}" r="${s * R}" fill="#f39200" stroke="#141414" stroke-width="4"/>`).join("")
    + `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#141414" stroke-width="6"/>`;
}
// The two logos (user, 2026-12-28): TinkerSpace by TinkerHub, black on a white plate of the lockup's size, at the top
// right; the Maker Faire Kochi lockup at the bottom left. mfLogo and partnerPlate: x, y, width.
export const LOGO_AR = 0.215;
export const partnerPlate = (x, y, w) => `<div class="abs" style="left:${x}px;top:${y}px;width:${w}px;height:${w * LOGO_AR}px;background:#fff;display:flex;align-items:center;justify-content:center"><img src="/repo/brand/logo/partners/tinkerspace-by-tinkerhub-black.png" style="height:${w * LOGO_AR * 0.72}px;display:block"></div>`;
export const mfLogo = (x, y, w) => `<img class="abs" src="/repo/brand/logo/official/MF_Kochi_Logo_border.png" style="left:${x}px;top:${y}px;width:${w}px">`;
