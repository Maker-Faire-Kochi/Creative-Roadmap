// The fusion poster (DESIGN.md): the painting's indigo ground and paint plate, a comic layer printed over it (deeper
// indigo halftone toward the edges, faint speed lines, a yellow halftone burst behind Makey), the halftone-printed
// official Makey with a light-blue brush outline, the Poster Studio headline with misregistered red and cyan plates,
// a white tag, a yellow caption box, sparkles in the free space, the QR and the official lockup.
// One of six archetypes per poster (build.mjs picks it from the spec's random strings); this module places Makey by
// his anchors (head, hands, ground), the words, the QR and the logo, and never lets him cover the logo or the QR.
import { layoutTreatment, appendTreatmentArtwork } from "/studio/src/treatment.js";
import { drawPosterScene } from "/studio/src/scene.js";
import { canvas, load, alphaBox, starPath, moonSVG, partnerPlate } from "/src/kit.js";
import { rng, paintSVG } from "/src/paint.js";

const C = { ind: "#3a3b9f", sky: "#9fd5f4", red: "#ea002a", yel: "#fdc902", paper: "#f4eedf", ink: "#141414", cyan: "#00aeef", mag: "#e6007e", white: "#ffffff" };
const HS = { contrast: 0, variation: 0, pressure: 0.42 };
const css = (sk) => `
@font-face{font-family:Plex;font-weight:500;src:url(/repo/guidelines/brand-guidelines/fonts/IBMPlexMono-Medium.ttf)}
*{box-sizing:border-box;margin:0} body{background:#333}
.poster{position:relative;overflow:hidden} .abs{position:absolute}
.label{font:500 var(--l,56px)/1 Plex;color:${sk.fg};letter-spacing:.06em;white-space:pre}
.tag{display:inline-block;font:500 var(--k,26px)/1.15 Plex;background:${sk.tagBg};color:${sk.tagFg};padding:.38em .6em .32em;letter-spacing:.02em}
.title{display:inline-block;font:500 var(--t,48px)/1.06 Plex;color:${sk.fg};white-space:pre;letter-spacing:-.01em}
.cap{display:inline-block;background:${C.yel};border:5px solid ${C.ink};padding:.18em .45em .12em;box-shadow:7px 7px 0 ${C.ink};font:500 var(--t,46px)/1.06 Plex;color:${C.ink};white-space:pre}
.url{font:500 var(--u,24px)/1.25 Plex;color:${sk.url};white-space:pre}
.qrpad{background:#fff;padding:12px;${sk.comic ? `border:4px solid ${C.ink}` : ""}}`;
const SKINS = {
  fusion: { ground: C.ind, fg: "#fff", tagBg: "#fff", tagFg: C.ind, url: C.sky, logo: "MF_Kochi_Logo_border.png", logoAR: 0.215, comic: false, fusion: true },
};

function lettering(text, rect, W, H, fg, bg) {
  const [c, g] = canvas(W, H);
  const L = layoutTreatment(text, rect, "air", 0, 1, { font: "original", layout: "stack", ...HS }, "smooth");
  const scene = { width: W, height: H, background: "rgba(0,0,0,0)", ops: [] };
  appendTreatmentArtwork(scene, L, { fg, bg }, rect); drawPosterScene(g, scene); return c;
}
// the top of the letters under x (for standing on the words)
function letterTop(cv, x, fallback) { const g = cv.getContext("2d"), d = g.getImageData(0, 0, cv.width, cv.height).data, x0 = Math.max(0, Math.round((x - 50) * 2)), x1 = Math.min(cv.width, Math.round((x + 50) * 2));
  for (let y = 0; y < cv.height; y++) for (let xx = x0; xx < x1; xx++) if (d[(y * cv.width + xx) * 4 + 3] > 128) return y / 2; return fallback; }

