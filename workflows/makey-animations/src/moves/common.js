// The motion kit every move shares (runs in the page). DESIGN.md § 9 of the fusion workflow is the reference:
// pose to pose through Hermite curves, follow-through on damped springs driven by Makey's own acceleration, eyes that
// tween lid curve to lid curve (shapes swap behind a blink), and white world marks with the model's ink line.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

/** keys: [[t, {param: value, …}], …] (same params in every key) → poseAt(t). Cardinal Hermite: velocity carries through each key. */
export function hermite(KEYS, tension = 0.8) {
  return (t) => {
    let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
    const [t1, p1] = KEYS[i], [t2, p2] = KEYS[i + 1], [t0, p0] = KEYS[Math.max(0, i - 1)], [t3, p3] = KEYS[Math.min(KEYS.length - 1, i + 2)];
    const u = clamp((t - t1) / (t2 - t1)), h = t2 - t1, u2 = u * u, u3 = u2 * u, out = {};
    for (const k of Object.keys(p1)) { const m1 = ((p2[k] - p0[k]) / Math.max(1e-6, t2 - t0)) * h * tension, m2 = ((p3[k] - p1[k]) / Math.max(1e-6, t3 - t1)) * h * tension;
      out[k] = (2 * u3 - 3 * u2 + 1) * p1[k] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[k] + (u3 - u2) * m2; }
    return out;
  };
}

/** Eye expressions over time. FK: [[t, faceName], …]; faces: name → eye spec (LIDS entries or custom); pops: [[t, amount, width]]. */
export function faceTrack(FK, faces, pops = []) {
  const blend = (a, b, k) => ({ sc: lerp(a.sc || 1, b.sc || 1, k), sy: lerp(a.sy || 1, b.sy || 1, k), sx: lerp(a.sx || 1, b.sx || 1, k), rot: lerp(a.rot || 0, b.rot || 0, k),
    top: (u, x) => lerp(a.top ? a.top(u, x) : 1.3, b.top ? b.top(u, x) : 1.3, k), bot: (u, x) => lerp(a.bot ? a.bot(u, x) : -1.3, b.bot ? b.bot(u, x) : -1.3, k) });
  return (t) => {
    let i = 0; while (i < FK.length - 2 && t > FK[i + 1][0]) i++;
    const [t1, f1] = FK[i], [t2, f2] = FK[i + 1], k = sm(t1, t2, t), a = faces[f1], c = faces[f2];
    if (!a || !c) throw new Error(`unknown face "${!a ? f1 : f2}"`);
    const f = a === c ? { ...a } : a.shape || c.shape ? { ...(k < 0.5 ? a : c) } : blend(a, c, k);
    if (a !== c && (a.shape || c.shape)) f.sy = (f.sy || 1) * Math.max(0.08, Math.abs(Math.cos(Math.PI * k))); // blink through the swap
    let pop = 0; for (const [tt, amt, w = 0.12] of pops) pop += amt * Math.max(0, 1 - Math.abs(t - tt) / w);       // eyes pop wide on a new feeling
    f.sc = (f.sc || 1) * (1 + pop);
    return f;
  };
}
export const SQUEEZE = { sc: 1.12, sy: 0.55, top: () => 0.16, bot: () => -0.16 }; // eyes squeezed shut on an impact

/** A damped spring; step(target, dt) integrates in 8 substeps. */
export const spring = (w, z) => ({ x: 0, v: 0, step(target, dt) { for (let i = 0; i < 8; i++) { const h = dt / 8; this.v += (w * w * (target - this.x) - 2 * z * w * this.v) * h; this.x += this.v * h; } return this.x; } });

/** Follow-through for a root path P(t) → [x, y, z]: per frame { head, arm, bow, roll } offsets. */
export function followThrough(P, N, fps, gains = {}) {
  const g = { head: 0.006, arm: 0.012, bow: 0.02, roll: 0.012, ...gains }, h = 1 / fps, cap = (v, c) => clamp(v, -c, c);
  const sH = spring(13, 0.3), sA = spring(10, 0.28), sB = spring(9, 0.35), sR = spring(11, 0.3), out = [];
  for (let f = 0; f < N; f++) { const t = f / fps, a = P(t - h), c = P(t), d = P(t + h), ax = (a[0] - 2 * c[0] + d[0]) / (h * h), ay = (a[1] - 2 * c[1] + d[1]) / (h * h);
    out.push({ head: sH.step(cap(ay * g.head, 0.45), h), arm: sA.step(cap(-ay * g.arm, 0.9), h), bow: sB.step(cap(-ax * g.bow, 0.3), h), roll: sR.step(cap(-ax * g.roll, 0.2), h) }); }
  return out;
}

/** White world marks with the model's ink line; every mark is tagged userData.em (kept out of the brush outline). */
export function marks(THREE, K) {
  const W = K.flat(K.MK.white, K.MK.whiteShade), TL = 0.025;
  const tag = (o) => { o.userData.em = true; return o; };
  return {
    W, TL, tag,
    stroke: (len, r0 = 0.06, r1 = 0.03) => tag(K.part(K.stroke(len, r0, r1), W, TL)),
    ring: (r, span, tube = 0.05) => tag(K.part(K.arc(r, span, tube), W, TL)),
    puff: (rr) => { const p = K.part(new THREE.SphereGeometry(1, 18, 12), W, (TL / Math.max(rr, 0.02)) * 0.9); p.scale.setScalar(rr); return tag(p); },
    /** impact strokes bursting from (x, y) in the picture plane; k 0→1 over the burst */
    impact: (group, x, y, z, k, n = 7, rIn = 1.1, spread = 1.3, len = 0.7) => { for (let i = 0; i < n; i++) { const a = Math.PI * (0.12 + (i / (n - 1)) * 0.76), r0 = rIn + k * spread, l = len * Math.sin(Math.PI * Math.min(1, k * 1.4 + 0.05)); if (l <= 0.02) continue;
      const st = tag(K.part(K.stroke(l, 0.07, 0.035), W, TL)); st.position.set(x + Math.cos(a) * r0, y + Math.sin(a) * r0 * 0.75, z); st.rotation.set(0, 0, a - Math.PI / 2); group.add(st); } },
    /** a soft indigo contact shadow on the floor (y = 0) */
    shadow: (x, z, sx, op) => { const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0x14143a, transparent: true, opacity: op, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.scale.set(sx, 0.7, 1); sh.position.set(x, 0.005, z); return tag(sh); },
  };
}
