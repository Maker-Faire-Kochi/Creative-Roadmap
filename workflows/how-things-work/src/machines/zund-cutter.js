// A Zünd G3-class digital flatbed cutter, an ILLUSTRATION (not an engineering drawing), built for
// design-system/3d/STANDARD.md: our own procedural geometry (like the beam kit), opaque Lambert faces from the
// palette, 1px ink hairlines, the standard light pair, no shadows, an orthographic camera, real scale in metres.
// Colour has a purpose: red marks the drive inputs (the beam's servo motor) and the laser pointer's dot (an action);
// cyan marks a state or connection (the vacuum holding the sheet, the camera finding its mark).
//
// How it works, as drawn (research: output/research/reports/Zund digital cutter explained.md; Zünd G3 data sheet
// 08-2023, Modules & Tools catalogue 05/2023): a working area of 1.8 m × 2.5 m (G3 L-2500, as at KSUM's fab lab in
// Kochi). The gantry beam spans the table's width and travels along its length (X); the head carriage runs along the
// beam (Y); each tool module drops on its own Z. The head carries three modules: a cutting tool (knife), a creasing
// wheel and the ICC camera with a laser pointer. The vacuum table holds the sheet flat by suction through the cutting
// underlay. The job here is a cardboard phone stand: the camera registers the sheet, the wheel creases the fold lines,
// the knife cuts the slot and the outline, and the part comes out and folds up. The drive's mechanism (belt or rack) is
// not published, so it stays under covers.
//
// Runs in the HyperFrames page: `create(ds, opts)` builds once and returns `render(v)`, a pure function of voice time v.

