// The Make with Makey carousel slides (runs in the render page; carousel.mjs drives it). Split the way the normal
// carousels are (the poster on the cover and the CTA, a look of its own inside):
// - cover: the full fusion poster (DESIGN.md § 4 layers, bottom to top) without the QR: the
//   indigo paint plate, splatter round Makey, the comic layer (deep-indigo edge halftone, faint speed lines, the
//   yellow burst), the Studio headline with misregistered red and cyan plates, Makey's light-blue brush outline and
//   Makey, the comet, sparkles, then the label, tag, caption box and the border lockup. A CTA whose headline needs a
//   joining-word tag (`headRows`) is this composer with the URL and the QR (layout `cta`); any other CTA is the
//   fusion poster composer itself (compose.js, unchanged).
// - inside: the pages, clean and calm (the pre-event insides' structure in the Make with Makey colours). White paper
//   inside the media team's clipped-corner frame (a thin line in the campaign's indigo); one dominant illustration set
//   whole on the paper with no plate: the official Makey in the flat style (two-tone shading, fine ink hairline, no
//   halftone, no brush outline, no emanata), alone or several of him, with CC0 models from the manifest; the section
//   tag in indigo IBM Plex Mono Medium; one Anton statement in ink with the *word* in maker red; a Plex Mono support
//   line; a small MAKE WITH MAKEY label and the counter in indigo. No logo, no QR, nothing comic.
//   The slide's string sets which side the illustration's row starts from (unless the art is `fixed`) and Makey's lean;
//   carousel.mjs alternates the picture above and below the words from the carousel's round string.
import { layoutTreatment, appendTreatmentArtwork } from "/studio/src/treatment.js";
import { drawPosterScene } from "/studio/src/scene.js";
import { canvas, load, alphaBox, starPath, moonSVG, mfLogo, partnerPlate } from "/src/kit.js";
import { rng, paintSVG } from "/src/paint.js";

const C = { ind: "#3a3b9f", deep: "#2a2b86", sky: "#9fd5f4", red: "#ea002a", yel: "#fdc902", ink: "#141414", cyan: "#00aeef", white: "#ffffff" };
const HS = { contrast: 0, variation: 0, pressure: 0.42 };
const F = "/repo/guidelines/brand-guidelines/fonts";
const CSS = `
@font-face{font-family:Plex;font-weight:500;src:url(${F}/IBMPlexMono-Medium.ttf)}
@font-face{font-family:PlexR;font-weight:400;src:url(${F}/IBMPlexMono-Regular.ttf)}
@font-face{font-family:Anton;font-weight:400;src:url(${F}/Anton-Regular.ttf)}
*{box-sizing:border-box;margin:0} body{background:#333}
.poster{position:relative;overflow:hidden} .abs{position:absolute}
.label{font:500 var(--l,56px)/1 Plex;color:#fff;letter-spacing:.06em;white-space:pre}
.tag{display:inline-block;font:500 var(--k,26px)/1.15 Plex;background:#fff;color:${C.ind};padding:.38em .6em .32em;letter-spacing:.02em;white-space:pre}
.cap{display:inline-block;background:${C.yel};border:5px solid ${C.ink};padding:.18em .45em .12em;box-shadow:7px 7px 0 ${C.ink};font:500 var(--t,46px)/1.06 Plex;color:${C.ink};white-space:pre}
.stmt{text-wrap:pretty;font:400 var(--s,96px)/1.06 Anton;color:#fff;text-transform:uppercase;letter-spacing:.008em}
.stmt em{font-style:normal;color:${C.yel};white-space:nowrap}
.sup{font:400 var(--p,34px)/1.38 PlexR;color:#fff;text-wrap:balance}
.count{font:500 26px/1 Plex;color:#fff;letter-spacing:.06em;white-space:pre}
.url{font:500 var(--u,22px)/1.25 Plex;color:${C.sky};white-space:pre;text-shadow:${[[2,0],[-2,0],[0,2],[0,-2],[2,2],[-2,-2],[2,-2],[-2,2]].map(([x,y])=>`${x}px ${y}px 0 ${C.ind}`).join(",")}}
.qrpad{background:#fff;padding:12px}
.lead{display:inline-block;font:500 var(--k,76px)/1 Plex;background:${C.yel};color:${C.ink};padding:.12em .3em .06em;border:4px solid ${C.ink};box-shadow:5px 5px 0 ${C.ink}}
.illu{display:inline-block;font:500 17px/1 Plex;color:#fff;letter-spacing:.14em;border:2px solid #fff;padding:.4em .55em .32em}
.page .plabel,.page .pcount{font:500 22px/1 Plex;color:var(--fr);letter-spacing:.1em;white-space:pre}
.page .ptag{font:500 var(--k,28px)/1 Plex;color:var(--fr);letter-spacing:.12em;white-space:pre}
.page .pstmt{text-wrap:pretty;font:400 var(--s,96px)/1.04 Anton;color:${C.ink};text-transform:uppercase;letter-spacing:.008em}
.page .pstmt em{font-style:normal;color:${C.red};white-space:nowrap}
.page .psup{font:400 var(--p,32px)/1.4 PlexR;color:${C.ink};text-wrap:pretty}
.page .pillu{display:inline-block;font:500 15px/1 Plex;color:${C.ink};letter-spacing:.14em;border:1.5px solid ${C.ink};padding:.42em .55em .34em}`;

