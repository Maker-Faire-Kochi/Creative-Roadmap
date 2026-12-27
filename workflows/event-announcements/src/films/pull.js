// Pull: Makey jumps for a projector screen's handle and drags the Poster Studio callout down over the whole frame, going
// out with it; then he blasts back in on rocket boots (makey-animations/moves/rocket.js), loops, drops onto the link and points at the QR. No floor line, only his shadow.
// Cut to "Le Grand Chase" from 4.48 s: every event sits on the beat (0.3615 s); grab, fill, peek and point on its strong hits.
import { THREE, KIT, C, clamp, lerp, sm } from "/ann/stage.js"; import { faceTrack, SQUEEZE } from "/anim/moves/common.js";
const B = 0.3615, b = (n) => n * B; export const T = 15.2, still = 14.4;
const HOP0 = 1.22, MISS = b(5), OFF = 2.9, GRAB = b(9), GIVE = 4.7, LAND = b(14), H1 = b(16), H2 = b(18), FILL = b(20), RUM = 8.1, IN = b(24), LOOP0 = b(26), LOOP1 = b(28), CUT = b(30), UP = b(31), POINT = b(32);
export const sfx = [["whoosh-short.mp3", HOP0, 0.35], ["click.mp3", MISS, 0.5], ["whoosh-short.mp3", OFF, 0.5], ["impact-bass-1.mp3", GRAB, 0.45], ["click.mp3", b(11), 0.5], ["click.mp3", b(12), 0.5], ["whoosh.mp3", GIVE - 0.05, 0.5], ["impact-bass-1.mp3", LAND, 0.55], ["whoosh-short.mp3", H1 - 0.12, 0.6], ["whoosh-short.mp3", H2 - 0.12, 0.65], ["whoosh.mp3", FILL - 0.35, 0.6], ["impact-bass-2.mp3", FILL, 0.7], ["whoosh-cinematic.mp3", IN - 0.35, 0.5], ["whoosh.mp3", IN, 0.5], ["whoosh-short.mp3", LOOP0 + 0.1, 0.55], ["click.mp3", CUT, 0.5], ["impact-bass-1.mp3", UP, 0.4], ["pop.mp3", POINT, 0.6], ["sparkle.mp3", POINT + 0.05, 0.3]];
export async function create(S, { mods, link }) {
  const { W, H, Y } = S, FLOOR = 1590, S0 = 150, X0 = 540, HY = 560, CORD = 312, BOT = 1990, SX = 792, SS = 98, PY = 1545; S.P.style.background = C.paper; S.rd.setClearColor(0, 0);
  // ---- the screen: one sheet, printed with the whole callout (page coordinates of the final frame) ----
  const sheet = new THREE.Group(); S.scene.add(sheet); const add = (m, x, y, z) => { S.put(m, x, y, z); sheet.add(m); return m; };
  add(S.plane(W + 40, BOT + 500, (g, w, h) => { g.fillStyle = C.red; g.fillRect(0, 0, w, h); }), -20, -500, -100);
  add(S.letters("REGISTRATIONS\nARE\nOPEN", W - 128, 935, C.white), 64, 165, -90); const qr = add(S.qr(360, mods), 64, 1150, -90);
  let sz = 60; const mk = (z) => S.text(link, z, C.red, { font: "{}px Anton", bg: C.white, pad: 0.16 }); let lk = mk(sz); sz *= (W - 128) / lk.userData.w; lk = mk(sz); add(lk, 64, PY, -90); const under = PY + lk.userData.h + 30;
  const im = new Image(); im.src = "/repo/brand/logo/official/MF_Kochi_Logo_border.png"; await im.decode(); const lw = 440, lh = (lw * im.height) / im.width; add(S.plane(lw, lh, (g) => { g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, lw, lh); }), 64, under, -90);
  const sc = S.text("SCAN TO REGISTER", 42, C.white); add(sc, W - 64 - sc.userData.w, under + lh / 2 - sc.userData.h / 2, -90);
  const bar = S.boxP(W + 80, 46, 40, C.ink, "#0e0e0e", 10); bar.position.set(W / 2, Y(BOT), -60); sheet.add(bar);
  const house = new THREE.Group(), hb = S.boxP(W + 120, 150, 90, "#ffffff", "#d6d6d0", 24, 4), slit = S.boxP(W + 120, 16, 92, C.ink, C.ink, 4, 0); hb.position.y = 0; slit.position.set(0, -58, 2); house.add(hb, slit); S.scene.add(house);
  // ---- his acting ----
  const up = { aR: 3.02, aL: 3.02 }, down = { aR: 0.14, aL: 0.14 };
  const P = S.acting([
    [0, { ...down, gy: 0, turn: -0.25 }], [0.4, {}], [0.6, { hT: -0.3, gy: 1, turn: -0.1 }], [0.86, {}], // he looks up
    [1.08, { cr: 0.75, bow: 0.22, aR: 0.5, aL: 0.5, fR: -0.9, fL: -0.9 }], [HOP0 + 0.05, { cr: 0, bow: -0.05, ...up, fR: 0, fL: 0 }], [MISS - 0.12, { aR: 2.7, aL: 2.7 }], [MISS + 0.05, { cr: 0.8, aR: 0.9, aL: 0.9, bow: 0.25, hT: 0, gy: 0 }],
    [MISS + 0.3, { cr: 0, ...down, bow: 0.12, hT: 0.12 }], [2.2, { hR: 0.12 }], [2.38, { hR: 0, hT: -0.25, gy: 1, bow: 0 }], // the miss sinks in, then he means it
    [2.72, { cr: 1.05, bow: 0.4, aR: 0.7, aL: 0.7, fR: -1.2, fL: -1.2, hT: -0.45 }], [OFF - 0.06, {}], [OFF + 0.08, { cr: 0, bow: -0.08, ...up, fR: 0, fL: 0, hT: -0.2, lR: -0.3, lL: 0.3, kR: 0.5, kL: 0 }],
    [GRAB, { lR: 0, lL: 0, kR: 0.2, kL: 0.2 }], [GRAB + 0.2, { lR: 0.7, lL: 0.6, kR: 0.2, kL: 0.1, hT: 0, gy: 0 }], [GRAB + 0.45, { lR: -0.2, lL: 0.1, kR: 0.5, kL: 0.2 }],
    [b(11) - 0.14, { lR: 0.9, lL: 0.9, kR: 1.5, kL: 1.5 }], [b(11), { lR: 0, lL: 0, kR: 0, kL: 0 }], [b(12) - 0.14, { lR: 1, lL: 1, kR: 1.6, kL: 1.6 }], [b(12), { lR: 0, lL: 0, kR: 0, kL: 0, hY: 0 }], // two tugs with his whole weight
    [GIVE, { hY: 0, gy: -0.4 }], [LAND - 0.1, { lR: 0.3, lL: -0.2, kR: 0.3, kL: 0.3 }], [LAND, { lR: 0, lL: 0, kR: 0, kL: 0, cr: 0.15 }], [LAND + 0.09, { cr: 0.85, bow: 0.1, gy: 0 }], [LAND + 0.36, { cr: 0.1, bow: 0 }],
    [H1 - 0.2, { cr: 0, bow: -0.12, hT: -0.1 }], [H1, { cr: 0.95, bow: 0.3, sw: 0.12, hT: 0 }], [H1 + 0.3, { cr: 0.5, lR: 0.4, kR: 0.5 }], [H2 - 0.2, { cr: 0, bow: -0.12, sw: 0, lR: 0, kR: 0 }], [H2, { cr: 1.0, bow: 0.34, sw: -0.12 }], [H2 + 0.3, { cr: 0.4, lL: 0.4, kL: 0.5 }], [FILL - 0.15, { cr: 0.1, lL: 0, kL: 0, sw: 0 }], [FILL + 0.1, { cr: 0.9 }],
  ]);
  const Q = S.acting([
    [8, { ...up, aR: 3.0, aL: 3.0, gy: 0.6, hT: -0.25, turn: -0.1 }], [LOOP0 - 0.1, {}], [LOOP0 + 0.3, { aR: 2.6, aL: 2.6, lR: 0.2, kR: 0.35, lL: 0.2, kL: 0.35, hT: 0, gy: 0.1 }], // a flying hero, then tucked through the loop
    [LOOP1 + 0.12, { aR: 0.95, aL: 0.95, zR: 0.2, zL: 0.2, lR: 0.1, kR: 0.25, lL: 0.05, kL: 0.2, hT: 0.2, gy: -0.5 }], [CUT - 0.05, { aR: 0.75, aL: 0.75, hT: 0.3, gy: -0.7 }], // brakes, hovers, looks down
    [CUT + 0.13, { aR: 2.6, aL: 2.6, zR: 0, zL: 0, lR: 0.3, kR: 0.5, lL: 0.3, kL: 0.5, hT: -0.1, gy: 0.3 }], [UP - 0.08, { aR: 2.5, aL: 2.5 }],
[UP, { lR: 0, kR: 0, lL: 0, kL: 0, cr: 0.2, aR: 2.3, aL: 2.3, gy: 0, hT: 0.05 }], [UP + 0.1, { cr: 0.55, aR: 0.42, aL: 0.42, bow: 0.12 }], [POINT - 0.06, { cr: 0.1, aR: 0.4, aL: 0.3, bow: 0, turn: -0.1 }],
    [POINT + 0.08, { cr: 0, aR: 1.6, aL: 0.5, zL: -0.5, turn: -0.35, gx: -0.45, gy: -0.1, hY: -0.12, sw: 0.1 }], [b(34), {}], [b(34) + 0.2, { gx: 0, gy: 0, hY: 0.2, turn: -0.15, hR: -0.1, sw: 0.05 }], [b(39), {}], [b(39) + 0.2, { gx: -0.45, hY: -0.12, turn: -0.35, hR: 0, sw: 0.1 }], [b(40) + 0.1, {}], [b(41), { gx: 0, hY: 0.15, turn: -0.15, aL: 2.75, zL: 0.1 }], [T + 0.2, {}],
  ]);
  const FACES = { ...KIT.LIDS, squeeze: SQUEEZE }, eye = (i) => Object.fromEntries(Object.entries(FACES).map(([k, v]) => [k, Array.isArray(v) ? v[i] : v]));
  const mood = [[0, "happy"], [0.5, "curious"], [0.98, "focused"], [MISS - 0.06, "squeeze"], [MISS + 0.2, "sad"], [2.3, "angry"], [OFF + 0.02, "surprised"], [GRAB + 0.02, "joy"], [b(11) - 0.3, "worried"], [b(11) - 0.08, "squeeze"], [b(11) + 0.1, "angry"], [b(12) - 0.08, "squeeze"], [b(12) + 0.1, "worried"], [GIVE, "shocked"], [LAND - 0.03, "squeeze"], [LAND + 0.2, "starry"], [H1 - 0.2, "angry"], [H1 - 0.02, "squeeze"], [H1 + 0.2, "angry"], [H2 - 0.02, "squeeze"], [H2 + 0.2, "joy"],
    [IN - 0.3, "focused"], [LOOP0, "joy"], [LOOP1 + 0.05, "focused"], [CUT + 0.02, "surprised"], [UP, "squeeze"], [UP + 0.17, "happy"], [POINT, "starry"], [b(34), "joy"], [b(36), "wink"], [b(37) + 0.1, "happy"], [b(39), "starry"], [b(41) - 0.05, "laugh"]];
  const FK = mood.flatMap(([t, f], i) => (i ? [[t, mood[i - 1][1]], [t + 0.1, f]] : [[t, f]])).concat([[T + 1, "laugh"]]), eyes = [0, 1].map((i) => faceTrack(FK, eye(i), [[OFF + 0.12, 0.2], [GRAB + 0.1, 0.18], [CUT + 0.1, 0.22], [POINT + 0.12, 0.2]])), face = (t) => [eyes[0](t), eyes[1](t)];
  // where his hands are when he stands: the jump and the drop are solved from these, so nothing jumps at a hand-over
  const handY = (p, y, s) => { const g = S.makey(p, { x: 0, y, s }), h = g.userData.hands; S.clearDyn(); return H - (h[0][1] + h[1][1]) / 2; };
  const airG = handY(P(GRAB), FLOOR, S0) - HY, hLand = handY(P(LAND), FLOOR, S0), par = (t, a, c, h) => (t <= a || t >= c ? 0 : h * 4 * ((t - a) / (c - a)) * (1 - (t - a) / (c - a)));
  const tug = (t, t0) => (t < t0 - 0.1 ? 0 : t < t0 ? 34 * sm(t0 - 0.1, t0, t) : 34 * Math.exp(-(t - t0) * 8) * Math.cos((t - t0) * 24));
  const hangY = (t) => { const u = t - GRAB, rest = HY + 46 * (1 - Math.exp(-u * 8) * Math.cos(u * 17)) + tug(t, b(11)) + tug(t, b(12)); return t < GIVE ? rest : lerp(rest, hLand, clamp((t - GIVE) / (LAND - GIVE)) ** 2); };
  const step = (t, c, d = 0.16) => sm(c - d, c + 0.06, t), feet = (t) => FLOOR + 130 * step(t, H1) + 210 * step(t, H2) + 1150 * clamp((t - (FILL - 0.36)) / 0.4) ** 2, size = (t) => S0 + 14 * step(t, H1) + 20 * step(t, H2) + 30 * step(t, FILL);
  // ---- rocket boots: the flight (page px of his feet), the jets and the smoke trail ----
  const HOV = 1402, fly = S.acting([[IN - 0.2, { x: 700, y: 2700 }], [IN, { x: 690, y: 2230 }], [9.02, { x: 640, y: 1500 }], [LOOP0, { x: 545, y: 1010 }], [b(27), { x: 590, y: 905 }], [LOOP1, { x: 705, y: 1010 }], [10.5, { x: 800, y: 1330 }], [CUT - 0.12, { x: SX, y: HOV }], [CUT, { x: SX, y: HOV }], [CUT + 0.3, {}]]);
  const pos = (t) => { if (t < CUT) { const q = fly(Math.max(t, IN - 0.2)); return [q.x, q.y + 7 * Math.sin((t - 10.4) * 16) * sm(10.4, 10.6, t)]; } return [SX, t < UP ? HOV + (PY - HOV) * ((t - CUT) / (UP - CUT)) ** 2 : PY]; };
  const jet = (t) => (t < LOOP1 ? 1.15 : t < 10.6 ? lerp(1.45, 0.75, sm(LOOP1, 10.6, t)) : t < CUT ? 0.7 : t < CUT + 0.12 ? (Math.sin(t * 90) > 0 ? 0.35 : 0.08) : 0), fsize = (t) => lerp(128, SS, sm(LOOP0, 10.6, t));
  const tilt = (t) => { if (t >= CUT) return 0; const p = pos(t - 0.01), q = pos(t + 0.01), k = clamp((t - LOOP0) / (LOOP1 - LOOP0)); return clamp(-Math.atan2(q[0] - p[0], Math.max(p[1] - q[1], 4)) * 0.8, -0.6, 0.6) * (1 - sm(LOOP0 - 0.1, LOOP0 + 0.1, t)) - Math.PI * 2 * k * k * (3 - 2 * k) - 0.22 * sm(LOOP1, LOOP1 + 0.12, t) * (1 - sm(10.45, 10.7, t)); };
  const puffs = [], rnd = (i, k) => Math.sin(i * k) * 0.5 + 0.5; for (let t0 = RUM, i = 0; t0 < CUT + 0.1; t0 += t0 < IN - 0.1 ? 0.05 : 0.032, i++) { const q = rnd(i, 91.7), q2 = rnd(i, 37.3); if (t0 < IN - 0.1) { puffs.push([t0, 690 + (q - 0.5) * 420, 1950, (q2 - 0.5) * 90, 34 + q * 46 * sm(RUM, IN, t0), 0.55, -60]); continue; }
    const [x, y] = pos(t0), z = fsize(t0), a = tilt(t0), d = 3.1 * z; puffs.push([t0, x + Math.sin(a) * d + (q - 0.5) * 50, y - 2 * z + Math.cos(a) * d, (q2 - 0.5) * 70, (0.24 + q * 0.2) * z * Math.min(1.1, jet(t0)), 0.34 + q2 * 0.16, 60]); }
  for (let i = 0; i < 5; i++) puffs.push([CUT + 0.03 + i * 0.03, SX + (i - 2) * 30, HOV + 40, 16, 22 + rnd(i, 7) * 12, 0.4, -40]);
  const smoke = (t) => { for (const [t0, x, y, dx, pr, life, dy] of puffs) { const k = (t - t0) / life; if (k <= 0 || k >= 1) continue; const rr = Math.max(2, pr * (0.7 + 1.1 * k) * Math.sin(Math.PI * k ** 0.55)), m = KIT.part(new THREE.SphereGeometry(1, 18, 12), KIT.flat("#ececE6", "#bdbdb6"), 3 / rr); m.scale.setScalar(rr); m.position.set(x + dx * k, Y(y + dy * k), 60); m.scale.z = Math.min(rr, 30); S.dyn.add(m); } };
  const flame = (len, w, a, c, z) => { const f = KIT.part(KIT.flatShape([[-w, 0], [-w * 0.92, -len * 0.3], [-w * 0.55, -len * 0.62], [-w * 0.12, -len * 0.9], [0, -len], [w * 0.12, -len * 0.9], [w * 0.55, -len * 0.62], [w * 0.92, -len * 0.3], [w, 0], [0, w * 0.35]], 0.06), KIT.flat(a, c), 0.022); f.position.z = z; f.userData.em = true; return f; };
  const jets = (g, t) => { const j = jet(t); if (j < 0.03) return; for (const [k, ph] of [[-1, 0], [1, 2.3]]) { const len = 1.6 * j * (1 + 0.18 * Math.sin(t * 47 + ph) + 0.1 * Math.sin(t * 83 + ph * 2)), w = 0.36 + 0.06 * j, q = new THREE.Group(); q.userData.em = true; q.position.set(k * 0.55, 0.02, 0.1); q.add(flame(len, w, "#fdc902", "#d9a400", 0), flame(len * 0.58, w * 0.5, "#fbfbf9", "#d6d6d0", 0.08)); g.children[0].add(q); } };
  const cord = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), m = S.boxP(9, L, 9, C.ink, C.ink, 3, 0); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 40); m.rotation.z = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2; S.dyn.add(m); };
  const handle = (x, y, bx, by, rz) => { const w = 400, c = Math.cos(rz) * (w / 2 - 14), s = Math.sin(rz) * (w / 2 - 14), g = S.boxP(w, 34, 34, C.cyan, "#0089bd", 15, 4); g.position.set(x, y, 60); g.rotation.z = rz; S.dyn.add(g); for (const k of [-1, 1]) cord(bx + k * 46, by, x + k * c, y + k * s); };
  // the white sticker edge of the callouts, so he reads on red: his own ink shells again, wider and white, behind him
  const edge = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: 0.12 } }, vertexShader: "uniform float w; void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*w,1.); }", fragmentShader: "void main(){ gl_FragColor=vec4(1.); }" });
  const sticker = (g) => { g.traverse((o) => { delete o.userData.par; }); g.userData = {}; const c = g.clone(true), kill = []; c.traverse((o) => { if (o.userData.em) kill.push(o); else if (o.isMesh) { if (o.material.uniforms?.uC) { o.material = edge.clone(); } else o.visible = false; } }); kill.forEach((o) => o.parent?.remove(o)); c.position.z -= 230; S.dyn.add(c); return c; };
  return { frame(t) {
    S.clearDyn(); const p = P(Math.min(t, FILL + 0.1)), f = face(t), fx = (list) => list.flatMap(([n, a, c]) => (t >= a && t < c ? [n] : []));
    let hx = X0 + 10 * Math.sin(t * 2.6) * (t < GRAB ? 1 : 0), hy = HY, rz = 0, feetY = FLOOR, s = S0;
    if (t < FILL + 0.12) {
      const fxs = fx([["bang", 0.52, 0.98], ["drop", MISS + 0.22, 2.3], ["burst", GRAB + 0.05, GRAB + 0.42], ["drop", b(12) + 0.12, GIVE], ["burst", GIVE, LAND - 0.05], ["sparkle", LAND + 0.22, H1 - 0.25]]); let g;
      if (t < GRAB) { const u = clamp((t - OFF) / (GRAB - OFF)), air = par(t, HOP0, MISS, 210) + airG * (1 - (1 - u) ** 2); g = S.makey(p, { x: X0, y: FLOOR, s: S0, z: 300, air, face: f, fx: fxs, sq: 0.1 * Math.max(0, 1 - Math.abs(t - MISS - 0.05) / 0.09) - 0.07 * Math.sin(Math.PI * clamp((t - OFF) / 0.3)) }); feetY = FLOOR - air; }
      else if (t < LAND) { const u = t - GRAB, sw = 0.13 * Math.exp(-u * 0.9) * Math.sin(u * 6.2); hy = hangY(t); hx = X0 + sw * 60; rz = -sw * 0.4; g = S.makey(p, { x: hx + Math.sin(sw) * 330, y: hy, s: S0, z: 300, hang: true, roll: sw, face: f, fx: fxs }); feetY = Math.min(FLOOR, hy + (FLOOR - hLand)); const h = g.userData.hands, mx = (h[0][0] + h[1][0]) / 2; g.position.x += hx - mx; }
      else { feetY = feet(t); s = size(t); g = S.makey(p, { x: X0, y: feetY, s, z: 300, face: f, fx: fxs, sq: 0.1 * Math.max(0, 1 - Math.abs(t - LAND - 0.05) / 0.09) }); const h = g.userData.hands; hy = H - (h[0][1] + h[1][1]) / 2; hx = (h[0][0] + h[1][0]) / 2; rz = Math.atan2(h[1][1] - h[0][1], h[1][0] - h[0][0]); }
      const lift = clamp((Math.max(feetY, t < LAND ? 0 : FLOOR) === feetY && t >= LAND ? 0 : FLOOR - feetY) / 600), gy = t < LAND ? FLOOR : feetY; S.shadow(X0, gy, s * (1 - 0.45 * lift), 0.26 * (1 - 0.6 * lift), 1.75, t < LAND ? -140 : 100);
      S.dust(X0, FLOOR, S0 * 0.8, t, MISS, 6); S.dust(X0, FLOOR, S0 * 0.7, t, OFF, 6); S.dust(X0, FLOOR, S0, t, LAND, 8, 2); S.dust(X0, feet(H1), S0, t, H1, 6); S.dust(X0, feet(H2), S0 * 1.1, t, H2, 6);
    }
    // the screen follows the handle; at the fill it snaps taut
    const at = (y) => y - CORD, u = t - FILL; let sb = u < 0 ? Math.min(at(hy), BOT + 90) : BOT + 34 * Math.exp(-u * 6) * Math.cos(u * 20); sheet.position.y = -(sb - BOT);
    if (u < 0.12) handle(hx, Y(hy), X0, Y(sb) - 20, rz);
    house.position.set(W / 2, Y(75 - 420 * clamp((t - (FILL - 0.36)) / 0.36) ** 2), 60); house.visible = u < 0.05;
    const pulse = t < POINT ? 0 : 0.07 * Math.exp(-(t - POINT) * 5) * Math.cos((t - POINT) * 16); qr.scale.setScalar(1 + pulse);
    sheet.position.x = t > RUM && t < IN + 0.15 ? 5 * sm(RUM, IN, t) * Math.sin(t * 95) : 0; // the boots rumble below the frame first
    if (t > RUM && t < CUT + 0.6) smoke(t);
    if (t > IN - 0.2) { const k = t > POINT ? 1 : 0, beat = Math.abs(Math.sin(((t - POINT) * Math.PI) / (2 * B))), [x, y] = pos(t), z = fsize(t), q = Q(t), jab = k * Math.min(1, (t - POINT) * 3) * (1 - beat), on = t > UP;
      if (t > 10.5) { const n = clamp(1 - (PY - y) / 400); S.shadow(SX, PY, SS * (0.6 + 0.3 * n), 0.25 * n, 1.6, 40); }
      const kick = t > CUT && t < UP ? 0.25 * Math.sin(t * 30) : 0, him = S.makey({ ...q, sw: q.sw + 0.05 * jab, lR: q.lR + kick, lL: q.lL - kick }, { x: x - 14 * jab, y, s: z, z: 300, sq: on ? 0.15 * Math.max(0, 1 - Math.abs(t - UP - 0.05) / 0.09) + 0.02 * k * (beat - 0.5) : 0, face: f, fx: fx([["bang", CUT + 0.03, UP], ["point", POINT + 0.04, b(34)], ["point", b(39) + 0.1, T + 1]]) });
      jets(him, t); const st = sticker(him), a = tilt(t); if (a) { const v = new THREE.Group(), cy = Y(y) + 2 * z; v.position.set(x, cy, 0); for (const o of [him, st]) { o.position.x -= x; o.position.y -= cy; v.add(o); } v.rotation.z = a; S.dyn.add(v); }
      S.dust(SX, PY, SS * 0.7, t, UP, 6, 1.2); }
    S.render();
  } };
}
