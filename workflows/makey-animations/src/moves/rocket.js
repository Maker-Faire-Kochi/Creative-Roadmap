// rocket (2026-12-17, for the Make with Makey sessions CTA; picked by a random string from four new concepts: zipline,
// rocket, peekaboo, skateboard): Makey blasts up from below the frame on two jets from his feet (comic flames, a
// white smoke trail), arms up like a flying hero; at the top of his climb he loops the loop (a full flip, joy eyes),
// brakes with his arms out and the jets flaring, hovers over the letters looking down, the jets sputter out ("!"),
// he drops onto the letters (squat, impact strokes, eyes squeezed), star eyes, then points at the QR and waves, and
// looks up at the viewer. The flames are ours (yellow and red from the fusion palette), not a product's.
// The climb and the loop stay near the middle: on a card that is the gap between the label and the logo, so he never
// crosses either (critic, 2026-12-17). Smoke is grey and short-lived, so it clears the headline fast.
// World units: his height ≈ 4.1; he lands with his feet at (0, 0) (a card puts that on top of the letters).
import { clamp, sm, lerp, hermite, faceTrack, SQUEEZE, followThrough, marks } from "./common.js";

export const meta = { name: "rocket", seconds: 6, view: { VH: 15, CY: 1.5 }, events: ["launch", "loop", "cut", "land", "wave"] };