function lettering(text, rect, W, H, fg, bg) {
  const [c, g] = canvas(W, H);
  const L = layoutTreatment(text, rect, "air", 0, 1, { font: "original", layout: "stack", ...HS }, "smooth");
  const scene = { width: W, height: H, background: "rgba(0,0,0,0)", ops: [] };
  appendTreatmentArtwork(scene, L, { fg, bg }, rect); drawPosterScene(g, scene); return c;
}
const rot = ([x, y], [cx, cy], deg) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]; };
const inR = (x, y, [a, b, w, h], pad = 0) => x > a - pad && x < a + w + pad && y > b - pad && y < b + h + pad;
const box = (el, P) => { const r = el.getBoundingClientRect(), p = P.getBoundingClientRect(); return [r.left - p.left, r.top - p.top, r.width, r.height]; };

// Makey on the page: fit his drawn box (emanata included) into `fit` [x, y, w, h], aligned by ax/ay (0..1), scaled by
// `scale`, tilted `tilt` degrees about his centre. Returns the placement and his head on the page.
function placeMakey(img, A, fit, { ax = 0.5, ay = 1, scale = 1, tilt = 0 } = {}) {
  const b = alphaBox(img), bw = b.x1 - b.x0, bh = b.y1 - b.y0, k = Math.min(fit[2] / bw, fit[3] / bh) * scale;
  const x = fit[0] + (fit[2] - bw * k) * ax - b.x0 * k, y = fit[1] + (fit[3] - bh * k) * ay - b.y0 * k;
  const cx = x + (b.x0 + bw / 2) * k, cy = y + (b.y0 + bh / 2) * k, [HX, HY] = rot([x + A.head[0] * k, y + A.head[1] * k], [cx, cy], tilt);
  return { x, y, k, tilt, cx, cy, HX, HY, HR: A.head[2] * k, drawn: [x + b.x0 * k, y + b.y0 * k, bw * k, bh * k] };
}
function makeyMask(img, p, W, H) {
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  g.translate(p.cx, p.cy); g.rotate((p.tilt * Math.PI) / 180); g.drawImage(img, p.x - p.cx, p.y - p.cy, img.naturalWidth * p.k, img.naturalHeight * p.k);
  const d = g.getImageData(0, 0, W, H).data;
  return { at: (x, y) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 20; },
    near(x, y, m) { for (const [dx, dy] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m], [m, m], [-m, -m], [m, -m], [-m, m]]) if (this.at(x + dx, y + dy)) return true; return false; },
    inRect(rect) { const [x0, y0, w, h] = rect.map(Math.round); let n = 0; for (let y = Math.max(0, y0); y < Math.min(H, y0 + h); y += 2) for (let x = Math.max(0, x0); x < Math.min(W, x0 + w); x += 2) if (d[(y * W + x) * 4 + 3] > 30) n++; return n; },
    bbox() { let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 30) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1 - x0, y1 - y0]; },
    count(fn) { let n = 0; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 30 && fn(x, y)) n++; return n; } };
}
// his brush outline (light blue, uneven width, flicks, bristle displacement), then him: as compose.js does it
async function drawMakey(P, img, body, p, W, H, R, keep, seedN) {
  const bi = await load(body), ow = Math.max(12, p.HR * 0.15), oc = document.createElement("canvas"); oc.width = W * 2; oc.height = H * 2; const og = oc.getContext("2d"); og.scale(2, 2);
  og.translate(p.cx, p.cy); og.rotate((p.tilt * Math.PI) / 180); const lo = [R(0, 6), R(0, 6)], ox = p.x - p.cx, oy = p.y - p.cy, iw = img.naturalWidth * p.k, ih = img.naturalHeight * p.k;
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 36) { const w = ow * (1 + 0.32 * Math.sin(a * 3 + lo[0]) + 0.18 * Math.sin(a * 7 + lo[1])); og.drawImage(bi, ox + Math.cos(a) * w, oy + Math.sin(a) * w, iw, ih); }
  og.setTransform(2, 0, 0, 2, 0, 0); og.fillStyle = "#000";
  const bb = alphaBox(bi), bx0 = p.x + bb.x0 * p.k, bx1 = p.x + bb.x1 * p.k, by0 = p.y + bb.y0 * p.k, by1 = p.y + bb.y1 * p.k, fcx = (bx0 + bx1) / 2, fcy = (by0 + by1) / 2, frx = (bx1 - bx0) / 2, fry = (by1 - by0) / 2;
  for (let i = 0; i < 10; i++) { const a = R(0, Math.PI * 2), x0 = fcx + Math.cos(a) * frx * 0.86, y0 = fcy + Math.sin(a) * fry * 0.86, l = ow * R(1.2, 3.2), x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l, w = R(5, 10), nx = -Math.sin(a), ny = Math.cos(a);
    if (keep(x1, y1, 6) || x1 < 0 || x1 > W || y1 < 0 || y1 > H) continue; og.beginPath(); og.moveTo(x0 + nx * w, y0 + ny * w); og.lineTo(x1, y1); og.lineTo(x0 - nx * w, y0 - ny * w); og.fill(); if (R(0, 1) < 0.5) { og.beginPath(); og.arc(x1 + Math.cos(a) * 10, y1 + Math.sin(a) * 10, R(2, 5), 0, 7); og.fill(); } }
  og.setTransform(1, 0, 0, 1, 0, 0); og.globalCompositeOperation = "source-in"; og.fillStyle = C.sky; og.fillRect(0, 0, oc.width, oc.height);
  const fid = `brushF${seedN}`;
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute"><filter id="${fid}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.07" numOctaves="2" seed="${seedN}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${(ow * 1.3).toFixed(0)}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
  oc.className = "abs"; oc.style.cssText = `left:0;top:0;width:${W}px;height:${H}px;filter:url(#${fid})`; P.appendChild(oc);
  const im = img.cloneNode(); im.className = "abs";
  im.style.cssText = `left:${p.x}px;top:${p.y}px;width:${iw}px;height:${ih}px;transform-origin:${p.cx - p.x}px ${p.cy - p.y}px;transform:rotate(${p.tilt}deg)`; P.appendChild(im);
}

