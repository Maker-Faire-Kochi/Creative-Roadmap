// The CTA end card in the fusion look (make-with-makey/DESIGN.md § 8), 1080×1920, run in the page.
// setup(spec) builds every layer once, as its own element so it can move:
//   ground, splatter, halftone · speed lines, burst and comet (they pop on the landing) · sparkles ·
//   headline plates and headline · Makey's brush outline · Makey (WebGL) · label, logo, tag, caption, URL, QR.
// frame(f) sets each layer's state for that frame and draws the move's 3D group through an orthographic camera that
// puts the move's world origin (where his feet land) on the top of the headline's letters.
import * as THREE from "three";
import { layoutTreatment, appendTreatmentArtwork } from "/studio/src/treatment.js";
import { drawPosterScene } from "/studio/src/scene.js";
import { canvas, starPath, mfLogo, partnerPlate } from "/src/kit.js";
import { rng, paintSVG } from "/src/paint.js";

const C = { ind: "#3a3b9f", deep: "#2a2b86", sky: "#9fd5f4", red: "#ea002a", yel: "#fdc902", ink: "#141414", cyan: "#00aeef" };
const W = 1080, H = 1920, HS = { contrast: 0, variation: 0, pressure: 0.42 };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOutBack = (k, s = 1.9) => { const u = k - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
const popIn = (t, t0, d = 0.32) => { const k = clamp((t - t0) / d); return k <= 0 ? 0 : easeOutBack(k); };
const css = `
@font-face{font-family:Plex;font-weight:500;src:url(/repo/guidelines/brand-guidelines/fonts/IBMPlexMono-Medium.ttf)}
*{box-sizing:border-box;margin:0} body{background:#222}
.card{position:relative;overflow:hidden;width:${W}px;height:${H}px;background:${C.ind}} .abs{position:absolute}
.label{font:500 56px/1 Plex;color:#fff;letter-spacing:.06em;white-space:pre}
.tag{display:inline-block;font:500 30px/1.15 Plex;background:#fff;color:${C.ind};padding:.38em .6em .32em;letter-spacing:.02em}
.cap{display:inline-block;background:${C.yel};border:5px solid ${C.ink};padding:.18em .45em .12em;box-shadow:8px 8px 0 ${C.ink};font:500 54px/1.06 Plex;color:${C.ink};white-space:pre}
.url{font:500 28px/1.25 Plex;color:${C.sky};white-space:pre}
.qrpad{background:#fff;padding:14px}`;

function lettering(text, rect, fg) {
  const [c, g] = canvas(W, H);
  const L = layoutTreatment(text, rect, "air", 0, 1, { font: "original", layout: "stack", ...HS }, "smooth");
  const scene = { width: W, height: H, background: "rgba(0,0,0,0)", ops: [] };
  appendTreatmentArtwork(scene, L, { fg, bg: C.ind }, rect); drawPosterScene(g, scene); return c;
}
function letterTop(cv, x) { const g = cv.getContext("2d"), d = g.getImageData(0, 0, cv.width, cv.height).data, x0 = Math.round((x - 40) * 2), x1 = Math.round((x + 40) * 2);
  for (let y = 0; y < cv.height; y++) for (let xx = x0; xx < x1; xx++) if (d[(y * cv.width + xx) * 4 + 3] > 128) return y / 2; return null; }

export async function setup(spec, { m, mv, fps }) {
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`); await document.fonts.load("500 20px Plex");
  const r = rng(spec.seed), R = (a, b) => a + (b - a) * r(), gauss = () => (r() + r() + r() - 1.5) / 1.5;
  const P = document.createElement("div"); P.className = "card"; P.id = "card"; document.body.appendChild(P);
  const layer = (html) => { P.insertAdjacentHTML("beforeend", `<div class="abs" style="left:0;top:0;width:${W}px;height:${H}px">${html}</div>`); return P.lastElementChild; };
  const svg = (inner) => `<svg width="${W}" height="${H}" style="overflow:visible">${inner}</svg>`;
  const L = spec.layout, hb = L.headline;

  // where he lands: on top of the letters under x; head centre and radius from his proportions (head ≈ 3.55 up, r ≈ 0.95)
  // makey.at: "letters" (default: on top of the letters under makey.x) or "qr" (the move's origin hidden behind the QR
  // plate, makey.depth px below its top edge, as the spring's base); meta.rest: his feet's height above the origin at rest
  const head = lettering(spec.headline, hb, "#fff"), s = spec.makey.scale, qside = L.qr[2] + 28;
  const Lx = spec.makey.at === "qr" ? L.qr[0] + qside / 2 + (spec.makey.dx || 0) : spec.makey.x, Ly = spec.makey.at === "qr" ? L.qr[1] + (spec.makey.depth ?? 140) : (letterTop(head, Lx) ?? hb.y) - 3;
  const HX = Lx, HY = Ly - ((mv.meta.rest || 0) + 3.55) * s, HR = 0.95 * s;
  const keep = [[40, 240, 440, 170], [W - 64 - 344, 254, 360, 110], [hb.x, hb.y, hb.w, hb.h], [40, L.text[1] - 16, 700, 390], [L.qr[0] - 16, L.qr[1] - 16, L.qr[2] + 60, L.qr[2] + 60]];
  // distance outside the keep boxes → the halftone fades out softly toward the words instead of leaving hard empty boxes
  const soft = (x, y) => Math.min(...keep.map(([a, b, w, h]) => { const dx = Math.max(a - x, 0, x - a - w), dy = Math.max(b - y, 0, y - b - h); return clamp(Math.hypot(dx, dy) / 70); }));
  const inKeep = (x, y, pad = 0) => keep.some(([a, b, w, h]) => x > a - pad && x < a + w + pad && y > b - pad && y < b + h + pad);

  // ---- ground: paint plate, splatter round where his head will be, deep-indigo halftone toward the edges ----
  layer(paintSVG(W, H, spec.seed, { mode: "plate", ground: C.ind }));
  let sp = ""; for (let i = 0; i < (spec.splatter ?? 90); i++) { const x = HX + gauss() * HR * 4.2, y = HY + gauss() * HR * 3.4, rr = Math.pow(r(), 2.6) * 12 + 1.6; if (x < 20 || x > W - 20 || y < 20 || y > H - 20 || inKeep(x, y, 14)) continue; sp += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${[C.red, C.yel, C.yel, C.red, "#ffffff"][i % 5]}"/>`; }
  let ht = ""; { const step = 18, ang = 0.26, ca = Math.cos(ang), sa = Math.sin(ang), far = Math.hypot(W, H) * 0.7; for (let v = -H; v < H * 1.6; v += step) for (let u = -W; u < W * 1.6; u += step) { const x = u * ca - v * sa, y = u * sa + v * ca; if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue; const t = Math.min(1, Math.hypot(x - HX, y - HY) / far) * 0.9 * soft(x, y); if (t <= 0.04) continue; ht += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(step * 0.5 * Math.sqrt(t)).toFixed(2)}" fill="${C.deep}"/>`; } }
  layer(svg(ht));
  const splat = layer(svg(sp)); splat.style.transformOrigin = `${HX}px ${HY}px`;
  // ---- the landing's comic layer: speed lines, the burst, the comet (hidden until he lands) ----
  let sl = ""; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2 + R(-0.05, 0.05), r0 = HR * 2.4 + R(0, 120), r1 = 2600, w = i % 5 === 0 ? R(8, 13) : R(2, 5), nx = -Math.sin(a), ny = Math.cos(a);
    sl += `<path d="M${HX + Math.cos(a) * r0},${HY + Math.sin(a) * r0} L${HX + Math.cos(a) * r1 + nx * w},${HY + Math.sin(a) * r1 + ny * w} L${HX + Math.cos(a) * r1 - nx * w},${HY + Math.sin(a) * r1 - ny * w}Z" fill="#ffffff" opacity=".12"/>`; }
  const speed = layer(svg(sl));
  let bd = ""; const BR = HR * 1.75; for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + R(-0.07, 0.07), rr = i % 2 ? BR * R(0.62, 0.74) : BR * R(0.92, 1.22); bd += `${i ? "L" : "M"}${(HX + Math.cos(a) * rr).toFixed(1)},${(HY + Math.sin(a) * rr * 0.92).toFixed(1)}`; }
  const burst = layer(svg(`<defs><pattern id="fb" width="11" height="11" patternUnits="userSpaceOnUse"><rect width="11" height="11" fill="${C.yel}"/><circle cx="5.5" cy="5.5" r="2.4" fill="#f39200"/></pattern></defs><path d="${bd}Z" fill="url(#fb)" stroke="${C.ink}" stroke-width="6"/>`));
  burst.style.transformOrigin = `${HX}px ${HY}px`;
  // the landing's comic layers stay 24 px off the logo (and the label): an even-odd clip with holes round them
  const hole = (x, y, w, h) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`, clip = `path(evenodd, "M0 0H${W}V${H}H0Z ${hole(W - 64 - 330 - 24, 268 - 24, 330 + 48, 71 + 48)} ${hole(64 - 24, 264 - 24, 330 + 48, 118 + 48)}")`;
  for (const el of [speed, burst]) el.style.clipPath = clip;
  // ---- sparkles in the free space (DESIGN.md § 4), each its own element so it can twinkle in ----
  const pts = []; for (let y = 300; y < 1690; y += 26) for (let x = 50; x < W - 50; x += 26) if (!inKeep(x, y, 34) && Math.hypot(x - HX, y - HY) > BR + 40 && Math.abs(x - HX) > HR * 2.4) pts.push([x + R(-8, 8), y + R(-8, 8)]);
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  const pick = []; for (const q of pts) { if (pick.length >= (spec.sparkles ?? 5)) break; if (pick.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > 170)) pick.push(q); }
  const sparkles = pick.map(([x, y], i) => { const s4 = 24 * R(0.75, 1.25), rot = R(-0.6, 0.6) * 30;
    const el = layer(svg(`<path d="M${x},${y - s4} Q${x + s4 * 0.16},${y - s4 * 0.16} ${x + s4},${y} Q${x + s4 * 0.16},${y + s4 * 0.16} ${x},${y + s4} Q${x - s4 * 0.16},${y + s4 * 0.16} ${x - s4},${y} Q${x - s4 * 0.16},${y - s4 * 0.16} ${x},${y - s4}Z" fill="${i % 2 ? "#ffffff" : C.yel}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round" transform="rotate(${rot} ${x} ${y})"/>` + (i % 3 === 0 ? `<circle cx="${x + s4 * 1.3}" cy="${y - s4 * 0.9}" r="${s4 * 0.18}" fill="${C.yel}" stroke="${C.ink}" stroke-width="2.5"/>` : "")));
    el.style.transformOrigin = `${x}px ${y}px`; return el; });
  // ---- headline: red and cyan plates misregistered under the white, skewed; one wrapper so it can slam in ----
  const hw = document.createElement("div"); hw.className = "abs"; hw.style.cssText = `left:0;top:0;width:${W}px;height:${H}px;transform-origin:${hb.x + hb.w / 2}px ${hb.y + hb.h / 2}px`; P.appendChild(hw);
  const plates = [[C.red, 5, 4], [C.cyan, -3, -2]].map(([col, dx, dy]) => { const c = lettering(spec.headline, hb, col); c.dataset.dx = dx; c.dataset.dy = dy; hw.appendChild(c); return c; });
  hw.appendChild(head); for (const c of [...plates, head]) c.style.transformOrigin = `${hb.x + hb.w / 2}px ${hb.y + hb.h / 2}px`;
  // ---- Makey: the brush outline canvas (sky, bristle filter) under the WebGL canvas ----
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute"><filter id="brushF" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.07" numOctaves="2" seed="${Math.floor(R(1, 90))}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${Math.round(Math.max(16, HR * 0.15) * 1.3)}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
  const oc = document.createElement("canvas"); oc.width = W; oc.height = H; oc.className = "abs"; oc.style.cssText = `left:0;top:0;filter:url(#brushF)`; P.appendChild(oc);
  const rd = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); rd.setPixelRatio(1); rd.setSize(W, H, false); rd.setClearColor(0, 0); rd.outputColorSpace = THREE.LinearSRGBColorSpace;
  rd.domElement.className = "abs"; rd.domElement.style.cssText = "left:0;top:0"; P.appendChild(rd.domElement);
  const tilt = 0.09, cam = new THREE.OrthographicCamera(-Lx / s, (W - Lx) / s, Ly / s, -(H - Ly) / s, 0.1, 400);
  cam.position.set(0, 100 * Math.sin(tilt), 100 * Math.cos(tilt)); cam.lookAt(0, 0, 0);
  const anim = mv.create({ THREE, m, K: m.KIT, style: spec.style || "comic", fps, dot: spec.makey.dot ?? 9 });
  const mask = document.createElement("canvas"); mask.width = W; mask.height = H; const og = oc.getContext("2d"), ow = Math.max(16, HR * 0.15), lo = [R(0, 6), R(0, 6)];
  // ---- words, QR, logo: always on top ----
  const Tx = (x, y, html) => { P.insertAdjacentHTML("beforeend", `<div class="abs" style="left:${x}px;top:${y}px">${html}</div>`); return P.lastElementChild; };
  const label = Tx(64, 264, `<div class="label">${spec.label}</div>`);
  const partner = Tx(W - 64 - 330, 268, partnerPlate(0, 0, 330));
  const tag = Tx(L.text[0], L.text[1], `<div class="tag">${spec.kicker}</div>`), tb = tag.getBoundingClientRect().bottom;
  const cap = Tx(L.text[0], tb + 16, `<div class="cap">${spec.name}</div>`), cb = cap.getBoundingClientRect().bottom;
  const url = Tx(L.text[0], cb + 18, `<div class="url"${L.urlSize ? ` style="font-size:${L.urlSize}px"` : ""}>${spec.urlShown}</div>`);
  if (url.getBoundingClientRect().right > L.qr[0] - 16) throw new Error(`the URL runs into the QR (right edge ${Math.round(url.getBoundingClientRect().right)}, QR at ${L.qr[0]}): set layout.urlSize or move layout.qr`);
  const logo = Tx(64, url.getBoundingClientRect().bottom + 26, mfLogo(0, 0, 330)); // the lockup closes the text block at the bottom left (user, 2026-12-28)
  const qr = Tx(L.qr[0], L.qr[1], spec.qrSVG.replace("<svg", `<svg width="${L.qr[2]}" height="${L.qr[2]}"`)); qr.classList.add("qrpad"); qr.style.width = qr.style.height = `${L.qr[2] + 28}px`;
  if (spec.makey.at === "qr") { const sw = qside * 0.62, sx = Lx - sw / 2, sy = L.qr[1] - 9; // the box's slot: he comes out of it
    qr.insertAdjacentHTML("beforeend", `<svg class="abs" style="left:${sx - L.qr[0]}px;top:${sy - L.qr[1]}px;overflow:visible" width="${sw}" height="20"><rect x="0" y="0" width="${sw}" height="20" rx="10" fill="${C.ink}"/><rect x="8" y="4" width="${sw - 16}" height="7" rx="3.5" fill="#000" opacity=".55"/></svg>`); }
  for (const el of [tag, cap, url, qr]) { const b = el.getBoundingClientRect(); el.style.transformOrigin = `${b.width * 0.2}px ${b.height / 2}px`; }
  await Promise.all([...P.querySelectorAll("img")].map((i) => i.decode()));
  const foot = url.getBoundingClientRect().bottom + 26 + 71; if (foot > 1725) throw new Error(`the lockup under the text block runs past y 1725 (${Math.round(foot)}): move layout.text up`);

  const ev = anim.events, land = ev.land, tIn = spec.timing || {}, tText = land + (tIn.textAfterLand ?? 0.15), tQr = ev.qrIn ?? tIn.qrAt ?? land + (tIn.qrAfterLand ?? 0.4);
  // a move that opens with the QR (the spring) rattles it before he bursts out: jitter plus shake lines either side
  let shake = null; if (ev.rattle) { const [qx, qy] = L.qr, q = qside; let sl = ""; for (const side of [-1, 1]) for (let i = 0; i < 3; i++) { const y = qy + q * (0.25 + i * 0.25), x = side < 0 ? qx - 18 : qx + q + 18, l = 26 + (i % 2) * 14;
      sl += `<path d="M${x},${y} L${x + side * l},${y - 6 + i * 6}" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>`; }
    shake = layer(svg(sl)); }
  splat.style.clipPath = clip;
  const N = Math.round(spec.seconds * fps);
  const frame = (f) => {
    const t = f / fps;
    // headline slams in (scale and plates converge), label and logo slide in
    const hk = clamp((t - 0.05) / 0.4), hs = t < 0.05 ? 0 : easeOutBack(hk, 2.2);
    const jl = t >= land ? Math.exp(-(t - land) * 12) * Math.sin((t - land) * 55) : 0; // the headline jolts when he lands
    hw.style.opacity = t < 0.05 ? 0 : 1; hw.style.transform = `translateY(${(9 * jl).toFixed(2)}px) scale(${(1.35 - 0.35 * hs).toFixed(4)})`;
    for (const c of plates) { const j = 1 + 5 * (1 - hk) + 4 * Math.abs(jl); c.style.transform = `translate(${(c.dataset.dx * j).toFixed(2)}px,${(c.dataset.dy * j).toFixed(2)}px) skewX(-7deg)`; } head.style.transform = "skewX(-7deg)";
    const lk = clamp(t / 0.35), le = 1 - (1 - lk) ** 3; label.style.transform = `translateX(${(-260 * (1 - le)).toFixed(1)}px)`; label.style.opacity = le; partner.style.transform = `translateX(${(260 * (1 - le)).toFixed(1)}px)`; partner.style.opacity = le;
    // the landing: burst pops, speed lines flash on, sparkles twinkle in one by one
    const bk = popIn(t, land, 0.3); burst.style.transform = `scale(${bk.toFixed(4)})`; burst.style.opacity = bk > 0 ? 1 : 0;
    speed.style.opacity = clamp((t - land) / 0.15);
    const sk = clamp((t - land) / 0.35), se = 1 - (1 - sk) ** 3; splat.style.opacity = sk > 0 ? 1 : 0; splat.style.transform = `scale(${(0.35 + 0.65 * se).toFixed(4)})`;
    sparkles.forEach((el, i) => { const k = popIn(t, land + 0.25 + i * 0.09, 0.28), tw = 1 + 0.08 * Math.sin(t * 6 + i * 1.7); el.style.transform = `scale(${(k * tw).toFixed(4)}) rotate(${((1 - Math.min(1, k)) * 90).toFixed(1)}deg)`; el.style.opacity = k > 0 ? 1 : 0; });
    // text block and QR pop in after he lands
    [[tag, tText], [cap, tText + 0.1], [url, tText + 0.2], [logo, tText + 0.3], [qr, tQr]].forEach(([el, t0]) => { const k = popIn(t, t0); el.style.transform = `scale(${k.toFixed(4)})`; el.style.opacity = k > 0 ? 1 : 0; });
    if (ev.rattle) { const [r0, r1] = ev.rattle, on = t > r0 && t < r1, amp = on ? clamp((t - r0) / (r1 - r0)) : 0, bump = t >= r1 ? Math.exp(-(t - r1) * 9) * Math.sin((t - r1) * 30) : 0;
      if (t > tQr + 0.32) qr.style.transform = `translate(${(amp * 7 * Math.sin(t * 61)).toFixed(2)}px,${(amp * 4 * Math.sin(t * 47)).toFixed(2)}px) rotate(${(amp * 3.5 * Math.sin(t * 53)).toFixed(2)}deg) scale(${(1 + 0.06 * bump).toFixed(4)},${(1 - 0.08 * bump).toFixed(4)})`;
      shake.style.opacity = on && Math.sin(t * 40) > -0.3 ? 1 : 0; }
    // Makey: the body mask (marks, canopy and shadow hidden) → brush outline; then the full render
    const g = anim.frame(t), sc = new THREE.Scene(); sc.add(g);
    const hidden = []; g.traverse((o) => { if (o.userData.em && o.visible) { hidden.push(o); o.visible = false; } });
    rd.render(sc, cam); const mg = mask.getContext("2d"); mg.clearRect(0, 0, W, H); mg.drawImage(rd.domElement, 0, 0);
    hidden.forEach((o) => (o.visible = true)); rd.render(sc, cam);
    og.globalCompositeOperation = "source-over"; og.clearRect(0, 0, W, H);
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 24) { const w = ow * (1 + 0.32 * Math.sin(a * 3 + lo[0]) + 0.18 * Math.sin(a * 7 + lo[1])); og.drawImage(mask, Math.cos(a) * w, Math.sin(a) * w); }
    og.globalCompositeOperation = "source-in"; og.fillStyle = C.sky; og.fillRect(0, 0, W, H);
  };
  return { N, frame, events: { ...ev, text: tText, qr: tQr }, head: [HX, HY, HR], land: [Lx, Ly] };
}