// ---- the six archetypes: where everything goes (post 1080×1350; story 1080×1920 keeps text inside y 200–1720) ----
function layout(arch, W, H, fmt, R, m, sk, lines) { // lines: of the caption box
  const T = fmt === "story" ? 210 : 0, B = fmt === "story" ? 1715 : H, hgt = B - T, LW = sk.comic ? 400 : 330, LH = LW * sk.logoAR;
  const L = { label: [64, T + 54], logo: [W - 64 - LW, T + 58, LW], qr: 176, tagSize: 26, titleSize: 46, urlSize: 22 };
  const mfY = B - 64 - LH, block = 216 + 49 * Math.max(0, lines - 2), wordsTo = mfY - 24; // the lockup stands at the bottom left (user, 2026-12-28); the caption block above it is about `block` high
  const mx = (x, w = 0) => (m > 0 ? x : W - x - w); // mirror a rect's x
  if (arch === "peek") { // his giant head rising over the bottom corner, claws on the edge, looking up at the words
    Object.assign(L, { head: { x: mx(60, 760), y: T + 190, w: 760, h: hgt * 0.34 }, headRot: -3 * m, text: [mx(64, 520), T + 190 + hgt * 0.34 + 46], qrAt: [mx(64, 200), B - 64 - 200], textW: 520,
      mk: { anchor: "head", at: [mx(W * 0.74), H - W * 0.2 - (fmt === "story" ? 150 : 0)], HR: W * R(0.2, 0.23), rot: R(-14, -8) * m } });
  } else if (arch === "hang") { // dangling from the top edge by his claws, feet just above the full-width words (about to drop on them)
    const hh = hgt * 0.24, hy = wordsTo - block - 34 - hh;
    Object.assign(L, { label: [mx(W - 64 - 400, 400), T + 54], logo: [mx(W - 64 - LW, LW), T + 54 + 140, LW], head: { x: 64, y: hy, w: 952, h: hh }, headRot: -2 * m, text: [64, hy + hh + 34], qrAt: [W - 64 - 200, B - 64 - 200], textW: 600,
      mk: { anchor: "hands", at: [mx(W * R(0.3, 0.36)), -6], feetTo: hy + 26, rot: R(-5, 5) } });
  } else if (arch === "leap") { // a diagonal jump across the poster
    Object.assign(L, { head: { x: 64, y: wordsTo - block - 300, w: 952, h: 270 }, headRot: -6 * m, text: [64, wordsTo - block], qrAt: [W - 64 - 200, B - 248], textW: 600,
      mk: { anchor: "chest", at: [mx(W * 0.6), T + hgt * 0.34], bodyH: hgt * R(0.46, 0.52), rot: R(-18, -11) * m } });
  } else if (arch === "giant") { // the words are the hero; Makey small, standing on them
    const hh = Math.min(hgt * 0.39, wordsTo - block - 40 - T - hgt * 0.3); Object.assign(L, { head: { x: 40, y: T + hgt * 0.3, w: 1000, h: hh }, headRot: 0, text: [64, T + hgt * 0.3 + hh + 40], qrAt: [W - 64 - 200, B - 64 - 200], textW: 600,
      mk: { anchor: "ground", at: [mx(W * R(0.66, 0.8)), "letters"], bodyH: hgt * R(0.27, 0.32), rot: 0 } });
  } else if (arch === "side") { // leaning in from one edge at mid height
    Object.assign(L, { head: { x: mx(330, 690), y: T + 200, w: 690, h: hgt * 0.3 }, headRot: 2 * m, text: [mx(430, 600), T + 200 + hgt * 0.3 + 40], qrAt: [mx(W - 64 - 200, 200), B - 64 - 200], textW: 600,
      mk: { anchor: "head", at: [mx(W * 0.1), T + hgt * 0.66], HR: W * R(0.22, 0.26), rot: R(6, 12) * m } });
  } else { // closeup: his face fills the top; the words sit over his body
    Object.assign(L, { head: { x: 64, y: T + hgt * 0.455, w: 952, h: hgt * 0.24 }, headRot: -2, headOver: true, text: [64, T + hgt * 0.695 + 30], qrAt: [W - 64 - 200, B - 64 - 200], textW: 600,
      mk: { anchor: "head", at: [W * R(0.36, 0.44), T + hgt * 0.27], HR: W * R(0.36, 0.42), rot: R(-6, 6) } });
  }
  // peek and side put the QR in the free bottom corner: it moves up and the lockup goes under it (at the bottom right only when Makey himself fills the left corner)
  const own = arch === "peek" || arch === "side"; if (own) L.qrAt[1] -= LH + 22;
  L.mf = [own ? (L.qrAt[0] < W / 2 ? 64 : W - 64 - LW) : 64, mfY, LW];
  L.textLim = own ? (L.text[0] < W / 2 === L.qrAt[0] < W / 2 ? L.qrAt[1] : B) : mfY;
  return L;
}