// the comic layer's parts
function halftone(W, H, cx, cy, r, keep, far = Math.hypot(W, H) * 0.7, gain = 0.9) {
  let o = ""; const ang = 0.26, step = 18, ca = Math.cos(ang), sa = Math.sin(ang);
  for (let v = -H; v < H * 1.6; v += step) for (let u = -W; u < W * 1.6; u += step) { const x = u * ca - v * sa, y = u * sa + v * ca; if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
    const t = Math.min(1, Math.hypot(x - cx, y - cy) / far) * gain; if (t <= 0.04 || keep(x, y, -6)) continue; o += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(step * 0.5 * Math.sqrt(t)).toFixed(2)}" fill="${C.deep}"/>`; }
  return o;
}
function speedLines(cx, cy, r0, n, op, R) { let o = ""; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + R(-0.05, 0.05), s = r0 + R(0, 120), e = 2400, w = i % 5 === 0 ? R(8, 13) : R(2, 5), nx = -Math.sin(a), ny = Math.cos(a);
  o += `<path d="M${cx + Math.cos(a) * s},${cy + Math.sin(a) * s} L${cx + Math.cos(a) * e + nx * w},${cy + Math.sin(a) * e + ny * w} L${cx + Math.cos(a) * e - nx * w},${cy + Math.sin(a) * e - ny * w}Z" fill="#ffffff" opacity="${op}"/>`; } return o; }
