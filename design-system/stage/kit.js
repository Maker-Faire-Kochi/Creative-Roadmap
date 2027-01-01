// Shared by set 3 (open, free, days, kids): lettering split into glyphs, the bottom block (QR, link, logo), Makey with his
// sticker edge and expressions, and the ending every film shares (he hops onto the link bar and points at the QR).
import { THREE, KIT, C, clamp, lerp, sm } from "/ann/stage.js"; import { faceTrack, SQUEEZE } from "/anim/moves/common.js";
import { layoutTreatment, appendTreatmentArtwork } from "/studio/src/treatment.js";
export { THREE, KIT, C, clamp, lerp, sm };
export const PY = 1545, SX = 792, SS = 98, FLOOR = 1590;
export const jelly = (u, w = 21, d = 8) => (u <= 0 ? 0 : 1 - Math.exp(-u * d) * Math.cos(u * w));
export const REST = { aR: 0.14, aL: 0.14, fR: 0, fL: 0, eR: 0, eL: 0, zR: 0, zL: 0, lR: 0, lL: 0, kR: 0, kL: 0, cr: 0, bow: 0, tw: 0, sw: 0, hT: 0, hY: 0, hR: 0, gx: 0, gy: 0 };
/** he lands at u, points at p, looks at us at w, signs off at l */
export const END = (u, p, w, l) => [[u, { ...REST, aR: 2.3, aL: 2.3, cr: 0.2 }], [u + 0.1, { cr: 0.55, aR: 0.42, aL: 0.42, bow: 0.12 }], [p - 0.06, { cr: 0.1, aR: 0.4, aL: 0.3, bow: 0, turn: -0.1 }], [p + 0.08, { cr: 0, aR: 1.6, aL: 0.5, zL: -0.5, turn: -0.35, gx: -0.45, gy: -0.1, hY: -0.12, sw: 0.1 }], [w - 0.2, {}], [w, { gx: 0, gy: 0, hY: 0.2, turn: -0.15, hR: -0.1, sw: 0.05 }], [l - 0.2, {}], [l, { aL: 2.75, zL: 0.1, hY: 0.15 }], [l + 9, {}]];
export const ENDMOOD = (u, p, w, l) => [[u - 0.03, "squeeze"], [u + 0.17, "happy"], [p, "starry"], [w - 0.15, "joy"], [w + 0.7, "wink"], [w + 1.2, "happy"], [l - 0.05, "laugh"]];
export async function kit(S, { mods, link, ground = C.red, fg = C.white, block = {} }) {
  const { W, Y } = S, red = ground === C.red; S.P.style.background = ground; S.rd.setClearColor(0, 0);
  /** a word in Studio Sans, one mesh per letter, each scaling from its own baseline: [{ g, x, top, base, w, h }] */
  const word = (text, x, y, w, h, z = -300, colour = fg, pressure = 0.66) => {
    const L = layoutTreatment(text, { x: 0, y: 0, w, h }, "air", 0, 1, { font: "original", layout: "stack", contrast: 0, variation: 0, pressure }, "smooth"), one = { width: w, height: h, background: "x", ops: [] }; appendTreatmentArtwork(one, L, { fg: "#fff", bg: "#000" }, { x: 0, y: 0, w, h });
    const by = new Map(); for (const op of one.ops.filter((o) => o.kind === "path")) { const k = op.matrix.join(); (by.get(k) || by.set(k, []).get(k)).push(op); }
    const K = 2, M = 12, out = []; for (const ops of by.values()) { const c = document.createElement("canvas"); c.width = (w + M * 2) * K; c.height = (h + M * 2) * K; const q = c.getContext("2d", { willReadFrequently: true }); q.fillStyle = colour; for (const op of ops) { q.setTransform(K, 0, 0, K, M * K, M * K); q.transform(...op.matrix); q.fill(new Path2D(op.d)); }
      const d = q.getImageData(0, 0, c.width, c.height).data; let a = 1e9, b = 1e9, a1 = -1, b1 = -1; for (let j = 0; j < c.height; j += 1) for (let i = 0; i < c.width; i += 1) if (d[(j * c.width + i) * 4 + 3] > 20) { a = Math.min(a, i); a1 = Math.max(a1, i); b = Math.min(b, j); b1 = Math.max(b1, j); }
      if (a1 < 0) continue; const gw = (a1 - a + 1) / K, gh = (b1 - b + 1) / K, m = S.plane(gw, gh, (g) => g.drawImage(c, a, b, a1 - a + 1, b1 - b + 1, 0, 0, gw, gh), 3), G = new THREE.Group(), cx = x + a / K - M + gw / 2, top = y + b / K - M; m.position.y = gh / 2; G.add(m); G.position.set(cx, Y(top + gh), z); S.scene.add(G); out.push({ g: G, x: cx, top, base: top + gh, w: gw, h: gh, z }); }
    return out.sort((p, q) => p.x - q.x); };
  const set = (l, sx, sy, dx = 0, dy = 0, rz = 0) => { l.g.visible = sy > 0.002; l.g.scale.set(Math.max(sx, 0.001), Math.max(sy, 0.001), 1); l.g.position.set(l.x + dx, Y(l.base) - dy, l.z); l.g.rotation.z = rz; };
  /** Anton on a plate, truly centred */
  const plate = (t, w, h, size, bg = red ? C.white : C.red, col = red ? C.red : C.white) => S.plane(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = col; g.textAlign = "center"; let z = size; g.font = `${z}px Anton`; while (g.measureText(t).width > w - 36) g.font = `${--z}px Anton`; const m = g.measureText("Hh"), a = m.actualBoundingBoxAscent; g.fillText(t, w / 2, h / 2 + a / 2 - (/[gy]/.test(t) ? size * 0.04 : 0)); });
  const at = (m, x, y, z, parent = S.scene) => { S.put(m, x, y, z); parent.add(m); return m; };
  // the bottom block
  const low = new THREE.Group(); S.scene.add(low); const bk = { qr: 350, qy: 1165, py: PY, ph: 146, ps: 118, ly: 1718, lw: 430, ss: 42, qx: 64, lx: 64, line: "SCAN TO REGISTER", sy: 0, ...block }, qr = at(S.qr(bk.qr, mods), bk.qx, bk.qy, -290, low); at(plate(link, W - 128, bk.ph, bk.ps), 64, bk.py, -290, low);
  const im = new Image(); im.src = `/repo/brand/logo/official/MF_Kochi_Logo_${red ? "border" : "long"}.png`; await im.decode(); const lw = bk.lw, lh = (lw * im.height) / im.width; at(S.plane(lw, lh, (g) => { g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, lw, lh); }), bk.lx, bk.ly, -290, low);
  const sc = S.text(bk.line, bk.ss, red ? C.white : C.ink); at(sc, bk.sy ? (W - sc.userData.w) / 2 : W - 64 - sc.userData.w, bk.sy || bk.ly + lh / 2 - sc.userData.h / 2, -290, low);
  // Makey
  const edge = () => new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*.12,1.); }", fragmentShader: "void main(){ gl_FragColor=vec4(1.); }" });
  const sticker = (g) => { const hands = g.userData.hands; g.traverse((o) => { delete o.userData.par; }); g.userData = {}; const c = g.clone(true), kill = []; c.traverse((o) => { if (o.userData.em) kill.push(o); else if (o.isMesh) { if (o.material.uniforms?.uC) o.material = edge(); else o.visible = false; } }); kill.forEach((o) => o.parent?.remove(o)); c.position.z -= 230; S.dyn.add(c); g.userData.hands = hands; };
  const makey = (p, o) => { const g = S.makey(p, { z: 300, ...o }); if (o.edge ?? red) sticker(g); return g; };
  const F = { ...KIT.LIDS, squeeze: SQUEEZE }, eye = (i) => Object.fromEntries(Object.entries(F).map(([k, v]) => [k, Array.isArray(v) ? v[i] : v]));
  const faces = (mood, pops = []) => { const FK = mood.flatMap(([t, f], i) => (i ? [[t, mood[i - 1][1]], [t + 0.1, f]] : [[t, f]])).concat([[mood.at(-1)[0] + 9, mood.at(-1)[1]]]), e = [0, 1].map((i) => faceTrack(FK, eye(i), pops)); return (t) => [e[0](t), e[1](t)]; };
  /** where he is during the hop from (x0, y0, s0) to the link bar */
  const hop = (t, t0, t1, x0, y0, s0, h = 190) => { const k = clamp((t - t0) / (t1 - t0)), e = k * k * (3 - 2 * k); return { x: lerp(x0, SX, e), y: lerp(y0, PY, e) - h * 4 * k * (1 - k), s: lerp(s0, SS, e) }; };
  /** the ending: floor shadow on the bar, pointing on the beat, QR pulse */
  const ending = (t, q, face, { u, p, B, w, l }, o = {}) => { const k = t > p ? 1 : 0, beat = Math.abs(Math.sin(((t - p) * Math.PI) / (2 * B))), jab = k * Math.min(1, (t - p) * 3) * (1 - beat); S.shadow(SX, PY, SS * 0.9, 0.25, 1.6, 40);
    makey({ ...q, sw: q.sw + 0.05 * jab }, { x: SX - 14 * jab, y: PY, s: SS, sq: 0.15 * Math.max(0, 1 - Math.abs(t - u - 0.05) / 0.09) + 0.02 * k * (beat - 0.5), face, fx: (t > p && t < w - 0.2) || t > l ? ["point"] : [], ...o }); S.dust(SX, PY, SS * 0.7, t, u, 6, 1.2); qr.scale.setScalar(1 + (t < p ? 0 : 0.07 * Math.exp(-(t - p) * 5) * Math.cos((t - p) * 16))); };
  const drop = (m, sx = 1) => { m.scale.setScalar(sx); };
  return { sc, word, set, plate, at, low, qr, makey, faces, hop, ending, drop };
}
