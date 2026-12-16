// spring (2026-12-16, for the What is Make with Makey? CTA; picked by a random string from four concepts, Lenny's
// Newsletter workflow): a jack-in-the-box. Makey waits squashed inside the box (behind the CTA's QR plate, which
// rattles), then BOING: he shoots up on a coiled spring, stretched, arms flung up, star eyes and a "!"; the spring
// overshoots, bobs and wobbles side to side before it settles; he leans over the box, looks down at the QR and points at it
// while his other claw waves, then looks up at the viewer.
// World units: his height ≈ 4.1; the spring's base is at (0, 0) (a CTA hides it behind the QR plate); at rest his
// feet stand meta.rest units above it.
import { clamp, sm, lerp, hermite, faceTrack, SQUEEZE, followThrough, marks } from "./common.js";

export const meta = { name: "spring", seconds: 6, view: { VH: 10, CY: 4.2 }, rest: 2.9, events: ["rattle", "qrIn", "land", "wave"] };

export function create({ THREE, m, K, style, fps, dot }) {
  const T = meta.seconds, N = Math.round(T * fps), tQ = 0.3, tR0 = 0.75, tP = 1.45, tW = 2.6, hRest = meta.rest, h0 = 0.12, dir = 1; // dir: the first wobble goes to the viewer's left, into the card's free space
  const hAt = (t) => (t < tP ? h0 : hRest - (hRest - h0) * Math.exp(-3.0 * (t - tP)) * Math.cos(8 * (t - tP)));
  const P = (t) => [0, hAt(t), 0];
  const sway = (t) => (t < tP ? 0 : dir * 0.22 * Math.exp(-2.4 * (t - tP)) * Math.sin(6.5 * (t - tP) + 0.25));
  const KEYS = [
    [0, { aR: 0.3, aL: 0.3, fR: 0.7, fL: 0.7, bR: 1.4, bL: 1.4, bzR: 0, bzL: 0, cr: 0.9, hT: 0.35, hY: 0, hR: 0, gx: 0, gy: -0.5, tw: 0, bw: 0 }],
    [tP, { aR: 0.3, aL: 0.3, fR: 0.7, fL: 0.7, bR: 1.4, bL: 1.4, bzR: 0, bzL: 0, cr: 0.9, hT: 0.35, hY: 0, hR: 0, gx: 0, gy: -0.5, tw: 0, bw: 0 }],
    [tP + 0.07, { aR: 1.6, aL: 1.6, fR: 1.1, fL: 1.1, bR: 0.3, bL: 0.3, bzR: 0, bzL: 0, cr: 0.3, hT: -0.05, hY: 0, hR: 0, gx: 0, gy: 0.2, tw: 0, bw: 0 }], // arms swing up through the front (not out to the sides)
    [tP + 0.14, { aR: 3.0, aL: 3.0, fR: 0.15, fL: 0.15, bR: 0.1, bL: 0.1, bzR: -0.1, bzL: -0.1, cr: 0, hT: -0.25, hY: 0, hR: 0, gx: 0, gy: 0.5, tw: 0, bw: 0 }],
    [tW - 0.3, { aR: 2.8, aL: 2.8, fR: 0.1, fL: 0.1, bR: 0.15, bL: 0.15, bzR: 0, bzL: 0, cr: 0, hT: -0.12, hY: 0, hR: 0, gx: 0, gy: 0.2, tw: 0, bw: 0 }],
    [tW + 0.25, { aR: 0.55, aL: 2.35, fR: 0.45, fL: 0.1, bR: 0.0, bL: 0.2, bzR: 0, bzL: 0.6, cr: 0.05, hT: 0.4, hY: -0.12, hR: 0.06, gx: -0.25, gy: -0.75, tw: -0.12, bw: 0.3 }],
    [3.9, { aR: 0.55, aL: 2.35, fR: 0.45, fL: 0.1, bR: 0.0, bL: 0.2, bzR: 0, bzL: 0.6, cr: 0.05, hT: 0.4, hY: -0.12, hR: 0.06, gx: -0.25, gy: -0.75, tw: -0.12, bw: 0.3 }],
    [4.35, { aR: 0.55, aL: 2.35, fR: 0.45, fL: 0.1, bR: 0.0, bL: 0.2, bzR: 0, bzL: 0.6, cr: 0.05, hT: -0.05, hY: 0.0, hR: -0.04, gx: 0, gy: 0.1, tw: -0.08, bw: 0.15 }],
    [T, { aR: 0.55, aL: 2.35, fR: 0.45, fL: 0.1, bR: 0.0, bL: 0.2, bzR: 0, bzL: 0.6, cr: 0.05, hT: -0.05, hY: 0.0, hR: -0.04, gx: 0, gy: 0.1, tw: -0.08, bw: 0.15 }],
  ];
  const poseAt = hermite(KEYS), L = K.LIDS;
  const faceAt = faceTrack([[0, "squeeze"], [tP, "squeeze"], [tP + 0.08, "surprised"], [tP + 0.22, "surprised"], [tP + 0.4, "starry"], [tW, "starry"], [tW + 0.25, "happy"], [3.95, "happy"], [4.3, "joy"], [T, "joy"]],
    { squeeze: SQUEEZE, surprised: L.surprised, starry: L.starry, happy: L.happy, joy: L.joy }, [[tP + 0.12, 0.22], [4.3, 0.1]]);
  const sp = followThrough(P, N + 1, fps, { head: 0.008, arm: 0.01 });
  m.buildMakeyMake({ style, dot });
  const M = marks(THREE, K), red = K.flat(K.MK.red, K.MK.redShade);
  const coil = (h, th) => { // a helix bending along an arc to the top angle th
    const pts = [], turns = 6.5, r0 = 0.44;
    for (let i = 0; i <= 160; i++) { const s = i / 160, a = th * s * s, cx = -Math.sin(a) * h * s * 0.5, cy = h * s, ang = s * turns * Math.PI * 2;
      const x = Math.cos(ang) * r0, z = Math.sin(ang) * r0; pts.push(new THREE.Vector3(cx + x * Math.cos(a), cy + x * Math.sin(a), z)); }
    return M.tag(K.part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.065, 7), M.W, 0.022));
  };

  function frame(t) {
    const f = Math.min(N, Math.round(t * fps)), p = poseAt(t), s = sp[f], h = hAt(t), th = sway(t), group = new THREE.Group();
    const rattle = t > tR0 && t < tP ? 0.06 * Math.sin(t * 70) * sm(tR0, tP, t) : 0, wave = t > tW + 0.1 ? 0.35 * Math.sin((t - tW) * 10) : 0;
    const o = { style, dot, liveLegs: true, face: faceAt(t), gaze: [p.gx, p.gy], crouch: p.cr,
      arms: [{ raise: p.aR + s.arm * 0.5, forward: p.fR, bend: p.bR, bendZ: p.bzR }, { raise: p.aL + s.arm + wave, forward: p.fL, bend: p.bL, bendZ: p.bzL }],
      headTilt: p.hT + s.head, headYaw: p.hY, headRoll: p.hR + s.roll + rattle, twist: p.tw, bow: p.bw,
      fx: [...(t > tP + 0.05 && t < tP + 0.6 ? ["bang"] : []), ...(t > tW + 0.15 ? ["wave", "point"] : []), ...(t > 4.3 ? ["sparkle"] : [])] };
    const mk = m.buildMakeyMake(o);
    // squashed in the box, stretched on the way out, then himself
    const v = t > tP ? (hAt(t + 0.01) - h) / 0.01 : 0, out = sm(tP, tP + 0.12, t);
    const sy = lerp(0.3, 1, out) * (1 + 0.16 * clamp(v / 18, -1, 1)), sxz = lerp(0.66, 1, out) * (1 - 0.06 * clamp(v / 18, -1, 1));
    mk.scale.set(sxz, sy, sxz); mk.rotation.y = -0.12;
    const top = new THREE.Group(); top.position.set(-Math.sin(th) * h * 0.5 + rattle * 0.6, h, 0); top.rotation.z = th; top.add(mk); group.add(top);
    const plate = M.tag(K.part(K.box(1.5, 0.14, 1.0, 0.04), red, 0.02)); plate.position.set(0, -0.07, 0); top.add(plate);
    group.add(coil(Math.max(0.12, h), th));
    group.visible = t >= tP; // inside the box (behind the rattling QR) until the boing
    return group;
  }
  return { T, events: { qrIn: tQ, rattle: [tR0, tP], land: tP, wave: tW }, frame };
}