function burst(cx, cy, BR, R) { let d = ""; for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + R(-0.07, 0.07), rr = i % 2 ? BR * R(0.62, 0.74) : BR * R(0.92, 1.22); d += `${i ? "L" : "M"}${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr * 0.92).toFixed(1)}`; }
  return `<defs><pattern id="fb" width="11" height="11" patternUnits="userSpaceOnUse"><rect width="11" height="11" fill="${C.yel}"/><circle cx="5.5" cy="5.5" r="2.4" fill="#f39200"/></pattern></defs><path d="${d}Z" fill="url(#fb)" stroke="${C.ink}" stroke-width="6"/>`; }
function sparkles(W, H, n, avoid, R, r, yTop = 50, yBot = H - 50, D = 150) {
  const pts = []; for (let y = yTop; y < yBot; y += 26) for (let x = 50; x < W - 50; x += 26) if (!avoid(x, y)) pts.push([x + R(-8, 8), y + R(-8, 8)]);
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  const pick = []; for (const q of pts) { if (pick.length >= n) break; if (pick.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > D)) pick.push(q); }
  let f = ""; for (const [i, [x, y]] of pick.entries()) { const s4 = 22 * R(0.75, 1.25), rr = R(-0.6, 0.6) * 30;
    f += `<path d="M${x},${y - s4} Q${x + s4 * 0.16},${y - s4 * 0.16} ${x + s4},${y} Q${x + s4 * 0.16},${y + s4 * 0.16} ${x},${y + s4} Q${x - s4 * 0.16},${y + s4 * 0.16} ${x - s4},${y} Q${x - s4 * 0.16},${y - s4 * 0.16} ${x},${y - s4}Z" fill="${i % 2 ? "#ffffff" : C.yel}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round" transform="rotate(${rr} ${x} ${y})"/>`;
    if (i % 3 === 0) f += `<circle cx="${x + s4 * 1.3}" cy="${y - s4 * 0.9}" r="${s4 * 0.18}" fill="${C.yel}" stroke="${C.ink}" stroke-width="2.5"/>`; }
  return { svg: f, n: pick.length };
}
function setup(W, H, ground = C.ind) {
  document.head.insertAdjacentHTML("beforeend", `<style>${CSS}</style>`);
  const P = document.createElement("div"); P.className = "poster"; P.id = "poster"; P.style.cssText = `width:${W}px;height:${H}px;background:${ground}`; document.body.appendChild(P);
  const svg = (inner) => P.insertAdjacentHTML("beforeend", `<svg class="abs" style="left:0;top:0;overflow:visible" width="${W}" height="${H}">${inner}</svg>`);
  const Tx = (x, y, html, style = "") => { P.insertAdjacentHTML("beforeend", `<div class="abs" style="left:${x}px;top:${y}px;${style}">${html}</div>`); return P.lastElementChild; };
  return { P, svg, Tx };
}
async function fonts() { await Promise.all(["500 20px Plex", "400 20px PlexR", "400 20px Anton"].map((f) => document.fonts.load(f))); }
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const emph = (s) => esc(s).replace(/\*([^*]+)\*/g, "<em>$1</em>").replace(/\n/g, "<br>"); // \n: a chosen line break (never a wording change)

