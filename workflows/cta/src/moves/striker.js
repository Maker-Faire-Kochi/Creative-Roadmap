// Striker: the fairground strength test. The last word is an unlit sign beside the tower. His first tap hardly
// moves the puck; then he winds up and hits it properly, the bell rings and the word lights on that beat, and the prize
// comes up out of the link plate like a ticket: the QR.
import { card, THREE, KIT, C, BAR, clamp, lerp, sm, jelly, REST, WHITE, CYAN, INK } from "./common.js";
export const T = 6.5, still = 6.3;
const TAP = 0.42, WIND = 1.2, HIT = 1.8, GO = HIT + 0.1, BELL = GO + 0.2, CHEER = BELL + 0.3, LAND = BELL + 0.9, POINT = LAND + 0.55, LOOK = 4.5;
export const sfx = [["click.mp3", TAP, 0.55], ["riser.mp3", WIND - 0.35, 0.18], ["whoosh.mp3", HIT - 0.16, 0.5], ["impact-bass-2.mp3", HIT, 0.65], ["impact-bass-1.mp3", BELL, 0.5], ["pop.mp3", BELL + 0.02, 0.5], ["whoosh-short.mp3", LAND - 0.05, 0.35], ["impact-bass-1.mp3", LAND + 0.2, 0.35], ["pop.mp3", LAND + 0.26, 0.4]];
export async function create(S, o) {
  const A = await card(S, o, { qrSize: 320, beside: true }), { K } = A, RX = 938, TOP = 336, PAD = [846, BAR - 44], X = 488, X2 = 652, BIG = 112, s2 = 96, box = { x: 64, y: 258, w: 780, h: 640 };
  const off = A.words(box, "#a3001d", -300), lit = A.words(box, C.white, -296); // unlit: a darker campaign red, so it reads as a sign that is off
  // the tower: a slotted beam, the bell on top, the base at the foot; its right edge keeps the link plate's margin
  const rail = S.beam(BAR - TOP - 76, { w: 56, d: 26, a: WHITE[0], b: WHITE[1] }); rail.position.set(RX, S.Y(BAR - 56), 60); S.scene.add(rail);
  A.box(244, 26, 90, INK, 888, BAR - 13, 40, { parent: S.scene });
  const bell = new THREE.Group(), dome = []; for (let i = 0; i <= 20; i++) { const a = (i / 20) * (Math.PI / 2); dome.push(new THREE.Vector2(Math.cos(a) * 62, Math.sin(a) * 58)); } dome[20].x = 0; dome.unshift(new THREE.Vector2(0, -8), new THREE.Vector2(72, -8), new THREE.Vector2(72, 0));
  bell.add(KIT.part(new THREE.LatheGeometry(dome, 40), KIT.flat(...CYAN), 4)); const knob = KIT.part(new THREE.SphereGeometry(13, 20, 14), KIT.flat(...WHITE), 3.5); knob.position.y = 66; bell.add(knob); bell.position.set(RX, S.Y(TOP - 6), 130); S.scene.add(bell);
  // the puck's height, 0 at the foot and 1 at the bell: a throw on the tap, nearly a straight shot on the hit, and it stays jammed under the bell
  const LOW = BAR - 46, HIGH = TOP + 32, WEAK = 0.24, yOf = (h) => lerp(LOW, HIGH, h), throwUp = (u, h) => (u > 0 && u < 1 ? h * 4 * u * (1 - u) : 0);
  const height = (t) => { if (t < HIT) return throwUp((t - TAP) / 0.4, WEAK) + throwUp((t - TAP - 0.4) / 0.14, 0.02); if (t < GO) return 0; if (t < BELL) { const u = (t - GO) / (BELL - GO); return u * (1.3 - 0.3 * u); } return 1; };
  const up = { fR: 2.9, fL: 2.9, aR: 0.24, aL: 0.24, bow: -0.22, cr: 0.18, hT: 0.1 }, down = { fR: 1.02, fL: 1.02, aR: -0.14, aL: -0.14, bow: 0.4, cr: 0.4, hT: 0.02, lL: 0.42, kL: 0.3, lR: -0.32, kR: 0.1 };
  const Q = S.acting([[0, { ...REST, ...down, fR: 1.75, fL: 1.75, bow: 0.02, cr: 0.08, lL: 0, kL: 0, lR: 0, kR: 0, turn: 1.0, gx: 0.3 }], [TAP - 0.12, { fR: 1.95, fL: 1.95 }], [TAP, { fR: 1.08, fL: 1.08, bow: 0.06, cr: 0.04 }], [TAP + 0.1, {}], [TAP + 0.24, { hT: -0.1, gy: 0.4, gx: 0.6 }], [TAP + 0.36, {}], [TAP + 0.5, { hT: 0, gy: 0, hY: -0.75, gx: 0 }], [WIND - 0.14, {}],
    [WIND + 0.1, { ...up, hY: -0.1, gy: 0, gx: 0.4 }], [HIT - 0.14, { ...up, fR: 3.1, fL: 3.1, bow: -0.32, cr: 0, lL: 0.35, kL: 0.7, lR: -0.1, kR: 0.6 }], [HIT, { ...down }], [GO, {}], [GO + 0.09, { cr: 0.52, bow: 0.46 }], [BELL + 0.05, { hT: -0.3, gy: 1, gx: 0.6 }],
    [CHEER - 0.08, {}], [CHEER + 0.16, { ...REST, aR: 1.72, fR: 0.1, aL: 1.2, fL: 0.12, turn: 0.15, hT: -0.12, gy: 0.3 }], [CHEER + 0.32, { aR: 1.52 }], [CHEER + 0.46, { aR: 1.76 }], [LAND, { aR: 1.6 }], [LAND + 0.14, { cr: 0.3, gx: -0.5, hY: -0.3, aR: 1.4, aL: 0.8, lR: 0.3, kR: 0.7, lL: 0.3, kL: 0.7 }], [LAND + 0.34, { cr: 0.4, aR: 0.7, aL: 0.8, fL: 0.7, hT: 0, gy: 0, lR: 0, kR: 0, lL: 0, kL: 0 }], [POINT, { cr: 0, aR: 0.62, fR: 0.12, aL: 0.8, fL: 0.9, turn: -0.12, hY: -0.35, gx: -0.8, gy: -0.1, sw: 0.07 }], [LOOK - 0.25, {}], [LOOK, { hY: 0.1, gx: 0, gy: 0, hR: -0.08, sw: 0.04 }], [T + 1, {}]]);
  const face = K.faces([[0, "focused"], [TAP, "curious"], [TAP + 0.4, "sleepy"], [WIND - 0.1, "angry"], [HIT - 0.04, "squeeze"], [HIT + 0.16, "surprised"], [BELL + 0.12, "starry"], [LAND + 0.02, "surprised"], [POINT, "happy"], [LOOK + 0.3, "wink"], [LOOK + 0.7, "happy"]], [[BELL + 0.14, 0.2]]);
  // big for the action, smaller once the QR needs its place; the QR coming up makes him hop aside
  const aside = (t) => sm(LAND + 0.02, LAND + 0.34, t), xOf = (t) => lerp(X, X2, aside(t)), sOf = (t) => lerp(BIG, s2, aside(t)), at = (t, extra = {}) => K.makey(Q(t), { x: xOf(t), y: BAR, s: sOf(t), face: face(t), ...extra }), mid = (h) => [(h[0][0] + h[1][0]) / 2, (h[0][1] + h[1][1]) / 2];
  // the mallet turns about his hands and its head meets the pad on the hit; afterwards he keeps one hand on
  // the handle and takes it along when he hops, like a cane, so it never moves without him
  const DY = 60, rest = mid(A.hands(at(HIT))); S.clearDyn(); const LEN = Math.hypot(PAD[0] - rest[0], PAD[1] - DY - rest[1]), ANG = Math.atan2(PAD[1] - DY - rest[1], PAD[0] - rest[0]), tap = mid(A.hands(at(TAP))); S.clearDyn(); const TANG = Math.atan2(PAD[1] - DY - tap[1], PAD[0] - tap[0]), TLEN = Math.hypot(PAD[0] - tap[0], PAD[1] - DY - tap[1]);
  const swing = (t) => { const k = [[0, TANG - 0.7], [TAP - 0.12, TANG - 0.8], [TAP, TANG], [TAP + 0.4, TANG], [WIND + 0.1, -2.35], [HIT - 0.14, -2.75], [HIT, ANG]]; let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const u = clamp((t - k[i][0]) / (k[i + 1][0] - k[i][0])); return lerp(k[i][1], k[i + 1][1], k[i + 1][0] === HIT ? u ** 1.6 : u * u * (3 - 2 * u)); };
  const mallet = (hand, head, a, z = 420) => { const d = [Math.cos(a), Math.sin(a)]; A.bar([hand[0] - d[0] * 50, hand[1] - d[1] * 50], head, 22, 22, WHITE, z); const m = A.box(94, 146, 94, CYAN, head[0], head[1], z + 10, { r: 14 }); m.rotation.z = -a; };
  return { frame(t) {
    S.clearDyn(); const ring = t > BELL ? Math.exp(-(t - BELL) * 3.2) : 0, press = [TAP, HIT].reduce((a, h, i) => a + (t >= h ? (i ? 1 : 0.6) * (i && t < GO ? 1 : Math.exp(-(t - h - (i ? 0.07 : 0)) * 9)) : 0), 0);
    // the whole frame takes the blow and the bell, in whole pixels: the link stays sharp and two runs give the same pixels
    S.cam.position.y = Math.round([[GO, 13], [BELL, 14]].reduce((a, [h, px]) => a + (t > h ? px * Math.exp(-(t - h) * 13) * Math.sin((t - h) * 62) : 0), 0));
    // the lit words are there from the start; the last one lights on the bell, all its letters at once
    lit.forEach((r, j) => { const last = j === lit.length - 1, u = t - BELL, kick = u > 0 ? (last ? 0.14 : 0.07) * Math.exp(-u * 8) * Math.cos(u * 24) : 0, on = !last || u >= 0 ? 1 : 0; r.ls.forEach((l, i) => K.set(l, on * (1 + kick * 0.5), on * (1 + kick), 0, A.jolt(t, i, [[GO, 6], [BELL, 12]]))); off[j].ls.forEach((l, i) => K.set(l, last && !on ? 1 : 0, last && !on ? 1 : 0, 0, A.jolt(t, i, [[GO, 6]]))); });
    const late = t > 5.6 ? 0.07 * Math.exp(-(t - 5.6) * 4) * Math.sin((t - 5.6) * 24) : 0; bell.rotation.z = (t > BELL ? 0.34 * ring * Math.cos((t - BELL) * 21) : 0) + late; bell.position.y = S.Y(TOP - 6) + (t > BELL ? 46 * Math.exp(-(t - BELL) * 7) * Math.abs(Math.sin((t - BELL) * 14 + 0.6)) : 0); 
    const k = (t - BELL) / 0.3; if (k > 0 && k < 1) for (const q of [0.33, 0.415, 0.5, 0.585, 0.67]) { const a = Math.PI * q, r = 100 + 44 * k, l = 76 * Math.sin(Math.PI * Math.min(1, k * 1.2 + 0.15)); if (l > 4) A.bar([RX + Math.cos(a) * r, TOP - 20 - Math.sin(a) * r], [RX + Math.cos(a) * (r + l), TOP - 20 - Math.sin(a) * (r + l)], 20, 20, WHITE, 320); }
    const shot = t > GO && t < BELL ? 1 : 0, puck = A.box(118, 36, 62, CYAN, RX, yOf(height(t)) + 30 * shot, 150, { r: 9 }); if (shot) puck.scale.set(0.82, 2.4, 1);
    A.box(112, 36, 84, WHITE, PAD[0], PAD[1] + 14 * press, 50, { r: 10 }).scale.set(1 + 0.12 * press, 1 - 0.45 * press, 1);
    if (aside(t) < 1) S.shadow(xOf(t), BAR, sOf(t), 0.25 * (1 - aside(t)), 1.6, -140);
    const g = at(t, { sq: 0.07 * Math.max(0, 1 - Math.abs(t - GO - 0.04) / 0.08), air: 34 * Math.sin(Math.PI * clamp((t - HIT + 0.26) / 0.24))  + 60 * Math.sin(Math.PI * clamp((t - LAND - 0.02) / 0.32)), fx: t > TAP + 0.45 && t < WIND - 0.1 ? ["dots"] : [] }), hh = A.hands(g), p = mid(hh);
    if (t < HIT) { const a = swing(t), l = lerp(TLEN, LEN, sm(TAP + 0.4, WIND, t)); mallet(p, [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l], a); }
    else { const e = sm(BELL + 0.15, CHEER + 0.12, t), g1 = [lerp(p[0], hh[1][0], e), lerp(p[1], hh[1][1], e)], h = [lerp(PAD[0], g1[0] + 6, aside(t)), PAD[1] - lerp(DY, 66, e) + 14 * press], a = Math.atan2(h[1] - g1[1], h[0] - g1[0]), l = lerp(LEN, 200, sm(CHEER - 0.1, CHEER + 0.15, t)); mallet([h[0] - Math.cos(a) * l, h[1] - Math.sin(a) * l], h, a, lerp(420, 120, sm(CHEER, CHEER + 0.05, t))); }
    A.ticketQR(t, LAND); S.render();
  } };
}
