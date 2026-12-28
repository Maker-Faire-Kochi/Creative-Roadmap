// Slingshot: the last word hangs on elastic between two posts. He hauls it down, heave by heave, shaking, and lets go: it
// shoots up into its place, he lands on his bottom, and the QR slides in along the link plate beside him.
import { card, THREE, KIT, C, BAR, clamp, lerp, sm, jelly, REST, WHITE, CYAN } from "./common.js";
export const T = 7, still = 6.8;
const R1 = 0.1, GRAB = 0.62, H1 = 0.95, H2 = 1.45, H3 = 1.95, GO = 2.6, SLAM = 2.76, BUM = 2.98, LAND = 3.6, POINT = 4.1, LOOK = 5.3, BYE = 6.0;
export const sfx = [["pop.mp3", R1, 0.35], ["pop.mp3", R1 + 0.14, 0.35], ["click-soft.mp3", GRAB, 0.5], ["whoosh-short.mp3", H1, 0.25], ["whoosh-short.mp3", H2, 0.3], ["whoosh-short.mp3", H3, 0.35], ["riser.mp3", H3, 0.2], ["whoosh.mp3", GO, 0.55], ["impact-bass-2.mp3", SLAM, 0.6], ["impact-bass-1.mp3", BUM, 0.35], ["whoosh-short.mp3", LAND - 0.3, 0.35], ["impact-bass-1.mp3", LAND, 0.4], ["pop.mp3", POINT + 0.05, 0.4]];
export async function create(S, o) {
  const A = await card(S, o, { beside: true }), { K } = A, s = 100, X0 = 540, X1 = 752, all = A.words({ x: 64, y: 250, w: 952, h: 620 }, C.white, -300), top = all.slice(0, -1), last = all.at(-1), PX = [70, 1010], PY = 872, home = last.y + last.h;
  last.ls.forEach((l) => { l.z = 100; });
  const hold = { aR: 2.72, aL: 2.72, zR: 0.16, zL: 0.16 }, pull = (k) => ({ cr: 0.2 + 1.05 * k, aR: 2.72 - 0.62 * k, aL: 2.72 - 0.62 * k, zR: 0.16 + 0.75 * k, zL: 0.16 + 0.75 * k, bow: 0.04 + 0.08 * k, hT: 0.02 });
  const sit = { lR: 1.45, kR: 0.1, lL: 1.45, kL: 0.1, sp: 0.22, sit: 1, cr: 0, bow: -0.08 };
  const Q = S.acting([[0, { ...REST, hT: -0.35, gy: 1, turn: 0 }], [GRAB - 0.25, {}], [GRAB - 0.12, { cr: 0.4, aR: 1.2, aL: 1.2 }], [GRAB, { ...hold, cr: 0, hT: -0.15, gy: 0.4 }], [H1 - 0.08, {}], [H1 + 0.12, pull(0.35)], [H2 - 0.08, pull(0.25)], [H2 + 0.12, pull(0.7)], [H3 - 0.08, pull(0.58)], [H3 + 0.14, pull(1)], [GO, pull(1.06)], [GO + 0.08, { cr: 0.2, aR: 2.1, aL: 2.1, bow: -0.15, hT: -0.35, gy: 1 }], [BUM - 0.08, { ...REST, aR: 1.9, aL: 1.9, lR: 0.9, lL: 0.9, kR: 0.4, kL: 0.4, hT: -0.2, gy: 1 }], [BUM, { ...sit, aR: 0.7, aL: 0.7, hT: 0.1, gy: 0 }], [BUM + 0.25, { hT: -0.3, gy: 1 }], [LAND - 0.1, { gx: -0.6, hY: -0.3 }], [LAND + 0.12, { hT: 0.02, gy: 0, aR: 1.1, aL: 1.1 }], [POINT, { aR: 1.45, aL: 0.5, turn: -0.2, hY: -0.35, gx: -0.8 }], [LOOK - 0.25, {}], [LOOK, { hY: 0.1, gx: 0, hR: -0.1 }], [BYE - 0.1, {}], [BYE + 0.12, { aL: 2.6, hR: 0.1 }], [T + 1, {}]]);
  const face = K.faces([[0, "curious"], [GRAB - 0.1, "focused"], [H1, "angry"], [H1 + 0.25, "focused"], [H2, "angry"], [H3, "squeeze"], [GO + 0.02, "surprised"], [BUM - 0.02, "squeeze"], [BUM + 0.2, "surprised"], [LAND, "squeeze"], [LAND + 0.18, "surprised"], [POINT, "starry"], [LOOK - 0.1, "joy"], [LOOK + 0.35, "wink"], [LOOK + 0.8, "happy"], [BYE + 0.05, "laugh"]], [[SLAM + 0.1, 0.2]]);
  const posts = PX.map((x) => { const g = new THREE.Group(), b = S.beam(BAR - PY - 26, { w: 52, d: 26, a: WHITE[0], b: WHITE[1] }); g.add(b); g.position.set(x, S.Y(BAR - 26), 40); S.scene.add(g); return g; });
  const span = [last.ls[0].x - last.ls[0].w / 2, last.ls.at(-1).x + last.ls.at(-1).w / 2];
  // where the word is when he lets go, worked out once so any frame can be drawn on its own
  const slack = PY + 14, gripAt = (g) => { const h = A.hands(g); return (h[0][1] + h[1][1]) / 2 + 22; }, deep = gripAt(K.makey(Q(GO), { x: X0, y: BAR, s })), shape = (y) => { const k = clamp((y - slack) / 230, -0.2, 1); return { k, sx: lerp(0.8, 0.66, clamp(k)), sy: lerp(0.72, 1.22, clamp(k)) }; }, end = { base: deep, ...shape(deep) }; S.clearDyn();
  return { frame(t) {
    S.clearDyn(); top.forEach((w, j) => { if (t < R1 + 0.8) A.slam(w, t, R1 + j * 0.14); else w.ls.forEach((l, i) => K.set(l, 1, 1, 0, A.jolt(t, i, [[SLAM, 22], [LAND, 7]]))); });
    const shake = t > H3 + 0.15 && t < GO ? sm(H3, GO, t) : 0, k = clamp((t - GO) / (BUM - GO)), x = lerp(X0, X1, k * (2 - k)) + 3.5 * shake * Math.sin(t * 95), air = t > GO && t < BUM ? 130 * 4 * k * (1 - k) : 0;
    const g = K.makey(Q(t), { x, y: BAR, s, z: 420, air, face: face(t), roll: t > GO && t < BUM ? -0.5 * Math.sin(Math.PI * k) : 0, sq: 0.16 * Math.max(0, 1 - Math.abs(t - BUM - 0.05) / 0.09), fx: t > H2 && t < GO ? ["drop"]  : [] });
    S.shadow(x, BAR, s, 0.25, t > BUM ? 1.9 : 1.6, -140); S.dust(X1, BAR, 90, t, BUM, 8, 2);
    // the word: its lower edge is in his hands, squeezed narrower the further it is pulled; on release it flies home
    const from = t < GRAB - 0.02 ? slack : lerp(slack, gripAt(g), sm(GRAB - 0.02, GRAB + 0.12, t)), now = shape(t < GO ? from : slack), u = t - GO, fly = clamp(u / (SLAM - GO));
    let base, sx, sy; if (t < GO) { base = from; sx = now.sx; sy = now.sy; } else { const v = t - SLAM, over = v > 0 ? 30 * Math.exp(-v * 8) * Math.sin(v * 30) : 0; base = lerp(end.base, home, fly * fly * 0.3 + fly * 0.7) - over; sx = v > 0 ? 1 + 0.1 * Math.exp(-v * 9) * Math.cos(v * 26) : lerp(end.sx, 0.9, fly); sy = v > 0 ? 1 - 0.18 * Math.exp(-v * 9) * Math.cos(v * 26) : lerp(end.sy, 1.35, fly); }
    const vis = clamp((t - R1 - 0.28) / 0.12), jx = 3.5 * shake * Math.sin(t * 95); last.ls.forEach((l) => { l.g.visible = vis > 0; l.g.scale.set(sx * vis || 0.001, sy * vis || 0.001, 1); l.g.position.set(540 + (l.x - 540) * sx + jx, S.Y(base - (home - l.base) * sy), 100); });
    // the elastic: post to word; after the release it whips up, then falls away with the posts
    const gone = clamp((t - SLAM - 0.12) / 0.5) ** 2; posts.forEach((p, i) => { p.visible = gone < 1 && vis > 0; p.rotation.z = (i ? -1 : 1) * (1.5 * gone + 0.05 * clamp(now.k) * -1); p.position.x = PX[i] + (i ? 1 : -1) * 260 * gone; });
    if (t < GO + 0.1 && vis > 0) PX.forEach((px, i) => { const e = [540 + (span[i] - 540) * sx + jx, base - last.h * sy * 0.45], w = lerp(26, 13, clamp(now.k)); A.bar([px, PY], e, w, 12, CYAN, 90); });
    A.slideQR(t, LAND); K.qr.scale.multiplyScalar(1 + (t > POINT ? 0.05 * Math.exp(-(t - POINT) * 5) * Math.cos((t - POINT) * 16) : 0)); S.render();
  } };
}