// ---------------- cover (and a CTA whose headline needs a joining-word tag) ----------------
// s.headline: rows split by \n, set as one Studio stack; or s.headRows: [[lead, word], …], each row lettered on its own
// with a short joining word as a small yellow tag in front of its row (DESIGN.md § 8.1, as the session covers do),
// because the stack stretches a one-letter row ("A") into a shape that no longer reads. o.qrSVG + s.urlShown: the CTA's
// URL under the caption and the QR in the corner opposite Makey.
export async function cover(o) {
  const { W, H, seed, s, label, makey, mirror = 1, qrSVG } = o, A = makey.anchors, r = rng(seed), R = (a, b) => a + (b - a) * r();
  const { P, svg, Tx } = setup(W, H); await fonts();
  const img = await load(makey.src), LW = 330, logo = [W - 64 - LW, 58, LW], logoR = [logo[0] - 12, logo[1] - 12, LW + 24, LW * 0.215 + 24], mf = [64, H - 64 - LW * 0.215, LW], mfR = [mf[0] - 12, mf[1] - 12, LW + 24, LW * 0.215 + 24], labR = [56, 46, 420, 130]; // TinkerSpace at the top right, the lockup at the bottom left (user, 2026-12-28)
  // layouts: words-top (headline under the label, Makey large below it, the tag and caption in the bottom corner the
  // QR would have had) or words-low (Makey large in the upper middle, headline and text block low)
  // the words stand over the lockup at the bottom left, so these layouts don't mirror; `mirror` only turns the tilt
  let L;
  if (s.layout === "words-low") L = { head: { x: 44, y: 606, w: 992, h: 350 }, headRot: -3 * mirror, text: [64, 996], fit: [130, 168, 820, 438], ax: 0.5, ay: 1, tilt: R(-7, -3) * mirror };
  else if (s.layout === "cta") L = { head: { x: 44, y: 204, w: 992, h: 370 }, headRot: -3 * mirror, text: [64, 628], qrAt: [64, mf[1] - 22 - 200], fit: [490, 650, 590, 800], ax: 0.5, ay: 1, tilt: R(-8, -4) * mirror };
  else L = { head: { x: 44, y: 202, w: 992, h: 404 }, headRot: -3 * mirror, text: [64, 1010], fit: [470, 610, 610, 790], ax: 0.5, ay: 1, tilt: R(-9, -5) * mirror };
  const textR = [L.text[0] - 8, L.text[1] - 8, 470, qrSVG ? 250 : 190], headR = [L.head.x + 20, L.head.y + 20, L.head.w - 40, L.head.h - 40], qrR = L.qrAt ? [L.qrAt[0] - 10, L.qrAt[1] - 10, 220, 220] : [-999, -999, 0, 0];
  let scale = 1, p, mask;
  for (let i = 0; i < 30; i++) { p = placeMakey(img, A, L.fit, { ax: L.ax, ay: L.ay, scale, tilt: L.tilt }); mask = makeyMask(img, p, W, H); if (![logoR, labR, textR, headR, qrR].concat([mfR]).some((q) => mask.inRect(q) > 0)) break; scale *= 0.95; }
  const keepR = [logoR, mfR, labR, [L.head.x, L.head.y, L.head.w, L.head.h], textR, qrR];
  const keep = (x, y, pad = 0) => keepR.some((q) => inR(x, y, q, pad)), gauss = () => (r() + r() + r() - 1.5) / 1.5, { HX, HY, HR } = p;
  // 1 paint plate; 2 splatter round him and painted stars
  P.insertAdjacentHTML("beforeend", `<div class="abs" style="left:0;top:0">${paintSVG(W, H, seed, { mode: "plate", ground: C.ind })}</div>`);
  let sp = ""; for (let i = 0; i < 200; i++) { const x = HX + gauss() * HR * 4, y = HY + gauss() * HR * 3.2, rr = Math.pow(r(), 2.6) * 12 + 1.6; if (x < 20 || x > W - 20 || y < 20 || y > H - 20 || keep(x, y, 14)) continue; sp += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${[C.red, C.yel, C.yel, C.red, "#ffffff"][i % 5]}"/>`; }
  for (let i = 0, n = 0; i < 60 && n < 3; i++) { const x = R(90, W - 90), y = R(90, H - 90), sz = R(14, 24); if (keep(x, y, sz + 10) || Math.hypot(x - HX, y - HY) < HR * 1.7 + 60) continue; n++; sp += n === 1 ? `<path d="${starPath(x, y, sz, R(-0.4, 0.4))}" fill="${C.yel}" stroke="${C.red}" stroke-width="5" stroke-linejoin="round"/>` : `<path d="${starPath(x, y, sz, R(-0.4, 0.4))}" fill="none" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>`; }
  svg(sp);
  // 3 the comic layer
  svg(halftone(W, H, HX, HY, HR, keep) + speedLines(HX, HY, HR * 2.4, 40, 0.12, R) + (s.backdrop === "moon" ? moonSVG(HX, HY, HR * R(1.9, 2.3) * 0.86) : burst(HX, HY, HR * R(1.9, 2.3), R)));
  // 4 the headline's plates, then the headline
  const lean = (c, extra = "") => { c.style.transformOrigin = `${L.head.x + L.head.w / 2}px ${L.head.y + L.head.h / 2}px`; c.style.transform = `${extra} rotate(${L.headRot}deg) skewX(-7deg)`; return c; };
  const rows = s.headRows || [["", s.headline]], rh = L.head.h / rows.length, leads = [];
  rows.forEach(([lead, word], i) => { const ind = lead ? L.leadIndent || 150 : 0, rect = rows.length > 1 ? { x: L.head.x + ind, y: L.head.y + i * rh, w: L.head.w - ind, h: rh - 8 } : L.head;
    for (const [col, dx, dy] of [[C.red, 5, 4], [C.cyan, -3, -2]]) P.appendChild(lean(lettering(word, rect, W, H, col, C.ind), `translate(${dx}px,${dy}px)`));
    P.appendChild(lean(lettering(word, rect, W, H, "#fff", C.ind))); if (lead) leads.push([lead, L.head.x + 10, L.head.y + i * rh + rh * 0.24]); });
  // 5 his brush outline, then him
  await drawMakey(P, img, makey.body, p, W, H, R, keep, Math.floor(R(1, 90)));
  // 6 the comet round his head, on the side away from the words
  if (s.backdrop !== "moon") { const side = HX > W / 2 ? -1 : 1, a0 = Math.PI * 0.95, a1 = Math.PI * 1.7, erx = HR * 2.3, ery = HR * 0.6, th = -0.35 * side;
    const ep = (a) => { const X = Math.cos(a) * erx, Y = Math.sin(a) * ery; return [HX + side * (X * Math.cos(th) - Y * Math.sin(th)), HY + 0.1 * HR + X * Math.sin(th) + Y * Math.cos(th)]; };
    const [sx, sy] = ep(a1), [tx, ty] = ep(a0);
    if (sx > 60 && sx < W - 60 && sy > 60 && !keep(sx, sy, 30)) { let d = ""; for (let i = 0; i <= 30; i++) { const [x, y] = ep(a0 + ((a1 - a0) * i) / 30); d += `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`; }
      svg(`<path d="${d}" fill="none" stroke="${C.red}" stroke-width="14" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${C.yel}" stroke-width="7" stroke-linecap="round"/><path d="${starPath(sx, sy, HR * 0.34, 0.25)}" fill="${C.yel}" stroke="${C.red}" stroke-width="${HR * 0.05}" stroke-linejoin="round"/><path d="${starPath(tx, ty, HR * 0.18, -0.3)}" fill="${C.yel}" stroke="${C.red}" stroke-width="4" stroke-linejoin="round"/>`); } }
  // 7 sparkles in the free space
  const sk = sparkles(W, H, 11, (x, y) => keep(x, y, 34) || mask.near(x, y, 46) || Math.hypot(x - HX, y - HY) < HR * 2.2, R, r);
  svg(sk.svg);
  // 8 label, tag, caption box, logo
  Tx(64, 54, `<div class="label">${esc(label)}</div>`);
  const tag = Tx(L.text[0], L.text[1], `<div class="tag">${esc(s.kicker)}</div>`, "--k:26px"), tb = box(tag, P);
  const cap = Tx(L.text[0], tb[1] + tb[3] + 14, `<div class="cap">${esc(s.name)}</div>`, "--t:46px");
  for (const [lead, x, y] of leads) { const el = Tx(x, y, `<div class="lead">${esc(lead)}</div>`); el.style.transformOrigin = `${L.head.x + L.head.w / 2 - x}px ${L.head.y + L.head.h / 2 - y}px`; el.style.transform = `rotate(${L.headRot}deg) skewX(-7deg)`; }
  let url = null; if (qrSVG) { const cb = box(cap, P); url = Tx(L.text[0], cb[1] + cb[3] + 14, `<div class="url">${esc(s.urlShown)}</div>`, "--u:22px");
    Tx(L.qrAt[0], L.qrAt[1], qrSVG.replace("<svg", `<svg width="176" height="176"`), "width:200px;height:200px").classList.add("qrpad"); }
  P.insertAdjacentHTML("beforeend", mfLogo(...mf) + partnerPlate(...logo));
  await Promise.all([...P.querySelectorAll("img")].map((i) => i.decode()));
  const capB = box(cap, P);
  const urlB = url && box(url, P);
  return { kind: qrSVG ? "cta" : "cover", urlBox: urlB, qrBox: L.qrAt && [L.qrAt[0], L.qrAt[1], 200, 200], makeyOnQR: mask.inRect(qrR), makeyScale: +scale.toFixed(3), makeyDrawn: mask.bbox(), headBox: [L.head.x, L.head.y, L.head.w, L.head.h], text: [tb, capB],
    makeyOnText: mask.inRect(tb) + mask.inRect(capB) + (urlB ? mask.inRect(urlB) : 0), makeyOnLogo: mask.inRect(logoR) + mask.inRect(mfR), sparkles: sk.n };
}



// ---------------- inside: the pages ----------------
// The frame: the media team's clipped-corner frame (the pre-event insides: inset 36 px, the corner cut 120 px at the
// top right), as a thin line in the frame colour (indigo by default; `o.frame`).
const FM = 36, FB = 12, FCUT = 120;
// o.art.items: the illustration's row, left to right; each `{ makey: <pose>, turn, h, dx, lift }` (an official Makey,
// rendered by build.mjs in o.makeys[i]) or `{ still: <id>, h, dx, lift, label }` (a CC0 still). `h` is the item's
// height as a share of the row's height, `dx` pulls it toward the previous item (a share of the row's height), `lift`
// raises it off the baseline. `o.flipRow` reverses the row (the slide's string, unless the art is `fixed`).
export async function inside(o) {
  const { W, H, seed, s, label, counter, makeys = [], stills = {}, picTop, frame = C.ind, flipRow = false } = o, art = s.art || {};
  const r = rng(seed), R = (a, b) => a + (b - a) * r();
  const { P, svg, Tx } = setup(W, H, C.white); P.classList.add("page"); P.style.setProperty("--fr", frame); await fonts();
  // the frame: the outer clipped polygon in the frame colour, the paper inside it
  const fp = (m, cut) => [[m, m], [W - m - cut, m], [W - m, m + cut], [W - m, H - m], [m, H - m]].map((q) => q.join(",")).join(" ");
  svg(`<polygon points="${fp(FM, FCUT)}" fill="${frame}"/><polygon points="${fp(FM + FB, FCUT - FB * 0.41)}" fill="#ffffff"/>`);
  // inside the frame's paper, `e` px clear of its line (the cut corner included)
  const IN = FM + FB, inFrame = (x, y, e = 0) => x >= IN + e && x <= W - IN - e && y >= IN + e && y <= H - IN - e && (W - IN - x) + (y - IN) >= FCUT - FB * 0.41 + e * 1.42;
  const X0 = IN + 46, TW = W - 2 * X0;
  // label (top left) and counter (bottom right, clear of the cut corner)
  const lab = Tx(X0, IN + 40, `<div class="plabel">${esc(label)}</div>`), headR = box(lab, P);
  const cnt = Tx(0, 0, `<div class="pcount">${counter}</div>`), cb = cnt.getBoundingClientRect(); cnt.style.left = W - X0 - cb.width + "px"; cnt.style.top = H - IN - 40 - cb.height + "px";
  const cntR = box(cnt, P);
  // the words: tag, statement (Anton, the largest size that fits), support line
  const block = Tx(X0, 0, `<div class="ptag">${esc(s.tag)}</div><div class="pstmt" style="margin-top:26px;width:${TW}px">${emph(s.text)}</div>${s.support ? `<div class="psup" style="margin-top:22px;width:${TW}px">${esc(s.support)}</div>` : ""}`, `width:${TW}px`);
  const st = block.querySelector(".pstmt"); let size = 120;
  const lines = () => Math.round(st.getBoundingClientRect().height / (size * 1.04));
  // the line count the statement takes at a modest size is its natural break: grow it only while it keeps that count
  // (a two-line statement isn't stretched to three ragged lines), and never past 4 lines (3 with a support line)
  size = 88; st.style.setProperty("--s", size + "px"); const natural = Math.min(lines(), s.support ? 3 : 4);
  for (size = 120; size > 70; size -= 2) { st.style.setProperty("--s", size + "px"); if (lines() <= natural) break; }
  const bh = block.getBoundingClientRect().height, by = picTop ? H - IN - 104 - bh : IN + 118;
  block.style.top = by + "px";
  const blockR = [X0 - 6, by - 6, TW + 12, bh + 12];
  // the picture's zone: between the label and the words, or between the words and the counter
  const tagH = (art.items || []).some((it) => it.still && it.label) ? 44 : 0, gapW = 56;
  const zone = picTop ? [X0, IN + 96, TW, by - gapW - (IN + 96) - tagH] : [X0, by + bh + gapW, TW, H - IN - 96 - tagH - (by + bh + gapW)];
  // the row: each item's opaque box, at its share of the row's height; the whole row as large as the zone allows
  const items = (art.items || []).map((it, i) => ({ ...it, i })), row = flipRow ? [...items].reverse() : items;
  let mi = 0; for (const it of items) if (it.makey) it.src = makeys[mi++];
  for (const it of row) { it.img = await load(it.makey ? it.src : stills[it.still]); const b = alphaBox(it.img); it.b = b; it.ar = (b.x1 - b.x0) / (b.y1 - b.y0); it.hh = it.h ?? 1; it.tilt = it.makey ? R(-3, 3) : 0; it.ex = Math.abs(Math.sin((it.tilt * Math.PI) / 180)) * it.hh; }
  // each item's width in row units, with room on both sides for its lean
  const gap = 28, sumW = row.reduce((t, it, j) => t + it.ar * it.hh + 2 * it.ex - (j ? it.dx ?? 0 : 0), 0), maxH = Math.max(...row.map((it) => it.hh + (it.lift ?? 0)));
  const Z = Math.min(zone[3] / maxH, (zone[2] - gap * (row.length - 1)) / sumW);
  // the row centred in its zone both ways (when the width limits it, the spare height is shared above and below)
  let x = zone[0] + (zone[2] - (sumW * Z + gap * (row.length - 1))) / 2; const base = zone[1] + zone[3] - (zone[3] - maxH * Z) / 2, drawn = [];
  for (const [j, it] of row.entries()) {
    if (j) x -= (it.dx ?? 0) * Z;
    x += it.ex * Z;
    const hpx = it.hh * Z, k = hpx / (it.b.y1 - it.b.y0), wpx = it.ar * hpx, y = base - (it.lift ?? 0) * Z - hpx;
    const left = x - it.b.x0 * k, top = y - it.b.y0 * k;
    P.insertAdjacentHTML("beforeend", `<img class="abs" src="${it.img.src}" style="left:${left}px;top:${top}px;width:${it.img.naturalWidth * k}px;height:${it.img.naturalHeight * k}px;transform-origin:${x + wpx / 2 - left}px ${y + hpx - top}px;transform:rotate(${it.tilt}deg)">`);
    // the drawn box, widened for the lean
    const sx = Math.abs(Math.sin((it.tilt * Math.PI) / 180)) * hpx;
    drawn.push({ id: it.makey ? "makey" : it.still, box: [x - sx, y, wpx + 2 * sx, hpx], label: it.still && it.label });
    x += wpx + it.ex * Z + gap;
  }
  // the ILLUSTRATION tag under the first labelled still (CC0 hardware is an illustration, never evidence)
  const lb = drawn.find((d) => d.label); let tagR = null;
  if (lb) { const t = Tx(Math.max(X0, lb.box[0]), base + 16, `<div class="pillu">ILLUSTRATION</div>`); tagR = box(t, P); }
  P.appendChild(block);
  await Promise.all([...P.querySelectorAll("img")].map((i) => i.decode()));
  const over = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
  const corners = (q) => [[q[0], q[1]], [q[0] + q[2], q[1]], [q[0], q[1] + q[3]], [q[0] + q[2], q[1] + q[3]]];
  const boxes = drawn.map((d) => d.box).concat(tagR ? [tagR] : []);
  return { kind: "inside", stmtSize: size, stmtLines: lines(), block: blockR.map(Math.round), zone: zone.map(Math.round), frame, flipRow,
    art: drawn.map((d) => ({ id: d.id, box: d.box.map(Math.round) })),
    artOutside: boxes.filter((q) => corners(q).some(([cx, cy]) => !inFrame(cx, cy, 16))).length,
    artOnText: boxes.some((q) => over(q, blockR) || over(q, headR) || over(q, cntR)), artScale: +Z.toFixed(1) };
}
