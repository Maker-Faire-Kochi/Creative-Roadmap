// The coconut scraper + tilting wet grinder, an ILLUSTRATION (not an engineering drawing), built for
// design-system/3d/STANDARD.md: our own procedural geometry (like the beam kit), opaque Lambert faces from the
// palette, 1px ink hairlines, the standard light pair, no shadows, an orthographic three-quarter camera, real scale
// in metres. Colour has a purpose: red marks the drive input (the motor); everything else is neutral.
//
// How it works, as drawn (research: output/research/reports/Coconut scraper wet grinder combo.md; the layout inside
// the cabinet is inferred, no maker documents it): one horizontal motor in the cabinet. One end of its shaft leaves
// the left side wall and carries the serrated scraper head (fast). The other end drives a V-belt to a right-angle
// gearbox whose vertical output shaft turns the drum on top (slow). The drum carries the granite base stone; two
// roller stones on a fixed bar turn by friction against it. The drum hangs on a pivot in the frame and tips forward
// on the lever to pour.
//
// Runs in the HyperFrames page: `create(ds, opts)` builds the scene once and returns `render(v)`, a pure function of
// v (seconds of voice time; see the spec's `machine` cues), so frames can be drawn in any order.

export const PARTS = {
  scraper: "the scraper head: a serrated dome on the motor shaft",
  drum: "the drum: turns, carrying the base stone",
  stones: "the roller stones: turned by the drum",
  lever: "the tilt lever: tips the drum to pour",
  motor: "the motor: the one drive input (red)",
  belt: "the V-belt: from the motor to the gearbox",
  gearbox: "the gearbox: turns the drive upright and slows it for the drum",
};

