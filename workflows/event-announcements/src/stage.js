// The shared stage: one orthographic Three.js scene in page pixels (x right, y UP; Y(px) converts a page y), the
// official Make: Makey (flat style), Studio Sans lettering, Plex/Anton text, the QR plate and slotted beams.
import * as THREE from "three";
import { buildMakeyMake, KIT, MK } from "/src/makey/makeyMake.js";
import { layoutTreatment, appendTreatmentArtwork } from "/studio/src/treatment.js";
import { drawPosterScene } from "/studio/src/scene.js";
import { hermite, clamp, lerp, sm, marks } from "/anim/moves/common.js";
export { THREE, KIT, MK, hermite, clamp, lerp, sm };
export const C = { red: "#ea002a", redS: "#b60021", paper: "#f6f6f3", ink: "#222222", white: "#ffffff", cyan: "#00aeef", grey: "#dcdcd6", greyS: "#b9b9b2" };
export const back = (k, s = 1.7) => { const u = clamp(k) - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
export const pop = (t, t0, d = 0.34) => (t <= t0 ? 0 : back((t - t0) / d));
export const out3 = (k) => 1 - (1 - clamp(k)) ** 3;
const RES = 2;

export async function stage({ W, H, dpr, ground }) {
  document.head.insertAdjacentHTML("beforeend", `<style>@font-face{font-family:"IBM Plex Mono";font-weight:400;src:url(/repo/guidelines/brand-guidelines/fonts/IBMPlexMono-Regular.ttf)}@font-face{font-family:"IBM Plex Mono";font-weight:500;src:url(/repo/guidelines/brand-guidelines/fonts/IBMPlexMono-Medium.ttf)}@font-face{font-family:Anton;src:url(/repo/guidelines/brand-guidelines/fonts/Anton-Regular.ttf)}*{box-sizing:border-box;margin:0}#poster{position:relative;overflow:hidden;width:${W}px;height:${H}px;background:${ground}}.abs{position:absolute;left:0;top:0}</style>`);
  await Promise.all(["500 20px 'IBM Plex Mono'", "400 20px 'IBM Plex Mono'", "20px Anton"].map((f) => document.fonts.load(f)));
  const P = document.createElement("div"); P.id = "poster"; document.body.appendChild(P);
  const under = document.createElement("div"); under.className = "abs"; P.appendChild(under);
  const rd = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  rd.setPixelRatio(dpr); rd.setSize(W, H, false); rd.setClearColor(0, 0); rd.outputColorSpace = THREE.LinearSRGBColorSpace;
  rd.domElement.className = "abs"; rd.domElement.style.cssText = `width:${W}px;height:${H}px`; P.appendChild(rd.domElement);
  const over = document.createElement("div"); over.className = "abs"; P.appendChild(over);
  const cam = new THREE.OrthographicCamera(0, W, H, 0, 1, 12000); cam.position.z = 6000;
  const scene = new THREE.Scene(), dyn = new THREE.Group(); scene.add(dyn);
  const Y = (y) => H - y;
  buildMakeyMake({ style: "flat" });

  // ---- textured planes: every word and the QR, positioned by their page rect; the group's origin is the rect's centre ----
  const plane = (w, h, draw, pad = 0) => {
    const c = document.createElement("canvas"); c.width = Math.ceil((w + pad * 2) * RES); c.height = Math.ceil((h + pad * 2) * RES);
    const g = c.getContext("2d"); g.scale(RES, RES); g.translate(pad, pad); draw(g, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.premultiplyAlpha = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w + pad * 2, h + pad * 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, premultipliedAlpha: true, depthWrite: false }));
    m.userData = { w, h, keep: true }; return m;
  };
  const drawLetters = (g, text, x, y, w, h, fg, pressure = 0.72) => { const r = { x, y, w, h }, L = layoutTreatment(text, r, "air", 0, 1, { font: "original", layout: "stack", contrast: 0, variation: 0, pressure }, "smooth"), sc = { width: w + x * 2, height: h + y * 2, background: "rgba(0,0,0,0)", ops: [] }; appendTreatmentArtwork(sc, L, { fg, bg: "#fff" }, r); drawPosterScene(g, sc); };
  /** Studio Sans in a rect */
  const letters = (text, w, h, fg, pressure) => plane(w, h, (g) => { g.translate(-10, -10); drawLetters(g, text, 10, 10, w, h, fg, pressure); }, 10);
  const lettersCanvas = (rows, W2 = W, H2 = H) => { const c = document.createElement("canvas"); c.width = W2 * 2; c.height = H2 * 2; c.className = "abs"; c.style.cssText = `width:${W2}px;height:${H2}px`; const g = c.getContext("2d"); g.scale(2, 2);
    for (const [text, x, y, w, h, fg] of rows) { const o = document.createElement("canvas"); o.width = (w + 20) * 2; o.height = (h + 20) * 2; const q = o.getContext("2d"); q.scale(2, 2); drawLetters(q, text, 10, 10, w, h, fg); g.drawImage(o, x - 10, y - 10, w + 20, h + 20); } return c; };
  const text = (str, size, fg, { font = "500 {}px 'IBM Plex Mono'", bg, pad = 0.35 } = {}) => {
    const f = font.replace("{}", size), m = document.createElement("canvas").getContext("2d"); m.font = f; const lines = str.split("\n"), tw = Math.max(...lines.map((l) => m.measureText(l).width)), px = bg ? size * pad * 1.4 : 0, py = bg ? size * pad : 0, w = tw + px * 2, h = lines.length * size * 1.18 + py * 2;
    return plane(w, h, (g) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.font = f; g.fillStyle = fg; g.textBaseline = "middle"; lines.forEach((l, i) => g.fillText(l, px, py + size * 1.18 * (i + 0.53))); });
  };
  const qr = (size, mods) => plane(size, size, (g) => { const n = mods.length + 8, q = (size * RES) / n; g.fillStyle = "#fff"; g.fillRect(0, 0, size, size); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#1b1b1b";
    mods.forEach((row, y) => row.forEach((v, x) => { if (v) { const a = Math.round((x + 4) * q), b = Math.round((y + 4) * q); g.fillRect(a, b, Math.round((x + 5) * q) - a, Math.round((y + 5) * q) - b); } })); });
  /** put a mesh by its page rect's top-left (or centre) */
  const put = (m, x, y, z = 0, centre = false) => { m.position.set(centre ? x : x + m.userData.w / 2, centre ? Y(y) : Y(y + m.userData.h / 2), z); return m; };

  // ---- solids in px ----
  const mat = (a, b) => KIT.flat(a, b), LN = 3;
  const boxP = (w, h, d, a, b, r = 6, ln = LN) => KIT.part(KIT.box(w, h, d, r), mat(a, b), ln);
  /** a straight slotted beam, pin to pin along +y */
  const beam = (len, { w = 58, d = 26, a = C.ink, b = "#0e0e0e", slot = true, pins = true } = {}) => {
    const build = (r, sw, s = new THREE.Shape()) => { s.moveTo(r, 0); s.lineTo(r, len); s.absarc(0, len, r, 0, Math.PI); s.lineTo(-r, 0); s.absarc(0, 0, r, Math.PI, Math.PI * 2);
    if (slot) { const n = Math.max(1, Math.round(len / 330)), seg = (len - w * 1.5) / n; for (let i = 0; i < n; i++) { const y0 = w * 0.75 + i * seg + w * 0.3, y1 = w * 0.75 + (i + 1) * seg - w * 0.3; const h = new THREE.Path(); h.moveTo(sw, y0); h.absarc(0, y0, sw, 0, -Math.PI, true); h.lineTo(-sw, y1); h.absarc(0, y1, sw, Math.PI, 0, true); h.lineTo(sw, y0); s.holes.push(h); } } return s; };
    // the ink line is a slightly larger beam behind the face (an inflated shell breaks up on long thin parts)
    const ex = (s, z) => { const q = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 24 }); q.translate(0, 0, -d / 2 + z); return q; };
    const g = new THREE.Group(); g.add(new THREE.Mesh(ex(build(w / 2, w * 0.13), 0), mat(a, b)), new THREE.Mesh(ex(build(w / 2 + LN, w * 0.13 - LN), -3), mat(MK.ink, MK.ink))); if (pins) for (const y of [0, len]) g.add(pin(0, y, d, w)); return g;
  };
  const pin = (x, y, d, w) => { const g = new THREE.Group(), p = KIT.part(new THREE.CylinderGeometry(w * 0.27, w * 0.27, d * 1.4, 28), mat("#fbfbf9", "#d6d6d0"), 2.4); p.rotation.x = Math.PI / 2; const q = new THREE.Mesh(new THREE.CircleGeometry(w * 0.07, 16), mat(C.ink, C.ink)); q.position.z = d * 0.72; g.add(p, q); g.position.set(x, y, 0); return g; };
  /** the sign with the QR, the free-entry tag and the link, w px wide; origin at its bottom centre */
  const qrSign = (mods, link, { w = 580, q = 250, linkSize = 36, side = "left", ts = 46, tag = 34 } = {}) => {
    const h = q + 28 + linkSize * 1.18 + 46, g = new THREE.Group(), b = boxP(w, h, 24, "#ffffff", "#e4e4de", 8, 4); b.position.y = h / 2; g.add(b);
    const add = (m, x, y) => { m.position.set(x - w / 2 + m.userData.w / 2, h - y - m.userData.h / 2, 16); g.add(m); }, tx = side === "left" ? 24 + q + 12 : 34;
    add(qr(q, mods), side === "left" ? 14 : w - 14 - q, 14);
    const A = text("SCAN TO\nREGISTER", ts, C.ink); add(A, tx, ts); add(text("FREE ENTRY", tag, C.white, { bg: C.red }), tx, ts + A.userData.h + ts * 0.36);
    const l = text(link, linkSize, C.ink); add(l, (w - l.userData.w) / 2, q + 24); g.userData.h = h; return g;
  };
  /** a visitor pass (a drawing, no name or date) */
  const pass = (label = "PASS", w = 120, col = C.cyan) => { const h = w * 1.35, g = new THREE.Group(); g.add(boxP(w, h, 8, "#ffffff", "#dcdcd6", 4, 2.6)); const hd = boxP(w, h * 0.27, 9, col, col, 3, 0); hd.position.set(0, h * 0.365, 1); g.add(hd);
    const t = text(label, w * 0.3, C.ink, { font: "{}px Anton" }); t.position.set(0, -h * 0.08, 7); g.add(t); for (const [y, k] of [[-0.27, 0.6], [-0.36, 0.4]]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(w * k, w * 0.045), mat("#b9b9b2", "#b9b9b2")); l.position.set(0, h * y, 6); g.add(l); } return g; };

  // ---- Makey ----
  const D = { aR: 0.12, aL: 0.12, fR: 0, fL: 0, eR: 0, eL: 0, zR: 0, zL: 0, lR: 0, kR: 0, lL: 0, kL: 0, sp: 0, cr: 0, bow: 0, tw: 0, sw: 0, hT: 0, hY: 0, hR: 0, gx: 0, gy: 0, sit: 0, turn: -0.2 };
  /** sparse keys [[t, {…changed}], …]: a key keeps whatever it doesn't name */
  const acting = (keys, base = {}) => { let p = { ...D, ...base }; return hermite(keys.map(([t, k]) => [t, (p = { ...p, ...k })])); };
  const tmp = new THREE.Box3();
  /** p: pose params; at: { x, y (page px of the floor under him, or of his hands when hang), s, z, air (px above the floor), sq (squash) } */
  const makey = (p, { x, y, s, z = 0, air = 0, sq = 0, face = "neutral", fx = [], hang = false, roll = 0 }) => {
    p = { ...D, ...p }; const foot = p.sit > 0.5 ? 0 : undefined;
    const mk = buildMakeyMake({ style: "flat", liveLegs: true, face, gaze: [p.gx, p.gy], crouch: p.cr, bow: p.bow, twist: p.tw, sway: p.sw, headTilt: p.hT, headYaw: p.hY, headRoll: p.hR, fx,
      arms: [{ raise: p.aR, forward: p.fR, bend: p.eR, bendZ: p.zR }, { raise: p.aL, forward: p.fL, bend: p.eL, bendZ: p.zL }], legs: [{ lift: p.lR, knee: p.kR, splay: p.sp, foot }, { lift: p.lL, knee: p.kL, splay: p.sp, foot }] });
    mk.rotation.y = p.turn; const g = new THREE.Group(); g.add(mk); g.rotation.x = 0.09; g.scale.set(s * (1 + sq * 0.5), s * (1 - sq), s * (1 + sq * 0.5)); g.rotation.z = roll; g.updateMatrixWorld(true);
    const em = []; mk.traverse((o) => { if (o.userData.em) em.push(o); }); em.forEach((o) => { o.userData.par = o.parent; o.parent.remove(o); });
    let oy;
    const grips = []; mk.traverse((o) => { if (o.name === "grip") grips.push(o); });
    const hp = grips.map((o) => o.localToWorld(new THREE.Vector3(0, -0.2, 0)));
    if (hang) oy = Y(y) - (hp[0].y + hp[1].y) / 2; else { tmp.makeEmpty(); tmp.expandByObject(g, true); oy = Y(y) - tmp.min.y + air; }
    em.forEach((o) => o.userData.par?.add(o));
    g.position.set(x, oy, z); g.userData.hands = hp.map((v) => [v.x + x, v.y + oy, v.z + z]); dyn.add(g); return g;
  };
  const LEG = (ph, a = 0.5) => ({ lR: a * Math.sin(ph), kR: a * 1.5 * Math.max(0, Math.cos(ph)), lL: -a * Math.sin(ph), kL: a * 1.5 * Math.max(0, -Math.cos(ph)) });
  const M = marks(THREE, KIT);
  // marks on a coloured or paper ground: white solids with the ink line
  const dust = (x, y, s, t, t0, n = 6, spread = 1.8) => { for (let i = 0; i < n; i++) { const k = (t - t0 - i * 0.012) / 0.6; if (k <= 0 || k >= 1) continue; const a = ((i % 2 ? 1 : -1) * (0.55 + 0.45 * (i / n))) / 2, p = M.puff(0.34 * Math.sin(Math.PI * k ** 0.6)); p.scale.multiplyScalar(s); p.position.set(x + a * spread * 2 * s * (0.6 + k * 0.6), Y(y) + (0.15 + k * 0.4 * (1 - Math.abs(a))) * s, 160); dyn.add(p); } };
  const impact = (x, y, s, t, t0, n = 7) => { const k = (t - t0) / 0.32; if (k <= 0 || k >= 1) return; const g = new THREE.Group(); M.impact(g, 0, 0, 0, k, n, 2.2, 1.5, 1.0); g.scale.setScalar(s); g.position.set(x, Y(y), -170); dyn.add(g); };
  const shadow = (x, y, s, op = 0.22, w = 1.5, z = -140) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0x101010, transparent: true, opacity: op, depthWrite: false })); m.scale.set(w * s, 0.13 * s, 1); m.position.set(x, Y(y) + 2, z); dyn.add(m); };
  const clearDyn = () => { for (const c of [...dyn.children]) { dyn.remove(c); c.traverse((o) => { if (o.isMesh && !o.userData.keep) { o.geometry.dispose(); const t = o.material.uniforms?.uT?.value; if (t?.dispose) t.dispose(); o.material.dispose(); } }); } };
  const logo = async (kind, x, y, w) => { const i = new Image(); i.src = `/repo/brand/logo/official/MF_Kochi_Logo_${kind}.png`; await i.decode(); i.className = "abs"; i.style.cssText = `left:${x}px;top:${y}px;width:${w}px`; over.appendChild(i); return i; };
  return { W, H, Y, P, under, over, scene, dyn, rd, cam, letters, lettersCanvas, text, qr, plane, put, boxP, beam, pin, qrSign, pass, makey, acting, LEG, dust, impact, shadow, logo, clearDyn, mat, D, render: () => rd.render(scene, cam) };
}
/** place a group so its scale/rotation happen about (x, page y) */
export const poseAt = (g, x, Yv, z, k = 1, rz = 0) => { g.position.set(x, Yv, z); g.scale.setScalar(Math.max(k, 0.0001)); g.rotation.z = rz; g.visible = k > 0.001; };
