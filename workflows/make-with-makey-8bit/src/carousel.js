// The inside slides of an 8-bit carousel, in the page. One landscape runs under the whole set (air.js); each slide has a white
// board with a stepped edge for its words (tag, statement in Jersey 10 with one red word, a line or more in IBM Plex Mono) and
// Makey at the world's own size doing the thing, with one or two kit props. Words and Makey swap places from slide to slide:
// board on top and Makey on the ground, or (`up: true`) the board on the ground and Makey standing on its top edge.
import { page, piece, motion, fonts, CELL, NAVY, WHITE, RED, YEL } from "./px.js";
import { loadAir } from "./air.js";
const M = 50, W = 1080, H = 1350, GROUND = 119, BOARD = [5, 13, 98, 69], UP = 58; // the board: x, y, w, h in cells; UP: its top row when Makey stands on it
export async function setup(s, { dpr, index, count, label, clears }) {
  await fonts(); const P = page(W, H, dpr), { g } = P, air = await loadAir(), wx = index * 108, art = s.art, up = !!s.up, FEET = up ? UP : 126;
  const me = art.makey && (await motion(art.makey.motion, art.makey.dir || "Front-right"))[art.makey.still ?? 0], props = await Promise.all((art.props || []).map(async (p) => ({ ...p, c: await piece(p.piece) })));
  const words = s.text.split("\n").map((l) => l.split(" ").map((w) => ({ red: /^\*|\*$/.test(w) || false, w: w.replace(/\*/g, "") }))); // *word* is the red one
  const wrap = (u, w) => { const sp = P.width(" ", "Jersey", u), out = []; for (const l of words) { let line = [], x = 0; for (const o of l) { const n = P.width(o.w, "Jersey", u); if (x && x + sp + n > w) { out.push(line); line = []; x = 0; } line.push({ ...o, x: x ? x + sp : 0 }); x += (x ? sp : 0) + n; } out.push(line); } return out; };
  const plexWrap = (t, size, w) => { g.font = `600 ${size}px Plex`; const out = []; let l = ""; for (const x of t.split(" ")) { const n = l ? l + " " + x : x; if (l && g.measureText(n).width > w) { out.push(l); l = x; } else l = n; } return l ? [...out, l] : out; };
  const [bx, by, bw, bh] = [BOARD[0], up ? UP : BOARD[1], BOARD[2], BOARD[3]].map((v) => v * CELL), pad = 50, size = 36, lead = 50, sup = s.support ? plexWrap(s.support, size, bw - pad * 2) : [], room = bh - (up ? 125 : 90) - (sup.length ? 40 + (sup.length - 1) * lead + 25 : 0);
  const u = 10, lines = wrap(u, bw - pad * 2); // one letter size for every inside slide: too long means fewer words, not smaller ones
  if (lines.length * 12 * u - 2 * u > room || Math.max(...lines.flat().map((o) => o.x + P.width(o.w, "Jersey", u))) > bw - pad * 2) throw new Error(`"${s.text}" doesn't fit its board: shorten it`);
  air(P, { y: GROUND, sea: GROUND - 14, wx, low: 80, clouds: art.clouds, haze: (x) => clears(wx + x) });
  P.plex(label, M, 62, 34, { col: NAVY }); P.plex(`${index + 1}/${count}`, W - M, 62, 34, { col: NAVY, align: "right" });
  const step = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x + 20, y, w - 40, h); g.fillRect(x + 10, y + 10, w - 20, h - 20); g.fillRect(x, y + 20, w, h - 40); }; // corners cut in two cells
  step(bx + 10, by + 10, bw, bh, NAVY); step(bx, by, bw, bh, NAVY); step(bx + 10, by + 10, bw - 20, bh - 20, WHITE); P.tag(s.tag, bx + pad, up ? by + 35 : by - 25, 40);
  const block = lines.length * 12 * u - 2 * u + (sup.length ? 40 + (sup.length - 1) * lead + size * 0.7 : 0), top = up ? 100 : 60, y0 = by + top + (bh - top - 20 - block) / 2; // the words sit in the middle of the board
  lines.forEach((l, i) => l.forEach((o) => P.text(o.w, bx + pad + o.x, y0 + i * 12 * u, u, { col: o.red ? RED : NAVY })));
  sup.forEach((l, i) => P.plex(l, bx + pad, y0 + lines.length * 12 * u - 2 * u + 40 + i * lead, size, { col: NAVY }));
  const place = (p) => { const k = p.k || 1; P.put(p.c, p.x, (p.up !== undefined ? FEET - p.up : FEET) - p.c.height * k, { k }); };
  props.filter((p) => !p.front).forEach(place); if (me) P.actor(me, art.makey.x ?? 54, FEET, { k: art.makey.k || 1 }); props.filter((p) => p.front).forEach(place);
  return { P };
}
