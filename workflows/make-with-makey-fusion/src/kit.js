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
