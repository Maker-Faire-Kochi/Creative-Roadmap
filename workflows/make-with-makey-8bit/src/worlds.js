// The five worlds, portrait. Each draws itself on a page `P` for time t, with the ground's top edge at row `y` (cells):
//   world(P, { y, t, st }) → { feet } , the row Makey stands on.
// Only the kit's own pieces, one cell at a time: nothing slides between cells, clouds step, stars blink.
import { piece } from "./px.js";
const step = (t, perSecond) => Math.floor(t * perSecond);
const SINK = 46; // the kit's skies run on behind its grounds, which are 46 cells tall: the horizon hides the sky's last bands
const sky = (P, c, y) => { const top = y + SINK - c.height, x = Math.round((P.w - c.width) / 2); if (top > 0) { const p = c.getContext("2d").getImageData(c.width / 2, 0, 1, 1).data; P.rect(0, 0, P.w, top, `rgb(${p[0]},${p[1]},${p[2]})`); } P.put(c, x, top); };
const floor = (P, c, y, dx = 0) => { const x = Math.round((P.w - c.width) / 2 + dx), p = c.getContext("2d").getImageData(2, c.height - 1, 1, 1).data; P.rect(0, y + 4, P.w, P.h, `rgb(${p[0]},${p[1]},${p[2]})`); P.put(c, x, y); }; // below its last row: that row's colour
const stand = (P, c, x, row, o) => P.put(c, x, row - c.height * (o?.k || 1), o);
const all = async (names) => Object.fromEntries(await Promise.all(names.map(async (n) => [n.split("/")[1], await piece(n)])));
/** kit art in other colours: `map` is { "#from": "#to" }, exact colours only, so every edge stays hard */
const repaint = (src, map) => { const c = document.createElement("canvas"); c.width = src.width; c.height = src.height; const g = c.getContext("2d"); g.drawImage(src, 0, 0); const im = g.getImageData(0, 0, c.width, c.height), d = im.data; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const to = map["#" + ((1 << 24) | (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).slice(1)]; if (to) { const n = parseInt(to.slice(1), 16); d[i] = n >> 16; d[i + 1] = (n >> 8) & 255; d[i + 2] = n & 255; } } g.putImageData(im, 0, 0); return c; };
const hash = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const twinkle = (P, t, y0, y1, n, cols, [a, b]) => { for (let i = 0; i < n; i++) { const y = y0 + Math.floor(hash(i, 2) * Math.max(1, y1 - y0)); if ((step(t, 3) + i) % 5 && (y < a || y > b)) P.rect(Math.floor(hash(i, 1) * P.w), y, 1, 1, cols[i % cols.length]); } }; // no star among the words (rows a to b)
export const DARK = ["space", "doom"]; // worlds where Makey's black motion marks would disappear: they turn yellow
export const FEET_AT = 18; // Makey stands this far below the horizon, in every world