// mulberry32: seeded, so every particle is the same on every render
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function create(ds, { canvas, width: W, height: H, cues, shots }) {
  const THREE = ds.THREE, m = ds.createMaterials();
  const S = ds.smoother, clamp = ds.clamp01, back = ds.backOut;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, stencil: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene(); ds.addLights(scene);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 50);

  // ── helpers ────────────────────────────────────────────────────────────────
  const part = (geo, key, { edge = 20, mat, lines = true } = {}) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, mat ?? m.face[key]));
    if (lines && key !== "dark") g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, edge), m.line));
    return g;
  };
  const at = (o, x, y, z) => (o.position.set(x, y, z), o);
  const box = (w, h, d, key, o) => part(new THREE.BoxGeometry(w, h, d), key, o);
  const cyl = (r, h, key, o = {}) => part(new THREE.CylinderGeometry(r, r, h, o.seg ?? 40), key, { edge: 30, ...o });
  const alongX = (o) => (o.rotation.z = Math.PI / 2, o);

  // ── dimensions (m) ─────────────────────────────────────────────────────────
  const CAB = { w: 0.52, h: 0.5, d: 0.44, y0: 0.16 };           // cabinet on a wheeled trolley
  const TOP = CAB.y0 + CAB.h;                                       // 0.66
  const DR = { r: 0.19, h: 0.34, y0: 0.72 };                        // drum: Ø380 × 340 (≈ 15–20 L class)
  const PIV = { y: DR.y0 + DR.h / 2, z: 0.1 };                      // tilt pivot (front of the drum's centre line)
  const MOT = { y: 0.37, z: -0.02, r: 0.075, len: 0.22 };           // motor along x
  const SCR = { x: -CAB.w / 2 - 0.075 };                            // scraper head centre, outside the left wall
  const PUL = { x: 0.17, rm: 0.032, rg: 0.07, yg: 0.56 };           // belt plane x; motor and gearbox pulleys

  const root = new THREE.Group(); scene.add(root);

  // trolley: corner posts, rails, four castors (dark, no edges)
  const trolley = new THREE.Group(); root.add(trolley);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    trolley.add(at(box(0.03, CAB.y0 - 0.05, 0.03, "metal"), sx * (CAB.w / 2 - 0.015), 0.05 + (CAB.y0 - 0.05) / 2, sz * (CAB.d / 2 - 0.015)));
    trolley.add(at(alongX(cyl(0.05, 0.035, "dark")), sx * (CAB.w / 2 - 0.015), 0.05, sz * (CAB.d / 2 - 0.015)));
  }
  for (const sz of [-1, 1]) trolley.add(at(box(CAB.w, 0.025, 0.03, "metal"), 0, 0.09, sz * (CAB.d / 2 - 0.015)));
  for (const sx of [-1, 1]) trolley.add(at(box(0.03, 0.025, CAB.d, "metal"), sx * (CAB.w / 2 - 0.015), 0.09, 0));

  // cabinet panels (the front and right panels come off for the cutaway)
  const cab = new THREE.Group(); root.add(cab);
  const T = 0.008, cy = CAB.y0 + CAB.h / 2;
  const panel = (w, h, d, x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); p.add(box(w, h, d, "metal")); cab.add(p); return p; };
  const panels = {
    front: panel(CAB.w, CAB.h, T, 0, cy, CAB.d / 2),
    back: panel(CAB.w, CAB.h, T, 0, cy, -CAB.d / 2),
    left: panel(T, CAB.h, CAB.d, -CAB.w / 2, cy, 0),
    right: panel(T, CAB.h, CAB.d, CAB.w / 2, cy, 0),
    top: panel(CAB.w + 0.01, T, CAB.d + 0.01, 0, TOP, 0),
    floor: panel(CAB.w, T, CAB.d, 0, CAB.y0, 0),
  };
  // louvres on the front, a switch and a warning plate (no brand, no words)
  for (let i = 0; i < 5; i++) panels.front.add(at(box(0.12, 0.012, 0.006, "dark"), 0.13, -0.17 + i * 0.03, 0.006));
  panels.front.add(at(box(0.1, 0.13, 0.004, "light"), -0.14, 0.09, 0.006));
  panels.front.add(at(box(0.07, 0.012, 0.005, "mid"), -0.14, 0.13, 0.008));
  { const sw = at(cyl(0.016, 0.02, "dark"), 0.17, 0.17, 0.014); sw.rotation.x = Math.PI / 2; panels.front.add(sw); }
  // the scraper's collar on the left wall
  panels.left.add(at(alongX(cyl(0.03, 0.02, "mid")), -0.012, MOT.y - cy, MOT.z));

  // ── drive train ────────────────────────────────────────────────────────────
  const drive = new THREE.Group(); root.add(drive);
  const motor = new THREE.Group(); drive.add(motor); motor.position.set(0, MOT.y, MOT.z);
  motor.add(alongX(cyl(MOT.r, MOT.len, "red")));
  for (const s of [-1, 1]) motor.add(at(alongX(cyl(MOT.r * 0.92, 0.03, "metal")), s * (MOT.len / 2 + 0.015), 0, 0));
  for (let i = -3; i <= 3; i++) motor.add(at(alongX(cyl(MOT.r * 1.04, 0.006, "red", { lines: false })), i * 0.026, 0, 0));
  motor.add(at(box(0.18, 0.04, 0.12, "dark"), 0, -MOT.r - 0.02, 0));         // foot
  drive.add(at(box(0.24, MOT.y - MOT.r - 0.04 - CAB.y0, 0.1, "mid"), 0, (MOT.y - MOT.r - 0.04 + CAB.y0) / 2, MOT.z)); // plinth
  // the shaft runs right through: scraper end (left, outside) to pulley end (right)
  const shaft = alongX(cyl(0.009, PUL.x - SCR.x + 0.02, "metal", { seg: 16 }));
  shaft.position.set((PUL.x + SCR.x) / 2, MOT.y, MOT.z); drive.add(shaft);

  // scraper head: a dome of serrated teeth facing out (−x), spinning with the motor
  const scraper = new THREE.Group(); scraper.position.set(SCR.x, MOT.y, MOT.z); drive.add(scraper);
  const spin = new THREE.Group(); scraper.add(spin);
  {
    const prof = [];
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; prof.push(new THREE.Vector2(Math.max(0.0001, Math.cos(a) * 0.032), Math.sin(a) * 0.04)); }
    const dome = part(new THREE.LatheGeometry(prof, 24), "metal", { edge: 35 });
    dome.rotation.z = Math.PI / 2; spin.add(dome);                     // dome axis along −x
    for (let k = 0; k < 8; k++) for (let j = 0; j < 3; j++) {           // rows of teeth on the dome
      const a = (k / 8) * Math.PI * 2 + j * 0.39, el = 0.35 + j * 0.38;
      const tooth = box(0.012, 0.006, 0.004, "light", { edge: 1 });
      const r = 0.032 * Math.cos(el), x = -0.04 * Math.sin(el);
      tooth.position.set(x - 0.002, Math.cos(a) * r, Math.sin(a) * r);
      tooth.rotation.x = a; tooth.rotation.z = -el * 0.6;
      spin.add(tooth);
    }
    scraper.add(at(alongX(cyl(0.016, 0.03, "metal", { seg: 20 })), 0.02, 0, 0));
  }

  // pulleys and the V-belt (the belt plane is x = PUL.x)
  const pulley = (r) => { const g = new THREE.Group(); g.add(alongX(cyl(r, 0.022, "metal")));
    for (let k = 0; k < 3; k++) { const s = box(0.004, r * 1.7, 0.012, "mid", { edge: 1 }); s.position.x = 0.012; s.rotation.x = (k / 3) * Math.PI; g.add(s); }
    return g; };
  const pm = pulley(PUL.rm); pm.position.set(PUL.x, MOT.y, MOT.z); drive.add(pm);
  const pg = pulley(PUL.rg); pg.position.set(PUL.x, PUL.yg, 0); drive.add(pg);
  // belt path: a closed loop round both pulleys (outer tangents), in the y–z plane
  const beltPath = (() => {
    const A = new THREE.Vector2(MOT.z, MOT.y), B = new THREE.Vector2(0, PUL.yg), ra = PUL.rm + 0.006, rb = PUL.rg + 0.006;
    const d = B.clone().sub(A), L = d.length(), ang = Math.atan2(d.y, d.x), off = Math.acos((ra - rb) / L);
    const pts = [];
    const arc = (C, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); pts.push(new THREE.Vector3(PUL.x, C.y + r * Math.sin(a), C.x + r * Math.cos(a))); } };
    arc(B, rb, ang - off, ang + off, 40);             // round the big pulley
    arc(A, ra, ang + off, ang + 2 * Math.PI - off, 24); // round the small one
    return new THREE.CatmullRomCurve3(pts, true);
  })();
  drive.add(new THREE.Mesh(new THREE.TubeGeometry(beltPath, 160, 0.006, 6, true), m.face.dark));
  const BELT_MARKS = 10, beltMarks = [];
  for (let i = 0; i < BELT_MARKS; i++) { const k = box(0.004, 0.012, 0.014, "light", { edge: 1 }); drive.add(k); beltMarks.push(k); }
  const beltLen = beltPath.getLength();

  // gearbox (worm, right angle): input shaft along x from the big pulley, output shaft up to the drum
  const gearbox = new THREE.Group(); gearbox.position.set(0.06, PUL.yg, 0); drive.add(gearbox);
  gearbox.add(box(0.12, 0.1, 0.12, "mid"));
  gearbox.add(at(alongX(cyl(0.035, 0.05, "mid")), 0.07, 0, 0));
  drive.add(at(alongX(cyl(0.009, PUL.x - 0.06, "metal", { seg: 16 })), (PUL.x + 0.06) / 2 + 0.02, PUL.yg, 0));
  const upShaft = cyl(0.012, DR.y0 - PUL.yg - 0.05, "metal", { seg: 16 }); upShaft.position.set(0, (DR.y0 + PUL.yg + 0.05) / 2, 0); drive.add(upShaft);
  gearbox.position.x = 0;  // output on the drum's axis
  const coupling = new THREE.Group(); coupling.position.set(0, TOP + 0.02, 0); drive.add(coupling);
  coupling.add(cyl(0.04, 0.03, "dark"));

  // ── the tilting drum on its frame ──────────────────────────────────────────
  const frame = new THREE.Group(); root.add(frame);
  for (const sx of [-1, 1]) {
    frame.add(at(box(0.03, PIV.y - TOP + 0.06, 0.04, "metal"), sx * (DR.r + 0.045), (PIV.y + TOP + 0.06) / 2, PIV.z));
    frame.add(at(alongX(cyl(0.022, 0.03, "mid")), sx * (DR.r + 0.045), PIV.y, PIV.z));
  }
  frame.add(at(box(2 * (DR.r + 0.06), 0.03, 0.06, "metal"), 0, TOP + 0.03, PIV.z));

  const tilt = new THREE.Group(); tilt.position.set(0, PIV.y, PIV.z); root.add(tilt);
  const inTilt = (o, x, y, z) => { o.position.set(x, y - PIV.y, z - PIV.z); tilt.add(o); return o; };
  // drum shell and its clipping (the cutaway opens the front half to show the stones)
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);
  const clipMats = {}, clipped = (key, side = THREE.FrontSide) => (clipMats[key + side] ??= Object.assign(m.face[key].clone(), { clippingPlanes: [clip], side }));
  const clipLine = Object.assign(m.line.clone(), { clippingPlanes: [clip] });
  const drumSpin = new THREE.Group(); inTilt(drumSpin, 0, DR.y0, 0);
  {
    const shellGeo = new THREE.CylinderGeometry(DR.r, DR.r * 0.97, DR.h, 56, 1, true).translate(0, DR.h / 2, 0);
    const shell = new THREE.Mesh(shellGeo, clipped("metal", THREE.DoubleSide));
    const rimGeo = new THREE.TorusGeometry(DR.r, 0.007, 8, 56).rotateX(Math.PI / 2).translate(0, DR.h, 0);
    drumSpin.add(shell, new THREE.Mesh(rimGeo, clipped("metal")));
    // two pressed rings round the drum, and its ink edges (top and bottom circles)
    for (const y of [0.04, DR.h - 0.05]) drumSpin.add(new THREE.Mesh(new THREE.TorusGeometry(DR.r * 0.995, 0.004, 6, 56).rotateX(Math.PI / 2).translate(0, y, 0), clipped("mid")));
    const circ = (r, y) => new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 72 }, (_, i) => new THREE.Vector3(Math.cos(i / 72 * Math.PI * 2) * r, y, Math.sin(i / 72 * Math.PI * 2) * r))), clipLine);
    drumSpin.add(circ(DR.r + 0.007, DR.h), circ(DR.r * 0.97, 0));
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(DR.r * 0.97, 56).rotateX(-Math.PI / 2), clipped("metal", THREE.DoubleSide));
    drumSpin.add(bottom);
    // a seam line up the side, so the eye sees the drum turn
    const seam = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.0, DR.r * 0.985), new THREE.Vector3(0, DR.h, DR.r * 1.0)]), clipLine);
    drumSpin.add(seam);
  }
  // base stone (granite), turning with the drum, with grooves that show it turn
  const baseStone = new THREE.Group(); drumSpin.add(baseStone);
  baseStone.add(part(new THREE.CylinderGeometry(DR.r * 0.9, DR.r * 0.9, 0.05, 48).translate(0, 0.025, 0), "stone", { edge: 30 }));
  for (let k = 0; k < 8; k++) { const g = box(DR.r * 0.42, 0.003, 0.005, "dark"); g.position.set(Math.cos(k / 8 * Math.PI * 2) * DR.r * 0.6, 0.051, Math.sin(k / 8 * Math.PI * 2) * DR.r * 0.6); g.rotation.y = -(k / 8) * Math.PI * 2; baseStone.add(g); }
  // batter: rises as it grinds, turns with the drum
  const batter = new THREE.Group(); drumSpin.add(batter);
  const batterDisc = part(new THREE.CylinderGeometry(DR.r * 0.955, DR.r * 0.955, 0.01, 48), "light", { edge: 30 });
  batter.add(batterDisc);
  for (let k = 0; k < 3; k++) { const sw = new THREE.Mesh(new THREE.TorusGeometry(0.05 + k * 0.04, 0.0025, 4, 40, Math.PI * 0.9).rotateX(Math.PI / 2), m.face.mid); sw.position.y = 0.006; sw.rotation.y = k * 2.1; batter.add(sw); }
  // roller stones on the fixed bar (they tilt with the drum, but don't turn with it)
  const bar = inTilt(box(2 * DR.r + 0.02, 0.025, 0.04, "metal"), 0, DR.y0 + DR.h + 0.03, 0);
  const rollers = [];
  for (const sx of [-1, 1]) {
    const R = 0.055, x = sx * 0.085;
    const holder = inTilt(box(0.018, DR.h - 0.02, 0.018, "metal"), x, DR.y0 + 0.05 + R + (DR.h - 0.02) / 2 - 0.01, 0);
    const roll = new THREE.Group(); inTilt(roll, x, DR.y0 + 0.05 + R, 0);
    const rs = alongX(part(new THREE.CylinderGeometry(R, R, 0.085, 36), "stone", { edge: 30 }));
    roll.add(rs);
    for (let k = 0; k < 4; k++) { const g = box(0.088, 0.004, 0.004, "dark"); g.position.set(0, Math.cos(k * Math.PI / 2) * R, Math.sin(k * Math.PI / 2) * R); roll.add(g); }
    rollers.push({ roll, R, x });
    void holder;
  }
  // trunnions and the tilt lever (right side)
  for (const sx of [-1, 1]) inTilt(alongX(cyl(0.016, 0.06, "metal", { seg: 16 })), sx * (DR.r + 0.02), PIV.y, PIV.z);
  const lever = new THREE.Group(); inTilt(lever, DR.r + 0.075, PIV.y, PIV.z);
  lever.add(at(box(0.016, 0.26, 0.016, "metal"), 0, 0.13, -0.02));
  lever.add(at(cyl(0.02, 0.05, "dark"), 0, 0.27, -0.02));
  lever.rotation.x = -0.35;

  // ── the coconut, gratings, rice, the pour ──────────────────────────────────
  const coconut = new THREE.Group(); root.add(coconut);
  {
    const shell = new THREE.SphereGeometry(0.06, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(Math.PI / 2); // cap opening toward −x... flipped below
    const sh = part(shell, "woodDark", { edge: 40 }); sh.rotation.z = Math.PI; coconut.add(sh);
    const ann = new THREE.Shape(); ann.absarc(0, 0, 0.0595, 0, Math.PI * 2, false); const hole = new THREE.Path(); hole.absarc(0, 0, 0.044, 0, Math.PI * 2, true); ann.holes.push(hole);
    const flesh = part(new THREE.ExtrudeGeometry(ann, { depth: 0.012, bevelEnabled: false, curveSegments: 32 }).rotateY(Math.PI / 2), "light", { edge: 40 }); flesh.position.x = -0.0005; coconut.add(flesh);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.044, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2), Object.assign(m.face.light.clone(), { side: THREE.BackSide }));
    coconut.add(inner);
  }
  // the coconut half: cut face toward the head (+x side of the coconut faces the head at its right)
  coconut.rotation.y = Math.PI;
  const basin = new THREE.Group(); root.add(basin); basin.position.set(SCR.x - 0.08, 0, 0.12);
  {
    const prof = [new THREE.Vector2(0.0001, 0), new THREE.Vector2(0.1, 0), new THREE.Vector2(0.14, 0.06), new THREE.Vector2(0.15, 0.065)];
    basin.add(part(new THREE.LatheGeometry(prof, 40), "metal", { edge: 35, mat: Object.assign(m.face.metal.clone(), { side: THREE.DoubleSide }) }));
  }
  const bowl = new THREE.Group(); root.add(bowl);
  {
    const prof = [new THREE.Vector2(0.0001, 0), new THREE.Vector2(0.08, 0), new THREE.Vector2(0.12, 0.07), new THREE.Vector2(0.13, 0.075)];
    bowl.add(part(new THREE.LatheGeometry(prof, 40), "metal", { edge: 35, mat: Object.assign(m.face.metal.clone(), { side: THREE.DoubleSide }) }));
    const fill = part(new THREE.CylinderGeometry(0.1, 0.085, 0.01, 32), "light", { edge: 30 }); fill.name = "fill"; bowl.add(fill);
  }
  const stream = part(new THREE.CylinderGeometry(0.011, 0.014, 1, 16, 1, true).translate(0, -0.5, 0), "light", { edge: 80 }); root.add(stream);

  const particles = (n, geo, key) => { const im = new THREE.InstancedMesh(geo, m.face[key], n); im.frustumCulled = false; root.add(im); return im; };
  const FLAKES = 240, flakes = particles(FLAKES, new THREE.BoxGeometry(0.012, 0.0025, 0.005), "light");
  const RICE = 140, rice = particles(RICE, new THREE.CapsuleGeometry(0.0022, 0.006, 2, 6), "light");
  const fr = rng(7), rr = rng(11);
  const flakeK = Array.from({ length: FLAKES }, () => ({ b: fr(), vx: -(0.25 + fr() * 0.35), vy: 0.05 + fr() * 0.35, vz: (fr() - 0.5) * 0.4, a: fr() * 6, w: (fr() - 0.5) * 30, dy: (fr() - 0.5) * 0.04, dz: (fr() - 0.5) * 0.04 }));
  const riceK = Array.from({ length: RICE }, () => ({ b: rr(), x: (rr() - 0.5) * 0.12, z: (rr() - 0.5) * 0.12, a: rr() * 6, w: (rr() - 0.5) * 20 }));
  const dummy = new THREE.Object3D(), hide = new THREE.Matrix4().makeScale(0, 0, 0);

  // ── motion: the motor's speed over time → integrated angles (precomputed once, looked up by v) ──
  const run = (v) => {
    // on while scraping and grinding; off for the tilt (stop before tilting); on again for the drive view
    const on = (a, b, r = 0.5) => clamp((v - a) / r) * (1 - clamp((v - b) / r));
    return Math.max(on(cues.motorOn, cues.tilt[0] - 0.2), on(cues.tilt[1] + 0.6, 1e9));
  };
  const DT = 1 / 240, END = cues.end + 2, angle = new Float64Array(Math.ceil(END / DT) + 2);
  for (let i = 1; i < angle.length; i++) angle[i] = angle[i - 1] + run(i * DT) * DT;
  const turns = (v) => { const x = Math.max(0, v) / DT, i = Math.min(angle.length - 2, Math.floor(x)); return angle[i] + (angle[i + 1] - angle[i]) * (x - i); };
  // visual speeds (rad per second of full-speed running): illustrative, not the machine's rpm
  const W_SCRAPER = 2 * Math.PI * 2.6, W_DRUM = 2 * Math.PI * 0.42;

  // ── camera: shots in voice time, eased (quintic, 0.9 s) and drifting while they hold ──
  const lerp = (a, b, k) => a + (b - a) * k;
  const shotAt = (v) => {
    let i = 0; while (i + 1 < shots.length && shots[i + 1].at <= v) i++;
    const s = shots[i], p = shots[Math.max(0, i - 1)], k = i === 0 ? 1 : S((v - s.at) / (s.ease ?? 0.9)), h = v - s.at;
    const mix = (key) => lerp(p[key], s[key], k);
    return { look: [0, 1, 2].map((j) => lerp(p.look[j], s.look[j], k)), h: mix("h") * (1 - (s.push ?? 0.01) * h), yaw: mix("yaw") + (s.drift ?? 0.02) * h, el: mix("el") };
  };
  const place = (v) => {
    const { look, h, yaw, el } = shotAt(v), d = 6;
    cam.position.set(look[0] + Math.sin(yaw) * Math.cos(el) * d, look[1] + Math.sin(el) * d, look[2] + Math.cos(yaw) * Math.cos(el) * d);
    cam.lookAt(look[0], look[1], look[2]);
    ds.fitOrtho(cam, W, H, h);
    // keep the machine in the upper part of the frame: the subtitle cards sit low
    const off = -(cues.lift ?? 0.1) * h; cam.top += off; cam.bottom += off; cam.updateProjectionMatrix();
  };

  // ── anchors for the labels (world points, read after each render) ──
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const anchors = {
    scraper: () => scraper.localToWorld(v3(-0.04, 0.0, 0)),
    drum: () => drumSpin.localToWorld(v3(-DR.r * 0.7, DR.h * 0.75, DR.r * 0.7)),
    stones: () => rollers[0].roll.localToWorld(v3(0, rollers[0].R * 0.6, 0.03)),
    lever: () => lever.localToWorld(v3(0, 0.27, -0.02)),
    motor: () => motor.localToWorld(v3(-0.04, MOT.r * 0.7, MOT.r * 0.7)),
    belt: () => v3(PUL.x, (MOT.y + PUL.yg) / 2, 0.03),
    gearbox: () => gearbox.localToWorld(v3(0.0, 0.0, 0.061)),
  };
  const project = (p) => { p.project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, front: p.z > -1 && p.z < 1 }; };

  // ── the frame ──────────────────────────────────────────────────────────────
  function render(v) {
    const c = cues;
    // the machine pops in as the 3D opens
    const pop = back((v - c.start) / 0.6); root.scale.setScalar(Math.max(1e-3, pop)); root.rotation.y = 0;
    const a = turns(v);
    spin.rotation.x = -a * W_SCRAPER;
    const pa = a * W_SCRAPER; pm.rotation.x = pa; pg.rotation.x = pa * PUL.rm / PUL.rg;
    for (let i = 0; i < BELT_MARKS; i++) {
      const u = ((i / BELT_MARKS + (pa * PUL.rm) / beltLen) % 1 + 1) % 1;
      const p = beltPath.getPointAt(u), tng = beltPath.getTangentAt(u);
      beltMarks[i].position.copy(p); beltMarks[i].rotation.x = -Math.atan2(tng.y, tng.z);
    }
    const da = a * W_DRUM; drumSpin.rotation.y = da; upShaft.rotation.y = da; coupling.rotation.y = da;
    for (const r of rollers) r.roll.rotation.x = -da * Math.abs(r.x) / r.R * Math.sign(r.x);

    // cabinet cutaway: the front and right panels lift off and shrink away, and come back at the end
    const open = S((v - c.cabinet[0]) / 0.7) * (1 - S((v - c.cabinet[1]) / 0.6));
    for (const [k, dir] of [["front", [0, 0, 1]], ["right", [1, 0, 0]], ["left", [-1, 0, 0]]]) {
      const p = panels[k], s = Math.max(1e-3, 1 - S((open - 0.15) / 0.85));
      p.scale.setScalar(s);
      const base = k === "front" ? [0, cy, CAB.d / 2] : [dir[0] * CAB.w / 2, cy, 0];
      p.position.set(base[0] + dir[0] * 0.12 * Math.min(1, open * 4), base[1], base[2] + dir[2] * 0.12 * Math.min(1, open * 4));
      p.visible = s > 0.002;
    }
    // drum cutaway: the clipping plane sweeps from the front to the axis (the near half goes)
    const cut = S((v - c.drumCut[0]) / 0.8) * (1 - S((v - c.drumCut[1]) / 0.6));
    const camDir = new THREE.Vector3(Math.sin(-0.55), 0, Math.cos(-0.55));
    clip.normal.copy(camDir).negate();
    const centre = v3(0, DR.y0 + DR.h / 2, 0);
    clip.constant = -clip.normal.dot(centre) + lerp(DR.r + 0.05, 0.0, cut);

    // tilt: the lever pulls, the drum tips forward and pours, then comes back
    const tk = S((v - c.tilt[0]) / 1.1) * (1 - S((v - c.tilt[1]) / 0.9));
    tilt.rotation.x = 1.75 * tk; lever.rotation.x = -0.35;
    const pourK = clamp((tk - 0.8) / 0.2);
    // batter level: rises while grinding (rice in), drains a little on the pour
    const level = 0.052 + 0.075 * S((v - c.rice[0] - 0.4) / 2.4) - 0.04 * clamp((v - c.tilt[0] - 1.1) / 2.5) * (tk > 0.5 ? 1 : 0);
    batter.position.y = level; batter.visible = v > c.rice[0] + 0.3;
    // the pour stream from the lip to the bowl
    const lip = drumSpin.parent.localToWorld(v3(0, DR.y0 + DR.h - PIV.y, DR.r - PIV.z + 0.0));
    bowl.position.set(0, 0, lip.z + 0.02); bowl.visible = v > c.tilt[0] - 0.4 && v < c.tilt[1] + 1.2;
    bowl.scale.setScalar(Math.max(1e-3, back((v - c.tilt[0] + 0.4) / 0.5)) * (1 - S((v - c.tilt[1] - 0.6) / 0.5)) + 1e-3);
    const fill = bowl.getObjectByName("fill"); fill.position.y = 0.012 + 0.045 * clamp((v - c.tilt[0] - 1.1) / 2.5);
    stream.visible = pourK > 0.01 && v < c.tilt[1];
    stream.position.copy(lip); stream.scale.set(1, Math.max(0.01, lip.y - 0.06), 1);

    // the coconut half: in from the left, pressed and turned against the head, out again
    const ci = back((v - c.scrape[0]) / 0.6), co = S((v - c.scrape[1]) / 0.5);
    coconut.visible = ci > 0.001 && co < 0.999;
    const press = 0.004 * Math.sin(v * 9);
    coconut.position.set(SCR.x - 0.02 + press - 0.35 * (1 - Math.min(1, ci)) - 0.35 * co, MOT.y + 0.005 * Math.sin(v * 5), MOT.z + 0.01 * Math.sin(v * 3.1));
    coconut.rotation.set(0.35 * Math.sin(v * 1.7), Math.PI - 0.5, 0.12 * Math.sin(v * 2.3));
    basin.visible = v > c.scrape[0] - 0.5;
    basin.scale.setScalar(Math.max(1e-3, back((v - c.scrape[0] + 0.5) / 0.5)));

    // gratings: each flake is born while scraping, flies off the head and settles in the basin (and stays)
    const tip = v3(SCR.x - 0.04, MOT.y, MOT.z), floor = 0.012, g = 2.2;
    for (let i = 0; i < FLAKES; i++) {
      const k = flakeK[i], born = c.scrape[0] + 0.5 + k.b * (c.scrape[1] - c.scrape[0] - 0.8), age = v - born;
      if (age < 0) { flakes.setMatrixAt(i, hide); continue; }
      let x = tip.x + k.vx * age * 0.35, y = tip.y + k.dy + k.vy * age * 0.3 - 0.5 * g * age * age, z = tip.z + k.dz + k.vz * age * 0.3;
      const settled = y < floor + 0.002 * (i % 5);
      if (settled) { // the time it landed, and where
        const tl = (k.vy * 0.3 + Math.sqrt((k.vy * 0.3) ** 2 + 2 * g * (tip.y + k.dy - floor))) / g;
        x = tip.x + k.vx * tl * 0.35; z = tip.z + k.dz + k.vz * tl * 0.3; y = floor + 0.002 * (i % 5);
        x = basin.position.x + (x - basin.position.x) * 0.5; z = basin.position.z + (z - basin.position.z) * 0.5;
      }
      dummy.position.set(x, y, z); dummy.rotation.set(settled ? 0 : k.a + k.w * age, k.a, settled ? k.a : k.a * 2); dummy.scale.setScalar(1);
      dummy.updateMatrix(); flakes.setMatrixAt(i, basin.visible ? dummy.matrix : hide);
    }
    flakes.instanceMatrix.needsUpdate = true;
    // rice: poured in from above the drum, gone into the batter as it lands
    const rim = DR.y0 + 0.1;
    for (let i = 0; i < RICE; i++) {
      const k = riceK[i], born = c.rice[0] + k.b * 1.0, age = v - born, y = DR.y0 + DR.h + 0.32 - 0.5 * 3.2 * age * age;
      if (age < 0 || y < rim || tk > 0.01) { rice.setMatrixAt(i, hide); continue; }
      dummy.position.set(k.x, y, k.z); dummy.rotation.set(k.a + k.w * age, k.a, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); rice.setMatrixAt(i, dummy.matrix);
    }
    rice.instanceMatrix.needsUpdate = true;

    place(v);
    renderer.render(scene, cam);
    const out = {};
    for (const [k, f] of Object.entries(anchors)) out[k] = project(f());
    return out;
  }
  return { render, PARTS };
}
