// A desktop PCB milling machine of the Roland Modela MDX-20 kind, an ILLUSTRATION (not an engineering drawing),
// built for design-system/3d/STANDARD.md: our own procedural geometry, opaque Lambert faces from the palette, 1px ink
// hairlines, the standard light pair, no shadows, an orthographic camera, real scale in metres.
// Colour has a purpose: red marks the action (the spinning bit's sweep); cyan marks a state (the toolpath made from the
// design, before it is milled). The scene's one accent blue is the spindle motor (blue on the real machine).
//
// Modelled on the footage (IMG_4683/4684/4685, Super Fab Lab Kochi): two grey side towers, a dark back frame, two
// round steel rails across (X); on them the dark grey carriage: a cast loop the bit drops through and, behind it, the
// Z column with two guide rods; on its slider the aluminium block with four screws, the collet and bit below and the
// blue spindle motor on top. The black table in front carries a used FR-1 sacrificial board with knurled corner nuts and
// the copper-clad blank on double-sided tape. A bit holder stands on the left tower; the right tower has the panel
// (VIEW, UP, DOWN). Research: output/research/reports/PCB milling machine explained.md.
//
// How it works, as drawn: the table (the "base") moves front to back (Y); the head runs along the rails (X) and its
// slider drops the bit (Z). Together they trace the toolpath. First the traces: the bit cuts a shallow groove around
// each copper island, so the islands are electrically separate (isolation routing). Then a flat end mill cuts the
// outline through. The bit is changed for each process.
//
// Runs in the HyperFrames page: `create(ds, opts)` builds once and returns `render(v)`, a pure function of voice time v.

