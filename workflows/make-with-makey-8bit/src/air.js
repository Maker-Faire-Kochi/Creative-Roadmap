// The riverside in haze (Week 2, "Breathe easy"): one long landscape, 108 cells a slide, in the kit's pieces. The city is at
// its start, hills and houseboats further on. `haze(x, y)` says how thick the air is at a cell (0 clear to 1); the colours are
// mixed towards the haze in seven flat steps and dithered between them, so it stays pixel art: no blur, no gradient.
//   const air = await loadAir(); air(P, { y, sea, wx, t, haze, clouds })      clouds: more of them, [piece, x on the page, row]; y: the grass's top row; sea: the river's; wx: the page's place in the landscape
import { page, piece, CELL } from "./px.js";
const HAZE = [226, 201, 150], STEPS = 7, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const NAMES = ["14-Fair-and-outdoors/City-skyline", "21-Riverside/Pale-hills", "21-Riverside/River", "21-Riverside/Plain-grass", "14-Fair-and-outdoors/Kerala-houseboat", "14-Fair-and-outdoors/Bush", "21-Riverside/White-cloud-large", "21-Riverside/White-cloud-small", "21-Riverside/White-cloud-wide"];
export const loadAir = async () => { const k = Object.fromEntries(await Promise.all(NAMES.map(async (n) => [n.split("/")[1], await piece(n)])));
  return (P, { y, sea = y - 12, wx = 0, t = 0, haze = () => 0, low = 0, clouds = [] }) => { const { W, H } = P;
    // each layer is drawn one pixel a cell, hazed (far things more), then enlarged onto the page
    const layer = (amount, draw) => { const L = page(W, H, 1 / CELL), { cv, g } = L; draw(L); const im = g.getImageData(0, 0, cv.width, cv.height), d = im.data;
      for (let j = 0, i = 0; j < cv.height; j++) for (let x = 0; x < cv.width; x++, i += 4) { if (d[i + 3] < 128) continue; const v = Math.max(0, Math.min(1, haze(x, j))) * STEPS, f = Math.floor(v), a = ((f + (v - f > BAYER[(j % 4) * 4 + ((x + wx) % 4)] ? 1 : 0)) / STEPS) * amount; for (let c = 0; c < 3; c++) d[i + c] = Math.round(d[i + c] + (HAZE[c] - d[i + c]) * a); }
      g.putImageData(im, 0, 0); P.g.imageSmoothingEnabled = false; P.g.drawImage(cv, 0, 0, cv.width * CELL, cv.height * CELL); };
    const at = (L, c, x, row, o) => { if (x - wx < L.w && x - wx + c.width > 0) L.put(c, x - wx, row, o); }, stand = (L, c, x, row, o) => at(L, c, x, row - c.height, o);
    layer(1, (L) => L.rect(0, 0, L.w, L.h, "#9fd5f4"));
    layer(0.9, (L) => { for (const [n, x, dy] of [["White-cloud-wide", 236, 6], ["White-cloud-large", 372, 10], ["White-cloud-small", 440, 3], ["White-cloud-large", 520, 5], ["White-cloud-small", 610, 12], ["White-cloud-large", 668, 7], ["White-cloud-wide", 742, 11], ["White-cloud-large", 818, 5], ["White-cloud-small", 905, 9]]) at(L, k[n], x, low + dy); for (const [n, x, row] of clouds) L.put(k[n], x, row); });
    layer(0.72, (L) => { stand(L, k["City-skyline"], -14, sea + 25); stand(L, k["City-skyline"], 226, sea + 25); // low enough to stay under the words
      for (let x = 330; x < 1300; x += 240) at(L, k["Pale-hills"], x, sea - 18); });
    layer(0.5, (L) => { L.put(k.River, 0, sea); for (const x of [706, 868]) at(L, k["Kerala-houseboat"], x, sea - 14 + (Math.floor(t) % 2)); });
    layer(0.34, (L) => { L.put(k["Plain-grass"], -((wx % 60) + 6), y - 3); L.rect(0, y + 44, L.w, L.h, "#2fb56b"); for (const x of [96, 310, 636, 728]) stand(L, k.Bush, x, y + 5); }); }; };
