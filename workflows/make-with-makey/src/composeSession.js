// A session cover in the fusion look (DESIGN.md § 8): a Make with Makey workshop or session for Luma (1:1; Luma
// rounds the corners) or any other size (s.size, e.g. 16:9). Indigo paint ground and halftone, faint speed lines into
// the mentor's face, a backdrop behind them (s.backdrop: the yellow halftone burst, or a comic code-editor window),
// the mentor's cut-out photo with an edge treatment (s.outline: drop is selected), the title as Studio lettering in
// rows with a small yellow joining word, MENTOR tag and caption box, date and time, the border lockup, and Makey's
// torso in a corner with a comic speech balloon. Nothing important within ~70 px of the edges. Each layer is tagged
// (dataset.layer) for a layer editor.
import { layoutTreatment, appendTreatmentArtwork } from "/studio/src/treatment.js";
import { drawPosterScene } from "/studio/src/scene.js";
import { canvas, load, alphaBox, starPath, mfLogo, partnerPlate } from "/src/kit.js";
import { rng, paintSVG } from "/src/paint.js";
const C = { ind: "#3a3b9f", sky: "#9fd5f4", red: "#ea002a", yel: "#fdc902", ink: "#141414", cyan: "#00aeef" };
const HS = { contrast: 0, variation: 0, pressure: 0.42 };
function lettering(text, rect, W, H, fg, bg = C.ind) { const [c, g] = canvas(W, H); const L = layoutTreatment(text, rect, "air", 0, 1, { font: "original", layout: "stack", ...HS }, "smooth");
  const scene = { width: W, height: H, background: "rgba(0,0,0,0)", ops: [] }; appendTreatmentArtwork(scene, L, { fg, bg }, rect); drawPosterScene(g, scene); return c; }
const tint = (img, col) => { const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; };