export const PARTS = {
  rails: "the two steel rails: the head runs along them (X)",
  head: "the spindle head: carriage, Z column, slider",
  motor: "the spindle motor (blue): spins the bit",
  chuck: "the bit chuck: a set screw holds the bit",
  bit: "the bit: a V-bit for traces, an end mill for the outline",
  holder: "the bit holder on the left tower",
  bed: "the table (the base): moves front to back (Y)",
  sacrificial: "the sacrificial board under the blank",
  board: "the copper-clad board (FR-1)",
  toolpath: "the toolpath from the design (cyan, a state)",
  groove: "an isolation cut around a trace",
  outline: "the outline cut",
  panel: "the control panel",
};

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function create(ds, { canvas, width: W, height: H, cues, shots }) {
  const THREE = ds.THREE, m = ds.createMaterials();
  const S = ds.smoother, clamp = ds.clamp01, back = ds.backOut;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(); ds.addLights(scene);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 40);
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const lerp = (a, b, k) => a + (b - a) * k;

  const part = (geo, key, { edge = 20, mat, lines = true } = {}) => {
    const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat ?? m.face[key]));
    if (lines && key !== "dark") g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, edge), m.line));
    return g;
  };
  const at = (o, x, y, z) => (o.position.set(x, y, z), o);
  const box = (w, h, d, key, o) => part(new THREE.BoxGeometry(w, h, d), key, o);
  const cyl = (r, h, key, o = {}) => part(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg ?? 24), key, { edge: 30, ...o });
  const rodX = (r, len, key) => { const c = cyl(r, len, key, { seg: 16 }); c.rotation.z = Math.PI / 2; return c; };

  // ── dimensions (m). MDX-20 (manual): 476.8 × 381.6 × 305 mm overall, table 220 × 160, travel 203.2 × 152.4 × 60.5 ──
  const TOP = 0.07;                       // the table's top
  const SAC = 0.0016, TAPE = 0.0005, CU = 0.0016;
  const BOARD_TOP = TOP + SAC + TAPE + CU; // the copper's surface
  const TOOL_Z = 0.015;                   // the bit's line, front to back (the head moves in x only)
  const root = new THREE.Group(); scene.add(root);

  // fixed frame: the tray under the table, the two towers, the back frame
  root.add(at(box(0.26, 0.055, 0.3, "dark"), 0.0, 0.0275, 0.0));
  const tower = (x, w, panel) => {
    const g = at(new THREE.Group(), x, 0, 0); root.add(g);
    g.add(at(box(w, 0.15, 0.3, "stone"), 0, 0.075, 0));
    for (const sz of [-1, 1]) g.add(at(box(w + 0.006, 0.162, 0.035, "mid"), 0, 0.081, sz * 0.1675));   // the end caps
    g.add(at(box(w - 0.012, 0.012, 0.28, "stone"), 0, 0.156, 0));                                         // a rounded shoulder
    if (panel) {   // the control panel on the front cap: an inset with two lamps and the VIEW / UP / DOWN keys
      g.add(at(box(0.026, 0.07, 0.002, "dark"), 0, 0.075, 0.1855));
      for (const [y, key] of [[0.094, "light"], [0.082, "mid"], [0.068, "mid"]]) { const b = cyl(0.0045, 0.003, key, { seg: 16 }); b.rotation.x = Math.PI / 2; b.position.set(0, y, 0.1868); g.add(b); }
      for (const y of [0.104, 0.1]) g.add(at(box(0.012, 0.0015, 0.001, "mid", { lines: false }), 0, y, 0.1868));
    }
    return g;
  };
  const L = tower(-0.185, 0.11, false), R = tower(0.165, 0.07, true);
  root.add(at(box(0.26, 0.2, 0.02, "dark"), 0, 0.1, -0.16));              // the back frame
  root.add(at(box(0.26, 0.012, 0.06, "dark"), 0, 0.2, -0.135));           // its top
  // the two steel rails (X): the front one carries the loop, the rear one the Z column
  const RAIL = { x0: -0.13, x1: 0.13 };
  const railLen = RAIL.x1 - RAIL.x0, railMid = (RAIL.x0 + RAIL.x1) / 2;
  root.add(at(rodX(0.0055, railLen, "metal"), railMid, 0.095, -0.006));
  root.add(at(rodX(0.0055, railLen, "metal"), railMid, 0.14, -0.06));
  // the bit holder on the left tower: a white block with spare bits (blue caps on the real one: kept neutral here)
  const HOLD = v3(-0.185, 0.165, -0.08);
  root.add(at(box(0.04, 0.016, 0.02, "light"), HOLD.x, HOLD.y - 0.007, HOLD.z));
  const slots = [-0.013, -0.0045, 0.0045, 0.013].map((dx) => v3(HOLD.x + dx, HOLD.y + 0.001, HOLD.z));
  for (const i of [2, 3]) {   // two spares that stay put
    const s = new THREE.Group(); s.position.copy(slots[i]); root.add(s);
    s.add(at(cyl(0.0016, 0.022, "metal", { seg: 12 }), 0, 0.011, 0)); s.add(at(cyl(0.0024, 0.006, "mid", { seg: 12 }), 0, 0.019, 0));
  }

  // ── the table (Y): sacrificial board, knurled nuts, tape, the copper-clad blank ──
  const bed = new THREE.Group(); root.add(bed);
  bed.add(at(box(0.22, 0.012, 0.16, "dark"), 0, TOP - 0.006, 0));
  bed.add(at(box(0.22, 0.02, 0.008, "dark"), 0, TOP - 0.016, 0.084));                 // its front lip
  const sac = at(box(0.2, SAC, 0.14, "wood"), 0, TOP + SAC / 2, 0); bed.add(sac);
  // old cut-outs in the sacrificial board (the real one is a used FR-1 sheet)
  for (const [x, z, w, d] of [[-0.07, -0.042, 0.05, 0.035], [0.065, 0.04, 0.045, 0.03]]) {
    const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [-w / 2, -d / 2]].map(([a, b]) => v3(x + a, TOP + SAC + 0.0002, z + b));
    bed.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), m.line));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const n = cyl(0.006, 0.008, "light", { seg: 16 }); n.position.set(sx * 0.103, TOP + 0.004, sz * 0.072); bed.add(n); }
  const BOARD = { w: 0.075, d: 0.05, x: 0.0, z: 0.0 };    // the blank, on the table
  const blank = new THREE.Group(); blank.position.set(BOARD.x, 0, BOARD.z); bed.add(blank);
  blank.add(at(box(BOARD.w - 0.002, TAPE, BOARD.d - 0.002, "light", { lines: false }), 0, TOP + SAC + TAPE / 2, 0));
  const copper = at(box(BOARD.w, CU, BOARD.d, "woodDark"), 0, TOP + SAC + TAPE + CU / 2, 0); blank.add(copper);

  // ── the design: five copper islands (mm, board coords: x right, z toward the front), then the outline ──
  const isl = [
    [[-30, -16], [-24, -16], [-24, -13], [-6, -13], [-6, -16], [0, -16], [0, -8], [-6, -8], [-6, -11], [-24, -11], [-24, -8], [-30, -8]],
    [[6, -16], [12, -16], [12, -8], [10, -8], [10, 8], [12, 8], [12, 16], [6, 16], [6, 8], [8, 8], [8, -8], [6, -8]],
    [[18, -16], [30, -16], [30, -4], [18, -4]],
    [[-30, 4], [-24, 4], [-24, 6], [-2, 6], [-2, 4], [2, 4], [2, 12], [-2, 12], [-2, 8], [-24, 8], [-24, 12], [-30, 12]],
    [[14, 9], [18, 9], [18, 4], [30, 4], [30, 16], [18, 16], [18, 11], [14, 11]],
  ];
  // isolation path: each island's outline pushed out by the cut's half-width (rectilinear miter offset)
  const offset = (poly, d) => {
    let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; }
    const s = a > 0 ? 1 : -1, n = poly.length;
    const nrm = (p, q) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); return [s * dz / l, -s * dx / l]; };
    return poly.map((p, i) => { const n0 = nrm(poly[(i - 1 + n) % n], p), n1 = nrm(p, poly[(i + 1) % n]); return [p[0] + d * (n0[0] + n1[0]), p[1] + d * (n0[1] + n1[1])]; });
  };
  const MM = 0.001;
  const job = isl.map((p) => { const o = offset(p, 0.9); return { tool: "v", pts: [...o, o[0]].map(([x, z]) => [x * MM, z * MM]) }; });
  const OUT = [[-35, -23], [35, -23], [35, 23], [-35, 23], [-35, -23]].map(([x, z]) => [x * MM, z * MM]);
  // segments: work at weight 1, travel faster
  const START = [-0.02, 0.0];
  const segs = []; let prev = START;
  for (const j of job) {
    segs.push({ kind: "travel", a: prev, b: j.pts[0] });
    for (let i = 0; i + 1 < j.pts.length; i++) segs.push({ kind: "work", a: j.pts[i], b: j.pts[i + 1] });
    prev = j.pts.at(-1);
  }
  let tot = 0; for (const s of segs) { s.len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]); s.w = s.len * (s.kind === "work" ? 1 : 0.4) + (s.kind === "travel" ? 0.004 : 0); s.t0 = tot; tot += s.w; }
  const osegs = [{ kind: "travel", a: prev, b: OUT[0] }]; for (let i = 0; i + 1 < OUT.length; i++) osegs.push({ kind: "work", a: OUT[i], b: OUT[i + 1] });
  let otot = 0; for (const s of osegs) { s.len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]); s.w = s.len * (s.kind === "work" ? 1 : 0.4) + (s.kind === "travel" ? 0.004 : 0); s.t0 = otot; otot += s.w; }

  // grooves: strips of bare substrate (wood) cut into the copper; the outline is a dark slot (cut through)
  const onBoard = (x, z, lift = 0.00005) => v3(x, BOARD_TOP + lift, z);
  const strip = (s, width, key) => {
    const g = new THREE.Group(); blank.add(g);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.0002, width), m.face[key]); g.add(mesh);
    g.position.copy(onBoard(s.a[0], s.a[1])); g.rotation.y = -Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]);
    return { s, g, mesh };
  };
  const grooves = segs.filter((s) => s.kind === "work").map((s) => strip(s, 0.0007, "wood"));
  const slotsCut = osegs.filter((s) => s.kind === "work").map((s) => strip(s, 0.0009, "dark"));
  const showStrip = ({ s, g, mesh }, k) => { g.visible = k > 0.001; const l = Math.max(1e-4, s.len * k + (k > 0 ? 0.0007 : 0)); mesh.scale.x = l; mesh.position.x = l / 2 - 0.00035; };

  // the toolpath preview (cyan): the paths the design turns into, drawn on the board before milling
  const cyanMat = new THREE.MeshBasicMaterial({ color: "#00AEEF", transparent: true, depthWrite: false });
  const preview = new THREE.Group(); bed.add(preview);   // on the table, not on the blank: it shows before the blank lands
  let ptot = 0;
  const previewSegs = [...job.map((j) => j.pts), OUT].flatMap((pts) => pts.slice(1).map((b, i) => {
    const a = pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.Group(); preview.add(g);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.0001, 0.0006), cyanMat); g.add(mesh);
    g.position.copy(onBoard(a[0], a[1], 0.0004)); g.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    const s = { len, t0: ptot }; ptot += len; return { s, g, mesh };
  }));
  for (const q of previewSegs) q.s.w = q.s.len;

  // ── the head: carriage on the rails (X), Z column, slider (Z) ──
  const head = new THREE.Group(); root.add(head);
  // the cast loop around the bit, riding the front rail
  const LOOP = { y: 0.095, z0: -0.016, z1: 0.046, w: 0.072, bar: 0.012, t: 0.014 };
  for (const sx of [-1, 1]) head.add(at(box(LOOP.bar, LOOP.t, LOOP.z1 - LOOP.z0, "stone"), sx * (LOOP.w - LOOP.bar) / 2, LOOP.y, (LOOP.z0 + LOOP.z1) / 2));
  head.add(at(box(LOOP.w, LOOP.t, LOOP.bar, "stone"), 0, LOOP.y, LOOP.z0 + LOOP.bar / 2));
  // the loop's front bar: a cutaway lifts it off and shrinks it away while the bit cuts, so the cut shows (faces stay opaque)
  const frontBar = at(new THREE.Group(), 0, LOOP.y, LOOP.z1 - LOOP.bar / 2); head.add(frontBar);
  frontBar.add(box(LOOP.w, LOOP.t, LOOP.bar, "stone"));
  // the Z column behind (dark grey, a lighter cover on its right, as on the real one), its top plate and guide rods
  head.add(at(box(0.07, 0.165, 0.042, "stone"), 0, 0.172, -0.042));
  head.add(at(box(0.03, 0.15, 0.044, "mid"), 0.024, 0.18, -0.042));
  head.add(at(box(0.076, 0.012, 0.07, "mid"), 0, 0.26, -0.012));
  for (const sx of [-1, 1]) head.add(at(cyl(0.0028, 0.155, "metal", { seg: 12 }), sx * 0.027, 0.18, 0.0));
  // the slider (Z): aluminium block, four screws, collet, the spindle motor on top and its cable
  const slider = new THREE.Group(); head.add(slider);
  const BLOCK_Y = 0.127;
  slider.add(at(box(0.026, 0.04, 0.024, "metal"), 0, BLOCK_Y, TOOL_Z));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const sc = cyl(0.0022, 0.002, "dark", { seg: 10 }); sc.rotation.x = Math.PI / 2; sc.position.set(sx * 0.006, BLOCK_Y + sy * 0.009, TOOL_Z + 0.0125); slider.add(sc); }
  for (const sx of [-1, 1]) slider.add(at(box(0.008, 0.03, 0.012, "metal"), sx * 0.022, BLOCK_Y + 0.005, 0.0));   // bushings on the guide rods
  { const ss = cyl(0.0018, 0.004, "dark", { seg: 10 }); ss.rotation.z = Math.PI / 2; ss.position.set(0.0145, BLOCK_Y - 0.012, TOOL_Z); slider.add(ss); }   // the set screw that holds the bit (M3, manual)
  const motorG = new THREE.Group(); slider.add(motorG);
  motorG.add(at(box(0.042, 0.034, 0.036, "accent"), 0, BLOCK_Y + 0.037, TOOL_Z + 0.002));
  motorG.add(at(cyl(0.016, 0.014, "accent", { seg: 28 }), -0.002, BLOCK_Y + 0.061, TOOL_Z + 0.004));
  const COLLET_Y = BLOCK_Y - 0.026;
  slider.add(at(cyl(0.0042, 0.012, "metal", { seg: 16 }), 0, COLLET_Y + 0.006, TOOL_Z));   // the collet; the bit hangs from COLLET_Y
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0.012, BLOCK_Y + 0.025, TOOL_Z + 0.02), v3(0.03, BLOCK_Y + 0.02, TOOL_Z + 0.03), v3(0.06, BLOCK_Y + 0.09, -0.03), v3(0.07, 0.212, -0.12), v3(0.075, 0.207, -0.15)]), 32, 0.0018, 6), m.face.light);
  slider.add(cable);
  // the red sweep: the bit spinning (an action)
  const spin = new THREE.Group(); spin.position.set(0, COLLET_Y - 0.006, TOOL_Z); slider.add(spin);
  const sweepMat = new THREE.MeshBasicMaterial({ color: "#ED1C24", transparent: true });
  for (let k = 0; k < 2; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.0075, 0.0008, 6, 24, Math.PI * 0.75).rotateX(Math.PI / 2), sweepMat); t.rotation.y = k * Math.PI; spin.add(t); }

  // bits: a V-bit (traces) and a flat end mill (outline); 1/8" shanks, built from the tip (local y = 0) up
  const STICK = 0.018;   // the length below the collet
  const makeBit = (kind) => {
    const g = new THREE.Group();
    if (kind === "v") {
      g.add(at(cyl(0.0016, 0.006, "metal", { r2: 0.0016, seg: 12 }), 0, 0.006 + 0.003, 0));
      const cone = part(new THREE.ConeGeometry(0.0016, 0.006, 12).rotateX(Math.PI), "metal", { edge: 40 }); cone.position.y = 0.003; g.add(cone);
      g.add(at(cyl(0.0016, 0.02, "metal", { seg: 12 }), 0, 0.012 + 0.01, 0));
    } else {
      g.add(at(cyl(0.0006, 0.005, "dark", { seg: 10 }), 0, 0.0025, 0));            // the fluted tip (1/32")
      g.add(at(cyl(0.0016, 0.004, "metal", { r2: 0.0006, seg: 12 }), 0, 0.007, 0)); // the taper
      g.add(at(cyl(0.0016, 0.022, "metal", { seg: 12 }), 0, 0.009 + 0.011, 0));
    }
    g.add(at(cyl(0.0024, 0.006, "mid", { seg: 12 }), 0, 0.032, 0));   // the stop collar (stays in the collet)
    root.add(g); return g;
  };
  const bitV = makeBit("v"), bitE = makeBit("e");

  // dust: seeded chips flicked from the bit while it cuts
  const CH = 70, chips = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0007, 0.0003, 0.0005), m.face.woodDark, CH); chips.frustumCulled = false; root.add(chips);
  const cr = rng(11), chipK = Array.from({ length: CH }, () => ({ b: cr(), vx: (cr() - 0.5) * 0.06, vz: (cr() - 0.5) * 0.06, vy: 0.02 + cr() * 0.04, a: cr() * 6 }));
  const dummy = new THREE.Object3D(), hide = new THREE.Matrix4().makeScale(0, 0, 0);

  // ── time: the job's progress, head and table positions ──
  const c = cues;
  const along = (list, u) => { const s = list.find((s) => u >= s.t0 && u <= s.t0 + s.w + 1e-9) ?? list.at(-1); const k = s.w ? clamp((u - s.t0) / s.w) : 1; return { s, k, p: [lerp(s.a[0], s.b[0], k), lerp(s.a[1], s.b[1], k)] }; };
  // where the tool is over the board at v: [x, z] board coords, down (0..1), which bit
  const HOME = [-0.02, 0.0];
  const toolAt = (v) => {
    if (v < c.mill[0]) {
      // the head takes up its start over the board as the spindle comes on (T1), and moves on the axes beat (T2)
      return { p: HOME, down: 0 };
    }
    if (v <= c.mill[1]) { const u = clamp((v - c.mill[0]) / (c.mill[1] - c.mill[0])) * tot, A = along(segs, u); return { p: A.p, down: A.s.kind === "work" ? 1 : 0, A, phase: "mill", u }; }
    if (v < c.cut[0]) return { p: prev, down: 0 };
    if (v <= c.cut[1]) { const u = clamp((v - c.cut[0]) / (c.cut[1] - c.cut[0])) * otot, A = along(osegs, u); return { p: A.p, down: A.s.kind === "work" ? 1 : 0, A, phase: "cut", u }; }
    const k = S((v - c.cut[1]) / 0.6); return { p: [lerp(OUT[0][0], HOME[0], k), lerp(OUT[0][1], HOME[1], k)], down: 0 };
  };
  // the spindle's sweep angle: a precomputed integral of its speed (on/off ramps), sampled at 120 Hz
  const SPIN_ON = c.spin ?? [];
  const speed = (t) => { let s = 0; for (const [a, b] of SPIN_ON) s = Math.max(s, clamp((t - a) / 0.4) * (1 - clamp((t - b) / 0.5))); return s; };
  const ANG = new Float32Array(120 * 80 + 2); for (let i = 1; i < ANG.length; i++) ANG[i] = ANG[i - 1] + speed(i / 120) * 14 / 120 * Math.PI * 2;
  const angAt = (v) => { const i = Math.max(0, Math.min(ANG.length - 2, Math.floor(v * 120))); return lerp(ANG[i], ANG[i + 1], v * 120 - i); };

  const tipPos = v3(0, BOARD_TOP, TOOL_Z);
  const camState = { look: [0, 0.1, 0] };

  // ── camera: shots in voice time, eased and drifting (as the other machines) ──
  const shotAt = (v) => {
    let i = 0; while (i + 1 < shots.length && shots[i + 1].at <= v) i++;
    const s = shots[i], p = shots[Math.max(0, i - 1)], k = i === 0 ? 1 : S((v - s.at) / (s.ease ?? 0.9)), h = v - s.at;
    const mix = (key) => lerp(p[key], s[key], k);
    const lk = (sh) => sh.follow ? [tipPos.x + (sh.look?.[0] ?? 0), BOARD_TOP + (sh.look?.[1] ?? 0.01), tipPos.z + (sh.look?.[2] ?? 0)] : sh.look;
    const L0 = lk(p), L1 = lk(s);
    return { look: [0, 1, 2].map((j) => lerp(L0[j], L1[j], k)), h: mix("h") * (1 - (s.push ?? 0.008) * h), yaw: mix("yaw") + (s.drift ?? 0.015) * h, el: mix("el") };
  };
  const place = (v) => {
    const { look, h, yaw, el } = shotAt(v), d = 3;
    cam.position.set(look[0] + Math.sin(yaw) * Math.cos(el) * d, look[1] + Math.sin(el) * d, look[2] + Math.cos(yaw) * Math.cos(el) * d);
    cam.lookAt(look[0], look[1], look[2]);
    ds.fitOrtho(cam, W, H, h);
    const off = -(c.lift ?? 0.1) * h; cam.top += off; cam.bottom += off; cam.updateProjectionMatrix();
    camState.look = look;
  };

  const anchors = {
    rails: () => v3(0.085, 0.095, -0.006),
    head: () => head.localToWorld(v3(0.035, 0.24, -0.02)),
    motor: () => slider.localToWorld(v3(-0.02, BLOCK_Y + 0.045, TOOL_Z + 0.01)),
    chuck: () => slider.localToWorld(v3(0.013, BLOCK_Y - 0.012, TOOL_Z + 0.006)),
    bit: () => tipPos.clone().add(v3(0.0016, 0.006, 0)),
    holder: () => v3(HOLD.x + 0.02, HOLD.y - 0.004, HOLD.z + 0.01),
    bed: () => bed.localToWorld(v3(0.1, TOP, 0.1)),
    sacrificial: () => bed.localToWorld(v3(0.085, TOP + SAC, -0.06)),
    board: () => blank.localToWorld(v3(0.03, BOARD_TOP, 0.02)),
    toolpath: () => preview.localToWorld(onBoard(job[2].pts[1][0], job[2].pts[1][1])),
    groove: () => blank.localToWorld(onBoard(job[3].pts[3][0], job[3].pts[3][1])),
    outline: () => blank.localToWorld(onBoard(OUT[1][0], (OUT[1][1] + OUT[2][1]) / 2)),
    panel: () => R.localToWorld(v3(0, 0.08, 0.187)),
  };
  const project = (p) => { p.project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, front: p.z > -1 && p.z < 1 }; };

  // where a bit sits: in the collet (follows the slider) or in a holder slot, or flying between them
  const inCollet = () => root.worldToLocal(slider.localToWorld(v3(0, COLLET_Y - STICK, TOOL_Z)));   // root-local, as the holder slots
  const bez = (a, b, lift, k) => { const mid = a.clone().lerp(b, 0.5); mid.y += lift; const u = 1 - k; return a.clone().multiplyScalar(u * u).add(mid.multiplyScalar(2 * u * k)).add(b.clone().multiplyScalar(k * k)); };

  function render(v) {
    const pop = back((v - c.start) / 0.6); root.scale.setScalar(Math.max(1e-3, pop));

    // the blank: lands on its tape (T1); the design (cyan) draws, floating, then settles onto the copper
    const land = S((v - c.board) / 0.5);
    blank.visible = v > c.board - 0.05;
    blank.position.y = (1 - land) * 0.06;
    const dk = clamp((v - c.design[0]) / (c.design[1] - c.design[0]));
    const fadeP = 1 - S((v - c.mill[0] - 0.2) / 0.6);
    cyanMat.opacity = fadeP;
    preview.visible = dk > 0.001 && fadeP > 0.01;
    preview.position.y = 0.03 * (1 - S((v - c.board - 0.15) / 0.5));   // floats over the empty table, then settles onto the copper
    for (const q of previewSegs) showStrip(q, clamp((dk * ptot - q.s.t0) / q.s.w));

    // the tool over the board, then the axes: the table moves in Y, the head in X, the slider in Z
    const T = toolAt(v);
    let px = T.p[0], pz = T.p[1];
    if (v < c.mill[0]) px = lerp(0.1, px, S((v - c.board - 0.3) / 0.7));   // T1: the head waits at the right while the design draws
    // T2: the axes beat. The table runs back and forth (Y), then the head runs along the rails (X) and dips (Z).
    let bedExtra = 0, headExtra = 0, zExtra = 0;
    if (c.bed && v > c.bed[0] && v < c.bed[1] + 0.6) { const k = clamp((v - c.bed[0]) / (c.bed[1] - c.bed[0])); bedExtra = Math.sin(k * Math.PI * 2) * 0.05 * (1 - S((v - c.bed[1]) / 0.6)); }
    if (c.head && v > c.head[0] && v < c.head[1] + 0.6) { const k = clamp((v - c.head[0]) / (c.head[1] - c.head[0])); headExtra = Math.sin(k * Math.PI * 2) * 0.06 * (1 - S((v - c.head[1]) / 0.6)); zExtra = Math.max(0, Math.sin(k * Math.PI * 2 + Math.PI / 2)) * 0.012 * (1 - S((v - c.head[1]) / 0.6)) * clamp((v - c.head[0]) / 0.3); }
    // the bit change (T4): the head parks near the holder, the slider rises
    const sw = c.swap, swk = sw ? S((v - sw[0]) / 0.6) * (1 - S((v - sw[1] + 0.1) / 0.6)) : 0;
    const parkX = -0.06;
    head.position.x = lerp(BOARD.x + px + headExtra, parkX, swk);
    bed.position.z = TOOL_Z - (BOARD.z + pz) + bedExtra;
    // Z: the slider lowers the bit into the copper while it works; up for travel; up high for the bit change
    const CLEAR = 0.008, DEPTH = 0.0001;
    const zDown = T.down ? (CLEAR + DEPTH) : 0;
    slider.position.y = -zDown - zExtra + swk * 0.02;
    // the T1 approach: before the job the head waits clear (no dip)
    tipPos.set(head.position.x, BOARD_TOP + CLEAR - zDown - zExtra + swk * 0.02, TOOL_Z);
    root.updateMatrixWorld(true);

    // grooves up to the current point of the job
    const uM = v < c.mill[0] ? 0 : v > c.mill[1] ? tot : clamp((v - c.mill[0]) / (c.mill[1] - c.mill[0])) * tot;
    for (const g of grooves) showStrip(g, clamp((uM - g.s.t0) / g.s.w));
    const uC = v < c.cut[0] ? 0 : v > c.cut[1] ? otot : clamp((v - c.cut[0]) / (c.cut[1] - c.cut[0])) * otot;
    for (const g of slotsCut) showStrip(g, clamp((uC - g.s.t0) / g.s.w));

    // the spindle's red sweep while it runs
    const cw = c.cutaway ? S((v - c.cutaway[0]) / 0.5) * (1 - S((v - c.cutaway[1]) / 0.5)) : 0;
    frontBar.visible = cw < 0.98; frontBar.position.y = LOOP.y + cw * 0.05; frontBar.scale.setScalar(Math.max(1e-3, 1 - cw));
    const sp = speed(v); spin.visible = sp > 0.02; sweepMat.opacity = 0.35 + 0.65 * sp; spin.rotation.y = angAt(v);

    // bits: V-bit in the collet for the traces; a quick change to the end mill before the outline (c.change);
    // the slow change back (c.swap) shows how: the end mill drops out and goes to the holder, the V-bit comes in
    const ch = c.change ?? 999;
    const vInCollet = v < ch || (sw && v > sw[1] - 0.2);
    const colletP = inCollet();
    const bitRot = angAt(v);
    const placeBit = (b, p, rot = 0, s = 1) => { b.position.copy(p); b.rotation.set(0, rot, 0); b.scale.setScalar(Math.max(1e-3, s)); };
    const popK = back((v - ch) / 0.35);
    if (!sw || v < sw[0] + 0.6) {
      if (vInCollet) { placeBit(bitV, colletP, bitRot); placeBit(bitE, slots[1]); }
      else { placeBit(bitE, colletP, bitRot, v < ch + 0.35 ? popK : 1); placeBit(bitV, slots[0]); }
    } else {
      const t0 = sw[0] + 0.6, t1 = sw[0] + 0.6 + (sw[1] - sw[0] - 0.6) * 0.5, t2 = sw[1] - 0.2;
      // out: the end mill slides down out of the collet, then arcs to its slot
      const kOut = clamp((v - t0) / (t1 - t0)), drop = S(kOut / 0.3), fly = S((kOut - 0.3) / 0.7);
      const outStart = colletP.clone().add(v3(0, -0.012 * drop, 0));
      placeBit(bitE, fly > 0 ? bez(outStart, slots[1], 0.06, fly) : outStart);
      // in: the V-bit lifts from its slot and arcs up into the collet
      const kIn = clamp((v - t1) / (t2 - t1)), fly2 = S(kIn / 0.7), push = S((kIn - 0.7) / 0.3);
      const inEnd = colletP.clone().add(v3(0, -0.012 * (1 - push), 0));
      placeBit(bitV, kIn <= 0 ? slots[0] : fly2 < 1 ? bez(slots[0], colletP.clone().add(v3(0, -0.012, 0)), 0.06, fly2) : inEnd);
    }

    // chips while cutting
    for (let i = 0; i < CH; i++) {
      const k = chipK[i], win = k.b < 0.75 ? c.mill : c.cut, born = win[0] + (win[1] - win[0]) * (0.05 + 0.9 * ((k.b < 0.75 ? k.b / 0.75 : (k.b - 0.75) / 0.25))), age = v - born, Tb = toolAt(born);
      if (age < 0 || age > 0.5 || !Tb.down) { chips.setMatrixAt(i, hide); continue; }
      const p = root.worldToLocal(blank.localToWorld(onBoard(Tb.p[0], Tb.p[1])));
      dummy.position.set(p.x + k.vx * age, p.y + k.vy * age - 0.25 * age * age, p.z + k.vz * age); dummy.rotation.set(k.a + age * 9, k.a, 0); dummy.scale.setScalar(Math.max(0.01, 1 - age / 0.5)); dummy.updateMatrix(); chips.setMatrixAt(i, dummy.matrix);
    }
    chips.instanceMatrix.needsUpdate = true;

    root.updateMatrixWorld(true);
    place(v);
    renderer.render(scene, cam);
    const out = {}; for (const [k, f] of Object.entries(anchors)) out[k] = project(f()); return out;
  }
  return { render, PARTS };
}
