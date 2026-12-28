// Unicycle: he rides in along the link plate with the QR balanced on his head, overshoots, nearly drops it, catches
// himself and settles in the middle, still rocking a little.
import { card, THREE, KIT, C, BAR, QR, W, FPS, clamp, lerp, sm, REST, WHITE, CYAN, INK, spring } from "./common.js";
export const T = 7, still = 6.8;
const R1 = 0.15, IN = 0.75, BRAKE = 2.15, BACK = 3.05, SET = 3.85, LOOK = 4.7, BYE = 5.7;
export const sfx = [["pop.mp3", R1, 0.35], ["pop.mp3", R1 + 0.16, 0.35], ["impact-bass-1.mp3", R1 + 0.32, 0.45], ["whoosh.mp3", IN + 0.1, 0.4], ["whoosh-short.mp3", BRAKE - 0.1, 0.4], ["whoosh-short.mp3", BACK - 0.35, 0.35], ["click.mp3", SET, 0.45], ["pop.mp3", LOOK, 0.4]];
export async function create(S, o) {
  const A = await card(S, o), { K } = A, s = 76, r = 78, q = 0.8, words = A.words({ x: 64, y: 226, w: 952, h: 408, gap: 20 }, C.white, -300);
  const keys = [[0, 1330], [IN, 1330], [BRAKE, 330], [BACK, 690], [SET, 540], [T + 1, 540]];
  const base = (t) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const u = clamp((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0])); return lerp(keys[i][1], keys[i + 1][1], i === 1 ? 1 - (1 - u) ** 2.2 : u * u * (3 - 2 * u)); };
  const xAt = (t) => base(t) + 11 * sm(SET, SET + 0.4, t) * Math.sin((t - SET) * 3.4);
  // he leans into each change of speed; the QR trails him on a looser spring
  const N = Math.round((T + 0.5) * FPS), lean = [], tip = [], a1 = spring(9, 0.35), a2 = spring(7, 0.22); for (let f = 0; f < N; f++) { const t = f / FPS, h = 1 / FPS, acc = (xAt(t - h) - 2 * xAt(t) + xAt(t + h)) / (h * h); lean.push(a1.step(clamp(-acc / 9000, -0.3, 0.3), h)); tip.push(a2.step(clamp(acc / 11000, -0.22, 0.22), h)); }
  const Q = S.acting([[0, { ...REST, aR: 1.5, aL: 1.5, turn: -0.75, gx: -0.4 }], [BRAKE - 0.3, {}], [BRAKE, { aR: 2.2, aL: 0.9, hT: -0.18, gy: 0.9 }], [BRAKE + 0.35, { aR: 0.8, aL: 2.3, turn: 0.4 }], [BACK, { aR: 1.9, aL: 1.0 }], [SET, { aR: 1.45, aL: 1.45, turn: -0.12, gx: 0 }], [LOOK - 0.2, {}], [LOOK, { hT: 0, gy: 0, aR: 1.25, aL: 1.25 }], [BYE - 0.1, {}], [BYE + 0.15, { aR: 2.55, aL: 2.55, zR: 0.25, zL: 0.25, hT: -0.16, gy: 0.9 }], [T + 1, {}]]);
  const face = K.faces([[0, "focused"], [BRAKE - 0.15, "surprised"], [BRAKE + 0.3, "worried"], [BACK - 0.1, "shocked"], [SET - 0.1, "focused"], [SET + 0.25, "happy"], [LOOK, "joy"], [LOOK + 0.35, "wink"], [LOOK + 0.8, "happy"], [BYE, "starry"]]);
  S.scene.add(K.qr);
  const hipY = BAR - 2 * r - 58; // the saddle
  return { frame(t) {
    S.clearDyn(); A.scan(t, IN + 0.55); const f = Math.min(N - 1, Math.round(t * FPS)), x = xAt(t), th = lean[f] + 0.012 * sm(SET, SET + 0.4, t) * Math.sin((t - SET) * 3.4 + 1), roll = -(x - 540) / r, wave = 0.16 * Math.sin(t * 13) * (1 - sm(SET, SET + 0.5, t));
    words.forEach((w, j) => { if (t < R1 + 1.2) A.slam(w, t, R1 + j * 0.16); else w.ls.forEach((l, i) => K.set(l, 1, 1, 0, A.jolt(t, i, [[BRAKE, 5]]))); });
    const p = Q(t), leg = (a) => [0.95 + 0.38 * Math.cos(a), 1.15 + 0.45 * Math.sin(a)], [lR, kR] = leg(roll), [lL, kL] = leg(roll + Math.PI), pose = { ...p, aR: p.aR + wave, aL: p.aL - wave, lR, kR, lL, kL, hR: -th * 0.6 };
    // his seat stays on the saddle whatever the legs do: measure once, then place him
    const probe = S.makey(pose, { x, y: BAR, s }), lift = S.Y(hipY) - 1.42 * s - probe.position.y; S.dyn.remove(probe); K.makey(pose, { x, y: BAR, s, z: 200, air: lift, face: face(t), fx: t > BRAKE + 0.1 && t < BACK - 0.2 ? ["drop"] : t > BYE + 0.2 ? ["sparkle"] : [] });
    // the wheel, fork and saddle
    const cy = BAR - r, wheel = new THREE.Group(); wheel.add(KIT.part(new THREE.TorusGeometry(r - 11, 11, 14, 56), KIT.flat(...INK), 0)); wheel.add(KIT.part(new THREE.TorusGeometry(r - 25, 5, 10, 56), KIT.flat(...WHITE), 2.5));
    for (let i = 0; i < 4; i++) { const b = KIT.part(KIT.box(7, (r - 25) * 2, 6, 2), KIT.flat(...WHITE), 2); b.rotation.z = (i * Math.PI) / 4; wheel.add(b); } wheel.position.set(x, S.Y(cy), 80); wheel.rotation.z = roll; S.dyn.add(wheel);
    A.bar([x, cy], [x, hipY - 4], 24, 20, CYAN, 120); A.box(116, 26, 80, INK, x, hipY + 4, 120, { r: 11 }); A.solid(new THREE.SphereGeometry(17, 20, 14), CYAN, x, cy, 130);
    // the whole rider tips about the point where the wheel touches the plate
    const c0 = Math.cos(th), s0 = Math.sin(th), py = S.Y(BAR), turn = (X, Y) => [x + (X - x) * c0 - (Y - py) * s0, py + (X - x) * s0 + (Y - py) * c0]; S.dyn.rotation.z = th; const o0 = turn(0, 0); S.dyn.position.set(o0[0], o0[1], 0);
    const tilt = th + tip[f], [hx, hy] = turn(x, S.Y(hipY) + 2.52 * s), h2 = (QR * q) / 2 + 4; K.qr.scale.setScalar(q); K.qr.rotation.z = tilt; K.qr.position.set(hx - Math.sin(tilt) * h2, hy + Math.cos(tilt) * h2, 520);
    S.render(); S.dyn.rotation.z = 0; S.dyn.position.set(0, 0, 0);
  } };
}