export const PARTS = {
  beam: "the gantry beam: travels along the table (X)",
  head: "the tool head: runs along the beam (Y)",
  cutter: "the cutting tool: a knife that drops on its own Z",
  creaser: "the creasing wheel: presses fold lines",
  camera: "the ICC camera: finds the sheet and its marks",
  table: "the vacuum table: suction holds the sheet flat",
  sheet: "the cardboard sheet",
  stand: "the part: a phone stand, folded",
  motor: "a servo motor: the drive input (red)",
};

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function create(ds, { canvas, width: W, height: H, cues, shots }) {
  const THREE = ds.THREE, m = ds.createMaterials();
  const S = ds.smoother, clamp = ds.clamp01, back = ds.backOut;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(); ds.addLights(scene);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 80);
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const lerp = (a, b, k) => a + (b - a) * k;

  const part = (geo, key, { edge = 20, mat, lines = true } = {}) => {
    const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat ?? m.face[key]));
    if (lines && key !== "dark") g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, edge), m.line));
    return g;
  };
  const at = (o, x, y, z) => (o.position.set(x, y, z), o);
  const box = (w, h, d, key, o) => part(new THREE.BoxGeometry(w, h, d), key, o);
  const cyl = (r, h, key, o = {}) => part(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg ?? 32), key, { edge: 30, ...o });

  // ── dimensions (m): G3 L-2500 working area 1.8 (Y, across) × 2.5 (X, along) ──
  const T = { x: 1.25, z: 0.9, top: 0.9 };            // working area half-sizes; felt top height
  const root = new THREE.Group(); scene.add(root);

  // body, plinth, feet
  root.add(at(box(2 * T.x + 0.5, 0.56, 2 * T.z + 0.26, "light"), 0, 0.57, 0));
  root.add(at(box(2 * T.x + 0.3, 0.22, 2 * T.z + 0.06, "mid"), 0, 0.16, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) root.add(at(box(0.12, 0.05, 0.12, "dark"), sx * (T.x + 0.05), 0.025, sz * (T.z - 0.05)));
  // a dark band along the front (as on the machine)
  root.add(at(box(2 * T.x + 0.52, 0.12, 0.01, "dark"), 0, 0.74, T.z + 0.135));
  // the cutting underlay (felt) on the vacuum plate
  const felt = at(box(2 * T.x + 0.2, 0.025, 2 * T.z + 0.1, "stone"), 0, T.top - 0.0125, 0); root.add(felt);
  // side rails along X, with a dark strip where the drive runs (covered)
  for (const sz of [-1, 1]) {
    root.add(at(box(2 * T.x + 0.5, 0.1, 0.1, "light"), 0, T.top + 0.04, sz * (T.z + 0.1)));
    root.add(at(box(2 * T.x + 0.46, 0.02, 0.012, "dark"), 0, T.top + 0.06, sz * (T.z + 0.1) - sz * 0.056));
  }
  // vacuum pump under the table, its hose up into the plate
  const pump = at(box(0.5, 0.36, 0.42, "mid"), -T.x - 0.55, 0.18, 0.2); root.add(pump);
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(-T.x - 0.55, 0.36, 0.2), v3(-T.x - 0.55, 0.62, 0.25), v3(-T.x - 0.3, 0.6, 0.3)]), 24, 0.045, 10), m.face.dark);
  root.add(hose);

  // ── the gantry: beam (Y across), end carriages on the rails, the head carriage with three modules ──
  const gantry = new THREE.Group(); root.add(gantry);
  const BEAM_Y = T.top + 0.22;
  gantry.add(at(box(0.2, 0.2, 2 * T.z + 0.44, "light"), 0, BEAM_Y, 0));
  gantry.add(at(box(0.205, 0.035, 2 * T.z + 0.3, "dark"), 0, BEAM_Y - 0.05, 0));     // the beam's dark front band
  for (const sz of [-1, 1]) {
    gantry.add(at(box(0.36, 0.26, 0.16, "light"), 0, T.top + 0.12, sz * (T.z + 0.17)));
  }
  const motor = at(new THREE.Group(), 0.05, BEAM_Y + 0.13, T.z + 0.17); gantry.add(motor);   // the drive input
  motor.add(cyl(0.035, 0.12, "red"));
  // cable chain on top of the beam
  gantry.add(at(box(0.08, 0.05, 2 * T.z, "dark"), -0.04, BEAM_Y + 0.125, 0));

  // The head, modelled on the real one (IMG_4636/4637): three tall white module housings side by side on a carriage
  // plate; under them, left to right as the camera sees it, the creasing tool (a silver body, a dark knurled ring, a
  // fork holding the wheel), the oscillating knife (a brass motor block, a silver body, a ribbed bellows, the blade) and
  // the ICC camera (an aluminium plate with its label, connectors and a downward lens in an LED ring). Each tool is
  // built up from its working tip (local y = 0), which rides TIP_UP above the sheet until its module drops it.
  const head = new THREE.Group(); gantry.add(head);
  const TIP_UP = 0.03, TX = 0.25;          // tips ride 30 mm above the sheet; the tools' line in front of the beam
  head.add(at(box(0.05, 0.36, 0.42, "metal"), 0.135, BEAM_Y - 0.01, 0));                        // carriage plate
  head.add(at(box(0.1, 0.03, 0.4, "metal"), TX - 0.01, T.top + TIP_UP + 0.165, 0));               // the tools' mounting rail
  const roundBox = (w, h, d, r) => {   // a housing: rounded vertical edges (w along x, d along z), h tall
    const sh = new THREE.Shape(), x = w / 2, z = d / 2;
    sh.moveTo(-x + r, -z); sh.lineTo(x - r, -z); sh.quadraticCurveTo(x, -z, x, -z + r); sh.lineTo(x, z - r); sh.quadraticCurveTo(x, z, x - r, z);
    sh.lineTo(-x + r, z); sh.quadraticCurveTo(-x, z, -x, z - r); sh.lineTo(-x, -z + r); sh.quadraticCurveTo(-x, -z, -x + r, -z);
    return new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2);
  };
  const MOD = [{ name: "creaser", z: 0.115 }, { name: "cutter", z: 0.0 }, { name: "camera", z: -0.115 }];
  const modules = {};
  for (const md of MOD) {
    // the housing (fixed to the head) and the tool (on its own Z)
    const housing = part(roundBox(0.12, 0.2, 0.1, 0.02), "light", { edge: 35 });
    housing.position.set(TX - 0.045, T.top + TIP_UP + 0.18, md.z); head.add(housing);
    head.add(at(box(0.002, 0.2, 0.1, "mid", { lines: false }), TX + 0.016, T.top + TIP_UP + 0.28, md.z));   // its front seam
    const g = new THREE.Group(); g.position.set(TX, T.top + TIP_UP, md.z); head.add(g);
    const zg = new THREE.Group(); g.add(zg);
    if (md.name === "creaser") {
      zg.add(at(cyl(0.033, 0.07, "metal"), 0, 0.11, 0));                      // silver body
      zg.add(at(cyl(0.036, 0.022, "dark"), 0, 0.157, 0));                     // knurled ring
      for (let k = 0; k < 10; k++) { const r = box(0.004, 0.022, 0.004, "mid", { lines: false }); r.position.set(Math.cos(k / 10 * Math.PI * 2) * 0.036, 0.157, Math.sin(k / 10 * Math.PI * 2) * 0.036); zg.add(r); }
      zg.add(at(cyl(0.022, 0.02, "metal"), 0, 0.068, 0));                     // neck
      // the fork and wheel turn together on the tool's T axis, so the wheel runs along the line it creases
      const steer = new THREE.Group(); zg.add(steer); modules.steer = steer;
      for (const sz of [-1, 1]) steer.add(at(box(0.05, 0.05, 0.005, "metal"), 0, 0.045, sz * 0.012));   // the fork
      const wheel = new THREE.Group(); wheel.position.y = 0.03; steer.add(wheel);
      const w = part(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 32).rotateX(Math.PI / 2), "light", { edge: 30 });
      wheel.add(w);
      for (let k = 0; k < 3; k++) { const sp = box(0.052, 0.004, 0.011, "mid", { lines: false }); sp.rotation.z = k * Math.PI / 3; wheel.add(sp); }
      wheel.add(cyl(0.008, 0.014, "dark", { seg: 16 })).children.at(-1).rotation.x = Math.PI / 2;
      modules.wheel = wheel;
    } else if (md.name === "cutter") {
      const mb = at(box(0.055, 0.04, 0.05, "woodDark"), -0.005, 0.175, 0); zg.add(mb);                 // brass motor block
      const motorC = cyl(0.016, 0.05, "dark", { seg: 20 }); motorC.rotation.z = Math.PI / 2; motorC.position.set(0.03, 0.18, 0); zg.add(motorC);
      zg.add(at(cyl(0.032, 0.06, "metal"), 0, 0.125, 0));                     // silver body
      zg.add(at(cyl(0.034, 0.012, "light"), 0, 0.15, 0));                     // label band
      zg.add(at(cyl(0.027, 0.05, "dark"), 0, 0.07, 0));                       // bellows
      for (let k = 0; k < 4; k++) zg.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0025, 6, 24).rotateX(Math.PI / 2), m.face.mid), 0, 0.052 + k * 0.012, 0));
      zg.add(at(cyl(0.008, 0.03, "metal", { seg: 14 }), 0, 0.032, 0));         // blade holder
      const knife = new THREE.Group(); knife.position.y = 0.017; zg.add(knife);
      const bs = new THREE.Shape(); bs.moveTo(-0.008, 0); bs.lineTo(0.008, 0); bs.lineTo(0.002, -0.022); bs.lineTo(-0.008, -0.012); bs.lineTo(-0.008, 0);
      knife.add(part(new THREE.ExtrudeGeometry(bs, { depth: 0.0016, bevelEnabled: false }).translate(0, 0, -0.0008), "light", { edge: 1 }));
      modules.blade = knife;
    } else {
      zg.add(at(box(0.02, 0.17, 0.06, "metal"), 0.0, 0.11, 0));                // the camera's aluminium plate
      zg.add(at(box(0.002, 0.045, 0.036, "light"), 0.011, 0.07, 0));          // its label
      for (const y of [0.15, 0.125]) { const cn = cyl(0.008, 0.012, "dark", { seg: 14 }); cn.rotation.z = Math.PI / 2; cn.position.set(0.014, y, 0.012); zg.add(cn); }
      zg.add(at(cyl(0.016, 0.02, "metal"), 0.0, 0.02, 0));                    // lens barrel
      zg.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.003, 8, 24).rotateX(Math.PI / 2), m.glow), 0, 0.009, 0));   // LED ring
      zg.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.009, 20).rotateX(Math.PI / 2), m.face.dark), 0, 0.0095, 0));     // lens
      // its cable up to the beam
      head.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(TX + 0.015, T.top + TIP_UP + 0.15, md.z + 0.012), v3(TX + 0.06, T.top + TIP_UP + 0.22, md.z - 0.03), v3(TX - 0.02, T.top + TIP_UP + 0.33, md.z - 0.06)]), 16, 0.004, 6), m.face.dark));
    }
    modules[md.name] = { g, zg, z: md.z };
  }

  // ── the cardboard sheet, the registration mark, the job (a phone stand) ──
  const SHEET = { x: 0.15, z: 0.05, w: 1.2, d: 0.8, t: 0.007 };
  const sheet = new THREE.Group(); root.add(sheet);
  sheet.add(box(SHEET.w, SHEET.t, SHEET.d, "wood"));
  const mark = at(box(0.03, 0.001, 0.03, "dark"), -SHEET.w / 2 + 0.06, SHEET.t / 2 + 0.0005, -SHEET.d / 2 + 0.06); sheet.add(mark);
  const onSheet = (x, z) => v3(SHEET.x + x, T.top + SHEET.t + 0.001, SHEET.z + z);

  // the stand's flat pattern (sheet coords, metres): 0.36 × 0.16, creases at x = -0.02 and x = 0.10, a cable slot
  const P = { x0: -0.18, x1: 0.18, z0: -0.08, z1: 0.08, c1: -0.02, c2: 0.10 };
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
  const job = [   // the order the machine works: creases (wheel), the slot, then the outline (knife)
    { tool: "creaser", pts: [[P.c1, P.z0 + 0.01], [P.c1, P.z1 - 0.01]] },
    { tool: "creaser", pts: [[P.c2, P.z1 - 0.01], [P.c2, P.z0 + 0.01]] },
    { tool: "cutter", pts: rect(P.c1 + 0.03, -0.025, P.c2 - 0.03, 0.025) },
    { tool: "cutter", pts: rect(P.x0, P.z0, P.x1, P.z1) },
  ];
  // timeline weights: working length at 1, travel between paths faster
  const segs = []; let prev = [mark.position.x, mark.position.z];
  for (const j of job) {
    segs.push({ kind: "travel", tool: j.tool, a: prev, b: j.pts[0] });
    for (let i = 0; i + 1 < j.pts.length; i++) segs.push({ kind: "work", tool: j.tool, a: j.pts[i], b: j.pts[i + 1] });
    prev = j.pts.at(-1);
  }
  segs.push({ kind: "travel", tool: "cutter", a: prev, b: [P.x0 - 0.12, P.z1 + 0.1] });
  let tot = 0; for (const s of segs) { s.len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]); s.w = s.len * (s.kind === "work" ? 1 : 0.35) + (s.kind === "travel" ? 0.04 : 0); s.t0 = tot; tot += s.w; }
  // drawn lines: cut lines in ink, crease lines in mid (a pressed groove)
  const lineGroup = new THREE.Group(); root.add(lineGroup);
  const drawn = segs.filter((s) => s.kind === "work").map((s) => {
    const geo = new THREE.BufferGeometry().setFromPoints([onSheet(s.a[0], s.a[1]), onSheet(s.b[0], s.b[1])]);
    const mat = s.tool === "cutter" ? m.line : new THREE.LineDashedMaterial({ color: "#3A3A36", dashSize: 0.016, gapSize: 0.007 });
    const l = new THREE.Line(geo, mat); if (s.tool !== "cutter") l.computeLineDistances(); lineGroup.add(l);
    return { s, l, geo };
  });

  // the part: three panels hinged on the creases, built at the pattern's place; it lifts out and folds
  const stand = new THREE.Group(); root.add(stand);
  const panel = (x0, x1, slot) => {
    const sh = new THREE.Shape(); sh.moveTo(x0, P.z0); sh.lineTo(x1, P.z0); sh.lineTo(x1, P.z1); sh.lineTo(x0, P.z1); sh.lineTo(x0, P.z0);
    if (slot) { const h = new THREE.Path(); h.moveTo(slot[0], -0.025); h.lineTo(slot[1], -0.025); h.lineTo(slot[1], 0.025); h.lineTo(slot[0], 0.025); h.lineTo(slot[0], -0.025); sh.holes.push(h); }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: SHEET.t, bevelEnabled: false }).rotateX(Math.PI / 2);   // lies in x–z, thickness down
    return part(geo, "wood", { edge: 30 });
  };
  // hinge groups: base panel B (c1..c2) is the root; back A hinges at c1; lip C hinges at c2
  const B = new THREE.Group(); stand.add(B);
  B.add(panel(P.c1, P.c2, [P.c1 + 0.03, P.c2 - 0.03]));
  const hA = at(new THREE.Group(), P.c1, 0, 0); B.add(hA); const A = panel(P.x0, P.c1); A.position.x = -P.c1; hA.add(A);
  const hC = at(new THREE.Group(), P.c2, 0, 0); B.add(hC); const C = panel(P.c2, P.x1); C.position.x = -P.c2; hC.add(C);
  // a generic phone (no brand): a dark slab with a pale screen, leaned on the stand at the end
  const phone = new THREE.Group(); stand.add(phone);
  phone.add(box(0.008, 0.16, 0.075, "dark"));
  phone.add(at(box(0.001, 0.145, 0.066, "water"), 0.0045, 0, 0));

  // vacuum: cyan rings on the uncovered underlay, pulsing while suction holds the sheet
  const rings = new THREE.Group(); root.add(rings);
  const ringGeo = new THREE.RingGeometry(0.018, 0.024, 24).rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: ds.KEYS?.cyan ?? "#00AEEF", transparent: true, depthWrite: false });
  const ringList = [];
  for (let ix = 0; ix < 13; ix++) for (let iz = 0; iz < 9; iz++) {
    const x = -T.x + 0.1 + ix * ((2 * T.x - 0.2) / 12), z = -T.z + 0.1 + iz * ((2 * T.z - 0.2) / 8);
    const inside = Math.abs(x - SHEET.x) < SHEET.w / 2 + 0.03 && Math.abs(z - SHEET.z) < SHEET.d / 2 + 0.03;
    if (inside) continue;
    const r = new THREE.Mesh(ringGeo, ringMat.clone()); r.position.set(x, T.top + 0.002, z); rings.add(r); ringList.push({ r, ph: (ix * 0.37 + iz * 0.61) % 1 });
  }
  // The conveyor (the G3 L-2500 at Kochi has one): the belt is the cutting surface and carries the material along X.
  // A roll of fabric (the scene's one accent blue) sits on brackets at the feed end (+x) and unrolls onto the belt.
  const beltMarks = [];
  for (let i = 0; i < 12; i++) { const b = box(0.012, 0.001, 2 * T.z + 0.06, "dark", { lines: false }); b.position.y = T.top + 0.0005; root.add(b); beltMarks.push(b); }
  const ROLL = { x: T.x + 0.42, y: T.top + 0.12, r: 0.09, len: 1.5 };
  const roll = new THREE.Group(); roll.position.set(ROLL.x, ROLL.y, 0); root.add(roll);
  const rollBody = part(new THREE.CylinderGeometry(ROLL.r, ROLL.r, ROLL.len, 40).rotateX(Math.PI / 2), "accent", { edge: 40 }); roll.add(rollBody);
  const core = cyl(0.025, ROLL.len + 0.12, "metal", { seg: 16 }); core.rotation.x = Math.PI / 2; roll.add(core);
  for (const sz of [-1, 1]) roll.add(at(box(0.05, 0.14, 0.03, "mid"), 0, -0.07, sz * (ROLL.len / 2 + 0.06)));
  const web = new THREE.Group(); root.add(web);       // the fabric on the belt: a thin accent sheet, length = fed so far
  const webBody = part(new THREE.BoxGeometry(1, 0.002, ROLL.len), "accent", { edge: 20 }); web.add(webBody);
  const drape = part(new THREE.BoxGeometry(0.004, 1, ROLL.len), "accent", { edge: 20 }); root.add(drape);   // roll → belt

  // the laser pointer's dot and the camera's found-mark ring
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.008, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ED1C24" })); root.add(dot);
  const found = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.036, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#00AEEF", transparent: true, depthWrite: false })); root.add(found);
  // chips of cardboard flicked by the knife (seeded)
  const CH = 90, chips = new THREE.InstancedMesh(new THREE.BoxGeometry(0.006, 0.002, 0.004), m.face.woodDark, CH); chips.frustumCulled = false; root.add(chips);
  const cr = rng(5), chipK = Array.from({ length: CH }, () => ({ b: cr(), vx: (cr() - 0.5) * 0.3, vz: (cr() - 0.5) * 0.3, vy: 0.2 + cr() * 0.3, a: cr() * 6 }));
  const dummy = new THREE.Object3D(), hide = new THREE.Matrix4().makeScale(0, 0, 0);

  // ── camera: shots in voice time, eased and drifting (as the coconut machine) ──
  const shotAt = (v) => {
    let i = 0; while (i + 1 < shots.length && shots[i + 1].at <= v) i++;
    const s = shots[i], p = shots[Math.max(0, i - 1)], k = i === 0 ? 1 : S((v - s.at) / (s.ease ?? 0.9)), h = v - s.at;
    const mix = (key) => lerp(p[key], s[key], k);
    // a shot may follow the head ("follow": true): its look point rides with the tool
    const lk = (sh) => sh.follow ? [tipPos.x + (sh.look?.[0] ?? 0), T.top + (sh.look?.[1] ?? 0.1), tipPos.z + (sh.look?.[2] ?? 0)] : sh.look;
    const L0 = lk(p), L1 = lk(s);
    return { look: [0, 1, 2].map((j) => lerp(L0[j], L1[j], k)), h: mix("h") * (1 - (s.push ?? 0.01) * h), yaw: mix("yaw") + (s.drift ?? 0.02) * h, el: mix("el") };
  };
  const place = (v) => {
    const { look, h, yaw, el } = shotAt(v), d = 8;
    cam.position.set(look[0] + Math.sin(yaw) * Math.cos(el) * d, look[1] + Math.sin(el) * d, look[2] + Math.cos(yaw) * Math.cos(el) * d);
    cam.lookAt(look[0], look[1], look[2]);
    ds.fitOrtho(cam, W, H, h);
    const off = -(cues.lift ?? 0.1) * h; cam.top += off; cam.bottom += off; cam.updateProjectionMatrix();
  };

  // where the job is at time v: [x, z] on the sheet, the active tool, and whether it is down
  // The job's progress u at time v. With cues.crease and cues.cut, the creasing (and the move to it) plays in the
  // first window and the cutting in the second, timed to the words; between them the head waits, tools up.
  const WC = segs.find((s) => s.tool === "cutter").t0;
  if (cues.crease && cues.cut) cues.job = [cues.crease[0], cues.cut[1]];
  const uOf = (v) => {
    if (!(cues.crease && cues.cut)) return clamp((v - cues.job[0]) / (cues.job[1] - cues.job[0])) * tot;
    if (v <= cues.crease[1]) return clamp((v - cues.crease[0]) / (cues.crease[1] - cues.crease[0])) * WC;
    if (v < cues.cut[0]) return WC;
    return WC + clamp((v - cues.cut[0]) / (cues.cut[1] - cues.cut[0])) * (tot - WC);
  };
  const heading = (s) => { let a = -Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]); while (a > Math.PI / 2) a -= Math.PI; while (a <= -Math.PI / 2) a += Math.PI; return a; };
  const steerAt = (u) => {
    let ang = 0;
    for (const [i, s] of segs.entries()) {
      if (s.tool !== "creaser" || u < s.t0) break;
      if (s.kind === "work") ang = heading(s);
      else { const next = segs.slice(i + 1).find((x) => x.tool === "creaser" && x.kind === "work"); if (next) ang = lerp(ang, heading(next), S((u - s.t0) / s.w)); }
    }
    return ang;
  };
  const jobAt = (v) => {
    const [a] = cues.job, u = uOf(v);
    if (v < a) return { p: [mark.position.x, mark.position.z], tool: "camera", down: 0, k: 0 };
    let s = segs.find((s) => u >= s.t0 && u <= s.t0 + s.w + 1e-9) ?? segs.at(-1);
    const k = s.w ? clamp((u - s.t0) / s.w) : 1;
    // travel: lift for the first and last 25% of the move
    const waiting = cues.crease && v > cues.crease[1] && v < cues.cut[0];
    const down = s.kind === "work" && !waiting ? 1 : 0;
    return { p: [lerp(s.a[0], s.b[0], k), lerp(s.a[1], s.b[1], k)], tool: s.tool, down, k, u };
  };
  const tipPos = v3(0, 0, 0);

  const anchors = {
    beam: () => gantry.localToWorld(v3(0, BEAM_Y + 0.1, -T.z * 0.55)),
    head: () => head.localToWorld(v3(0.18, BEAM_Y + 0.15, 0)),
    cutter: () => modules.cutter.zg.localToWorld(v3(0.03, 0.07, 0)),
    creaser: () => modules.creaser.zg.localToWorld(v3(0.02, 0.035, 0)),
    camera: () => modules.camera.zg.localToWorld(v3(0.012, 0.07, 0)),
    table: () => v3(-T.x + 0.25, T.top, T.z - 0.2),
    sheet: () => v3(SHEET.x - SHEET.w / 2 + 0.15, T.top + SHEET.t, SHEET.z + SHEET.d / 2 - 0.1),
    stand: () => stand.localToWorld(v3(0, 0.08, 0)),
    roll: () => roll.localToWorld(v3(0, ROLL.r, ROLL.len * 0.3)),
    conveyor: () => v3(0.35, T.top, T.z - 0.25),
    motor: () => motor.localToWorld(v3(0, 0.08, 0)),
  };
  const project = (p) => { p.project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, front: p.z > -1 && p.z < 1 }; };

  function render(v) {
    const c = cues;
    const pop = back((v - c.start) / 0.6); root.scale.setScalar(Math.max(1e-3, pop));

    // the sheet: placed on the table (drops from above), then the vacuum pulls it flat
    // cues.release [a, b]: the vacuum switches off (the sheet lifts free) and back on
    const rel = c.release ? S((v - c.release[0]) / 0.4) * (1 - S((v - c.release[1]) / 0.4)) : 0;
    const land = S((v - c.sheet) / 0.6), vac = S((v - c.vacuum[0]) / 0.5) * (1 - rel);
    sheet.visible = v > c.sheet - 0.05;
    const curl = (1 - vac) * 0.012 * land;
    sheet.position.set(SHEET.x, T.top + SHEET.t / 2 + (1 - land) * 0.5 + curl, SHEET.z);
    sheet.rotation.set(0, 0, (1 - vac) * 0.01 * land);
    const pulse = vac * (1 - S((v - c.vacuum[1]) / 0.6));
    if (rel > 0.01) sheet.position.y += rel * 0.03;   // released: it lifts free of the table
    // the conveyor: the belt moves (its marks travel -x), the fabric feeds off the roll, the cardboard rides away
    const cv = c.conveyor, on = cv ? clamp((v - cv[0]) / 0.4) * (1 - clamp((v - cv[1] + 0.3) / 0.3)) : 0;
    const shift = cv && v > cv[0] ? 0.22 * Math.max(0, v - cv[0] - 0.4) + 0.11 * (1 - Math.exp(-Math.max(0, v - cv[0]) * 2)) : 0;
    const inBelt = cv && v > cv[0] && v < cv[1];
    beltMarks.forEach((b, i) => { b.visible = inBelt; b.position.x = -T.x - 0.1 + ((((i * 0.25 - (inBelt ? shift : 0)) % 3) + 3) % 3); b.visible = inBelt && b.position.x < T.x + 0.1; });
    roll.visible = on > 0.001; roll.scale.setScalar(Math.max(1e-3, back(on * 1.2)));
    rollBody.rotation.z = 0; roll.rotation.z = inBelt ? shift / ROLL.r : 0;
    const fed = inBelt ? Math.min(2 * T.x + 0.3, shift * 1.0) : 0;
    web.visible = drape.visible = inBelt && fed > 0.01;
    web.scale.set(Math.max(0.001, fed), 1, 1); web.position.set(T.x + 0.2 - fed / 2, T.top + 0.002, 0);
    drape.scale.set(1, ROLL.y + ROLL.r - T.top, 1); drape.position.set(T.x + 0.21, (ROLL.y + ROLL.r + T.top) / 2, 0); drape.rotation.z = 0.25;
    if (inBelt) { sheet.position.x = SHEET.x - shift; sheet.visible = sheet.position.x > -T.x - 0.9; }
    const cvOff = c.conveyor && v > c.conveyor[0] && v < c.conveyor[1] ? 0 : 1;
    for (const { r, ph } of ringList) { const k = ((v * 0.9 + ph) % 1); r.material.opacity = pulse * cvOff * (0.85 - 0.6 * k); r.scale.setScalar(0.6 + 0.9 * k); r.visible = pulse * cvOff > 0.01; }

    // the job: the head follows the active tool over the path
    const J = jobAt(v);
    const camPhase = clamp((v - c.register[0]) / (c.register[1] - c.register[0]));
    let target = J.p, tool = J.tool;
    if (v < c.job[0]) { tool = "camera"; target = [mark.position.x, mark.position.z]; }
    // before the camera's move the head waits at home (the far end), then travels to the mark
    const home = [-SHEET.w / 2 - 0.45, 0.3];   // parks at the far (-x) end, behind the part as the camera sees it
    if (v < c.register[0]) target = home;
    else if (camPhase < 1 && v < c.job[0]) { const k = S(camPhase / 0.45); target = [lerp(home[0], mark.position.x, k), lerp(home[1], mark.position.z, k)]; }
    if (v > c.job[1]) { const k = S((v - c.job[1]) / 0.8); target = [lerp(J.p[0], home[0], k), lerp(J.p[1], home[1], k)]; tool = "cutter"; }
    const off = modules[tool].z;
    gantry.position.x = SHEET.x + target[0] - 0.25;
    head.position.z = SHEET.z + target[1] - off;
    tipPos.copy(onSheet(target[0], target[1]));
    // Z: the active module drops while working; the others stay up
    for (const md of MOD) {
      const down = md.name === tool && J.down && v >= c.job[0] && v <= c.job[1] ? 1 : 0;
      const zk = md.name === "cutter" || md.name === "creaser" ? down : 0;
      modules[md.name].zg.position.y = -zk * (TIP_UP - SHEET.t + (md.name === "cutter" ? 0.0 : 0.002));
    }
    // tool display beat: the modules drop one after another (their own Z)
    if (v > c.tools[0] && v < c.tools[1]) {
      const n = MOD.length;
      MOD.forEach((md, i) => { const a0 = c.tools[0] + i * (c.tools[1] - c.tools[0]) / n; const k = Math.sin(Math.PI * clamp((v - a0) / ((c.tools[1] - c.tools[0]) / n))); modules[md.name].zg.position.y = -k * (md.name === "camera" ? 0.008 : 0.022); });
    }
    modules.blade.rotation.y = Math.atan2(0, 1);
    if (J.tool === "cutter" && J.down && v >= c.job[0] && v <= c.job[1]) {   // the knife steers along the cut (T axis)
      const s = segs.find((s) => J.u >= s.t0 && J.u <= s.t0 + s.w + 1e-9); if (s) modules.blade.rotation.y = -Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]);
    }
    // the wheel steers: along each crease line (a wheel has no front, so the heading is taken modulo half a turn), and
    // it turns to the next line's heading during the move between lines (user, 2026-12-12: it was fixed in one direction)
    modules.steer.rotation.y = v >= (c.crease ?? c.job)[0] ? steerAt(uOf(v)) : 0;
    if (J.tool === "creaser") modules.wheel.rotation.z = (J.u ?? 0) / 0.03;   // rolls: the angle is the distance over its radius
    // the knife oscillates while it cuts (a fast up-and-down stroke)
    modules.blade.position.y = 0.017 + (J.tool === "cutter" && J.down && v >= c.job[0] && v <= c.job[1] ? 0.003 * Math.sin(v * 2 * Math.PI * 23) : 0);

    // the laser dot and the camera's ring while registering
    dot.visible = v > c.register[0] + 0.2 && v < c.job[0] + 0.4;
    dot.position.copy(onSheet(target[0] + 0.0, target[1] + 0.0)).add(v3(0, 0.0015, 0));
    const fk = clamp((camPhase - 0.5) / 0.3) * (1 - clamp((v - c.job[0]) / 0.3));
    found.visible = fk > 0.01; found.position.copy(onSheet(mark.position.x, mark.position.z)).add(v3(0, 0.002, 0));
    found.material.opacity = fk; found.scale.setScalar(0.6 + 0.4 * S(fk));

    // drawn lines up to the current point of the job
    const u = uOf(v);
    for (const { s, l, geo } of drawn) {
      const k = clamp((u - s.t0) / s.w); l.visible = k > 0 && v < c.raise;
      const p0 = onSheet(s.a[0], s.a[1]), p1 = onSheet(lerp(s.a[0], s.b[0], k), lerp(s.a[1], s.b[1], k));
      geo.attributes.position.setXYZ(0, p0.x, p0.y, p0.z); geo.attributes.position.setXYZ(1, p1.x, p1.y, p1.z); geo.attributes.position.needsUpdate = true;
      if (s.tool !== "cutter") l.computeLineDistances();
    }
    // chips while cutting
    for (let i = 0; i < CH; i++) {
      const k = chipK[i], born = (c.cut ?? c.job)[0] + ((c.cut ?? c.job)[1] - (c.cut ?? c.job)[0]) * (0.1 + 0.85 * k.b), age = v - born, Jb = jobAt(born);
      if (age < 0 || age > 0.7 || Jb.tool !== "cutter" || !Jb.down) { chips.setMatrixAt(i, hide); continue; }
      const p = onSheet(Jb.p[0], Jb.p[1]);
      dummy.position.set(p.x + k.vx * age, p.y + k.vy * age - 1.6 * age * age, p.z + k.vz * age); dummy.rotation.set(k.a + age * 9, k.a, 0); dummy.scale.setScalar(Math.max(0.01, 1 - age / 0.7)); dummy.updateMatrix(); chips.setMatrixAt(i, dummy.matrix);
    }
    chips.instanceMatrix.needsUpdate = true;

    // the part: hidden until the outline is cut; then it lifts out, turns to the camera and folds; the phone leans on it
    const cutDone = v > c.job[1] - 0.05, lift = S((v - c.raise) / 0.9), fold = S((v - c.fold[0]) / (c.fold[1] - c.fold[0])), ph = back((v - c.phone) / 0.6);
    stand.visible = cutDone;
    const base = onSheet(0, 0);
    stand.position.set(base.x + lift * 0.0, base.y + lift * 0.32 + 0.0005, base.z + lift * 0.25);
    stand.rotation.set(0, -lift * 0.6, 0);
    // fold: the back (A) rises behind to ~70°, the lip (C) comes up to ~80°
    hA.rotation.z = -fold * 1.22; hC.rotation.z = fold * 1.4;   // the back rises behind, the lip rises in front
    phone.visible = ph > 0.01; phone.scale.setScalar(Math.max(1e-3, ph));
    // lean the phone on the back panel, its foot in the lip
    phone.position.set(P.c2 - 0.045, 0.08, 0); phone.rotation.set(0, 0, 0.42);

    place(v);
    renderer.render(scene, cam);
    const out = {}; for (const [k, f] of Object.entries(anchors)) out[k] = project(f()); return out;
  }
  return { render, PARTS };
}
