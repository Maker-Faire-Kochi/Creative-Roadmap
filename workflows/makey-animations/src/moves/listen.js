// listen (2026-12-21, for the Week 1 challenge motion poster "Capture the conversation"; picked by a random string from
// four: slide then listen, catch the flying balloons, hop onto balloons rising from the letters, rocket landing into
// listen). Makey rockets in as in `rocket` (a fifth quicker: the climb, the loop, the hover, the jets sputter, the drop
// onto the letters). Then a conversation starts round him: empty comic speech balloons pop in, right, left, right, their
// tails pointing out to speakers off the card. He turns to each one and listens (a gripper cupped at the side of his
// head, head tipped, white sound-wave arcs pulsing on that side). On the third he gets an idea ("!"), flings his arm out
// and the balloons zip into his gripper: he holds the captured conversation up as one small balloon (impact strokes,
// star eyes), then looks at the viewer. The balloons are white with the ink line and hold no words.
// World units: his height ≈ 4.1; he lands with his feet at (0, 0) (a card puts that on top of the letters).
// The balloons stay below y ≈ 3.6 at |x| > 1.5 so they clear the card's label and logo.
import { clamp, sm, lerp, hermite, faceTrack, SQUEEZE, followThrough, marks } from "./common.js";

const Q = 0.8; // the rocket's flight, a fifth quicker
export const meta = { name: "listen", seconds: 7.5, view: { VH: 15, CY: 1.5 }, events: ["launch", "loop", "cut", "land", "b1", "b2", "b3", "capture", "caught"] };