export async function compose({ s, makey, photo, seed }) {
  const [W, H] = s.size || [1080, 1080], r = rng(seed), R = (a, b) => a + (b - a) * r();
  document.head.insertAdjacentHTML("beforeend", `<style>@font-face{font-family:Plex;font-weight:500;src:url(/repo/guidelines/brand-guidelines/fonts/IBMPlexMono-Medium.ttf)}
  *{box-sizing:border-box;margin:0} .poster{position:relative;overflow:hidden} .abs{position:absolute}
  .label{font:500 44px/1 Plex;color:#fff;letter-spacing:.06em;white-space:pre} .tag{display:inline-block;font:500 24px/1.15 Plex;background:#fff;color:${C.ind};padding:.38em .6em .32em;letter-spacing:.03em}
  .cap{display:inline-block;background:${C.yel};border:5px solid ${C.ink};padding:.16em .45em .1em;box-shadow:7px 7px 0 ${C.ink};font:500 50px/1.05 Plex;color:${C.ink};white-space:pre}
  .when{font:500 34px/1.25 Plex;color:#fff;white-space:pre} .when b{color:${C.yel};font-weight:500}</style>`);
  await document.fonts.load("500 20px Plex");
  const P = document.createElement("div"); P.className = "poster"; P.id = "poster"; P.style.cssText = `width:${W}px;height:${H}px;background:${C.ind}`; document.body.appendChild(P);
  const svg = (inner) => `<svg class="abs" style="left:0;top:0;overflow:visible" width="${W}" height="${H}">${inner}</svg>`;
  const E = s.ext || 0; // extra drawing margin round the frame (the layer editor captures past the edges)
  let layer = "background"; const ac = P.appendChild.bind(P), ia = P.insertAdjacentHTML.bind(P);
  P.appendChild = (el) => { el.dataset.layer = layer; return ac(el); }; P.insertAdjacentHTML = (pos, html) => { ia(pos, html); P.lastElementChild.dataset.layer = layer; };
  P.insertAdjacentHTML("beforeend", `<div class="abs" style="left:0;top:0">${paintSVG(W, H, seed, { mode: "plate", ground: C.ind })}</div>`);

  // the mentor: head top at y≈210, the photo running off the bottom edge, face at x≈760
  const ph = await load(photo), ps = s.photoScale, pxl = s.photoAt[0], pyl = s.photoAt[1];
  const FX = pxl + s.face[0] * ps, FY = pyl + s.face[1] * ps;
  const keep = [[50, 50, 520, 150], [690, 50, 340, 110], [50, 210, 520, 600], [50, 840, 520, 190]];
  const inKeep = (x, y, p = 0) => keep.some(([a, b, w, h]) => x > a - p && x < a + w + p && y > b - p && y < b + h + p);
  let g = "";
  // deeper indigo halftone toward the edges, faint speed lines into his face, a halftone burst behind his head
  for (let v = -H; v < H * 1.6; v += 18) for (let u = -W; u < W * 1.6; u += 18) { const x = u * Math.cos(0.26) - v * Math.sin(0.26), y = u * Math.sin(0.26) + v * Math.cos(0.26); if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue; const t = Math.min(1, Math.hypot(x - FX, y - FY) / 950) * 0.9; if (t < 0.05) continue; g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(9 * Math.sqrt(t)).toFixed(2)}" fill="#2a2b86"/>`; }
  for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2 + R(-0.05, 0.05), r0 = 330 + R(0, 90), r1 = 2800, w = i % 5 === 0 ? R(8, 13) : R(2, 5), nx = -Math.sin(a), ny = Math.cos(a);
    g += `<path d="M${FX + Math.cos(a) * r0},${FY + Math.sin(a) * r0} L${FX + Math.cos(a) * r1 + nx * w},${FY + Math.sin(a) * r1 + ny * w} L${FX + Math.cos(a) * r1 - nx * w},${FY + Math.sin(a) * r1 - ny * w}Z" fill="#fff" opacity=".12"/>`; }
  let burst = ""; const BR = s.auraR || 330, AX = FX + (s.auraOff ? s.auraOff[0] : -10 * s.photoScale), AY = FY + (s.auraOff ? s.auraOff[1] : -70 * s.photoScale); /* the aura sized to his head, centred behind it as in the first cover */ for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2 + R(-0.06, 0.06), rr = i % 2 ? BR * R(0.62, 0.72) : BR * R(0.92, 1.18); burst += `${i ? "L" : "M"}${(AX + Math.cos(a) * rr).toFixed(1)},${(AY + Math.sin(a) * rr * 0.9).toFixed(1)}`; }
  P.insertAdjacentHTML("beforeend", svg(g)); layer = "burst";
  const halftone = `<defs><pattern id="bd" width="11" height="11" patternUnits="userSpaceOnUse"><rect width="11" height="11" fill="${C.yel}"/><circle cx="5.5" cy="5.5" r="2.4" fill="#f39200"/></pattern></defs>`;
  if (s.backdrop === "window") { // a big comic code editor behind the mentor (picked by a random string, 2026-12-16): ink title bar with window dots,
    // the burst's yellow halftone as the page, abstract syntax-highlight bars and a cursor (no words), an ink border and a hard ink drop shadow
    const { x, y, w, h, rot = 0 } = s.window, bar = 54, cx = x + w / 2, cy = y + h / 2; let code = "";
    for (let i = 0, ly = y + bar + 40; ly < y + h - 30; i++, ly += 38) { let lx = x + 34 + (i % 5 === 0 ? 0 : i % 3 ? 36 : 72) * (r() < 0.8 ? 1 : 0); const n = 1 + Math.floor(r() * 3);
      // s.window.zones: [x0, x1, y0?, y1?] strips where code may show (clear of the mentor); bars are clipped to them
      const zones = s.window.zones || [[x + 30, x + w - 40]], zoneOf = (yy) => zones.filter(([, , a = -1e9, b = 1e9]) => yy > a && yy < b);
      const rowZones = zoneOf(ly); let lastEnd = null;
      for (const [z0, z1] of rowZones) { let zx = Math.max(z0, lx); const n = 1 + Math.floor(r() * 3);
        for (let j = 0; j < n && zx < z1 - 40; j++) { const bw = Math.min(z1 - zx, R(40, 150)); if (bw < 30) break; const col = [C.ink, C.ink, C.red, "#ffffff", C.ink][Math.floor(r() * 5)];
          code += `<rect x="${zx.toFixed(1)}" y="${ly}" width="${bw.toFixed(1)}" height="15" rx="7.5" fill="${col}"${col === "#ffffff" ? ` stroke="${C.ink}" stroke-width="3"` : ""}/>`; zx += bw + 16; lastEnd = zx; } }
      if (ly + 38 >= y + h - 30 && lastEnd) code += `<rect x="${(lastEnd + 4).toFixed(1)}" y="${ly - 6}" width="16" height="27" fill="${C.red}"/>`; }
    P.insertAdjacentHTML("beforeend", svg(`${halftone}<g transform="rotate(${rot} ${cx} ${cy})"><rect x="${x + 16}" y="${y + 16}" width="${w}" height="${h}" rx="14" fill="${C.ink}"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="url(#bd)" stroke="${C.ink}" stroke-width="6"/>
      <path d="M${x + 3} ${y + bar} V${y + 14} Q${x + 3} ${y + 3} ${x + 14} ${y + 3} H${x + w - 14} Q${x + w - 3} ${y + 3} ${x + w - 3} ${y + 14} V${y + bar}Z" fill="${C.ink}"/>
      ${[C.red, "#ffffff", C.cyan].map((c, i) => `<circle cx="${x + 34 + i * 34}" cy="${y + bar / 2 + 1}" r="10" fill="${c}"/>`).join("")}${code}</g>`)); }
  else P.insertAdjacentHTML("beforeend", svg(`${halftone}<path d="${burst}Z" fill="url(#bd)" stroke="${C.ink}" stroke-width="6"/>`));
  layer = "person";
  // the cut-out came with a rough white edge baked in: erode its alpha (the intersection of shifted copies) to trim it
  const er = s.photoErode, ec = document.createElement("canvas"); ec.width = ph.width; ec.height = ph.height; const eg = ec.getContext("2d"); eg.drawImage(ph, 0, 0); eg.globalCompositeOperation = "destination-in";
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) eg.drawImage(ph, Math.cos(a) * er, Math.sin(a) * er);
  if (s.photoCut) { eg.globalCompositeOperation = "source-over"; eg.clearRect(0, s.photoCut, ph.width, ph.height); } // upper body only: nothing below the waist
  // the poster's light-blue brush outline round him (uneven width, bristle edge), then the trimmed photo
  const brush = (src, x, y, w, h, ow, seedN, col = C.sky) => { const oc = document.createElement("canvas"); oc.width = (W + 2 * E) * 2; oc.height = (H + 2 * E) * 2; const og = oc.getContext("2d"); og.scale(2, 2); og.translate(E, E);
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 36) { const ww = ow * (1 + 0.28 * Math.sin(a * 3 + seedN) + 0.14 * Math.sin(a * 7 + seedN * 2)); og.drawImage(src, x + Math.cos(a) * ww, y + Math.sin(a) * ww, w, h); }
    og.setTransform(1, 0, 0, 1, 0, 0); og.globalCompositeOperation = "source-in"; og.fillStyle = col; og.fillRect(0, 0, oc.width, oc.height);
    oc.className = "abs"; oc.style.cssText = `left:${-E}px;top:${-E}px;width:${W + 2 * E}px;height:${H + 2 * E}px;filter:url(#brushF)`; return oc; };
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute"><filter id="brushF" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.07" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
  { // the mentor's edge treatment (s.outline): white sticker + ink line | ink | sticker + navy drop | halftone glow | yellow + ink
    const dil = (src, rr, col, steps = 40) => { const c = document.createElement("canvas"); c.width = (W + 2 * E) * 2; c.height = (H + 2 * E) * 2; const g = c.getContext("2d"); g.scale(2, 2); g.translate(E, E);
      for (let a = 0; a < Math.PI * 2; a += (Math.PI * 2) / steps) g.drawImage(src, pxl + Math.cos(a) * rr, pyl + Math.sin(a) * rr, ph.width * ps, ph.height * ps); g.drawImage(src, pxl, pyl, ph.width * ps, ph.height * ps);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "destination-out"; g.fillRect(0, (E + pyl + (s.outlineCut ? s.outlineCut * ps : s.photoCut ? s.photoCut * ps - 6 : ph.height * ps - 40)) * 2, c.width, c.height); // nothing along the cut-off bottom (outlineCut: no edge below the sleeves, where the arms leave gaps)
      c.className = "abs"; c.style.cssText = `left:${-E}px;top:${-E}px;width:${W + 2 * E}px;height:${H + 2 * E}px`; return c; };
    const mode = s.outline || "sticker";
    if (mode === "sticker") { const sh = dil(ec, 15, C.ink); sh.style.transform = "translate(7px,8px)"; P.appendChild(sh); P.appendChild(dil(ec, 15, C.ink)); P.appendChild(dil(ec, 10, "#ffffff")); } // a white sticker edge, an ink line and the balloon's ink drop: one comic language
    else if (mode === "ink") { const c = dil(ec, 7, C.ink); c.style.filter = "url(#brushF)"; P.appendChild(c); }
    else if (mode === "drop") { const sh = dil(ec, 10, "#1d1e5c"); sh.style.transform = "translate(16px,14px)"; P.appendChild(sh); P.appendChild(dil(ec, 10, "#ffffff")); }
    else if (mode === "yellow") { P.appendChild(dil(ec, 16, C.ink)); P.appendChild(dil(ec, 11, C.yel)); }
    else if (mode === "glow") { // halftone dots for the glow: big next to him, shrinking outward
      const rings = [8, 20, 34, 50].map((rr) => { const c = dil(ec, rr, "#000"); return c.getContext("2d").getImageData(0, 0, W * 2, H * 2).data; });
      const inside = (d, x, y) => d[((Math.round(y * 2) * W * 2) + Math.round(x * 2)) * 4 + 3] > 40;
      let gd = ""; const st = 13; for (let y = 0; y < H; y += st) for (let x = ((y / st) % 2) * st / 2; x < W; x += st) { let lv = -1; for (let i = 0; i < rings.length; i++) if (inside(rings[i], x, y)) { lv = i; break; } if (lv < 0) continue; const rr = [5.6, 4.4, 3.2, 1.9][lv]; gd += `<circle cx="${x}" cy="${y}" r="${rr}" fill="#ffffff"/>`; }
      P.insertAdjacentHTML("beforeend", svg(gd)); P.appendChild(dil(ec, 5, C.ink)); }
  }
  ec.className = "abs"; ec.style.cssText = `left:${pxl}px;top:${pyl}px;width:${ph.width * ps}px;height:${ph.height * ps}px`; P.appendChild(ec);

  layer = "makey";
  // Makey in the bottom-right corner: head and torso only (cut by the edge), tilted, both arms up, saying the callout
  const mk = await load(makey.src), A = makey.anchors, k = s.makeyHR / A.head[2], ax = A.head[0] * k, ay = A.head[1] * k, mx = s.makeyHead[0] - ax, my = s.makeyHead[1] - ay;
  const mkWrap = document.createElement("div"); mkWrap.className = "abs"; mkWrap.style.cssText = `left:0;top:0;width:${W}px;height:${H}px;transform-origin:${s.makeyHead[0]}px ${s.makeyHead[1]}px;transform:rotate(${s.makeyRot}deg)`;
  if (A.body) { const bi = await load(A.body); mkWrap.appendChild(brush(bi, mx, my, mk.width * k, mk.height * k, 10, 2.1)); }
  mk.className = "abs"; mk.style.cssText = `left:${mx}px;top:${my}px;width:${mk.width * k}px;height:${mk.height * k}px`; mkWrap.appendChild(mk); P.appendChild(mkWrap);
  layer = "callout";
  // the callout: a comic speech balloon with an ink outline, its tail to Makey's head
  { const [bx, by, bw, bh] = s.bubble, cxb = bx + bw / 2, cyb = by + bh / 2, [tx, ty] = s.bubbleTail;
    let d = ""; for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2, rr = 1 + 0.035 * Math.sin(a * 7); d += `${i ? "L" : "M"}${(cxb + Math.cos(a) * bw / 2 * rr).toFixed(1)},${(cyb + Math.sin(a) * bh / 2 * rr).toFixed(1)}`; }
    const ang = Math.atan2(ty - cyb, tx - cxb), b1 = [cxb + Math.cos(ang - 0.22) * bw * 0.36, cyb + Math.sin(ang - 0.22) * bh * 0.36], b2 = [cxb + Math.cos(ang + 0.22) * bw * 0.36, cyb + Math.sin(ang + 0.22) * bh * 0.36];
    const tail = `M${b1[0]},${b1[1]} Q${(b1[0] + tx) / 2 + 10},${(b1[1] + ty) / 2 - 12} ${tx},${ty} Q${(b2[0] + tx) / 2 - 6},${(b2[1] + ty) / 2 + 8} ${b2[0]},${b2[1]}Z`;
    P.insertAdjacentHTML("beforeend", svg(`<g transform="translate(6 7)"><path d="${d}Z" fill="${C.ink}"/><path d="${tail}" fill="${C.ink}"/></g><path d="${tail}" fill="#fff" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/><path d="${d}Z" fill="#fff" stroke="${C.ink}" stroke-width="6"/><path d="${tail}" fill="#fff"/>`));
    // speech-balloon lettering in a normal comic font (Comic Sans MS Bold, all caps), centred, a slight tilt
    await document.fonts.load('700 60px "Comic Sans MS"');
    P.insertAdjacentHTML("beforeend", `<div class="abs" style="left:${bx}px;top:${by}px;width:${bw}px;height:${bh}px;display:flex;align-items:center;justify-content:center;transform:rotate(-4deg)"><div style="font:700 ${s.calloutSize}px/0.98 'Comic Sans MS',sans-serif;color:${C.ink};text-align:center;white-space:pre;letter-spacing:.01em">${s.callout}</div></div>`); }

  layer = "sparkles";
  // sparkles in the free space (the comic tracks' filler)
  let sp = ""; const spots = s.sparkles || [[620, 180], [1000, 320], [600, 560], [1010, 560], [470, 780]];
  for (const [i, [x, y]] of spots.entries()) { const q = R(14, 24); sp += `<path d="M${x},${y - q} Q${x + q * 0.16},${y - q * 0.16} ${x + q},${y} Q${x + q * 0.16},${y + q * 0.16} ${x},${y + q} Q${x - q * 0.16},${y + q * 0.16} ${x - q},${y} Q${x - q * 0.16},${y - q * 0.16} ${x},${y - q}Z" fill="${i % 2 ? "#fff" : C.yel}" stroke="${C.ink}" stroke-width="3.5"/>`; }
  P.insertAdjacentHTML("beforeend", svg(sp));

  // words: label, session title (print-offset lettering), mentor caption, when
  const T = (x, y, html) => { P.insertAdjacentHTML("beforeend", `<div class="abs" style="left:${x}px;top:${y}px">${html}</div>`); return P.lastElementChild; };

  layer = "label"; T(70, 70, `<div class="label">MAKE WITH\nMAKEY</div>`);
  layer = "workshop tag"; T(70, 182, `<div class="tag">${s.kicker}</div>`); layer = "title";
  // the title as lettered lines; a short joining word ("IN") is set as a small label in front of the next line,
  // because the Studio lettering closes up spaces inside a line
  const tb = s.titleBox || { x: 66, y: 250, w: 470, h: 290 }, rows = s.titleRows, rh = tb.h / rows.length, origin = [tb.x + tb.w / 2, tb.y + tb.h / 2];
  const lean = (c, t = "") => { c.style.transformOrigin = `${origin[0]}px ${origin[1]}px`; c.style.transform = `${t} rotate(-2deg) skewX(-7deg)`; return c; };
  rows.forEach(([lead, word], i) => { const ind = lead ? (s.leadIndent || 92) : 0, rect = { x: tb.x + ind, y: tb.y + i * rh, w: tb.w - ind, h: rh - 6 };
    for (const [col, dx, dy] of [[C.red, 5, 4], [C.cyan, -3, -2]]) P.appendChild(lean(lettering(word, rect, W, H, col), `translate(${dx}px,${dy}px)`));
    P.appendChild(lean(lettering(word, rect, W, H, "#fff")));
    if (lead) { const el = T(tb.x, tb.y + i * rh + rh * 0.3, `<div class="tag" style="font-size:34px;background:${C.yel};color:${C.ink}">${lead}</div>`); lean(el); el.style.transformOrigin = `${origin[0] - tb.x}px ${origin[1] - (tb.y + i * rh + rh * 0.3)}px`; } });
  layer = "mentor"; { const [mx0, my0] = s.mentorAt || [70, 600]; T(mx0, my0, `<div class="tag">MENTOR</div>`); T(mx0, my0 + 52, `<div class="cap">${s.mentor}</div>`); }
  layer = "date and time"; T(...(s.whenAt || [70, 862]), `<div class="when"><b>${s.day}</b>\n${s.time}</div>`);
  layer = "logo"; P.insertAdjacentHTML("beforeend", mfLogo(70, H - 54 - 300 * 0.215, 300)); layer = "TinkerSpace logo"; P.insertAdjacentHTML("beforeend", partnerPlate(W - 70 - 300, 70, 300)); // the lockup at the bottom left, in front of Makey; TinkerSpace at the top right
  await Promise.all([...P.querySelectorAll("img")].map((i) => i.decode()));
  return { FX, FY };
}
