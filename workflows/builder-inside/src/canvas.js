// Browser side: the canvas helpers the overlay and the ending share. All measures are in the reel's 1080×1920 px.
export const W = 1080, H = 1920;
export const canvas = (scale) => { const c = document.createElement("canvas"); c.width = W * scale; c.height = H * scale; const g = c.getContext("2d", { willReadFrequently: true }); g.scale(scale, scale); g.textBaseline = "alphabetic"; return { c, g }; };
export const image = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
export async function fonts(list) { for (const [family, url, desc] of list) document.fonts.add(await new FontFace(family, `url("${url}")`, desc).load()); }
export const box = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
/** the baseline of a line of text whose line box is `line` px high and starts at `top`, as a page would set it */
export const baseline = (g, top, line) => { const m = g.measureText("x"); return top + (line - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent; };
/** runs: [[text, colour]] one after the other from x */
export const runs = (g, list, x, y) => { for (const [t, fill] of list) { g.fillStyle = fill; g.fillText(t, x, y); x += g.measureText(t).width; } return x; };
export const width = (g, list) => list.reduce((a, [t]) => a + g.measureText(t).width, 0);
/** draws a finished layer, moved by dx, dy and faded; whole steps of 2 px, so a half-size draft moves by whole pixels too */
export const lay = (g, layer, alpha = 1, dx = 0, dy = 0) => { g.save(); g.globalAlpha = alpha; g.drawImage(layer, 2 * Math.round(dx / 2), 2 * Math.round(dy / 2), W, H); g.restore(); };