// low: the row where the words end. Nothing but sky, stars and clouds may rise above it.
export const WORLDS = {
  fair: { need: ["1-Backgrounds/Sky", "14-Fair-and-outdoors/City-skyline", "12-Surfaces/Grass", "14-Fair-and-outdoors/Bunting", "4-Sky-and-effects/Cloud-large", "4-Sky-and-effects/Cloud-small", "14-Fair-and-outdoors/Bush"],
    draw(P, k, { y, t, low, side }) { sky(P, k.Sky, y); const loop = (x, w) => ((((x + w) % (P.w + w * 2)) + P.w + w * 2) % (P.w + w * 2)) - w;
      P.put(k["City-skyline"], side ? -132 : -66, Math.max(low + 9, y - k["City-skyline"].height + 2)); P.put(k["Cloud-large"], loop(70 + step(t, 2), 32), low + 6); P.put(k["Cloud-small"], loop(2 + step(t, 1), 18), low + 3);
      floor(P, k.Grass, y); stand(P, k.Bush, -6, y + 5); } },
  workshop: { need: ["11-More-backgrounds/Workshop-wall", "12-Surfaces/Wooden-desk", "8-Electronics/3D-printer", "7-Tools/Toolbox", "9-Desk-items/Plant", "13-Workshop/Wall-shelf"],
    draw(P, k, { y }) { const w = k["Workshop-wall"], x = Math.round((P.w - w.width) / 2), top = y + 20 - w.height; for (let v = top - 80; v >= -w.height; v -= 80) { P.g.save(); P.g.beginPath(); P.g.rect(0, v * 10, P.W, 800); P.g.clip(); P.put(w, x, v); P.g.restore(); } P.put(w, x, top);
      floor(P, k["Wooden-desk"], y); stand(P, k["3D-printer"], 36, y + 7); } },
  backwater: { need: ["11-More-backgrounds/Sunset-sky", "14-Fair-and-outdoors/Hills", "12-Surfaces/Water", "12-Surfaces/Grass", "14-Fair-and-outdoors/Kerala-houseboat", "14-Fair-and-outdoors/Sun", "14-Fair-and-outdoors/Bush"],
    draw(P, k, { y, t, low }) { const sea = y - 12; sky(P, k["Sunset-sky"], sea); P.put(k.Hills, -70, Math.max(low + 2, sea - k.Hills.height + 10)); floor(P, k.Water, sea, step(t, 2) % 4);
      P.put(k["Kerala-houseboat"], Math.round(40 + t), sea - 13 + (step(t, 2) % 2)); floor(P, k.Grass, y); stand(P, k.Bush, -8, y + 5); } },
  space: { need: ["16-Outer-space/Space-sky", "16-Outer-space/Moon-ridge", "16-Outer-space/Moon-ground", "16-Outer-space/Comet", "16-Outer-space/Blue-planet", "16-Outer-space/Crystals"],
    draw(P, k, { y, t, low, top }) { sky(P, k["Space-sky"], y); twinkle(P, t, 2, low + 30, 60, ["#ffffff", "#aab4ff", "#fee107"], [top - 2, low]); P.put(k["Moon-ridge"], -60, y - k["Moon-ridge"].height + 1); floor(P, k["Moon-ground"], y);
      P.put(k.Comet, 60 + (step(t, 4) % 30), low + 3); P.put(k["Blue-planet"], 2, Math.max(low + 3, y - 34)); stand(P, k.Crystals, 44, y + 8); } },
  doom: { need: ["15-Doomsday/Doom-sky", "15-Doomsday/Ruins-far", "15-Doomsday/Ruins-near", "15-Doomsday/Dead-ground", "15-Doomsday/Portal", "15-Doomsday/Lava-cracks", "15-Doomsday/Lightning-left", "15-Doomsday/Lightning-right", "15-Doomsday/Embers", "15-Doomsday/Warning-sign"],
    draw(P, k, { y, t, low, top, portal = true, px, map }) { sky(P, k["Doom-sky"], y); twinkle(P, t, 2, y - 10, 60, ["#ff5ad0", "#7df4ff", "#fee107"].map((c) => map?.[c] || c), [top - 2, low]); P.put(k["Ruins-far"], -66, y - k["Ruins-far"].height + 1);
      const p = k.Portal, x = px ?? Math.round((P.w - p.width) / 2); P.put(k["Ruins-near"], -66, y - k["Ruins-near"].height + 1); if (portal) { P.put(p, x, Math.max(low + 1, y - p.height + 14) + (step(t, 2) % 2)); }
      floor(P, k["Dead-ground"], y); if (y + 48 > P.h) P.put(k["Lava-cracks"], -66, y + 1); if (portal && step(t, 6) % 5 < 2) { if (px === undefined) P.put(k["Lightning-left"], x - 6, y - k["Lightning-left"].height + 6); P.put(k["Lightning-right"], x + p.width - 8, y - k["Lightning-right"].height + 6); }
      P.put(k.Embers, -40, y - 30 - (step(t, 4) % 6)); if (px === undefined) stand(P, k["Warning-sign"], 86, y + 16); } },
};
/** map: other colours for the world (the villain's palette brings its own, costume.js) */
export const loadWorld = async (name, map = null) => { const w = WORLDS[name]; if (!w) throw new Error(`no world "${name}" (${Object.keys(WORLDS).join(", ")})`); const k = await all(w.need); if (map) for (const n in k) k[n] = repaint(k[n], map); return (P, o) => { w.draw(P, k, { ...o, map }); return { feet: o.y + FEET_AT }; }; };