export function create({ THREE, m, K, style, fps, dot }) {
  const T = meta.seconds, N = Math.round(T * fps);
  const tLoop0 = 1.2, tLoop1 = 1.95, tC = 2.9, yC = 1.1, g = 30, tL = tC + Math.sqrt((2 * yC) / g), tW = tL + 0.75;
  // the flight: Hermite through key positions; after the cut he falls freely onto the letters
  const FLY = hermite([
    [-0.3, { x: -1.5, y: -26 }], [0, { x: -1.45, y: -17 }], [0.42, { x: -1.3, y: -6 }], [0.85, { x: -0.9, y: -0.4 }], [1.2, { x: -0.2, y: 0.8 }],
    [1.55, { x: 0.35, y: 0.9 }], [1.9, { x: 0.55, y: 0.6 }], [2.25, { x: 0.35, y: 0.9 }], [2.6, { x: 0.1, y: 1.0 }], [tC, { x: 0, y: yC }], [tC + 0.3, { x: 0, y: yC }],
  ], 0.85);
  const P = (t) => { if (t < tC) { const q = FLY(t); return [q.x, q.y + (t > 2.45 ? 0.08 * Math.sin((t - 2.45) * 14) * sm(2.45, 2.6, t) : 0), 0]; }
    if (t < tL) return [0, yC - 0.5 * g * (t - tC) ** 2, 0]; return [0, 0, 0]; };
  const vel = (t) => { const a = P(t - 0.01), b = P(t + 0.01); return [(b[0] - a[0]) / 0.02, (b[1] - a[1]) / 0.02]; };
  const spin = (t) => { const k = clamp((t - tLoop0) / (tLoop1 - tLoop0)); return -Math.PI * 2 * (k * k * (3 - 2 * k)); }; // a forward flip, the way he is flying
  const jet = (t) => (t < 0 ? 1 : t < tLoop1 ? 1 : t < 2.6 ? lerp(1.45, 0.75, sm(2.0, 2.6, t)) : t < tC ? 0.7 : t < tC + 0.12 ? 0.35 * (Math.sin(t * 90) > 0 ? 1 : 0.2) : 0); // flare to brake, sputter at the cut

  const S = (o) => ({ aR: 2.9, aL: 2.9, fR: 0.1, fL: 0.1, bR: 0.1, bL: 0.1, bzR: 0, bzL: 0, lf0: 0.05, kn0: 0.05, lf1: 0.05, kn1: 0.05, hT: -0.25, hY: 0, hR: 0, gx: 0, gy: 0.6, bow: 0, tw: 0, rz: 0, ...o });
  const KEYS = [
    [0, S({})],
    [1.1, S({ aR: 3.0, aL: 3.0 })],                                                                  // a flying hero, arms up
    [1.6, S({ aR: 2.6, aL: 2.6, lf0: 0.5, kn0: 0.8, lf1: 0.5, kn1: 0.8, hT: 0, gy: 0.2 })],          // tucked through the loop
    [2.15, S({ aR: 1.5, aL: 1.5, fR: 0, fL: 0, bR: 0.3, bL: 0.3, bzR: 0.3, bzL: 0.3, lf0: 0.2, kn0: 0.4, lf1: 0.15, kn1: 0.35, hT: 0.2, gx: 0.1, gy: -0.5, rz: -0.25 })], // arms out, braking
    [2.6, S({ aR: 1.3, aL: 1.35, fR: 0.15, fL: 0.15, bR: 0.45, bL: 0.45, lf0: 0.15, kn0: 0.3, lf1: 0.1, kn1: 0.25, hT: 0.35, gx: 0, gy: -0.75, rz: 0 })], // hovers, looking down at the letters
    [tC - 0.05, S({ aR: 1.3, aL: 1.35, fR: 0.15, fL: 0.15, bR: 0.45, bL: 0.45, lf0: 0.15, kn0: 0.3, lf1: 0.1, kn1: 0.25, hT: 0.3, gx: 0, gy: -0.7 })],
    [tC + 0.12, S({ aR: 2.5, aL: 2.4, fR: 0.15, fL: 0.15, bR: 0.2, bL: 0.2, lf0: 0.3, kn0: 0.5, lf1: 0.3, kn1: 0.5, hT: -0.1, gx: 0, gy: 0.3 })], // the jets die: arms fling up
    [tL, S({ aR: 2.6, aL: 2.6, fR: 0.15, fL: 0.15, bR: 0.25, bL: 0.25, lf0: 0, kn0: 0, lf1: 0, kn1: 0, hT: 0.2, gx: 0, gy: -0.4, bow: 0.1 })],
    [tL + 0.4, S({ aR: 1.0, aL: 1.0, fR: 0.2, fL: 0.2, bR: 0.4, bL: 0.4, lf0: 0, kn0: 0, lf1: 0, kn1: 0, hT: -0.05, gx: 0, gy: 0.1 })],
    [tW + 0.25, S({ aR: 2.35, aL: 0.8, fR: 0.1, fL: 0.05, bR: 0.2, bL: 0.0, bzR: 0.6, lf0: 0, kn0: 0, lf1: 0, kn1: 0, hT: 0.4, hY: 0, hR: 0.06, gx: 0.45, gy: -0.7, tw: 0.12, bow: 0.25 })], // points at the QR, waves
    [4.55, S({ aR: 2.35, aL: 0.8, fR: 0.1, fL: 0.05, bR: 0.2, bL: 0.0, bzR: 0.6, lf0: 0, kn0: 0, lf1: 0, kn1: 0, hT: 0.4, hY: 0, hR: 0.06, gx: 0.45, gy: -0.7, tw: 0.12, bow: 0.25 })],
    [4.95, S({ aR: 2.35, aL: 0.8, fR: 0.1, fL: 0.05, bR: 0.2, bL: 0.0, bzR: 0.6, lf0: 0, kn0: 0, lf1: 0, kn1: 0, hT: -0.05, hY: 0, hR: 0.04, gx: 0, gy: 0.1, tw: 0.06, bow: 0.12 })], // looks up at the viewer
    [T, S({ aR: 2.35, aL: 0.8, fR: 0.1, fL: 0.05, bR: 0.2, bL: 0.0, bzR: 0.6, lf0: 0, kn0: 0, lf1: 0, kn1: 0, hT: -0.05, hY: 0, hR: 0.04, gx: 0, gy: 0.1, tw: 0.06, bow: 0.12 })],
  ];
  const poseAt = hermite(KEYS), L = K.LIDS;
  const faceAt = faceTrack([[0, "focused"], [tLoop0 - 0.1, "focused"], [tLoop0 + 0.05, "joy"], [tLoop1, "joy"], [2.2, "focused"], [tC - 0.02, "focused"], [tC + 0.06, "surprised"], [tL - 0.02, "surprised"],
    [tL + 0.04, "squeeze"], [tL + 0.16, "squeeze"], [tL + 0.36, "starry"], [tW, "starry"], [tW + 0.25, "happy"], [4.6, "happy"], [4.9, "joy"], [T, "joy"]],
    { focused: L.focused, joy: L.joy, surprised: L.surprised, squeeze: SQUEEZE, starry: L.starry, happy: L.happy }, [[tC + 0.08, 0.22], [4.9, 0.1]]);
  const sp = followThrough(P, N + 1, fps, { head: 0.003, arm: 0.004, bow: 0.006, roll: 0.004 });
  m.buildMakeyMake({ style, dot });
  const M = marks(THREE, K), grey = K.flat("#c9c9c2", "#9a9a92"), yel = K.flat("#fdc902", "#d9a400"), red = K.flat(K.MK.red, K.MK.redShade), PIV = 2.0; // he turns about his middle
  const flame = (len, w, mat, z) => { const pts = [[-w, 0], [-w * 0.92, -len * 0.3], [-w * 0.55, -len * 0.62], [-w * 0.12, -len * 0.9], [0, -len], [w * 0.12, -len * 0.9], [w * 0.55, -len * 0.62], [w * 0.92, -len * 0.3], [w, 0], [0, w * 0.35]];
    const f = M.tag(K.part(K.flatShape(pts, 0.06), mat, 0.02)); f.position.z = z; return f; };
  // where the exhaust leaves him: his feet plus a flame's length, turned with him
  const angle = (t) => { const [vx, vy] = vel(t), follow = 1 - sm(1.05, 1.3, t), lean = t < tC ? -Math.atan2(vx, Math.max(vy, 0.5)) * 0.7 : 0; return clamp(lean, -0.9, 0.9) * follow + spin(t) + poseAt(t).rz * sm(1.9, 2.1, t); };
  const exhaust = (t) => { const [x, y] = P(t), a = angle(t), d = PIV + 1.0; return [x + Math.sin(a) * d, y + PIV - Math.cos(a) * d]; };
  const puffs = []; for (let t0 = 0, i = 0; t0 < tC + 0.1; t0 += 0.045, i++) { if (jet(t0) < 0.3) continue; const q = Math.sin(i * 91.7) * 0.5 + 0.5, q2 = Math.sin(i * 37.3) * 0.5 + 0.5, [ex, ey] = exhaust(t0);
    puffs.push([t0, ex + (q - 0.5) * 0.4, ey, (q2 - 0.5) * 0.6, 0.2 + q * 0.18 * jet(t0), 0.32 + q2 * 0.14]); }
  for (let i = 0; i < 5; i++) { const q = Math.sin((i + 40) * 91.7) * 0.5 + 0.5; puffs.push([tC + 0.04 + i * 0.03, (i - 2) * 0.28, yC - 0.3 - q * 0.3, 0.2, 0.2 + q * 0.12, 0.5]); } // the last puff of the dying jets

  function frame(t) {
    const f = Math.min(N, Math.max(0, Math.round(t * fps))), p = poseAt(t), s = sp[f], [x, y] = P(t), group = new THREE.Group(), dt = t - tL;
    const crouch = dt >= 0 ? 0.8 * Math.exp(-dt * 5) * Math.cos(dt * 9) : 0, wave = t > tW + 0.1 ? 0.35 * Math.sin((t - tW) * 10) : 0;
    const kick = t > tC && t < tL ? 0.2 * Math.sin(t * 30) : 0; // legs flail as he drops
    const o = { style, dot, liveLegs: true, face: faceAt(t), gaze: [p.gx, p.gy], crouch: Math.max(0, crouch),
      arms: [{ raise: p.aR + s.arm + wave, forward: p.fR, bend: p.bR, bendZ: p.bzR }, { raise: p.aL + s.arm, forward: p.fL, bend: p.bL, bendZ: p.bzL }], // [0] waves (viewer's left), [1] points at the QR
      legs: [{ lift: p.lf0 + kick, knee: p.kn0 }, { lift: p.lf1 - kick, knee: p.kn1 }],
      bow: p.bow + s.bow, twist: p.tw, headTilt: p.hT + s.head, headYaw: p.hY, headRoll: p.hR + s.roll,
      fx: [...(t > tC + 0.02 && t < tL + 0.15 ? ["bang"] : []),  ...(t > 4.9 ? ["sparkle"] : [])] };
    const mk = m.buildMakeyMake(o), imp = dt >= 0 ? Math.exp(-dt * 10) * Math.cos(dt * 26) : 0, vy = t > tC && t < tL ? g * (t - tC) : 0;
    mk.scale.set(1 + 0.1 * imp - 0.03 * clamp(vy / 8), 1 - 0.16 * imp + 0.06 * clamp(vy / 8), 1 + 0.1 * imp);
    mk.rotation.y = lerp(-0.15, 0.1, sm(tL, tW + 0.3, t));
    // the jets: a red flame inside a yellow one under each foot, flickering, scaled by the thrust
    const j = jet(t);
    if (j > 0.02) for (const [side, ph] of [[-1, 0], [1, 2.3]]) { const fl = 1 + 0.18 * Math.sin(t * 47 + ph) + 0.1 * Math.sin(t * 83 + ph * 2), len = 1.5 * j * fl, w = 0.34 + 0.06 * j;
      const jg = M.tag(new THREE.Group()); jg.position.set(side * 0.55, -0.04, 0.1); jg.add(flame(len, w, yel, 0)); jg.add(flame(len * 0.58, w * 0.55, red, 0.07)); mk.add(jg); }
    const piv = new THREE.Group(); piv.position.set(x, y + PIV, 0); piv.rotation.z = angle(t); mk.position.set(0, -PIV, 0); piv.add(mk); group.add(piv);
    for (const [t0, px, py, drift, pr, life] of puffs) { const k = (t - t0) / life; if (k <= 0 || k >= 1) continue; const rr = Math.max(0.02, pr * (0.7 + 1.1 * k) * Math.sin(Math.PI * Math.pow(k, 0.55))), pf = M.tag(K.part(new THREE.SphereGeometry(1, 18, 12), grey, (M.TL / rr) * 0.9)); pf.scale.setScalar(rr); pf.position.set(px + drift * k, py - 0.5 * k, -0.4); group.add(pf); }
    if (dt >= 0 && dt < 0.3) M.impact(group, 0, 0.1, 0.6, dt / 0.3, 7, 1.3, 1.2, 0.6);
    if (t > 2.0) group.add(M.shadow(x, 0, 1.4 * (0.6 + 0.4 * clamp(1 - y / 6)), 0.28 * clamp(1 - y / 4) * sm(2.0, 2.3, t)));
    return group;
  }
  return { T, events: { launch: 0, loop: tLoop0, cut: tC, land: tL, wave: tW }, frame };
}
