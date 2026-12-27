// The "dimension shift" reel in the page (exploratory track, 2026-12-22). 1080×1920, 16 s. Storyboard:
//  A 0.0–2.8  the comic dimension: the fusion ground, comic Makey waves; caption THE COMIC DIMENSION.
//  B 2.8–4.4  a green crack tears the page open (the pixel world shows through it); the hooded, iron-masked villain
//             Makey glitches out of it. Makey jumps ("!").
//  C 4.4–6.8  the power display: the villain points, a green orb charges in his grip, crackle bolts, the cloak
//             billows, the page shakes; Makey shields himself.
//  D 6.8–8.0  the blast: a flash, then a shock ring sweeps out from the orb and everything behind it turns to pixels
//             (cells snap 5 → 10 → 20 → 10), glitch slices.
//  E 8.0–11.1 the 8-bit dimension, in the pixel kit's Doomsday world: Makey (the kit's sprite) startled, thinking,
//             laughing. The villain, the same sprite re-dressed cell by cell (px.js evil), tries his power again: a one-cell
//             puff. He glitches and is gone, and the dead world drops away block by block to daylight: the backwater
//             of the Week 2 poster. Makey stays in front, cheering.
//  F 11.1–16  he powers up (three steps, on the score's four notes) into the end card, which is the Week 2 challenge story
//             itself (the spec's `card`, drawn by poster.js): the headline builds, he points at the QR card, the URL.
// Everything is drawn into one 2D canvas per frame (so the whole picture can be pixelated); the logo and the QR are
// never pixelated.
import * as THREE from "three";
import { rng, paintSVG } from "/src/paint.js";
import { hermite, faceTrack, SQUEEZE, clamp, lerp, sm } from "/anim/moves/common.js";
import { dress, VC, villain } from "/px/dimension/costume.js";
import { page, motion, evil, faceTurned, type, marks, YEL } from "/px/px.js";
import { loadWorld } from "/px/worlds.js";
import * as poster from "/px/poster.js";

const W = 1080, H = 1920, FLOOR = 1404, S = 124; // world → px: 124 px a unit; feet on y = FLOOR
const C = { ind: "#3a3b9f", deep: "#2a2b86", sky: "#9fd5f4", red: "#ea002a", yel: "#fdc902", ink: "#141414", cyan: "#00aeef", pred: "#f31d23", pyel: "#fee107" };
const palette = () => [C.ind, C.deep, VC.night, VC.cap, C.pred, "#ffffff", C.pyel, C.ink, VC.green, VC.greenShade, VC.steel, VC.steelShade, VC.glow, "#a3121b"].map((h) => new THREE.Color(h)).map((c) => [c.r * 255, c.g * 255, c.b * 255]);
let PAL;
const easeOutBack = (k, s = 1.9) => { const u = k - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
const popIn = (t, t0, d = 0.3) => { const k = clamp((t - t0) / d); return k <= 0 ? 0 : easeOutBack(k); };
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("cannot load " + src.slice(0, 80))); i.src = src; });
const svgURL = (s) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);

/** nearest-palette pixelation of a canvas: cell px cells, snapped to the frame's grid; transparent stays transparent */
function pixelate(src, cell, out, { alpha = true } = {}) {
  const sw = Math.ceil(W / cell), sh = Math.ceil(H / cell), sm = pixelate.c || (pixelate.c = mk(1, 1));
  sm.width = sw; sm.height = sh; const g = sm.getContext("2d", { willReadFrequently: true }); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  g.clearRect(0, 0, sw, sh); g.drawImage(src, 0, 0, sw * cell, sh * cell, 0, 0, sw, sh);
  const im = g.getImageData(0, 0, sw, sh), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]; if (alpha && a < 110) { d[i + 3] = 0; continue; }
    const r = d[i] * 255 / Math.max(a, 1), gg = d[i + 1] * 255 / Math.max(a, 1), b = d[i + 2] * 255 / Math.max(a, 1); // un-premultiply the edge average
    let best = 0, bd = 1e9; for (let k = 0; k < PAL.length; k++) { const p = PAL[k], e = (p[0] - r) ** 2 * 0.3 + (p[1] - gg) ** 2 * 0.59 + (p[2] - b) ** 2 * 0.11; if (e < bd) { bd = e; best = k; } }
    d[i] = PAL[best][0]; d[i + 1] = PAL[best][1]; d[i + 2] = PAL[best][2]; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const o = out.getContext("2d"); o.imageSmoothingEnabled = false; o.drawImage(sm, 0, 0, sw, sh, 0, 0, sw * cell, sh * cell);
}