export async function compose({ track, copy, makey, skin = "fusion", arch, fmt, W, H, qrSVG, seed, urlShown, mirror = 1, filler = "sparkle", backdrop = "burst", makeyX }) {
  const sk = SKINS[skin]; document.head.insertAdjacentHTML("beforeend", `<style>${css(sk)}</style>`);
  await document.fonts.load("500 20px Plex");
  const r = rng(seed), R = (a, b) => a + (b - a) * r(), m = mirror;
  const Lo = layout(arch, W, H, fmt, R, m, sk, track.name.split("\n").length), A = makey.anchors;
  if (makeyX != null) Lo.mk.at[0] = W * makeyX; // the spec's own place for him across the poster (0..1)
  const P = document.createElement("div"); P.className = "poster"; P.id = "poster"; P.style.cssText = `width:${W}px;height:${H}px;background:${sk.ground}`; document.body.appendChild(P);
  const svg = (inner, extra = "") => `<svg class="abs" style="left:0;top:0;overflow:visible${extra}" width="${W}" height="${H}">${inner}</svg>`;
  const img = await load(makey.src), b = alphaBox(img);

  // the headline first: some archetypes stand Makey on it
  const head = lettering(copy.headline, Lo.head, W, H, sk.comic ? C.ink : "#fff", sk.ground);
  // Makey's scale and position from his anchors
  const anc = { head: [A.head[0], A.head[1]], hands: A.hands.reduce((s, p) => [s[0] + p[0] / A.hands.length, s[1] + p[1] / A.hands.length], [0, 0]), ground: A.ground, chest: [A.head[0], A.top[1] + (A.ground[1] - A.top[1]) * 0.45] };
  const bodyPx = A.ground[1] - A.top[1];
  let k = Lo.mk.HR ? Lo.mk.HR / A.head[2] : Lo.mk.feetTo ? (Lo.mk.feetTo - Lo.mk.at[1]) / (A.ground[1] - (A.hands[0][1] + A.hands[1][1]) / 2) : Lo.mk.bodyH / bodyPx, at = [...Lo.mk.at];
  if (at[1] === "letters") at[1] = letterTop(head, at[0], Lo.head.y) + (makeyX != null ? -18 : 4); // -18: his outline stays off the letters
  const logoR = [Lo.logo[0] - 12, Lo.logo[1] - 12, Lo.logo[2] + 24, Lo.logo[2] * sk.logoAR + 24], mfR = [Lo.mf[0] - 12, Lo.mf[1] - 12, Lo.mf[2] + 24, Lo.mf[2] * sk.logoAR + 24], qrR = [Lo.qrAt[0] - 10, Lo.qrAt[1] - 10, 220, 220];
  // the logo and the QR are never covered: shrink him (round his anchor) until his drawn pixels clear both
  const probe = document.createElement("canvas"); probe.width = W; probe.height = H; const pg = probe.getContext("2d");
  const place = () => { const a = anc[Lo.mk.anchor]; return { x: at[0] - a[0] * k, y: at[1] - a[1] * k, ox: a[0] * k, oy: a[1] * k }; };
  const covered = (rect) => { const p = place(); pg.setTransform(1, 0, 0, 1, 0, 0); pg.clearRect(0, 0, W, H); pg.translate(p.x + p.ox, p.y + p.oy); pg.rotate((Lo.mk.rot * Math.PI) / 180); pg.drawImage(img, -p.ox, -p.oy, img.width * k, img.height * k);
    const [x, y, w, h] = rect.map(Math.round), d = pg.getImageData(Math.max(0, x), Math.max(0, y), Math.max(1, Math.min(w, W - x)), Math.max(1, Math.min(h, H - y))).data; for (let i = 3; i < d.length; i += 16) if (d[i] > 30) return true; return false; };
  const labR = [Lo.label[0] - 8, Lo.label[1] - 8, 420, 130], txtR = [Lo.text[0] - 8, Lo.text[1] - 8, Lo.textW + 16, 200], hdR = [Lo.head.x + 20, Lo.head.y + 20, Lo.head.w - 40, Lo.head.h - 40];
  const clearOf = [logoR, mfR, qrR, labR, txtR, ...(Lo.headOver || arch === "giant" || arch === "hang" ? [] : [hdR])];
  for (let i = 0; i < 30 && clearOf.some(covered); i++) k *= 0.94;
  const p = place(), HX = at[0] + (A.head[0] - anc[Lo.mk.anchor][0]) * k, HY = at[1] + (A.head[1] - anc[Lo.mk.anchor][1]) * k, HR = A.head[2] * k;
  // (rotation moves the head a little; close enough for the paint and the lines centred on it)
  const keepR = [logoR, mfR, qrR, [Lo.label[0] - 10, Lo.label[1] - 10, 440, 140], [Lo.head.x, Lo.head.y, Lo.head.w, Lo.head.h], [Lo.text[0] - 10, Lo.text[1] - 10, Lo.textW + 20, 220 + 60 * Math.max(0, track.name.split("\n").length - 2)]]; // a third caption line pushes the URL down
  const inKeep = (x, y, pad = 0) => keepR.some(([a, bb, w, h]) => x > a - pad && x < a + w + pad && y > bb - pad && y < bb + h + pad);
  const gauss = () => (r() + r() + r() - 1.5) / 1.5;

  // ---- the skin round him ----
  if (!sk.comic) {
    P.insertAdjacentHTML("beforeend", `<div class="abs" style="left:0;top:0">${paintSVG(W, H, seed, { mode: "plate", ground: sk.ground })}</div>`);
    let sp = ""; const SR = HR * 1.7; // (light blue is kept for his outline only: user, 2026-12-15)
    // splatter massed round him, never on the words
    for (let i = 0; i < 200; i++) { const x = HX + gauss() * HR * 4, y = HY + gauss() * HR * 3.2, rr = Math.pow(r(), 2.6) * 12 + 1.6; if (x < 20 || x > W - 20 || y < 20 || y > H - 20 || inKeep(x, y, 14)) continue; sp += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${[C.red, C.yel, C.yel, C.red, "#ffffff"][i % 5]}"/>`; }
    for (let i = 0, n = 0; i < 60 && n < 3; i++) { const x = R(90, W - 90), y = R(T0(fmt) + 90, H - 90), s = R(14, 24); if (inKeep(x, y, s + 10) || Math.hypot(x - HX, y - HY) < SR + 60) continue; n++; sp += n === 1 ? `<path d="${starPath(x, y, s, R(-0.4, 0.4))}" fill="${C.yel}" stroke="${C.red}" stroke-width="5" stroke-linejoin="round"/>` : `<path d="${starPath(x, y, s, R(-0.4, 0.4))}" fill="none" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>`; }
    P.insertAdjacentHTML("beforeend", svg(sp));
  }

  if (sk.fusion) { // the comic layer on the painting's ground: light-blue halftone radiating from him, faint speed lines, a burst, krackle
    let fu = ""; const screen = (ang, step, col, dens, op) => { let o = ""; const ca = Math.cos(ang), sa = Math.sin(ang); for (let v = -H; v < H * 1.6; v += step) for (let u = -W; u < W * 1.6; u += step) { const x = u * ca - v * sa, y = u * sa + v * ca; if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue; const t = dens(x, y); if (t <= 0.04 || inKeep(x, y, -6)) continue; o += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(step * 0.5 * Math.sqrt(t)).toFixed(2)}" fill="${col}" opacity="${op}"/>`; } return o; };
    const far = Math.hypot(W, H) * 0.7;
    fu += screen(0.26, 18, "#2a2b86", (x, y) => Math.min(1, Math.hypot(x - HX, y - HY) / far) * 0.9, 1);   // darker indigo dots toward the edges (depth)
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2 + R(-0.05, 0.05), r0 = HR * 2.4 + R(0, 120), r1 = 2400, w = i % 5 === 0 ? R(8, 13) : R(2, 5), nx = -Math.sin(a), ny = Math.cos(a);
      fu += `<path d="M${HX + Math.cos(a) * r0},${HY + Math.sin(a) * r0} L${HX + Math.cos(a) * r1 + nx * w},${HY + Math.sin(a) * r1 + ny * w} L${HX + Math.cos(a) * r1 - nx * w},${HY + Math.sin(a) * r1 - ny * w}Z" fill="#ffffff" opacity=".12"/>`; }
    let burst = ""; const BR = HR * R(1.9, 2.3); for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + R(-0.07, 0.07), rr = i % 2 ? BR * R(0.62, 0.74) : BR * R(0.92, 1.22); burst += `${i ? "L" : "M"}${(HX + Math.cos(a) * rr).toFixed(1)},${(HY + Math.sin(a) * rr * 0.92).toFixed(1)}`; }
    if (backdrop === "moon") fu += moonSVG(HX + (arch === "peek" ? HR * 0.32 * m : 0), HY + (arch === "peek" ? HR * 0.16 : 0), arch === "peek" ? HR * 1.6 : BR * 0.76); // a night event (spec posters[].backdrop)
    else fu += `<defs><pattern id="fb" width="11" height="11" patternUnits="userSpaceOnUse"><rect width="11" height="11" fill="${C.yel}"/><circle cx="5.5" cy="5.5" r="2.4" fill="#f39200"/></pattern></defs><path d="${burst}Z" fill="url(#fb)" stroke="${C.ink}" stroke-width="6"/>`;
    P.insertAdjacentHTML("beforeend", svg(fu));
  }
  // ---- headline (under Makey unless the archetype lays it over him) and Makey ----
  const lean = (c, extra = "") => { c.style.transformOrigin = `${Lo.head.x + Lo.head.w / 2}px ${Lo.head.y + Lo.head.h / 2}px`; c.style.transform = `${extra} rotate(${Lo.headRot}deg)${sk.comic || sk.fusion ? " skewX(-7deg)" : ""}`; return c; };
  const drawHead = () => { if (sk.fusion) for (const [col, dx, dy] of [[C.red, 5, 4], [C.cyan, -3, -2]]) { const c = lettering(copy.headline, Lo.head, W, H, col, sk.ground); P.appendChild(lean(c, `translate(${dx}px,${dy}px)`)); } P.appendChild(lean(head)); };
  if (!Lo.headOver) drawHead();
  if (!sk.comic && A.body) { const bi = await load(A.body), ow = Math.max(16, HR * 0.15), oc = document.createElement("canvas"); oc.width = W * 2; oc.height = H * 2; const og = oc.getContext("2d"); og.scale(2, 2);
    og.translate(p.x + p.ox, p.y + p.oy); og.rotate((Lo.mk.rot * Math.PI) / 180); const lo = [R(0, 6), R(0, 6)];
    // uneven width round him, like a loaded brush going round the figure
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 36) { const w = ow * (1 + 0.32 * Math.sin(a * 3 + lo[0]) + 0.18 * Math.sin(a * 7 + lo[1])); og.drawImage(bi, -p.ox + Math.cos(a) * w, -p.oy + Math.sin(a) * w, img.width * k, img.height * k); }
    og.setTransform(2, 0, 0, 2, 0, 0); og.fillStyle = "#000";
    // flicks off the edge and a few drips (the painting's spray), kept off the words
    const bx0 = p.x + b.x0 * k, bx1 = p.x + b.x1 * k, by0 = p.y + b.y0 * k, by1 = p.y + b.y1 * k, fcx = (bx0 + bx1) / 2, fcy = (by0 + by1) / 2, frx = (bx1 - bx0) / 2, fry = (by1 - by0) / 2;
    for (let i = 0; i < 10; i++) { const a = R(0, Math.PI * 2), x0 = fcx + Math.cos(a) * frx * 0.86, y0 = fcy + Math.sin(a) * fry * 0.86, l = ow * R(1.2, 3.2), x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l, w = R(6, 11), nx = -Math.sin(a), ny = Math.cos(a);
      if (inKeep(x1, y1, 6) || x1 < 0 || x1 > W || y1 < 0 || y1 > H) continue; og.beginPath(); og.moveTo(x0 + nx * w, y0 + ny * w); og.lineTo(x1, y1); og.lineTo(x0 - nx * w, y0 - ny * w); og.fill(); if (r() < 0.5) { og.beginPath(); og.arc(x1 + Math.cos(a) * 10, y1 + Math.sin(a) * 10, R(2, 5), 0, 7); og.fill(); } }
    og.setTransform(1, 0, 0, 1, 0, 0); og.globalCompositeOperation = "source-in"; og.fillStyle = C.sky; og.fillRect(0, 0, oc.width, oc.height);
    // bristle: a turbulence displacement roughens the edge into brush hairs
    if (!document.getElementById("brushF")) document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute"><filter id="brushF" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.07" numOctaves="2" seed="${Math.floor(R(1, 90))}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${(ow * 1.3).toFixed(0)}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
    oc.className = "abs"; oc.style.cssText = `left:0;top:0;width:${W}px;height:${H}px;filter:url(#brushF)`; P.appendChild(oc); }
  img.className = "abs"; img.style.cssText = `left:${p.x}px;top:${p.y}px;width:${img.width * k}px;height:${img.height * k}px;transform-origin:${p.ox}px ${p.oy}px;transform:rotate(${Lo.mk.rot}deg)`; P.appendChild(img);
  if (Lo.headOver) drawHead();

  // ---- the painting's comet (art) round his head, on the side away from the words ----
  if (!sk.comic && backdrop !== "moon") { const side = HX > W / 2 ? -1 : 1, a0 = Math.PI * 0.95, a1 = Math.PI * 1.7, erx = HR * 2.3, ery = HR * 0.6, th = -0.35 * side;
    const ep = (a) => { const X = Math.cos(a) * erx, Y = Math.sin(a) * ery; return [HX + side * (X * Math.cos(th) - Y * Math.sin(th)), HY + 0.1 * HR + X * Math.sin(th) + Y * Math.cos(th)]; };
    const [sx, sy] = ep(a1), [tx, ty] = ep(a0);
    if (sx > 60 && sx < W - 60 && sy > 60 && !inKeep(sx, sy, 30)) { let d = ""; for (let i = 0; i <= 30; i++) { const [x, y] = ep(a0 + ((a1 - a0) * i) / 30); d += `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`; }
      P.insertAdjacentHTML("beforeend", svg(`<path d="${d}" fill="none" stroke="${C.red}" stroke-width="14" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${C.yel}" stroke-width="7" stroke-linecap="round"/><path d="${starPath(sx, sy, HR * 0.34, 0.25)}" fill="${C.yel}" stroke="${C.red}" stroke-width="${HR * 0.05}" stroke-linejoin="round"/><path d="${starPath(tx, ty, HR * 0.18, -0.3)}" fill="${C.yel}" stroke="${C.red}" stroke-width="4" stroke-linejoin="round"/>`)); } }

  if (filler && (sk.comic || sk.fusion)) {
    // free-space points: not on the words, not on Makey (his drawn pixels, with a margin), not in his burst, inside the frame
    const pr = document.createElement("canvas"); pr.width = W; pr.height = H; const pc = pr.getContext("2d"); pc.translate(p.x + p.ox, p.y + p.oy); pc.rotate((Lo.mk.rot * Math.PI) / 180); pc.drawImage(img, -p.ox, -p.oy, img.naturalWidth * k, img.naturalHeight * k); // natural size: once img is in the page, img.width is its CSS width (the sparkles used to land on him)
    const al = pc.getImageData(0, 0, W, H).data, onMk = (x, y, m) => { for (const [dx, dy] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m], [m, m], [-m, -m], [m, -m], [-m, m]]) { const xx = Math.round(x + dx), yy = Math.round(y + dy); if (xx >= 0 && yy >= 0 && xx < W && yy < H && al[(yy * W + xx) * 4 + 3] > 20) return true; } return false; };
    const yTop = T0(fmt) + 50, yBot = (fmt === "story" ? 1700 : H) - 50, pts = [];
    for (let y = yTop; y < yBot; y += 26) for (let x = 50; x < W - 50; x += 26) if (!inKeep(x, y, 34) && !onMk(x, y, 46) && Math.hypot(x - HX, y - HY) > HR * 2.2) pts.push([x + R(-8, 8), y + R(-8, 8)]);
    for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
    const pick = [], D = 150; for (const q of pts) { if (pick.length >= 11) break; if (pick.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > D)) pick.push(q); }
    const ink = C.ink, line = sk.fusion ? "#ffffff" : ink, fillA = C.yel, fillB = sk.fusion ? C.red : "#ffffff";
    let f = "";
    for (const [i, [x, y]] of pick.entries()) { const rot = R(-0.6, 0.6), sz = R(0.75, 1.25);
      if (filler === "sparkle") { const s4 = 22 * sz; f += `<path d="M${x},${y - s4} Q${x + s4 * 0.16},${y - s4 * 0.16} ${x + s4},${y} Q${x + s4 * 0.16},${y + s4 * 0.16} ${x},${y + s4} Q${x - s4 * 0.16},${y + s4 * 0.16} ${x - s4},${y} Q${x - s4 * 0.16},${y - s4 * 0.16} ${x},${y - s4}Z" fill="${i % 2 ? "#ffffff" : fillA}" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round" transform="rotate(${rot * 30} ${x} ${y})"/>`;
        if (i % 3 === 0) f += `<circle cx="${x + s4 * 1.3}" cy="${y - s4 * 0.9}" r="${s4 * 0.18}" fill="${fillA}" stroke="${ink}" stroke-width="2.5"/>`; }
    }
    P.insertAdjacentHTML("beforeend", svg(f));
  }
  // ---- words, QR, logo ----
  const Tx = (x, y, html, style = "") => { P.insertAdjacentHTML("beforeend", `<div class="abs" style="left:${x}px;top:${y}px;${style}">${html}</div>`); return P.lastElementChild; };
  Tx(Lo.label[0], Lo.label[1], `<div class="label">${copy.label}</div>`);
  const tag = Tx(Lo.text[0], Lo.text[1], `<div class="tag">${track.kicker}</div>`, `--k:${Lo.tagSize}px`);
  const tb = tag.getBoundingClientRect().bottom - P.getBoundingClientRect().top;
  const ttl = Tx(Lo.text[0], tb + 14, sk.comic || sk.fusion ? `<div class="cap">${track.name}</div>` : `<div class="title">${track.name}</div>`, `--t:${Lo.titleSize}px`);
  const ub = ttl.getBoundingClientRect().bottom - P.getBoundingClientRect().top;
  Tx(Lo.text[0], ub + 14, `<div class="url">${urlShown}</div>`, `--u:${Lo.urlSize}px${backdrop === "moon" ? `;text-shadow:${[[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2], [2, -2], [-2, 2]].map(([x, y]) => `${x}px ${y}px 0 ${C.ind}`).join(",")}` : ""}`);
  { // the block must fit above the bottom edge (story: above the reply bar): lift tag, title and URL together if not
    const url = P.lastElementChild, bot = url.getBoundingClientRect().bottom - P.getBoundingClientRect().top, lim = Lo.textLim - 22;
    if (bot > lim) for (const el of [tag, ttl, url]) el.style.top = parseFloat(el.style.top) - (bot - lim) + "px"; }
  Tx(Lo.qrAt[0], Lo.qrAt[1], qrSVG.replace("<svg", `<svg width="${Lo.qr}" height="${Lo.qr}"`), `width:${Lo.qr + 24 + (sk.comic ? 8 : 0)}px;height:${Lo.qr + 24 + (sk.comic ? 8 : 0)}px`).classList.add("qrpad");
  P.insertAdjacentHTML("beforeend", `<img class="abs" src="/repo/brand/logo/official/${sk.logo}" style="left:${Lo.mf[0]}px;top:${Lo.mf[1]}px;width:${Lo.mf[2]}px">` + partnerPlate(...Lo.logo));
  await Promise.all([...P.querySelectorAll("img")].map((i) => i.decode()));
  return { arch, k };
}
const T0 = (fmt) => (fmt === "story" ? 210 : 0);
