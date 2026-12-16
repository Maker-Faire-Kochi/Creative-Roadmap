// parachute (2026-12-16, for the Who is Makey CTA): Makey drifts down from above the frame under a red and white
// canopy, swaying like a pendulum, legs kicking; he looks down, flares his legs, lands in a deep squat (squash,
// impact strokes, dust), eyes squeezed; star eyes; he lets go and a gust carries the canopy off; then he turns and
// points down to his left (the viewer's right, where a CTA puts the QR), arm straight, and holds it.
// World units: his height ≈ 4.1; he lands with his feet at (0, 0).
import { clamp, sm, lerp, hermite, faceTrack, SQUEEZE, followThrough, marks } from "./common.js";

export const meta = { name: "parachute", seconds: 6, view: { VH: 14, CY: 5.2 }, events: ["land", "release", "point"] };

export function create({ THREE, m, K, style, fps, dot }) {
  const T = meta.seconds, N = Math.round(T * fps), tL = 2.1, tR = tL + 0.5, tP = 2.95, y0 = 10.5, hP = 7.2; // hP: canopy rim above his feet
  const P = (t) => { if (t >= tL) return [0, 0, 0]; const u = t / tL; return [0.5 * (1 - u) ** 1.2 * Math.sin(2.0 * t + 0.3), y0 * (1 - u), 0]; };
  const swing = (t) => 0.2 * Math.sin(2.6 * t + 0.5) * (1 - sm(tL - 0.6, tL, t));                               // pendulum, still at touchdown
  const KEYS = [
    [0.0, { aR: 2.72, aL: 2.72, fR: 0.12, fL: 0.12, bR: 0.15, bL: 0.15, bzR: 0.12, bzL: 0.12, lf0: 0.15, kn0: 0.35, lf1: 0.1, kn1: 0.3, hT: -0.12, hY: 0, hR: 0, gx: 0, gy: 0.1, bow: 0, tw: 0 }],
    [1.3, { aR: 2.72, aL: 2.72, fR: 0.12, fL: 0.12, bR: 0.15, bL: 0.15, bzR: 0.12, bzL: 0.12, lf0: 0.15, kn0: 0.35, lf1: 0.1, kn1: 0.3, hT: 0.0, hY: 0.1, hR: 0.04, gx: 0.1, gy: -0.2, bow: 0, tw: 0 }],
    [tL - 0.25, { aR: 2.7, aL: 2.7, fR: 0.15, fL: 0.15, bR: 0.2, bL: 0.2, bzR: 0.1, bzL: 0.1, lf0: 0.35, kn0: 0.55, lf1: 0.35, kn1: 0.55, hT: 0.3, hY: 0, hR: 0, gx: 0, gy: -0.7, bow: 0.05, tw: 0 }],
    [tL, { aR: 2.6, aL: 2.6, fR: 0.15, fL: 0.15, bR: 0.25, bL: 0.25, bzR: 0.1, bzL: 0.1, lf0: 0.0, kn0: 0.0, lf1: 0.0, kn1: 0.0, hT: 0.2, hY: 0, hR: 0, gx: 0, gy: -0.4, bow: 0.1, tw: 0 }],
    [tR, { aR: 2.75, aL: 2.75, fR: 0.1, fL: 0.1, bR: 0.15, bL: 0.15, bzR: 0.2, bzL: 0.2, lf0: 0.0, kn0: 0.0, lf1: 0.0, kn1: 0.0, hT: -0.15, hY: 0, hR: 0, gx: 0, gy: 0.15, bow: -0.06, tw: 0 }],
    [tR + 0.2, { aR: 1.2, aL: 1.3, fR: 0.2, fL: 0.2, bR: 0.4, bL: 0.4, bzR: 0, bzL: 0, lf0: 0.0, kn0: 0.0, lf1: 0.0, kn1: 0.0, hT: -0.05, hY: -0.15, hR: 0, gx: -0.35, gy: 0.3, bow: 0, tw: 0 }], // watches the canopy fly off
    [tP + 0.3, { aR: 0.3, aL: 0.42, fR: 0.1, fL: 0.12, bR: 0.3, bL: 0.0, bzR: 0, bzL: 0, lf0: 0.0, kn0: 0.0, lf1: 0.25, kn1: 0.3, hT: 0.3, hY: 0.02, hR: 0.08, gx: 0.4, gy: -0.7, bow: 0.1, tw: 0.08 }],
    [T, { aR: 0.3, aL: 0.42, fR: 0.1, fL: 0.12, bR: 0.3, bL: 0.0, bzR: 0, bzL: 0, lf0: 0.0, kn0: 0.0, lf1: 0.25, kn1: 0.3, hT: 0.3, hY: 0.02, hR: 0.08, gx: 0.4, gy: -0.7, bow: 0.1, tw: 0.08 }],
  ];
  const poseAt = hermite(KEYS), L = K.LIDS;
  const faceAt = faceTrack([[0, "happy"], [1.3, "happy"], [tL - 0.3, "surprised"], [tL - 0.02, "surprised"], [tL + 0.04, "squeeze"], [tL + 0.16, "squeeze"], [tL + 0.36, "starry"], [tP, "starry"], [tP + 0.2, "happy"], [T, "happy"]],
    { happy: L.happy, surprised: L.surprised, squeeze: SQUEEZE, starry: L.starry }, [[tL - 0.28, 0.16], [tP + 0.22, 0.1]]);
  const sp = followThrough(P, N + 1, fps, { head: 0.004, arm: 0.004 });
  m.buildMakeyMake({ style, dot });
  const M = marks(THREE, K), red = K.flat(K.MK.red, K.MK.redShade), white = K.flat(K.MK.white, K.MK.whiteShade), ink = new THREE.MeshBasicMaterial({ color: K.MK.ink });
  // the canopy: ten gores, red and white, a flattened dome; rim at y = 0 of its own group
  const R = 2.7, TH = Math.PI / 2.15, gores = [];
  for (let i = 0; i < 10; i++) { const geo = new THREE.SphereGeometry(R, 6, 10, (i / 10) * Math.PI * 2, (Math.PI * 2) / 10, 0, TH); geo.scale(1, 0.62, 1); geo.translate(0, -R * Math.cos(TH) * 0.62, 0); gores.push(K.part(geo, i % 2 ? white : red, 0.035)); }
  const rim = [...Array(10)].map((_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 10; return new THREE.Vector3(Math.sin(a) * R * Math.sin(TH), 0, Math.cos(a) * R * Math.sin(TH)); });
  const cord = (a, b) => { const d = b.clone().sub(a), len = d.length(), c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, len, 5), ink); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return M.tag(c); };
  const puffs = []; for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1, q = Math.sin(i * 91.7) * 0.5 + 0.5; puffs.push([tL + i * 0.012, side * (0.9 + q * 1.3), 0.15 + q * 0.3, 0.3 + (q - 0.5), 0.26 + q * 0.2, side]); }

  function frame(t) {
    const f = Math.min(N, Math.round(t * fps)), p = poseAt(t), s = sp[f], [x, y] = P(t), group = new THREE.Group();
    const dangle = 1 - sm(tL - 0.35, tL - 0.1, t), dt = t - tL, pump = 0; // the point is held still
    const crouch = dt >= 0 ? 0.85 * Math.exp(-dt * 5) * Math.cos(dt * 9) : 0;            // a deep squat that springs back
    const o = { style, dot, liveLegs: true, face: faceAt(t), gaze: [p.gx, p.gy], crouch: Math.max(0, crouch),
      arms: [{ raise: p.aR + s.arm, forward: p.fR, bend: p.bR, bendZ: p.bzR }, { raise: p.aL + s.arm + pump, forward: p.fL, bend: p.bL, bendZ: p.bzL }],
      legs: [{ lift: p.lf0 + 0.18 * dangle * Math.sin(t * 5.5), knee: p.kn0 + 0.15 * dangle * (1 + Math.sin(t * 5.5)) }, { lift: p.lf1 + 0.18 * dangle * Math.sin(t * 5.5 + Math.PI), knee: p.kn1 + 0.15 * dangle * (1 + Math.sin(t * 5.5 + Math.PI)) }],
      bow: p.bow + s.bow, twist: p.tw, headTilt: p.hT + s.head, headYaw: p.hY, headRoll: p.hR + s.roll,
      fx: [...(t > tL + 0.3 && t < tP + 0.6 ? ["sparkle"] : []), ...(t > tP + 0.25 ? ["linesR"] : [])] };
    const mk = m.buildMakeyMake(o), imp = dt >= 0 ? Math.exp(-dt * 10) * Math.cos(dt * 26) : 0;
    mk.scale.set(1 + 0.1 * imp, 1 - 0.16 * imp, 1 + 0.1 * imp); mk.rotation.y = lerp(-0.18, 0.12, sm(tR, tP + 0.3, t));
    // the rig: he hangs under the canopy's rim, swinging about it
    const rig = new THREE.Group(); rig.position.set(x, y + hP, 0); rig.rotation.z = swing(t); group.add(rig);
    mk.position.set(0, -hP, 0); rig.add(mk);
    // canopy: rides with him, then sags on touchdown, then a gust lifts it up and away to the upper left
    const cg = M.tag(new THREE.Group()); for (const g of gores) cg.add(g.clone());
    const sag = sm(tL, tL + 0.35, t), gust = clamp((t - tR) / 1.4), breathe = 1 + 0.04 * Math.sin(t * 7);
    cg.scale.set(breathe * (1 + 0.12 * sag), (1 - 0.35 * sag + 0.25 * gust) * (2 - breathe), breathe * (1 + 0.12 * sag));
    const cx = -9 * gust ** 1.6, cy = -1.4 * sag + 10 * gust ** 1.8; cg.position.set(cx, cy, 0); cg.rotation.set(0.3 * gust, 0, 0.18 * sag + 0.9 * gust); rig.add(cg);
    if (t < tR) { // cords from the rim to his grippers while he holds on
      mk.updateMatrixWorld(true); rig.updateMatrixWorld(true); cg.updateMatrixWorld(true);
      const grips = []; mk.traverse((o2) => { if (o2.name === "grip") grips.push(rig.worldToLocal(o2.localToWorld(new THREE.Vector3(0, -0.1, 0)))); });
      for (const [i, pt] of rim.entries()) { const hand = grips[pt.x < 0 ? 0 : 1], a = rig.worldToLocal(cg.localToWorld(pt.clone())); if (hand && Math.abs(pt.x) > 0.6) rig.add(cord(a, hand)); void i; }
    }
    if (dt >= 0 && dt < 0.3) M.impact(group, 0, 0.1, 0.6, dt / 0.3, 7, 1.3, 1.2, 0.6);
    for (const [t0, px, py, pz, pr, side] of puffs) { const k = (t - t0) / 0.6; if (k <= 0 || k >= 1) continue; const pf = M.puff(pr * Math.sin(Math.PI * Math.pow(k, 0.6))); pf.position.set(px + side * k * 0.5, py + k * 0.3, pz); group.add(pf); }
    if (t > tA()) group.add(M.shadow(x, 0, 1.4 * (0.6 + 0.4 * clamp(1 - y / 8)), 0.28 * clamp(1 - y / 7)));
    return group;
  }
  const tA = () => 0.6;
  return { T, events: { land: tL, release: tR, point: tP }, frame };
}