export function create({ THREE, m, K, style, fps, dot }) {
  const T = meta.seconds, N = Math.round(T * fps);
  const tLoop0 = 1.2 * Q, tLoop1 = 1.95 * Q, tC = 2.9 * Q, yC = 1.1, g = 30, tL = tC + Math.sqrt((2 * yC) / g);
  const b1 = 3.1, b2 = 3.8, b3 = 4.5, tCap = 5.15, tGot = 5.5, tLook = 6.2;
  // ---- the flight (rocket.js, times × Q) ----
  const FLY = hermite([
    // kept near x = 0 and the loop lower than the rocket's, so his arms and flames stay in the gap between the label and the logo
    [-0.3 * Q, { x: -0.2, y: -26 }], [0, { x: -0.18, y: -17 }], [0.42 * Q, { x: -0.12, y: -6 }], [0.85 * Q, { x: -0.05, y: -0.9 }], [1.2 * Q, { x: 0.05, y: 0.15 }],
    [1.55 * Q, { x: 0.15, y: 0.25 }], [1.9 * Q, { x: 0.25, y: 0.05 }], [2.25 * Q, { x: 0.15, y: 0.7 }], [2.6 * Q, { x: 0.05, y: 1.0 }], [tC, { x: 0, y: yC }], [tC + 0.3, { x: 0, y: yC }],
  ], 0.85);
  const P = (t) => { if (t < tC) { const q = FLY(t); return [q.x, q.y + (t > 2.45 * Q ? 0.08 * Math.sin((t - 2.45 * Q) * 14) * sm(2.45 * Q, 2.6 * Q, t) : 0), 0]; }
    if (t < tL) return [0, yC - 0.5 * g * (t - tC) ** 2, 0]; return [0, 0, 0]; };
  const vel = (t) => { const a = P(t - 0.01), b = P(t + 0.01); return [(b[0] - a[0]) / 0.02, (b[1] - a[1]) / 0.02]; };
  const spin = (t) => { const k = clamp((t - tLoop0) / (tLoop1 - tLoop0)); return -Math.PI * 2 * (k * k * (3 - 2 * k)); };
  const jet = (t) => (t < tLoop1 ? 1 : t < 2.6 * Q ? lerp(1.45, 0.75, sm(2.0 * Q, 2.6 * Q, t)) : t < tC ? 0.7 : t < tC + 0.12 ? 0.35 * (Math.sin(t * 90) > 0 ? 1 : 0.2) : 0);

  // ---- key poses: aR/fR/bR/bzR = arms[0] (his right, viewer's left), aL… = arms[1]; ry turns his whole body ----
  const S = (o) => ({ aR: 2.9, aL: 2.9, fR: 0.1, fL: 0.1, bR: 0.1, bL: 0.1, bzR: 0, bzL: 0, lf0: 0.05, kn0: 0.05, lf1: 0.05, kn1: 0.05, hT: -0.25, hY: 0, hR: 0, gx: 0, gy: 0.6, bow: 0, tw: 0, sw: 0, rz: 0, ry: -0.15, ...o });
  // listening to the viewer's right / left: the listen pose of the pose library (a gripper cupped by his head), mirrored
  const LR = S({ aR: 0.35, fR: 0.4, bR: 0.9, bzR: 0, aL: 1.75, fL: 0, bL: 0, bzL: 2.25, lf0: 0, kn0: 0, lf1: 0.1, kn1: 0.25, hT: 0.02, hY: 0.06, hR: 0.2, gx: 0.55, gy: 0.05, bow: 0.1, sw: -0.1, ry: 0.08 });
  const LL = S({ aR: 1.75, fR: 0, bR: 0, bzR: 2.25, aL: 0.35, fL: 0.4, bL: 0.9, bzL: 0, lf0: 0.1, kn0: 0.25, lf1: 0, kn1: 0, hT: 0.02, hY: -0.14, hR: -0.22, gx: -0.5, gy: 0.05, bow: 0.1, sw: 0.1, ry: -0.08 });
  const REACH = S({ aR: 1.45, fR: 0.1, bR: 0.05, bzR: 0, aL: 0.9, fL: 0.2, bL: 0.4, bzL: 0, lf0: 0, kn0: 0, lf1: 0, kn1: 0, hT: 0.05, hY: -0.3, hR: -0.08, gx: -0.55, gy: 0.05, bow: -0.05, sw: 0.06, ry: -0.2 });
  const HOLD = S({ aR: 1.7, fR: 0.15, bR: 0.35, bzR: 0, aL: 0.55, fL: 0.1, bL: 0.2, bzL: -1.6, lf0: 0, kn0: 0, lf1: 0, kn1: 0, hT: -0.05, hY: -0.25, hR: -0.06, gx: -0.5, gy: 0.2, bow: -0.06, sw: 0.04, ry: -0.12 });
  const VIEW = { ...HOLD, hY: 0, hR: 0.06, gx: 0, gy: 0.1, ry: 0.02 };
  const KEYS = [
    [0, S({})],
    [1.1 * Q, S({ aR: 3.0, aL: 3.0 })],
    [1.6 * Q, S({ aR: 2.6, aL: 2.6, lf0: 0.5, kn0: 0.8, lf1: 0.5, kn1: 0.8, hT: 0, gy: 0.2 })],
    [2.15 * Q, S({ aR: 1.5, aL: 1.5, fR: 0, fL: 0, bR: 0.3, bL: 0.3, bzR: 0.3, bzL: 0.3, lf0: 0.2, kn0: 0.4, lf1: 0.15, kn1: 0.35, hT: 0.2, gx: 0.1, gy: -0.5, rz: -0.25 })],
    [2.6 * Q, S({ aR: 1.3, aL: 1.35, fR: 0.15, fL: 0.15, bR: 0.45, bL: 0.45, lf0: 0.15, kn0: 0.3, lf1: 0.1, kn1: 0.25, hT: 0.35, gx: 0, gy: -0.75 })],
    [tC - 0.05, S({ aR: 1.3, aL: 1.35, fR: 0.15, fL: 0.15, bR: 0.45, bL: 0.45, lf0: 0.15, kn0: 0.3, lf1: 0.1, kn1: 0.25, hT: 0.3, gx: 0, gy: -0.7 })],
    [tC + 0.1, S({ aR: 2.5, aL: 2.4, fR: 0.15, fL: 0.15, bR: 0.2, bL: 0.2, lf0: 0.3, kn0: 0.5, lf1: 0.3, kn1: 0.5, hT: -0.1, gx: 0, gy: 0.3 })],
    [tL, S({ aR: 2.6, aL: 2.6, fR: 0.15, fL: 0.15, bR: 0.25, bL: 0.25, lf0: 0, kn0: 0, lf1: 0, kn1: 0, hT: 0.2, gx: 0, gy: -0.4, bow: 0.1 })],
    [tL + 0.35, S({ aR: 0.8, aL: 0.8, fR: 0.2, fL: 0.2, bR: 0.4, bL: 0.4, lf0: 0, kn0: 0, lf1: 0, kn1: 0, hT: -0.05, gx: 0, gy: 0.1, ry: 0 })],
    [b1 + 0.18, LR], [b2 - 0.02, LR], [b2 + 0.22, LL], [b3 - 0.02, LL], [b3 + 0.22, LR], [tCap - 0.08, LR],
    [tCap + 0.12, REACH], [tGot + 0.12, HOLD], [tLook - 0.2, HOLD], [tLook + 0.15, VIEW], [T, VIEW],
  ];
  const poseAt = hermite(KEYS), L = K.LIDS;
  const ATT = { sc: 1.16, sy: 1.06 }; // attentive: eyes wide open, gaze toward the talk
  const faceAt = faceTrack([[0, "focused"], [tLoop0 - 0.1, "focused"], [tLoop0 + 0.05, "joy"], [tLoop1, "joy"], [2.2 * Q, "focused"], [tC - 0.02, "focused"], [tC + 0.06, "surprised"], [tL - 0.02, "surprised"],
    [tL + 0.04, "squeeze"], [tL + 0.14, "squeeze"], [tL + 0.34, "happy"], [b1 - 0.05, "happy"], [b1 + 0.1, "att"], [tCap - 0.12, "att"], [tCap - 0.02, "surprised"], [tGot, "surprised"],
    [tGot + 0.08, "squeeze"], [tGot + 0.16, "squeeze"], [tGot + 0.34, "starry"], [tLook, "starry"], [tLook + 0.25, "joy"], [T, "joy"]],
    { focused: L.focused, joy: L.joy, surprised: L.surprised, squeeze: SQUEEZE, starry: L.starry, happy: L.happy, att: ATT },
    [[tC + 0.08, 0.22], [b1 + 0.05, 0.2], [b2 + 0.05, 0.18], [b3 + 0.05, 0.18], [tCap - 0.05, 0.22], [tLook + 0.2, 0.1]]);
  const sp = followThrough(P, N + 1, fps, { head: 0.003, arm: 0.004, bow: 0.006, roll: 0.004 });
  m.buildMakeyMake({ style, dot });
  const M = marks(THREE, K), grey = K.flat("#c9c9c2", "#9a9a92"), yel = K.flat("#fdc902", "#d9a400"), red = K.flat(K.MK.red, K.MK.redShade), PIV = 2.0;
  const flame = (len, w, mat, z) => { const pts = [[-w, 0], [-w * 0.92, -len * 0.3], [-w * 0.55, -len * 0.62], [-w * 0.12, -len * 0.9], [0, -len], [w * 0.12, -len * 0.9], [w * 0.55, -len * 0.62], [w * 0.92, -len * 0.3], [w, 0], [0, w * 0.35]];
    const f = M.tag(K.part(K.flatShape(pts, 0.06), mat, 0.02)); f.position.z = z; return f; };
  const angle = (t) => { const [vx, vy] = vel(t), follow = 1 - sm(1.05 * Q, 1.3 * Q, t), lean = t < tC ? -Math.atan2(vx, Math.max(vy, 0.5)) * 0.7 : 0; return clamp(lean, -0.9, 0.9) * follow + spin(t) + poseAt(t).rz * sm(1.9 * Q, 2.1 * Q, t); };
  const exhaust = (t) => { const [x, y] = P(t), a = angle(t), d = PIV + 1.0; return [x + Math.sin(a) * d, y + PIV - Math.cos(a) * d]; };
  const puffs = []; for (let t0 = 0, i = 0; t0 < tC + 0.1; t0 += 0.045, i++) { if (jet(t0) < 0.3) continue; const q = Math.sin(i * 91.7) * 0.5 + 0.5, q2 = Math.sin(i * 37.3) * 0.5 + 0.5, [ex, ey] = exhaust(t0);
    puffs.push([t0, ex + (q - 0.5) * 0.4, ey, (q2 - 0.5) * 0.6, 0.2 + q * 0.18 * jet(t0), 0.3 + q2 * 0.12]); }
  for (let i = 0; i < 5; i++) { const q = Math.sin((i + 40) * 91.7) * 0.5 + 0.5; puffs.push([tC + 0.04 + i * 0.03, (i - 2) * 0.28, yC - 0.3 - q * 0.3, 0.2, 0.2 + q * 0.12, 0.45]); }

  // ---- the speech balloons: white, ink line, no words; the tail points out to a speaker off the card ----
  const balloonGeo = (rx, ry, ta) => { const pts = [], d = 0.3, n = 44; for (let i = 0; i <= n; i++) { const a = ta + d + (i / n) * (Math.PI * 2 - 2 * d); pts.push([Math.cos(a) * rx, Math.sin(a) * ry]); }
    const bx = Math.cos(ta) * rx, by = Math.sin(ta) * ry; pts.push([bx * 1.62 + Math.sin(ta) * 0.12, by * 1.9 - Math.cos(ta) * 0.05]); return K.flatShape(pts, 0.07); };
  const BAL = [ // [t in, x, y, rx, ry, tail angle, tilt]
    [b1, 3.15, 2.55, 0.95, 0.64, -0.55, -0.06],
    [b2, -3.1, 2.85, 1.0, 0.66, Math.PI + 0.5, 0.05],
    [b3, 3.0, 1.05, 0.8, 0.54, -0.35, 0.08],
  ].map(([t0, x, y, rx, ry, ta, rz]) => ({ t0, x, y, rz, mesh: M.tag(K.part(balloonGeo(rx, ry, ta), M.W, 0.03)) }));
  const caught = M.tag(K.part(balloonGeo(0.8, 0.54, -Math.PI / 2 - 0.45), M.W, 0.03));
  const easeOutBack = (k, s = 1.7) => { const u = k - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
  const side = (t) => (t < b2 + 0.1 ? 1 : t < b3 + 0.1 ? -1 : 1); // which side he listens to

  function frame(t) {
    const f = Math.min(N, Math.max(0, Math.round(t * fps))), p = poseAt(t), s = sp[f], [x, y] = P(t), group = new THREE.Group(), dt = t - tL;
    const crouch = dt >= 0 ? 0.8 * Math.exp(-dt * 5) * Math.cos(dt * 9) : 0, kick = t > tC && t < tL ? 0.2 * Math.sin(t * 30) : 0;
    const nod = t > b1 && t < tCap - 0.1 ? 0.05 * Math.sin((t - b1) * 9) : 0; // he nods along while he listens
    const bob = t > tGot + 0.3 ? 0.06 * Math.sin((t - tGot) * 5) : 0;           // the held balloon bobs a little
    const o = { style, dot, liveLegs: true, face: faceAt(t), gaze: [p.gx, p.gy], crouch: Math.max(0, crouch),
      arms: [{ raise: p.aR + s.arm + bob, forward: p.fR, bend: p.bR, bendZ: p.bzR }, { raise: p.aL + s.arm, forward: p.fL, bend: p.bL, bendZ: p.bzL }],
      legs: [{ lift: p.lf0 + kick, knee: p.kn0 }, { lift: p.lf1 - kick, knee: p.kn1 }],
      bow: p.bow + s.bow, twist: p.tw, sway: p.sw, headTilt: p.hT + s.head + nod, headYaw: p.hY, headRoll: p.hR + s.roll,
      fx: [...(t > tC + 0.02 && t < tL + 0.15 ? ["bang"] : []), ...(t > tCap - 0.08 && t < tCap + 0.35 ? ["bang"] : []), ...(t > tGot + 0.3 ? ["sparkle"] : [])] };
    const mk = m.buildMakeyMake(o), imp = dt >= 0 ? Math.exp(-dt * 10) * Math.cos(dt * 26) : 0, vy = t > tC && t < tL ? g * (t - tC) : 0;
    mk.scale.set(1 + 0.1 * imp - 0.03 * clamp(vy / 8), 1 - 0.16 * imp + 0.06 * clamp(vy / 8), 1 + 0.1 * imp);
    mk.rotation.y = p.ry;
    const j = jet(t);
    if (j > 0.02) for (const [sd, ph] of [[-1, 0], [1, 2.3]]) { const fl = 1 + 0.18 * Math.sin(t * 47 + ph) + 0.1 * Math.sin(t * 83 + ph * 2), len = 1.5 * j * fl, w = 0.34 + 0.06 * j;
      const jg = M.tag(new THREE.Group()); jg.position.set(sd * 0.55, -0.04, 0.1); jg.add(flame(len, w, yel, 0)); jg.add(flame(len * 0.58, w * 0.55, red, 0.07)); mk.add(jg); }
    const piv = new THREE.Group(); piv.position.set(x, y + PIV, 0); piv.rotation.z = angle(t); mk.position.set(0, -PIV, 0); piv.add(mk); group.add(piv);
    for (const [t0, px, py, drift, pr, life] of puffs) { const k = (t - t0) / life; if (k <= 0 || k >= 1) continue; const rr = Math.max(0.02, pr * (0.7 + 1.1 * k) * Math.sin(Math.PI * Math.pow(k, 0.55))), pf = M.tag(K.part(new THREE.SphereGeometry(1, 18, 12), grey, (M.TL / rr) * 0.9)); pf.scale.setScalar(rr); pf.position.set(px + drift * k, py - 0.5 * k, -0.4); group.add(pf); }
    if (dt >= 0 && dt < 0.3) M.impact(group, 0, 0.1, 0.6, dt / 0.3, 7, 1.3, 1.2, 0.6);
    if (t > 2.0 * Q) group.add(M.shadow(x, 0, 1.4 * (0.6 + 0.4 * clamp(1 - y / 6)), 0.28 * clamp(1 - y / 4) * sm(2.0 * Q, 2.3 * Q, t)));

    // where his gripper (arms[0]) is: the balloons fly to it and the caught one sits in it
    group.updateMatrixWorld(true); const grips = []; mk.traverse((q) => { if (q.name === "grip") grips.push(q); });
    const gp = grips[0] ? grips[0].localToWorld(new THREE.Vector3(0, -0.25, 0)) : new THREE.Vector3(-3, 2.6, 0);
    BAL.forEach((b, i) => { const k = (t - b.t0) / 0.3; if (k <= 0) return; const fly = clamp((t - tCap - i * 0.06) / 0.3); if (fly >= 1) return;
      const e = fly * fly, sc = Math.max(0.02, easeOutBack(Math.min(1, k)) * lerp(1, 0.2, e)), wob = 0.04 * Math.sin((t - b.t0) * 4 + i * 2);
      b.mesh.scale.setScalar(sc); b.mesh.position.set(lerp(b.x, gp.x, e), lerp(b.y + wob, gp.y + 0.4, e), 0.5); b.mesh.rotation.set(0, 0, b.rz + e * 2.5 * (i % 2 ? -1 : 1)); group.add(b.mesh);
      if (fly > 0.05) for (const [dy, l] of [[0.25, 0.7], [-0.2, 0.5]]) { const dx = gp.x - b.x, dyy = gp.y + 0.4 - b.y, a = Math.atan2(dyy, dx), st = M.stroke(l * (1 - e * 0.6), 0.045, 0.02), px = b.mesh.position.x, py = b.mesh.position.y; // speed strokes trail it
        st.position.set(px - Math.cos(a) * 0.5 * sc - Math.sin(a) * dy * sc, py - Math.sin(a) * 0.5 * sc + Math.cos(a) * dy * sc, 0.4); st.rotation.set(0, 0, a + Math.PI / 2); group.add(st); } });
    if (t > tGot - 0.06) { const k = clamp((t - tGot + 0.06) / 0.32), sc = easeOutBack(k, 2.2); caught.scale.setScalar(Math.max(0.02, sc)); caught.position.set(gp.x + 0.15, gp.y + 0.7 + 0.04 * Math.sin(t * 5), 0.55); caught.rotation.set(0, 0, 0.12 + 0.05 * Math.sin(t * 3.3)); group.add(caught); }
    if (t > tGot && t < tGot + 0.3) M.impact(group, gp.x + 0.15, gp.y + 0.8, 0.6, (t - tGot) / 0.3, 7, 0.7, 0.6, 0.38);
    // sound waves: three arcs that pulse out from the side of his head he listens with
    if (t > b1 + 0.1 && t < tCap - 0.05) { const sd = side(t), sw = t - (sd > 0 ? (t < b2 ? b1 : b3) : b2) - 0.1, hx = x + sd * 1.45, hy = 3.5;
      if (sw > 0.08) for (let i = 0; i < 3; i++) { const ph = ((t - b1) * 2.4 - i * 0.22) % 1; if (ph < 0 || ph > 0.62) continue; const arc = M.ring(0.38 + i * 0.28, 1.2, 0.07 - i * 0.008); arc.position.set(hx, hy + (sd > 0 ? -0.05 : 0.05), 0.4); arc.rotation.set(0, 0, sd > 0 ? 0 : Math.PI); arc.scale.setScalar(0.85 + 0.25 * ph); group.add(arc); } }
    return group;
  }
  return { T, events: { launch: 0, loop: tLoop0, cut: tC, land: tL, b1, b2, b3, capture: tCap, caught: tGot }, frame };
}
