// slide (selected 2026-12-16): Makey swirls in from below the frame, spinning up to the top of his arc ("!"), folds
// into a sitting fall (sweat drop), lands on his bottom (squash, a rebound hop, impact strokes, dust), slides across
// the floor laughing with speed lines and a dust trail, stops (his body tips forward), blinks into star eyes and
// turns to the camera for a ta-da with sparkles. World units: his height ≈ 4.1; floor y = 0; he lands near x −0.5.
import { clamp, sm, hermite, faceTrack, SQUEEZE, followThrough, marks } from "./common.js";

export const meta = { name: "slide", seconds: 4.2, view: { VH: 10.2, CY: 3.4 }, events: ["land", "stop"] };

export function create({ THREE, m, K, style, fps, dot }) {
  const T = meta.seconds, N = Math.round(T * fps);
  const tA = 1.05, yA = 3.1, y0 = -7.6, g = (2 * (yA - y0)) / (tA * tA), tL = tA + Math.sqrt((2 * yA) / g), x0 = -1.2, drift = 1.1, xL = x0 + drift * (tL - tA), xE = 1.9, tS = 3.15;
  const SPIN = Math.PI * 2 * 2.75, TURN = 0.75;
  const P = (t) => {
    if (t < tA) { const u = t / tA, a = 1.1 * (1 - u) ** 1.3; return [x0 + a * Math.sin(t * 11.5), y0 + (yA - y0) * (1 - (1 - u) ** 2), a * 0.8 * Math.cos(t * 11.5)]; }
    if (t < tL) return [x0 + drift * (t - tA), yA - 0.5 * g * (t - tA) ** 2, 0];
    const u = clamp((t - tL) / (tS - tL)); return [xL + (xE - xL) * (1 - (1 - u) ** 2.4), 0, 0];
  };
  // key poses (R = his right, L = his left)
  const KEYS = [
    [0.00, { aR: 1.35, aL: 1.35, fR: 0.1, fL: 0.1, bR: 0.15, bL: 0.15, lf0: 0.3, kn0: 0.95, lf1: 0.0, kn1: 0.1, bow: 0.05, tw: 0, sw: 0, hT: -0.15, hY: 0, hR: 0, gx: 0, gy: 0.45, sit: 0 }],
    [0.55, { aR: 1.55, aL: 1.55, fR: 0.1, fL: 0.1, bR: 0.1, bL: 0.1, lf0: 0.35, kn0: 1.0, lf1: 0.0, kn1: 0.1, bow: 0.0, tw: 0, sw: 0, hT: -0.2, hY: 0, hR: 0, gx: 0, gy: 0.5, sit: 0 }],
    [0.95, { aR: 2.1, aL: 2.1, fR: 0.15, fL: 0.15, bR: 0.2, bL: 0.2, lf0: 0.35, kn0: 0.6, lf1: 0.3, kn1: 0.5, bow: -0.08, tw: 0, sw: 0, hT: 0.05, hY: 0, hR: 0, gx: 0.1, gy: -0.2, sit: 0.15 }],
    [1.15, { aR: 2.75, aL: 2.65, fR: 0.2, fL: 0.2, bR: 0.15, bL: 0.15, lf0: 0.9, kn0: 0.7, lf1: 1.0, kn1: 0.6, bow: -0.18, tw: 0, sw: 0, hT: 0.3, hY: 0.1, hR: 0.06, gx: 0.15, gy: -0.7, sit: 0.5 }],
    [1.45, { aR: 2.55, aL: 2.45, fR: 0.25, fL: 0.25, bR: 0.3, bL: 0.3, lf0: 1.5, kn0: 0.45, lf1: 1.6, kn1: 0.4, bow: -0.28, tw: 0, sw: 0, hT: 0.25, hY: 0.15, hR: 0.05, gx: 0.2, gy: -0.6, sit: 0.95 }],
    [tL, { aR: 2.2, aL: 2.1, fR: 0.2, fL: 0.2, bR: 0.3, bL: 0.3, lf0: 1.68, kn0: 0.35, lf1: 1.72, kn1: 0.35, bow: -0.18, tw: 0, sw: 0, hT: 0.1, hY: 0.1, hR: 0, gx: 0.2, gy: -0.3, sit: 1 }],
    [tL + 0.16, { aR: 1.0, aL: 0.9, fR: 0.3, fL: 0.3, bR: 0.5, bL: 0.5, lf0: 1.55, kn0: 0.45, lf1: 1.6, kn1: 0.4, bow: 0.12, tw: 0, sw: 0, hT: 0.25, hY: 0.05, hR: -0.05, gx: 0.3, gy: -0.2, sit: 1 }],
    [tL + 0.45, { aR: 2.45, aL: 2.35, fR: 0.2, fL: 0.2, bR: 0.35, bL: 0.35, lf0: 1.72, kn0: 0.3, lf1: 1.75, kn1: 0.3, bow: -0.36, tw: 0.05, sw: 0, hT: -0.18, hY: 0.1, hR: 0.08, gx: 0.45, gy: 0.15, sit: 1 }],
    [2.85, { aR: 2.25, aL: 2.2, fR: 0.2, fL: 0.2, bR: 0.3, bL: 0.3, lf0: 1.68, kn0: 0.35, lf1: 1.7, kn1: 0.35, bow: -0.3, tw: 0.05, sw: 0, hT: -0.12, hY: 0.0, hR: 0.05, gx: 0.45, gy: 0.1, sit: 1 }],
    [tS + 0.08, { aR: 1.5, aL: 1.45, fR: 0.45, fL: 0.45, bR: 0.4, bL: 0.4, lf0: 1.55, kn0: 0.5, lf1: 1.58, kn1: 0.5, bow: 0.22, tw: 0, sw: 0, hT: 0.15, hY: -0.1, hR: 0, gx: 0, gy: -0.1, sit: 1 }],
    [tS + 0.38, { aR: 2.8, aL: 2.8, fR: 0.1, fL: 0.1, bR: 0.15, bL: 0.15, lf0: 1.62, kn0: 0.45, lf1: 1.65, kn1: 0.45, bow: -0.08, tw: -0.12, sw: 0, hT: -0.16, hY: -0.42, hR: -0.1, gx: -0.45, gy: 0.1, sit: 1 }],
    [T, { aR: 2.75, aL: 2.75, fR: 0.1, fL: 0.1, bR: 0.15, bL: 0.15, lf0: 1.62, kn0: 0.45, lf1: 1.65, kn1: 0.45, bow: -0.06, tw: -0.12, sw: 0, hT: -0.14, hY: -0.42, hR: -0.1, gx: -0.45, gy: 0.1, sit: 1 }],
  ];
  const poseAt = hermite(KEYS), L = K.LIDS;
  const faceAt = faceTrack([[0, "joy"], [0.8, "joy"], [1.0, "surprised"], [tL - 0.02, "surprised"], [tL + 0.04, "squeeze"], [tL + 0.14, "squeeze"], [tL + 0.4, "laugh"], [tS + 0.08, "laugh"], [tS + 0.26, "starry"], [T, "starry"]],
    { joy: L.joy, surprised: L.surprised, laugh: L.laugh, squeeze: SQUEEZE, starry: L.starry }, [[1.02, 0.18], [tS + 0.32, 0.14, 0.14]]);
  const sp = followThrough(P, N + 1, fps);
  m.buildMakeyMake({ style, dot }); // sets the style so the marks share his materials
  const M = marks(THREE, K), puffs = [];
  const addPuffs = (t0, x, n, spread, seed) => { for (let i = 0; i < n; i++) { const q = Math.sin((seed + i) * 91.7) * 0.5 + 0.5, q2 = Math.sin((seed + i) * 37.3) * 0.5 + 0.5; puffs.push([t0 + i * 0.015, x - q * spread, 0.18 + q2 * 0.35, 0.3 + (q2 - 0.5) * 1.2, 0.28 + q * 0.22]); } };
  addPuffs(tL, xL + 0.4, 6, 1.4, 1);
  for (let t = tL + 0.12, i = 0; t < tS - 0.25; t += 0.11, i++) { const x = P(t)[0], v = (P(t + 0.01)[0] - x) / 0.01; if (v > 0.9) addPuffs(t, x - 0.2, 1, 0.3, 10 + i); }

  function frame(t) {
    const f = Math.min(N, Math.round(t * fps)), p = poseAt(t), s = sp[f], [x, yRaw, z] = P(t), group = new THREE.Group();
    // overlapping action on top of the keys: flailing in the fall, a giddy wave on the slide, little kicks
    const fl = sm(1.08, 1.2, t) * (1 - sm(tL - 0.08, tL, t)), wv = sm(tL + 0.3, tL + 0.5, t) * (1 - sm(tS - 0.2, tS, t));
    const aR = p.aR + s.arm + 0.4 * fl * Math.sin(t * 24) + 0.22 * wv * Math.sin(t * 10), aL = p.aL + s.arm + 0.4 * fl * Math.sin(t * 24 + 2.1) + 0.22 * wv * Math.sin(t * 10 + 2.6);
    const foot = p.sit > 0.5 ? 0 : undefined;
    const o = { style, dot, liveLegs: true, face: faceAt(t), gaze: [p.gx, p.gy], arms: [{ raise: aR, forward: p.fR, bend: p.bR }, { raise: aL, forward: p.fL, bend: p.bL }],
      legs: [{ lift: p.lf0 + 0.12 * wv * Math.sin(t * 14), knee: p.kn0, foot }, { lift: p.lf1 + 0.12 * wv * Math.sin(t * 14 + Math.PI), knee: p.kn1, foot }],
      bow: p.bow + s.bow, twist: p.tw, sway: p.sw, headTilt: p.hT + s.head, headYaw: p.hY, headRoll: p.hR + s.roll,
      fx: [...(t > 0.98 && t < 1.4 ? ["bang"] : []), ...(t > 1.25 && t < tL ? ["drop"] : []), ...(t > tS + 0.3 ? ["sparkle"] : [])] };
    const mk = m.buildMakeyMake(o); mk.children[0].position.y = -1.18 * p.sit;
    // squash on landing, a small rebound hop, stretch while falling fast
    const dt = t - tL, imp = dt >= 0 ? Math.exp(-dt * 11) * Math.cos(dt * 28) : 0, vy = t > tA && t < tL ? g * (t - tA) : 0;
    const hop = dt > 0.05 && dt < 0.3 ? 0.3 * Math.sin((Math.PI * (dt - 0.05)) / 0.25) : 0, y = yRaw + hop, sy = 1 - 0.24 * imp + 0.05 * clamp(vy / 15), sxz = 1 + 0.13 * imp - 0.025 * clamp(vy / 15);
    mk.scale.set(sxz, sy, sxz); mk.position.set(x, y, z);
    // spin: fast out of the bottom, slowing into his final heading; a top's wobble while he spins
    const us = clamp(t / 1.3), spinVel = 2.5 * (1 - us) ** 1.5;
    mk.rotation.set(0, TURN - SPIN * (1 - us) ** 2.5 + (t > tL ? 0.06 * Math.sin(t * 7) * (1 - sm(tS, tS + 0.3, t)) : 0), 0.14 * (1 - us) * Math.sin(t * 9));
    group.add(mk);
    if (spinVel > 0.15) for (const [hy, rr, ph] of [[0.7, 1.75, 0], [2.0, 2.05, 2.1], [3.3, 1.6, 4.2]]) { // swirl rings that spin with him and shrink as he slows
      const ring = M.ring(rr, Math.min(2.6, spinVel * 1.6)); ring.rotation.set(Math.PI / 2, 0, 0); const holder = M.tag(new THREE.Group()); holder.add(ring);
      holder.position.set(x, y + hy * sy - 1.18 * p.sit, z); holder.rotation.set(0.12 * Math.sin(t * 9 + ph), mk.rotation.y + ph, 0); group.add(holder); }
    if (dt >= 0 && dt < 0.3) M.impact(group, xL, 0.15, 0.6, dt / 0.3);
    for (const [t0, px, py, pz, pr] of puffs) { const k = (t - t0) / 0.55; if (k <= 0 || k >= 1) continue; const pf = M.puff(pr * Math.sin(Math.PI * Math.pow(k, 0.6))); pf.position.set(px - k * 0.25, py + k * 0.35, pz); group.add(pf); }
    const v = t > tL && t < tS ? (P(t + 0.01)[0] - P(t)[0]) / 0.01 : 0;
    if (v > 0.8) for (const [hy, l0, off] of [[0.35, 1.0, 0], [0.9, 1.5, 0.25], [1.55, 0.8, 0.5]]) { const st = M.stroke(Math.min(2.2, l0 * v * 0.28), 0.05, 0.02); st.position.set(x - 1.6 - off, hy, 0.2); st.rotation.set(0, 0, Math.PI / 2); group.add(st); }
    if (t > tA) { const hgt = Math.max(0, y); group.add(M.shadow(x + 0.35 * p.sit, z, 1.5 * (1 - clamp(hgt / 8) * 0.5) * (1 + 0.25 * p.sit), 0.28 * clamp(1 - hgt / 5) * sm(tA, tA + 0.25, t))); }
    return group;
  }
  return { T, events: { land: tL, stop: tS }, frame };
}