export async function setup(spec, { m, qr, fps }) {
  villain(spec.villainPalette); PAL = palette();
  await document.fonts.load("500 20px Plex").catch(() => {});
  const css = `@font-face{font-family:Plex;font-weight:500;src:url(/repo/guidelines/brand-guidelines/fonts/IBMPlexMono-Medium.ttf)} body{margin:0;background:#222}`;
  document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`); await document.fonts.load("500 20px Plex");
  const r = rng(spec.seed), R = (a, b) => a + (b - a) * r();
  const out = mk(W, H); out.id = "card"; out.style.display = "block"; document.body.appendChild(out);
  const ctx = out.getContext("2d");

  // ---- grounds ----
  const comicG = mk(W, H); { const g = comicG.getContext("2d"); g.drawImage(await load(svgURL(paintSVG(W, H, spec.seed, { mode: "plate", ground: C.ind }))), 0, 0);
    const step = 18, ang = 0.26, ca = Math.cos(ang), sa = Math.sin(ang), far = Math.hypot(W, H) * 0.7, cx = W / 2, cy = 1050; g.fillStyle = C.deep;
    for (let v = -H; v < H * 1.6; v += step) for (let u = -W; u < W * 1.6; u += step) { const x = u * ca - v * sa, y = u * sa + v * ca; if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
      const t = Math.min(1, Math.hypot(x - cx, y - cy) / far) * 0.95; if (t <= 0.05) continue; g.beginPath(); g.arc(x, y, step * 0.5 * Math.sqrt(t), 0, Math.PI * 2); g.fill(); } }
  const CELL = 10, ROW = 129, PF = ROW + 18, pw = page(W, H, 1), dead = await loadWorld("doom", VC.world), title = await type("1-Make-with-Makey/Poster-title-yellow"); // the 8-bit world's grid, horizon and foot row (poster.js, story)
  const drawPixelGround = (g, t) => { dead(pw, { y: ROW, t, low: 54, top: 26, px: 34 }); g.drawImage(pw.cv, 0, 0); };

  // ---- the 3D: one renderer, an orthographic camera with x = 0 at the middle and y = 0 on the floor ----
  const rd = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); rd.setPixelRatio(1); rd.setSize(W, H, false); rd.setClearColor(0, 0); rd.outputColorSpace = THREE.LinearSRGBColorSpace;
  const tilt = 0.08, cam = new THREE.OrthographicCamera(-W / 2 / S, W / 2 / S, FLOOR / S, -(H - FLOOR) / S, 0.1, 400); cam.position.set(0, 100 * Math.sin(tilt), 100 * Math.cos(tilt)); cam.lookAt(0, 0, 0);
  const toPx = (v) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
  const K = m.KIT, HX = -1.75, VX = 1.55, PHX = 30, EVX = 80; // PHX, EVX: where the two sprites stand in the pixel world (cells)

  // hero poses (comic), keyed
  const HS = (o) => ({ a0: 0.15, a1: 0.15, f0: 0, f1: 0, b0: 0.1, b1: 0.1, yaw: 0, tilt: 0, gx: 0, gy: 0, bow: 0, lean: 0, crouch: 0, jump: 0, ry: 0.35, x: HX, ...o });
  const heroAt = hermite([
    [0, HS({})], [0.5, HS({ a0: 2.5, b0: 0.3 })], [2.4, HS({ a0: 2.5, b0: 0.3 })], [2.8, HS({ a0: 0.4, b0: 0.2, gx: 0.5 })],
    [3.2, HS({ a0: 0.3, gx: 0.8, yaw: 0.35, ry: 0.5 })], [3.5, HS({ a0: 1.6, a1: 1.6, b0: 0.6, b1: 0.6, gx: 0.8, yaw: 0.3, lean: 0.12, jump: 0.55, x: HX - 0.35, ry: 0.6 })],
    [3.8, HS({ a0: 1.2, a1: 1.2, b0: 0.8, b1: 0.8, gx: 0.8, yaw: 0.3, lean: 0.06, x: HX - 0.5, ry: 0.6, crouch: 0.15 })], [4.8, HS({ a0: 1.0, a1: 1.0, b0: 0.9, b1: 0.9, gx: 0.8, yaw: 0.3, x: HX - 0.5, ry: 0.6, crouch: 0.2 })],
    [5.4, HS({ a0: 2.3, a1: 2.3, f0: 0.7, f1: 0.7, b0: 1.5, b1: 1.5, gx: 0.6, gy: -0.2, yaw: 0.2, x: HX - 0.6, ry: 0.55, crouch: 0.35, lean: 0.08 })],
    [8, HS({ a0: 2.3, a1: 2.3, f0: 0.7, f1: 0.7, b0: 1.5, b1: 1.5, gx: 0.6, gy: -0.2, yaw: 0.2, x: HX - 0.6, ry: 0.55, crouch: 0.35, lean: 0.08 })],
  ]);
  const heroFace = faceTrack([[0, "happy"], [0.5, "joy"], [2.4, "joy"], [2.8, "curious"], [3.35, "curious"], [3.45, "surprised"], [4.6, "surprised"], [5.0, "worried"], [6.75, "worried"], [6.85, "squeeze"], [8, "squeeze"]],
    { happy: K.LIDS.happy, joy: K.LIDS.joy, curious: K.LIDS.curious, surprised: K.LIDS.surprised, worried: K.LIDS.worried, squeeze: SQUEEZE }, [[3.45, 0.25]]);
  // villain poses
  const VS = (o) => ({ depth: 1, a0: 0.25, a1: 0.25, f0: 0, f1: 0, b0: 0.15, b1: 0.15, tilt: 0, roll: 0, bow: 0, x: VX, cape: 0.25, ry: -0.45, glow: 0.6, ...o });
  const villAt = hermite([
    [0, VS({ depth: 0 })], [3.0, VS({ depth: 0 })], [3.65, VS({ depth: 0.72 })], [3.95, VS({ depth: 1 })], [4.3, VS({})], // he walks up from deep inside the crack, then steps out of it
    [4.6, VS({ tilt: -0.1 })],
    [5.05, VS({ a0: 1.45, f0: 0.35, b0: 0.05, tilt: -0.05, glow: 1, cape: 0.4 })], [5.6, VS({ a0: 1.5, f0: 0.35, b0: 0.05, a1: 2.6, b1: 0.3, tilt: -0.22, glow: 1, cape: 0.8 })],
    [6.75, VS({ a0: 1.55, f0: 0.35, b0: 0.0, a1: 2.7, b1: 0.25, tilt: -0.25, glow: 1, cape: 1.1 })], [7.0, VS({ a0: 1.7, f0: 0.3, b0: 0.0, a1: 2.4, b1: 0.3, tilt: -0.1, bow: -0.08, glow: 1, cape: 1.2, x: VX + 0.2 })],
    [8.0, VS({ a0: 1.7, f0: 0.3, a1: 2.4, b1: 0.3, glow: 1, cape: 1.2, x: VX + 0.2 })], // in the pixel world he is a sprite (evil.js)
  ]);
  const buildHero = (t) => { const p = heroAt(t), shake = t > 5.2 && t < 6.85 ? 0.04 * Math.sin(t * 70) : 0;
    const g = m.buildMakeyMake({ style: "comic", dot: 9, liveLegs: true, face: heroFace(t), gaze: [p.gx, p.gy], crouch: Math.max(0, p.crouch), jump: Math.max(0, p.jump * Math.sin(clamp((t - 3.35) / 0.45) * Math.PI)),
      arms: [{ raise: p.a0 + (t > 0.5 && t < 2.5 ? 0.35 * Math.sin((t - 0.5) * 11) : 0), forward: p.f0, bend: p.b0 }, { raise: p.a1, forward: p.f1, bend: p.b1 }],
      headYaw: p.yaw, headTilt: p.tilt, bow: p.bow, sway: shake, lean: p.lean, fx: t > 3.42 && t < 4.3 ? ["bang"] : [] });
    g.position.x = p.x; g.rotation.y = p.ry; return g; };
  const buildVillain = (t, style) => { const p = villAt(t), stepB = t > 3.0 && t < 4.3 ? Math.abs(Math.sin((t - 3.0) * 7)) * 0.12 : 0;
    const g = m.buildMakeyMake({ style, dot: 9, liveLegs: true, face: "neutral", arms: [{ raise: p.a0, forward: p.f0, bend: p.b0 }, { raise: p.a1, forward: p.f1, bend: p.b1 }], headTilt: p.tilt, headRoll: p.roll, bow: p.bow, jump: stepB });
    dress(g, { THREE, K, style, t, glow: p.glow * (0.8 + 0.2 * Math.sin(t * 9)), cape: p.cape }); g.position.x = p.x; g.rotation.y = p.ry;
    const d = clamp(p.depth); g.scale.multiplyScalar(lerp(0.4, 1, d)); g.position.y += lerp(1.2, 0, d); return g; }; // depth 0: small and far back inside the portal
  const gripPx = (g, i = 0) => { g.updateMatrixWorld(true); const gr = []; g.traverse((o) => { if (o.name === "grip") gr.push(o); }); return toPx(gr[i].localToWorld(new THREE.Vector3(0, -0.25, 0))); };
  const render3D = (objs) => { const sc = new THREE.Scene(); for (const o of objs) sc.add(o); rd.render(sc, cam); return rd.domElement; };

  // ---- the sprites: the kit's frames; `ev` the villain's, `mk8` Makey's with the kit's own expressions ----
  const M8 = {}; for (const n of ["Wave", "Jump", "Think", "Cheer", "Thumbs-up"]) M8[n] = (await motion(n)).map((f) => marks(f, YEL)); // yellow marks: black ones vanish in this world
  const left = await motion("Wave", "Front-left"), point = await motion("Point", "Front-left"), L = { turn: -1 }, ev = { stand: evil(left[0], VC, L), raise: evil(point[20], VC, L), down: evil(left[0], VC, { eyes: "down", ...L }) }; // the two are turned to each other, three-quarter
  const mk8 = { startled: await faceTurned(M8.Wave[0], "Surprised", 1), think: await Promise.all(M8.Think.map((f) => f)), laugh: M8.Cheer };
  const end = await poster.setup(spec.cardPoster, { fmt: "story", dpr: 1, qr }); // a poster of another spec, words and all (reel.mjs reads it)
  const hero0 = await motion(spec.cardPoster.motion); // his first frame on the card, for the power-up
  const order = Array.from({ length: 9 * 16 }, (_, i) => [i % 9, Math.floor(i / 9), r()]); // the blocks the dead world falls away in: 120 px each

  // ---- words ----
  const label = (g, a = 1) => { g.save(); g.globalAlpha = a; g.fillStyle = "#fff"; g.font = "500 56px Plex"; g.textBaseline = "top"; spec.label.split("\n").forEach((l, i) => g.fillText(l.split("").join(String.fromCharCode(8202)), 64, 264 + i * 60)); g.restore(); };
  const capBox = (g, text, x, y, k, size = 46, px = false) => { // px: the pixel guide's palette (spark, indigo, platform), no ink line
    if (k <= 0) return; g.save(); g.font = `500 ${size}px Plex`; const tw = g.measureText(text).width, pw = size * 0.45, ph = size * 0.22, w = tw + pw * 2, h = size * 1.06 + ph * 2;
    g.translate(x + w * 0.2, y + h / 2); g.scale(k, k); g.translate(-(x + w * 0.2), -(y + h / 2)); g.fillStyle = px ? VC.cap : C.ink; g.fillRect(x + (px ? 12 : 8), y + (px ? 12 : 8), w, h); g.fillStyle = px ? C.pyel : C.yel; g.fillRect(x, y, w, h); if (!px) { g.lineWidth = 5; g.strokeStyle = C.ink; g.strokeRect(x, y, w, h); }
    g.fillStyle = px ? VC.night : C.ink; g.textBaseline = "middle"; g.fillText(text, x + pw, y + h / 2 + 2); g.restore(); return [w, h]; };
  // ---- the crack (B), the power (C), the ring (D) ----
  const crack = (() => { const pts = []; for (let i = 0; i <= 14; i++) pts.push([R(-22, 22), 804 + i * 44]); return pts; })(), CX = Math.round(W / 2 + VX * S);
  const crackPath = (g, w) => { g.beginPath(); crack.forEach(([dx, y], i) => (i ? g.lineTo(CX + dx - w, y) : g.moveTo(CX + dx, y - 24))); [...crack].reverse().forEach(([dx, y]) => g.lineTo(CX + dx + w, y)); g.closePath(); };
  const crackRim = (g) => { g.lineWidth = 22; g.strokeStyle = VC.glow; g.globalAlpha = 0.85; g.stroke(); g.globalAlpha = 1; g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke(); };
  const bolts = (t, ox, oy, n, reach) => { const rr = rng(spec.seed + Math.floor(t * 15)), out = []; for (let i = 0; i < n; i++) { const a = Math.PI + (rr() - 0.5) * 1.0, L = reach * (0.5 + rr() * 0.6), seg = 6, p = [[ox, oy]]; for (let j = 1; j <= seg; j++) { const k = j / seg; p.push([ox + Math.cos(a) * L * k + (rr() - 0.5) * 40, oy + Math.sin(a) * L * k + (rr() - 0.5) * 40]); } out.push(p); } return out; };
  const strokePath = (g, p, w, col) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = col; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(); };
  const orb = (g, x, y, rad, t) => { if (rad <= 1) return; g.save(); g.fillStyle = C.ink; g.beginPath(); g.arc(x, y, rad + 7, 0, Math.PI * 2); g.fill(); g.fillStyle = VC.orb; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    g.fillStyle = VC.glow; g.beginPath(); g.arc(x, y, rad * 0.72, 0, Math.PI * 2); g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x - rad * 0.12, y - rad * 0.12, rad * 0.34, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 3; i++) { const rr = rad * (1.3 + ((t * 2.2 + i / 3) % 1) * 1.4); g.globalAlpha = 1 - ((t * 2.2 + i / 3) % 1); g.lineWidth = 6; g.strokeStyle = VC.glow; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.stroke(); } g.restore(); };
  const slices = (g, src, t, amt, fill) => { const rr = rng(spec.seed + "s" + Math.floor(t * 30)); let y = 0; if (fill) { g.fillStyle = fill; g.fillRect(0, 0, W, H); } while (y < H) { const h = 20 + rr() * 140, dx = (rr() - 0.5) * 2 * amt * (rr() < 0.5 ? 1 : 0.15); g.drawImage(src, 0, y, W, h, dx, y, W, h); y += h; }
    if (fill) for (let i = 0; i < 3; i++) { const yy = rr() * H, hh = 6 + rr() * 18; g.globalAlpha = 0.7; g.fillStyle = i % 2 ? C.cyan : C.red; g.fillRect(0, yy, W, hh); g.globalAlpha = 1; } };

  const stage = mk(W, H), sg = stage.getContext("2d"), pix = mk(W, H), tmp = mk(W, H), tg = tmp.getContext("2d");
  const N = Math.round(spec.seconds * fps), tBlast = 6.82, tSnap = 8.0, tTear = 10.55, tCTA = 11.1;

  function comicStage(t, noLabel = false) { // A–D: the comic page with both characters and the effects, into `stage`
    sg.clearRect(0, 0, W, H); const sh = t > 5.1 && t < tBlast ? (t - 5.1) / 1.7 : 0, jx = sh * 10 * Math.sin(t * 83), jy = sh * 8 * Math.sin(t * 61);
    sg.save(); sg.translate(jx, jy); sg.drawImage(comicG, -12, -12, W + 24, H + 24);
    // the crack: opens 2.8–3.2, holds while he steps out, closes 3.95–4.25; the pixel world shows through it
    const op = t < 2.78 ? 0 : t < 3.2 ? sm(2.78, 3.2, t) : t < 3.95 ? 1 : 1 - sm(3.95, 4.3, t), cw = 200 * op;
    if (op > 0) { tg.clearRect(0, 0, W, H); drawPixelGround(tg, t); 
      sg.save(); crackPath(sg, cw); sg.save(); sg.clip(); sg.drawImage(tmp, 0, 0); sg.restore(); crackRim(sg); sg.restore(); }
    // the characters: until 3.66 s the villain is inside the portal (drawn clipped to it, under its rim); then he steps out in front
    const hero = buildHero(t), vill = buildVillain(t, "comic"), inside = t > 2.95 && t < 3.66, out = t >= 3.66;
    if (inside) { tg.clearRect(0, 0, W, H); tg.drawImage(render3D([vill]), 0, 0); sg.save(); crackPath(sg, cw); sg.save(); sg.clip(); sg.drawImage(tmp, 0, 0); sg.restore(); crackRim(sg); sg.restore(); }
    const gl = render3D(out ? [hero, vill] : [hero]), [ox, oy] = t > 2.95 ? gripPx(vill) : [0, 0];
    if (t >= 3.66 && t < 3.86) { tg.clearRect(0, 0, W, H); tg.drawImage(gl, 0, 0); slices(sg, tmp, t, 40 * (1 - sm(3.66, 3.86, t))); } else sg.drawImage(gl, 0, 0); // a short glitch as he crosses the rim
    // the power: crackle bolts and the orb in his grip
    if (t > 5.0 && t < tBlast + 0.1) { const k = sm(5.0, 6.6, t), rad = 14 + 46 * k + 4 * Math.sin(t * 40);
      for (const p of bolts(t, ox, oy, 3 + Math.floor(k * 6), 120 + 260 * k)) { strokePath(sg, p, 16, C.ink); strokePath(sg, p, 9, VC.glow); strokePath(sg, p, 3, "#ffffff"); }
      orb(sg, ox, oy, rad, t); }
    sg.restore();
    // the caption: THE COMIC DIMENSION.
    if (t < tBlast) { capBox(sg, spec.captions.comic, 64, 410, popIn(t, 0.35)); capBox(sg, spec.captions.villain, 64, 500, popIn(t, 3.95)); }
    if (!noLabel) label(sg, sm(0.05, 0.35, t));
    return [ox, oy];
  }

  function pixelWorld(t) { // E–F into `stage`
    sg.clearRect(0, 0, W, H);
    if (t >= tCTA) { const j = Math.floor((t - tCTA) / 0.09), grow = [1, 1.25, 1, 1.25, 1.5]; // he powers up in steps, as an 8-bit hero does, and stands where the card has him
      end.frame(poster.BEATS.run[1] + (t - tCTA), { actor: j >= grow.length }); if (j < grow.length) { const q = (grow[j] - 1) / (end.k - 1); end.P.actor(hero0[0], Math.round(lerp(PHX, end.cx, q)), Math.round(lerp(PF, end.feet, q)), { k: grow[j] }); }
      sg.drawImage(end.P.cv, 0, 0); return; }
    drawPixelGround(pw.g, t); const gone = sm(10.3, 10.65, t), step = Math.floor((t - tSnap) * 12.5);
    // the villain gloats, tries his power again, looks down; gone in a glitch
    if (gone < 1) { const f = t < 8.95 ? ev.stand : t < 9.65 ? ev.raise : ev.down, bob = t > 8.1 && t < 8.85 && Math.floor(t * 9) % 2 ? 1 : 0;
      if (t <= 10.3) pw.actor(f, EVX, PF - bob);
      else { const rr = rng(spec.seed + "g" + Math.floor(t * 30)); for (let y = 0; y < 64; y += 4) { if (rr() < gone) continue; const c = document.createElement("canvas"); c.width = 87; c.height = 4; c.getContext("2d").drawImage(f, 0, -y); pw.put(c, EVX - 43 + (rr() - 0.5) * 30 * (0.3 + gone), PF - 59 + y); }
        const r2 = rng(spec.seed + "c"); for (let i = 0; i < 60; i++) { const x = EVX + (r2() - 0.5) * 34, y = PF - r2() * 40 - gone * (16 + r2() * 40); if (r2() < gone + 0.2) pw.rect(x, y, 1, 1, i % 3 ? VC.glowPx : VC.hoodLight); } }
      if (t > 9.1 && t < 9.6) { const k = (t - 9.1) / 0.5, x = EVX - 26 - Math.round(k * 5), y = PF - 24 - Math.round(k * 5); pw.rect(x, y, 2, 2, k < 0.5 ? VC.glowPx : VC.puff); if (k > 0.25) { pw.rect(x - 2, y - 2, 1, 1, VC.puff); pw.rect(x + 2, y - 4, 1, 1, VC.puff); } } } // his second try: a puff
    const hop = t < 8.2 ? Math.round(Math.sin(((t - tSnap) / 0.2) * Math.PI) * 4) : 0, me = t < 8.8 ? mk8.startled : t < 9.6 ? mk8.think[14 + (step % 12)] : mk8.laugh[Math.max(0, Math.floor((t - 9.6) * 12.5)) % 24];
    pw.actor(me, PHX, PF - hop); pw.g.drawImage(title, 0, 0, 177, 77, 60, 260, 177 * 2.5, 77 * 2.5); if (t > tSnap + 0.2) pw.tag(spec.captions.pixel, 60, 480, 46);
    sg.drawImage(pw.cv, 0, 0);
    // the dead world falls away, block by block: the daylight is behind it, and Makey stays in front
    if (t > tTear) { const k = (t - tTear) / (tCTA - tTear - 0.05); end.frame(poster.BEATS.run[1], { actor: false }); for (const [i, j, w] of order) if (w * 0.7 + (j / 16) * 0.3 < k) sg.drawImage(end.P.cv, i * 120, j * 120, 120, 120, i * 120, j * 120, 120, 120); pw.g.clearRect(0, 0, W, H); pw.actor(me, PHX, PF - hop); sg.drawImage(pw.cv, 0, 0); }
  }

  const frame = (f) => {
    const t = f / fps; ctx.clearRect(0, 0, W, H);
    if (t < tBlast) { comicStage(t); ctx.drawImage(stage, 0, 0); if (t > tBlast - 0.07) { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H); } }
    else if (t < tSnap) { // D: the ring sweeps out from the orb; behind it, pixels
      const [ox, oy] = comicStage(Math.min(t, tBlast + 0.15), true), k = clamp((t - tBlast) / 0.75), rad = Math.round((60 + k * 2300) / 10) * 10;
      const cell = t < tBlast + 0.4 ? 5 : t < tBlast + 0.75 ? 10 : t < 7.75 ? 20 : 10; pix.getContext("2d").clearRect(0, 0, W, H); pixelate(stage, cell, pix, { alpha: false });
      ctx.drawImage(stage, 0, 0); ctx.save(); ctx.beginPath(); ctx.arc(ox, oy, rad, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(pix, 0, 0); ctx.restore(); if (t <= 7.6) label(ctx, 1);
      if (k < 1) { ctx.lineWidth = 36; ctx.strokeStyle = VC.glow; ctx.beginPath(); ctx.arc(ox, oy, rad, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 10; ctx.strokeStyle = "#ffffff"; ctx.stroke(); }
      if (t > 7.6) { tg.clearRect(0, 0, W, H); tg.drawImage(out, 0, 0); ctx.clearRect(0, 0, W, H); slices(ctx, tmp, t, 90, VC.night); label(ctx, 1); }
      if (t < tBlast + 0.05) { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H); }
    } else { pixelWorld(t); ctx.drawImage(stage, 0, 0); if (t < tSnap + 0.07) { tg.clearRect(0, 0, W, H); tg.drawImage(out, 0, 0); ctx.clearRect(0, 0, W, H); slices(ctx, tmp, t, 60, VC.night); } }
  };
  return { N, frame };
}
