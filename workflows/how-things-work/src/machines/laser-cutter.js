// A Trotec Speedy 100 CO₂ laser engraver/cutter (the older, 8010/8011 body) with its fume extractor, an ILLUSTRATION
// (not an engineering drawing), built for design-system/3d/STANDARD.md: our own procedural geometry (like the beam
// kit), opaque Lambert faces from the palette, 1px ink hairlines, the standard light pair, no shadows, an orthographic
// camera, real scale in metres. Colour has a purpose: red is the laser beam and its spot (the action; the real CO₂
// beam is invisible infrared); cyan is a state (the air drawn out by the extractor). The real machine's red front,
// red head, dark-red focus tool and red extractor are drawn neutral, so the only red on screen is the beam.
//
// How it works, as drawn (research: output/research/reports/Trotec Speedy 100 laser cutter explained.md; footage
// IMG_4686–4695, shot 2026-11-30 at the Super Fab Lab, Kochi): a body of about 974 × 765 mm on its wheeled stand;
// under the clear lid a recessed working area of 610 × 305 mm with a honeycomb table on the Z table. A sealed,
// air-cooled CO₂ source lies along the back (whether glass or ceramic is not claimed); its beam turns forward at a
// mirror in the back right corner, turns again at a mirror on the X arm's right end (Trotec: mirror #2 is behind the
// right panel; #1's place is inferred), and a mirror in the head turns it down through the lens to a spot on the sheet.
// The arm moves front to back (Y) and the head runs along it (X), its cable chain lying on the arm (from the footage;
// the drive is not published, so it stays under covers). The head never moves in Z: the table rises until the focus
// tool hung on the head tips (manual focus, as he says: no autofocus). Smoke is drawn out through the slot at the back
// of the working area, along a hose, into the extractor's filter stages (which Atmos model it is, is not claimed).
// Cutaways keep faces opaque: the lid's glass lifts away as a window; the back housing's top and the right deck's
// cover lift off to show the beam path (the beam rods then draw through the arm's profile, where the real beam runs);
// the extractor's front lifts away to show its filters. The head is modelled on IMG_4690/4694: a chamfered block with
// a round cap on its front, a round lens tube ending in a cone nozzle, the air hose and the hanging focus tool.
//
// Runs in the HyperFrames page: `create(ds, opts)` builds once and returns `render(v)`, a pure function of voice time v.

export const PARTS = {
  machine: "the whole laser cutter",
  lid: "the clear lid: shut while the laser fires",
  bed: "the honeycomb cutting table on the Z table",
  sheet: "the material: plywood",
  arm: "the X arm: travels front to back (Y)",
  head: "the laser head: runs along the arm (X); a mirror and the focusing lens inside",
  chain: "the cable chain on the arm",
  lens: "the focusing lens in the head's nozzle",
  tube: "the sealed CO₂ laser source along the back (its build, glass or ceramic, is not claimed)",
  mirror: "the mirrors that turn the beam",
  beam: "the laser beam (red)",
  slot: "the exhaust slot at the back of the working area",
  hose: "the exhaust hose",
  extractor: "the fume extractor and its filters",
  keypad: "the keypad",
  focus: "the focus tool, hung on the head: the table rises until it tips (manual focus)",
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
  const RED = "#ED1C24", CYAN = "#00AEEF";

  const part = (geo, key, { edge = 20, mat, lines = true } = {}) => {
    const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat ?? m.face[key]));
    if (lines && key !== "dark") g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, edge), m.line));
    return g;
  };
  const at = (o, x, y, z) => (o.position.set(x, y, z), o);
  const box = (w, h, d, key, o) => part(new THREE.BoxGeometry(w, h, d), key, o);
  // a box given by its extents
  const boxX = (x0, x1, y0, y1, z0, z1, key, o) => at(box(x1 - x0, y1 - y0, z1 - z0, key, o), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const cyl = (r, h, key, o = {}) => part(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg ?? 28), key, { edge: 30, ...o });

  // ── dimensions (m). Speedy 100: working area 610 × 305 mm. The body's size is read from the footage against the
  // working area (sourced outer size in the report). x = left → right, z = back → front, y = up. ──
  const B = { x0: -0.487, x1: 0.487, z0: -0.38, z1: 0.38 };       // the body's footprint: 974 × 765 mm (8010/8011 manual)
  const Y0 = 0.46;                                                   // the stand's top (the body's bottom)
  const DECK = 0.86, REAR = 0.89;                                    // the top deck; the raised back housing
  const P = { x0: -0.4, x1: 0.28, z0: -0.2, z1: 0.17 };              // the recessed working area (loading area 690 mm)
  const WA = { x0: -0.385, x1: 0.225, z0: -0.17, z1: 0.135 };        // the 610 × 305 mm working area inside it
  const SHEET_T = 0.004;
  const BED = 0.722;                                                 // the honeycomb's top at focus
  const ARM_Y = 0.81;                                                // the X arm's centre height
  const BEAM_Y = ARM_Y + 0.004;                                      // the beam's height along the arm and the back
  const TIP = BED + SHEET_T + 0.004;                                  // the nozzle's tip, a few mm over the sheet
  const ZB = BED - 0.08;                                             // the pit's floor (the Z table travels above it)
  const root = new THREE.Group(); scene.add(root);

  // ── the stand: a black frame on castors, a shelf of offcuts ──
  const stand = new THREE.Group(); root.add(stand);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    stand.add(boxX(sx * 0.43 - 0.02, sx * 0.43 + 0.02, 0.06, Y0, sz * 0.31 - 0.02, sz * 0.31 + 0.02, "dark"));
    const w = cyl(0.03, 0.025, "dark", { seg: 16 }); w.rotation.x = Math.PI / 2; w.position.set(sx * 0.43, 0.03, sz * 0.31); stand.add(w);
  }
  stand.add(boxX(-0.45, 0.45, 0.16, 0.18, -0.33, 0.33, "dark"));                       // the shelf
  stand.add(boxX(-0.46, 0.46, Y0 - 0.03, Y0, -0.34, 0.34, "dark"));                  // the top frame
  const offc = rng(11);
  for (let i = 0; i < 7; i++) { const o = box(0.18 + offc() * 0.2, 0.004, 0.12 + offc() * 0.14, "wood"); o.position.set(-0.25 + offc() * 0.45, 0.185 + i * 0.006, -0.1 + offc() * 0.2); o.rotation.y = (offc() - 0.5) * 0.8; stand.add(o); }

  // ── the body ──
  const body = new THREE.Group(); root.add(body);
  body.add(boxX(B.x0, B.x1, Y0, ZB, B.z0, B.z1, "light"));                   // the lower body under the table
  body.add(boxX(B.x0, B.x1, ZB, DECK, P.z1, B.z1, "light"));                  // the front deck
  body.add(boxX(B.x0, P.x0, ZB, DECK, P.z0, P.z1, "light"));                  // the left deck
  body.add(boxX(P.x1, B.x1, ZB, ARM_Y - 0.024, P.z0, P.z1, "light"));         // the right deck (lower part)
  body.add(boxX(B.x1 - 0.012, B.x1, ARM_Y - 0.024, DECK, P.z0, P.z1, "light"));         // its outer wall
  body.add(boxX(P.x1, B.x1, ARM_Y - 0.024, DECK, P.z1 - 0.012, P.z1, "light"));         // its front wall
  body.add(boxX(P.x1, P.x1 + 0.012, ARM_Y + 0.024, DECK - 0.012, P.z0, P.z1, "light"));   // its inner wall, over the arm's slot
  // the right deck's cover (with the keypad): lifts off with the back housing's top in the cutaway, showing the
  // beam's turn at the arm's end (Trotec: mirror #2 is on the right-hand side, behind the right panel)
  const rightCover = new THREE.Group(); rightCover.position.set((P.x1 + B.x1) / 2, DECK - 0.006, (P.z0 + P.z1) / 2); body.add(rightCover);
  rightCover.add(box(B.x1 - P.x1, 0.012, P.z1 - P.z0, "light"));
  // the back housing (the tube inside): its walls, and a top panel that lifts off in the cutaway
  const housing = new THREE.Group(); body.add(housing);
  housing.add(boxX(B.x0, B.x1, ZB, REAR - 0.012, B.z0, B.z0 + 0.012, "light"));        // back wall
  housing.add(boxX(B.x0, B.x1, ZB, REAR - 0.012, P.z0 - 0.012, P.z0, "light"));        // front wall (the pit's back)
  housing.add(boxX(B.x0, B.x0 + 0.012, ZB, REAR - 0.012, B.z0, P.z0, "light"));
  housing.add(boxX(B.x1 - 0.012, B.x1, ZB, REAR - 0.012, B.z0, P.z0, "light"));
  const housingTop = new THREE.Group(); housingTop.position.set(0, REAR - 0.006, (B.z0 + P.z0) / 2); body.add(housingTop);
  housingTop.add(box(B.x1 - B.x0, 0.012, P.z0 - B.z0, "light"));
  // the cooling fan's grille and vents on the back housing's top
  housingTop.add(at(box(0.09, 0.004, 0.09, "dark"), -0.13, 0.008, 0.0));
  for (const r of [0.018, 0.032]) housingTop.add(at(new THREE.Mesh(new THREE.TorusGeometry(r, 0.002, 4, 24).rotateX(Math.PI / 2), m.face.metal), -0.13, 0.011, 0));
  for (let i = 0; i < 6; i++) housingTop.add(at(box(0.004, 0.003, 0.08, "mid", { lines: false }), 0.0 + i * 0.012, 0.007, 0));
  // the raised block at the back right (behind the keypad)
  { const zc = (B.z0 + P.z0) / 2;
    housingTop.add(boxX(P.x1 + 0.01, B.x1, 0.006, 0.066, B.z0 - zc, P.z0 + 0.02 - zc, "light"));
    for (const x of [P.x1 + 0.06, B.x1 - 0.05]) { const k = cyl(0.009, 0.006, "dark", { seg: 14 }); k.rotation.x = Math.PI / 2; k.position.set(x, 0.036, P.z0 + 0.023 - zc); housingTop.add(k); } }
  // the front: a panel (red on the machine, neutral here) with a row of louvres; the dark left side
  body.add(boxX(B.x0 + 0.01, B.x1, Y0 + 0.02, DECK - 0.07, B.z1, B.z1 + 0.006, "mid"));
  for (let i = 0; i < 9; i++) body.add(boxX(B.x0 + 0.06 + i * 0.09, B.x0 + 0.12 + i * 0.09, DECK - 0.11, DECK - 0.095, B.z1 + 0.006, B.z1 + 0.008, "dark"));
  body.add(boxX(B.x0 - 0.004, B.x0, Y0, DECK - 0.002, B.z0 + 0.01, B.z1 - 0.01, "dark"));
  // two caution labels on the front deck (pale, no text)
  for (const x of [-0.3, -0.18]) body.add(at(box(0.1, 0.002, 0.03, "wood", { lines: false }), x, DECK + 0.001, P.z1 + 0.06));
  // the keypad on the right deck
  const keypad = new THREE.Group(); keypad.position.set(0, 0.009, -0.03 - (P.z0 + P.z1) / 2); rightCover.add(keypad);
  keypad.add(box(0.12, 0.006, 0.085, "dark"));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) keypad.add(at(cyl(0.008, 0.004, j === 1 && i === 1 ? "light" : "mid", { seg: 14 }), -0.035 + i * 0.035, 0.004, -0.018 + j * 0.036));

  // the pit's inside: the exhaust slot (a perforated strip along the back), the honeycomb table on the Z table
  const slot = new THREE.Group(); slot.position.set((P.x0 + P.x1) / 2, BED + 0.03, P.z0 + 0.002); body.add(slot);
  slot.add(box(P.x1 - P.x0 - 0.02, 0.04, 0.004, "metal"));
  for (let i = 0; i < 34; i++) for (let j = 0; j < 2; j++) slot.add(at(box(0.008, 0.008, 0.002, "dark"), -0.3 + i * 0.0182, -0.008 + j * 0.016, 0.003));
  const table = new THREE.Group(); body.add(table);
  table.add(boxX(P.x0 + 0.005, P.x1 - 0.005, BED - 0.02, BED - 0.002, P.z0 + 0.02, P.z1 - 0.005, "metal"));
  table.add(boxX(P.x0 + 0.03, P.x1 - 0.03, ZB, BED - 0.02, P.z0 + 0.05, P.z1 - 0.03, "mid"));   // the Z table under it
  {   // the honeycomb: a hex grid of hairlines on the table's top
    const pts = [], r = 0.0085, hw = Math.sqrt(3) * r;
    for (let row = 0; row * 1.5 * r < P.z1 - P.z0 - 0.04; row++) for (let col = 0; col * hw < P.x1 - P.x0 - 0.02; col++) {
      const cx = P.x0 + 0.015 + col * hw + (row % 2) * hw / 2, cz = P.z0 + 0.03 + row * 1.5 * r;
      if (cx > P.x1 - 0.015) continue;
      for (let k = 0; k < 3; k++) { const a0 = Math.PI / 6 + k * Math.PI / 3, a1 = a0 + Math.PI / 3; pts.push(v3(cx + r * Math.cos(a0), BED - 0.0015, cz + r * Math.sin(a0)), v3(cx + r * Math.cos(a1), BED - 0.0015, cz + r * Math.sin(a1))); }
    }
    table.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), m.lineFaint));
  }

  // ── the material: a plywood sheet, with the job (a coaster: engraved rows, then the circle cut out) ──
  const SH = { x: -0.06, z: -0.02, w: 0.34, d: 0.22 };
  const sheet = new THREE.Group(); table.add(sheet);
  sheet.add(at(box(SH.w, SHEET_T, SH.d, "wood"), SH.x, BED + SHEET_T / 2, SH.z));
  const onSheet = (x, z) => v3(x, BED + SHEET_T + 0.0006, z);
  const JOB = { cx: SH.x, cz: SH.z, r: 0.07, er: 0.05 };              // the coaster's outline; the engraved disc
  // engraving: rows inside the disc, back and forth (raster), drawn as darker strips as the head passes
  const ROWS = 22, rowH = (2 * JOB.er) / ROWS;
  const rows = [];
  for (let i = 0; i < ROWS; i++) {
    const z = JOB.cz - JOB.er + (i + 0.5) * rowH, hw = Math.sqrt(Math.max(0, JOB.er * JOB.er - (z - JOB.cz) ** 2));
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1, 0.0006, rowH * 0.92), m.face.woodDark); strip.position.y = BED + SHEET_T + 0.0003; sheet.add(strip);
    rows.push({ z, x0: JOB.cx - hw, x1: JOB.cx + hw, strip, dir: i % 2 ? -1 : 1 });
  }
  // cutting: the circle, drawn as an ink line growing behind the head
  const CUTN = 96, cutPts = Array.from({ length: CUTN + 1 }, (_, i) => { const a = -Math.PI / 2 + i / CUTN * Math.PI * 2; return [JOB.cx + JOB.r * Math.cos(a), JOB.cz + JOB.r * Math.sin(a)]; });
  const cutGeo = new THREE.BufferGeometry().setFromPoints(cutPts.map(([x, z]) => onSheet(x, z)));
  const cutLine = new THREE.Line(cutGeo, m.line); sheet.add(cutLine);
  // the cut-out coaster, lifted out at the end (cues.lift_out)
  const coaster = new THREE.Group(); table.add(coaster);
  coaster.add(part(new THREE.CylinderGeometry(JOB.r, JOB.r, SHEET_T, 48), "wood", { edge: 40 }));
  coaster.add(at(new THREE.Mesh(new THREE.CircleGeometry(JOB.er, 40).rotateX(-Math.PI / 2), m.face.woodDark), 0, SHEET_T / 2 + 0.0004, 0));

  // ── the motion: the X arm (front to back) on rails under the side decks; the head on its carriage ──
  const arm = new THREE.Group(); body.add(arm);
  const AX0 = P.x0 - 0.02, AX1 = B.x1 - 0.035;          // the arm runs into the decks either side (to mirror 2)
  arm.add(boxX(AX0, AX1, ARM_Y - 0.018, ARM_Y + 0.018, -0.022, 0.022, "metal"));
  arm.add(boxX(AX0 + 0.04, AX1 - 0.04, ARM_Y - 0.004, ARM_Y + 0.006, 0.022, 0.025, "dark"));     // the slot along its front
  arm.add(boxX(AX0 + 0.02, AX1 - 0.02, ARM_Y + 0.012, ARM_Y + 0.016, 0.022, 0.026, "metal"));   // the guide rail on top
  // mirror 2 at the arm's right end, under a cover; it turns the beam from front-back to along the arm
  const m2 = new THREE.Group(); m2.position.set(B.x1 - 0.06, BEAM_Y, 0); arm.add(m2);
  m2.add(at(box(0.034, 0.04, 0.046, "stone"), 0.006, 0.0, 0));
  // the carriage and the head (modelled on IMG_4690: a red anodised block with chamfered top edges and a round
  // cap on its front, a round lens tube below, ending in a cone nozzle; a hinged tab hangs beside it)
  const carriage = new THREE.Group(); arm.add(carriage);
  carriage.add(boxX(-0.03, 0.03, ARM_Y - 0.026, ARM_Y + 0.03, 0.026, 0.032, "metal"));             // the carriage plate
  carriage.add(boxX(0.014, 0.03, ARM_Y - 0.02, ARM_Y + 0.03, 0.032, 0.045, "metal"));               // its clamp
  const HZ = 0.052;                                                                                // the head's axis in front of the arm
  const head = new THREE.Group(); head.position.set(-0.008, 0, HZ); carriage.add(head);
  {
    const sh = new THREE.Shape(), w = 0.016, h = 0.019, c = 0.008;     // the block's profile (x–y), chamfered top
    sh.moveTo(-w, -h); sh.lineTo(w, -h); sh.lineTo(w, h - c); sh.lineTo(w - c, h); sh.lineTo(-w + c, h); sh.lineTo(-w, h - c); sh.lineTo(-w, -h);
    const blk = part(new THREE.ExtrudeGeometry(sh, { depth: 0.034, bevelEnabled: false }).translate(0, 0, -0.017), "mid", { edge: 25 });
    blk.position.y = BEAM_Y; head.add(blk);
    const cap = cyl(0.009, 0.004, "metal", { seg: 20 }); cap.rotation.x = Math.PI / 2; cap.position.set(0, BEAM_Y + 0.001, 0.019); head.add(cap);
    head.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.0045, 16), m.face.dark), 0, BEAM_Y + 0.001, 0.0212));
  }
  const lensTube = at(cyl(0.012, ARM_Y - 0.02 - (TIP + 0.012), "mid", { seg: 24 }), 0, (ARM_Y - 0.02 + TIP + 0.012) / 2, 0); head.add(lensTube);
  head.add(at(cyl(0.0125, 0.004, "metal", { seg: 24 }), 0, TIP + 0.03, 0));                         // the lens holder's ring
  const nozzle = at(cyl(0.004, 0.012, "metal", { r2: 0.011, seg: 20 }), 0, TIP + 0.006, 0); head.add(nozzle);
  // the focus tool hung on the head's ring (a dark-red tab on the machine, neutral here): it tips when the sheet
  // rising on the Z table reaches it, and then the lens is in focus (Trotec manual, 2016). The head never moves in Z.
  const pend = new THREE.Group(); pend.position.set(-0.026, ARM_Y - 0.01, 0.0); head.add(pend);
  pend.add(at(cyl(0.003, 0.012, "metal", { seg: 10 }), 0, 0, 0)).children.at(-1).rotation.x = Math.PI / 2;
  {
    const sh = new THREE.Shape(); sh.moveTo(-0.004, 0.004); sh.lineTo(0.004, 0.004); sh.lineTo(0.005, -0.062); sh.lineTo(0.0, -0.074); sh.lineTo(-0.006, -0.067); sh.lineTo(-0.004, 0.004);
    pend.add(part(new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false }).translate(0, 0, -0.002), "stone", { edge: 30 }));
  }
  // the cable chain: lies on the arm from its fixed end (right) toward the head, bends up and comes back to the
  // carriage's top. Links are placed along the path by arc length, so the chain keeps its length as the head moves.
  const CH = { xf: 0.02, y: ARM_Y + 0.024, z: -0.004, r: 0.014, L: 0.46 };
  const LINKS = 40, links = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0105, 0.007, 0.016), m.face.dark, LINKS); arm.add(links);
  const dummy = new THREE.Object3D();
  // the air-assist hose: from the chain's end down into the head (blue fitting on the machine; neutral here)
  const hose2 = new THREE.Group(); head.add(hose2);
  hose2.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0.01, ARM_Y + 0.07, -0.03), v3(-0.012, ARM_Y + 0.045, 0.0), v3(-0.017, ARM_Y + 0.01, 0.006), v3(-0.012, ARM_Y - 0.03, 0.01)]), 20, 0.0025, 6), m.face.dark));

  // ── the beam path: the CO₂ tube along the back (inside the housing), mirror 1 in the back right corner ──
  const TZ = (B.z0 + P.z0) / 2;                                       // the tube's line, front to back
  const tubeG = new THREE.Group(); body.add(tubeG);
  const TX0 = B.x0 + 0.06, TX1 = B.x1 - 0.12;
  const tubeBody = cyl(0.026, TX1 - TX0, "light", { seg: 28 });   // the sealed, air-cooled source (glass or ceramic: not claimed) tubeBody.rotation.z = Math.PI / 2; tubeBody.position.set((TX0 + TX1) / 2, BEAM_Y, TZ); tubeG.add(tubeBody);
  for (const x of [TX0, TX1]) { const cap = cyl(0.03, 0.03, "mid", { seg: 24 }); cap.rotation.z = Math.PI / 2; cap.position.set(x, BEAM_Y, TZ); tubeG.add(cap); }
  for (const x of [TX0 + 0.1, TX1 - 0.1]) tubeG.add(boxX(x - 0.012, x + 0.012, ZB, BEAM_Y - 0.02, TZ - 0.03, TZ + 0.03, "mid"));   // its saddles
  const M1X = B.x1 - 0.06;
  const m1 = new THREE.Group(); m1.position.set(M1X, BEAM_Y, TZ); body.add(m1);
  const mirrorDisc = (g, rotY) => { const d = cyl(0.014, 0.004, "metal", { seg: 24 }); d.rotation.set(Math.PI / 2, 0, 0); const h = new THREE.Group(); h.rotation.y = rotY; h.add(d); h.add(at(box(0.034, 0.034, 0.006, "stone"), 0, 0, -0.006)); g.add(h); };
  mirrorDisc(m1, -Math.PI / 4 + Math.PI);
  // the beam: red rods, grown along the path from the tube (cues.beam); the focused cone under the lens; the dot
  const beamMat = new THREE.MeshBasicMaterial({ color: RED });
  // while cues.beam shows the whole path, the rods draw through the arm's profile (the beam runs inside it)
  const pathMat = new THREE.MeshBasicMaterial({ color: RED, depthTest: false });
  const rod = () => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 1, 10), beamMat); r.renderOrder = 5; root.add(r); return r; };
  const beamRods = [rod(), rod(), rod(), rod()];
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.006, 1, 16, 1, true), beamMat); root.add(cone);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.006, 20).rotateX(-Math.PI / 2), beamMat); root.add(spot);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.014, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#FFF6C8", transparent: true, depthWrite: false })); root.add(glow);
  const setRod = (r, a, b, k = 1) => {
    const d = b.clone().sub(a), len = d.length() * k;
    r.visible = len > 1e-4; if (!r.visible) return;
    r.scale.set(1, len, 1); r.position.copy(a).addScaledVector(d.normalize(), len / 2);
    r.quaternion.setFromUnitVectors(v3(0, 1, 0), d);
  };

  // ── the lid: clear (glass-blue here, opaque), hinged at the back; black hinge arms; a handle bar on its front.
  // Its middle is a separate pane that lifts away in the cutaway window (cues.window). ──
  const L = { x0: P.x0 - 0.03, x1: P.x1 + 0.03, d: P.z1 - P.z0 + 0.04, t: 0.006, rim: 0.035 };
  const lid = new THREE.Group(); lid.position.set(0, REAR + 0.004, P.z0); body.add(lid);
  const lidIn = new THREE.Group(); lid.add(lidIn);
  const lw = L.x1 - L.x0, lxc = (L.x0 + L.x1) / 2;
  lidIn.add(at(box(lw, L.t, L.rim, "water"), lxc, 0, L.rim / 2));
  lidIn.add(at(box(lw, L.t, L.rim, "water"), lxc, 0, L.d - L.rim / 2));
  lidIn.add(at(box(L.rim, L.t, L.d - 2 * L.rim, "water"), L.x0 + L.rim / 2, 0, L.d / 2));
  lidIn.add(at(box(L.rim, L.t, L.d - 2 * L.rim, "water"), L.x1 - L.rim / 2, 0, L.d / 2));
  const pane = new THREE.Group(); pane.position.set(lxc, 0, L.d / 2); lidIn.add(pane);
  pane.add(box(lw - 2 * L.rim, L.t, L.d - 2 * L.rim, "water"));
  for (let i = 0; i < 7; i++) lidIn.add(at(box(0.05, 0.001, 0.014, "mid", { lines: false }), L.x0 + 0.12 + i * 0.07, L.t / 2 + 0.0006, 0.06));   // the printed band
  lidIn.add(at(box(lw - 0.06, 0.012, 0.014, "dark"), lxc, 0.009, L.d - 0.012));          // the handle bar
  for (const x of [L.x0 + 0.015, L.x1 - 0.015]) lidIn.add(at(box(0.012, 0.03, 0.09, "dark"), x, -0.01, 0.03));   // hinge arms
  const lidPane = (open) => { lid.rotation.x = -open * 1.25; };

  // ── the fume extractor beside the machine (red on the machine, neutral here): a tall cabinet on castors with a
  // control head on top; inside, the filter stages (shown in a cutaway: its front panel lifts away) ──
  const EX = { x: B.x1 + 0.28, z: 0.02, w: 0.38, d: 0.56, h: 0.86 };
  const ext = new THREE.Group(); ext.position.set(EX.x, 0, EX.z); root.add(ext);
  ext.add(boxX(-EX.w / 2, EX.w / 2, 0.06, EX.h, -EX.d / 2, -EX.d / 2 + 0.012, "mid"));                 // back
  for (const sx of [-1, 1]) ext.add(boxX(sx * EX.w / 2 - 0.006, sx * EX.w / 2 + 0.006, 0.06, EX.h, -EX.d / 2, EX.d / 2 - 0.01, "mid"));
  ext.add(boxX(-EX.w / 2, EX.w / 2, 0.06, 0.1, -EX.d / 2, EX.d / 2 - 0.01, "mid"));                       // base
  const extFront = at(box(EX.w - 0.02, EX.h - 0.12, 0.01, "mid"), 0, (EX.h + 0.06) / 2 + 0.01, EX.d / 2 - 0.005); ext.add(extFront);
  ext.add(boxX(-EX.w / 2 - 0.005, EX.w / 2 + 0.005, EX.h, EX.h + 0.13, -EX.d / 2, EX.d / 2, "light"));   // the control head
  ext.add(at(box(0.16, 0.004, 0.08, "dark"), 0, EX.h + 0.132, EX.d / 2 - 0.08));                       // its display
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = cyl(0.03, 0.025, "dark", { seg: 16 }); w.rotation.x = Math.PI / 2; w.position.set(sx * (EX.w / 2 - 0.05), 0.03, sz * (EX.d / 2 - 0.06)); ext.add(w); }
  // the filter stages inside (seen when the front lifts away): a pre-filter, a particle filter, activated carbon
  const filters = new THREE.Group(); ext.add(filters);
  const FL = [{ key: "light", y0: 0.66, y1: 0.8 }, { key: "mid", y0: 0.42, y1: 0.64 }, { key: "dark", y0: 0.14, y1: 0.4 }];
  for (const f of FL) {
    filters.add(boxX(-EX.w / 2 + 0.03, EX.w / 2 - 0.03, f.y0, f.y1, -EX.d / 2 + 0.03, EX.d / 2 - 0.1, f.key));
    if (f.key === "mid") for (let i = 0; i < 12; i++) filters.add(boxX(-EX.w / 2 + 0.05 + i * 0.024, -EX.w / 2 + 0.054 + i * 0.024, f.y0 + 0.01, f.y1 - 0.01, EX.d / 2 - 0.101, EX.d / 2 - 0.099, "stone", { lines: false }));
  }
  // the hose from the machine's back to the extractor's back
  const hosePath = new THREE.CatmullRomCurve3([v3(0.2, BED + 0.02, B.z0 - 0.01), v3(0.3, BED + 0.0, B.z0 - 0.1), v3(B.x1 + 0.03, BED + 0.02, B.z0 - 0.08), v3(EX.x - 0.05, EX.h - 0.1, EX.z - EX.d / 2 - 0.07), v3(EX.x, EX.h - 0.16, EX.z - EX.d / 2 + 0.01)]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(hosePath, 48, 0.04, 12), m.face.dark));
  // the air drawn out (cyan, a state): small cyan beads flowing from the working area to the slot, along the hose,
  // up through the filters and out of the top
  const FLOW = 70, flow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0038, 8, 6), new THREE.MeshBasicMaterial({ color: CYAN }), FLOW); flow.frustumCulled = false; root.add(flow);
  const flowPath = (k, lane) => {          // 0..1 along the whole route; lane spreads the beads
    if (k < 0.3) { const q = k / 0.3; return v3(JOB.cx + lane * 0.5, BED + 0.02, lerp(P.z0 + 0.07, P.z0 + 0.005, q)); }
    if (k < 0.75) return hosePath.getPointAt((k - 0.3) / 0.45);
    const q = (k - 0.75) / 0.25; return v3(EX.x + lane * 0.28, lerp(EX.h - 0.1, 0.14, q), EX.z + EX.d / 2 - 0.06 + lane * 0.04);   // down in front of the filter stages
  };
  const fr = rng(7), flowK = Array.from({ length: FLOW }, () => ({ ph: fr(), lane: fr() - 0.5 }));
  // smoke from the cut (stone puffs, seeded): rising; drawn back to the slot while the extractor runs
  const SM = 60, smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.008, 0), m.face.stone, SM); smoke.frustumCulled = false; root.add(smoke);
  const sr = rng(3), smokeK = Array.from({ length: SM }, () => ({ b: sr(), vx: (sr() - 0.5) * 0.04, vy: 0.04 + sr() * 0.05, s: 0.6 + sr() * 0.8 }));
  const hide = new THREE.Matrix4().makeScale(0, 0, 0);

  // ── the job's head path: home, then the engraving rows (raster), then the circle (vector) ──
  const HOME = [SH.x - SH.w / 2 + 0.035, SH.z - SH.d / 2 + 0.035];   // parked over the sheet's back-left corner (where it focuses)
  const cue = (k, d) => cues[k] ?? d;
  const engr = cue("engrave", [-10, -9]), cut = cue("cut", [-8, -7]);
  // where the nozzle is (x, z) and whether the beam fires, at time v
  const headAt = (v) => {
    if (v < engr[0]) return { p: HOME, fire: 0 };
    if (v <= engr[1]) {
      const n = ROWS, u = clamp((v - engr[0]) / (engr[1] - engr[0])) * n, i = Math.min(n - 1, Math.floor(u)), q = u - i, r = rows[i];
      const xa = r.dir > 0 ? JOB.cx - JOB.er - 0.01 : JOB.cx + JOB.er + 0.01, xb = r.dir > 0 ? JOB.cx + JOB.er + 0.01 : JOB.cx - JOB.er - 0.01;
      const x = lerp(xa, xb, S(q)), fire = r.dir > 0 ? (x >= r.x0 && x <= r.x1) : (x <= r.x1 && x >= r.x0);
      return { p: [x, r.z], fire: fire ? 1 : 0, row: i, q };
    }
    if (v < cut[0]) { const k = S((v - engr[1]) / Math.max(0.3, cut[0] - engr[1])); return { p: [lerp(JOB.cx - JOB.er, cutPts[0][0], k), lerp(rows.at(-1).z, cutPts[0][1], k)], fire: 0 }; }
    if (v <= cut[1]) { const u = clamp((v - cut[0]) / (cut[1] - cut[0])) * CUTN, i = Math.min(CUTN - 1, Math.floor(u)), q = u - i; return { p: [lerp(cutPts[i][0], cutPts[i + 1][0], q), lerp(cutPts[i][1], cutPts[i + 1][1], q)], fire: 1, cu: u }; }
    const k = S((v - cut[1]) / 0.8); return { p: [lerp(cutPts[0][0], HOME[0], k), lerp(cutPts[0][1], HOME[1], k)], fire: 0 };
  };
  // a "jog" cue moves the head over the bed for the motion topic: [a, b] a figure the head draws without firing
  const jogAt = (v) => {
    const j = cues.jog; if (!j || v < j[0] || v > j[1] + 0.8) return null;
    const k = clamp((v - j[0]) / (j[1] - j[0]));
    const pts = [HOME, [WA.x1 - 0.04, WA.z0 + 0.03], [WA.x1 - 0.04, WA.z1 - 0.04], [WA.x0 + 0.06, WA.z1 - 0.04], HOME];
    if (v > j[1]) return HOME;
    const u = k * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(u)), q = S(u - i);
    return [lerp(pts[i][0], pts[i + 1][0], q), lerp(pts[i][1], pts[i + 1][1], q)];
  };

  // ── camera: shots in voice time, eased and drifting (as EP 2) ──
  const tipPos = v3(0, TIP, 0);
  const shotAt = (v) => {
    let i = 0; while (i + 1 < shots.length && shots[i + 1].at <= v) i++;
    const s = shots[i], p = shots[Math.max(0, i - 1)], k = i === 0 ? 1 : S((v - s.at) / (s.ease ?? 0.9)), h = v - s.at;
    const mix = (key) => lerp(p[key], s[key], k);
    const lk = (sh) => sh.follow ? [tipPos.x + (sh.look?.[0] ?? 0), TIP + (sh.look?.[1] ?? 0.02), tipPos.z + (sh.look?.[2] ?? 0)] : sh.look;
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

  // lid keyframes: cues.lid = [[t, open 0..1], …], eased over 0.7 s
  const lidAt = (v) => { const ks = cues.lid ?? [[-99, 0]]; let o = ks[0][1]; for (let i = 1; i < ks.length; i++) o = lerp(o, ks[i][1], S((v - ks[i][0]) / 0.7)); return o; };
  // a window cue [a, b] (or a list of them): 0 → 1 → 0, eased over f s at either end
  const win = (k, v, f = 0.5) => { const c = cues[k]; if (!c) return 0; const ws = Array.isArray(c[0]) ? c : [c];
    return Math.max(...ws.map((w) => S((v - w[0]) / f) * (1 - S((v - w[1]) / f)))); };

  const anchors = {
    machine: () => v3(B.x0 + 0.1, DECK, B.z1),
    lid: () => lid.localToWorld(v3(L.x0 + 0.12, L.t / 2, L.d * 0.6)),
    bed: () => table.localToWorld(v3(P.x1 - 0.07, BED, P.z0 + 0.09)),
    sheet: () => table.localToWorld(v3(SH.x + 0.06, BED + SHEET_T, SH.z - SH.d / 2 + 0.05)),
    arm: () => arm.localToWorld(v3(AX0 + 0.08, ARM_Y + 0.018, 0.022)),
    head: () => head.localToWorld(v3(0.016, BEAM_Y + 0.01, 0.017)),
    chain: () => links.localToWorld(v3(CH.xf - 0.05, CH.y + 0.006, CH.z)),
    lens: () => head.localToWorld(v3(0.012, TIP + 0.03, 0)),
    nozzle: () => head.localToWorld(v3(0.008, TIP + 0.004, 0)),
    tube: () => v3((TX0 + TX1) / 2 - 0.1, BEAM_Y + 0.026, TZ),
    mirror: () => m1.localToWorld(v3(0, 0.016, 0)),
    mirror2: () => m2.localToWorld(v3(0, 0.03, 0)),
    beam: () => v3(M1X, BEAM_Y, lerp(TZ, arm.position.z, 0.5)),
    spot: () => tipPos.clone(),
    slot: () => slot.localToWorld(v3(-0.2, 0.02, 0)),
    hose: () => hosePath.getPointAt(0.55),
    extractor: () => ext.localToWorld(v3(0.05, EX.h + 0.13, EX.d / 2 - 0.12)),
    filter: () => ext.localToWorld(v3(-0.06, 0.55, EX.d / 2 - 0.1)),
    keypad: () => keypad.localToWorld(v3(-0.04, 0.004, 0.0)),
    focus: () => pend.localToWorld(v3(0.004, -0.045, 0.002)),
    coaster: () => coaster.localToWorld(v3(JOB.r * 0.7, SHEET_T, JOB.r * 0.7)),
  };
  const project = (p) => { p.project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, front: p.z > -1 && p.z < 1 }; };

  function render(v) {
    const c = cues;
    const pop = back((v - c.start) / 0.6); root.scale.setScalar(Math.max(1e-3, pop));

    // the lid, and its cutaway window
    lidPane(lidAt(v));
    const wk = win("window", v, 0.5); pane.position.y = wk * 0.12; pane.scale.setScalar(Math.max(1e-3, 1 - wk)); pane.visible = wk < 0.999;
    // the back housing's top lifts off and shrinks away (cues.cutaway) to show the tube and mirror 1
    const ck = win("cutaway", v, 0.6); housingTop.position.y = REAR - 0.006 + ck * 0.25; housingTop.scale.setScalar(Math.max(1e-3, 1 - ck)); housingTop.visible = ck < 0.999;
    rightCover.position.y = DECK - 0.006 + ck * 0.25; rightCover.scale.setScalar(Math.max(1e-3, 1 - ck)); rightCover.visible = ck < 0.999;
    // the extractor's front lifts away (cues.filters)
    const fk = win("filters", v, 0.6); extFront.position.z = EX.d / 2 - 0.005 + fk * 0.2; extFront.scale.setScalar(Math.max(1e-3, 1 - fk)); extFront.visible = fk < 0.999;

    // focus: the Z table rises until the sheet meets the focus tool (cues.focus [a, b]); before, it sits low
    // (the table sits low from the reload until the focus rises it)
    const fo = c.focus ? S((v - c.focus[0]) / (c.focus[1] - c.focus[0])) : 1, low = c.reload ? S((v - c.reload) / 0.5) : 0;
    table.position.y = -(1 - fo) * low * 0.04;
    // the tool hangs while focusing, tips as the sheet pushes it, then is taken off (it folds away)
    pend.rotation.z = c.focus ? -0.45 * S((v - c.focus[1] + 0.05) / 0.3) * (1 - S((v - c.focus[1] - 1.6) / 0.4)) : 0;

    // the head: the jog figure, or the job
    const J = headAt(v), jog = jogAt(v), p = jog ?? J.p;
    arm.position.z = p[1] - HZ;
    carriage.position.x = p[0] + 0.008;
    tipPos.set(p[0], TIP + table.position.y * 0, p[1]);
    // the chain: lower run on the arm from xf toward −x, a bend upward, the upper run back to the carriage
    {
      const hx = carriage.position.x + 0.0, d = CH.xf - hx, len = CH.L - Math.PI * CH.r;
      const a = Math.max(0, (len + d) / 2), b = Math.max(0, a - d);
      for (let i = 0; i < LINKS; i++) {
        const s = (i + 0.5) / LINKS * (a + Math.PI * CH.r + b);
        let x, y, ang;
        if (s < a) { x = CH.xf - s; y = CH.y; ang = 0; }
        else if (s < a + Math.PI * CH.r) { const t = (s - a) / CH.r; x = CH.xf - a - Math.sin(t) * CH.r; y = CH.y + CH.r - Math.cos(t) * CH.r; ang = -t; }
        else { x = CH.xf - a + (s - a - Math.PI * CH.r); y = CH.y + 2 * CH.r; ang = Math.PI; }
        dummy.position.set(x, y, CH.z); dummy.rotation.set(0, 0, ang); dummy.scale.setScalar(1); dummy.updateMatrix(); links.setMatrixAt(i, dummy.matrix);
      }
      links.instanceMatrix.needsUpdate = true;
    }

    // the beam: firing during the job (and drawn along its whole path while cues.beam shows it)
    const show = c.beam ? clamp((v - c.beam[0]) / Math.max(0.1, c.beam[1] - c.beam[0])) : 0;
    const showOn = c.beam && v >= c.beam[0] && v <= (c.beam[2] ?? c.beam[1] + 1.5);
    const fire = (J.fire && !jog) ? 1 : 0;
    const armZ = arm.position.z, hx = carriage.position.x - 0.008, hz = armZ + HZ;
    const pts = [v3(TX1 + 0.015, BEAM_Y, TZ), v3(M1X, BEAM_Y, TZ), v3(M1X, BEAM_Y, armZ), v3(hx, BEAM_Y, armZ), v3(hx, BEAM_Y, hz)];
    const segL = pts.slice(1).map((q, i) => q.distanceTo(pts[i])), tot = segL.reduce((a, b) => a + b, 0);
    let grow = showOn ? show * (tot + 0.08) : fire ? tot + 0.08 : 0;
    // segments: tube → mirror 1 → mirror 2 (on the arm's end) → along the arm → into the head
    for (const r of beamRods) r.material = showOn ? pathMat : beamMat;
    [[0, 1], [1, 2], [2, 3], [3, 4]].forEach(([i, j], n) => { const k = clamp(grow / segL[n]); grow -= segL[n]; setRod(beamRods[n], pts[i], pts[j], k); if (k <= 0) beamRods[n].visible = false; });
    const down = grow > 0 ? clamp(grow / 0.08) : 0;
    cone.visible = spot.visible = down > 0;
    if (down > 0) {
      const top = BEAM_Y - 0.02, bot = TIP - 0.004 + (BED + SHEET_T - (TIP - 0.004));
      const h = (top - bot) * down; cone.scale.set(1, h, 1); cone.rotation.x = Math.PI; cone.position.set(hx, top - h / 2, hz);
      spot.position.set(hx, BED + SHEET_T + 0.0008, hz);
    }
    glow.visible = fire > 0 || (showOn && down > 0.99); glow.position.set(hx, BED + SHEET_T + 0.0009, hz); glow.material.opacity = 0.9; glow.scale.setScalar(0.8 + 0.25 * Math.sin(v * 40));

    // the reload (cues.reload): the worked sheet lifts away, a fresh one drops onto the table
    const rl = c.reload ?? 999, gone = S((v - rl) / 0.45), land = S((v - rl - 0.45) / 0.6);
    sheet.visible = v < rl + 0.45 || land > 0.001;
    sheet.position.set(0, v < rl + 0.45 ? gone * 0.35 : (1 - land) * 0.3, v < rl + 0.45 ? -gone * 0.0 + gone * 0.3 : 0);
    const marks = v < rl + 0.45;
    // engraved rows up to now; the cut line up to now; the coaster lifted out after
    const er = v < engr[0] ? -1 : v > engr[1] ? ROWS : (J.row ?? -1);
    rows.forEach((r, i) => {
      let x0 = r.x0, x1 = r.x1;
      if (i > er) { r.strip.visible = false; return; }
      if (i === er && v <= engr[1]) { const x = J.p[0]; if (r.dir > 0) x1 = Math.min(r.x1, x); else x0 = Math.max(r.x0, x); }
      r.strip.visible = x1 - x0 > 0.0005 && marks; r.strip.scale.x = Math.max(1e-4, x1 - x0); r.strip.position.set((x0 + x1) / 2, BED + SHEET_T + 0.0003, r.z);
    });
    const cu = v < cut[0] ? 0 : v > cut[1] ? CUTN : (J.cu ?? 0);
    cutLine.geometry.setDrawRange(0, Math.max(0, Math.floor(cu) + 1)); cutLine.visible = cu > 0.01 && marks;
    const lo = c.lift_out ? S((v - c.lift_out) / 0.8) : 0;
    coaster.visible = lo > 0.001 && marks; coaster.position.set(JOB.cx, BED + SHEET_T / 2 + lo * 0.18, JOB.cz + lo * 0.12); coaster.rotation.set(-lo * 0.9, 0, 0);

    // smoke while firing; the extractor's flow (cues.exhaust [a, b]) draws it to the slot
    const exOn = win("exhaust", v, 0.4) || (c.exhaustAlways && fire ? 1 : 0);
    for (let i = 0; i < SM; i++) {
      const k = smokeK[i], span = Math.max(engr[1], cut[1]) - engr[0], born = engr[0] + span * k.b, age = v - born;
      const Jb = headAt(born);
      if (age < 0 || age > 1.2 || !Jb.fire) { smoke.setMatrixAt(i, hide); continue; }
      const draw = exOn * clamp(age / 0.6);
      const x = Jb.p[0] + k.vx * age, z = lerp(Jb.p[1], P.z0 + 0.01, draw * clamp(age / 1.2)), y = BED + SHEET_T + 0.005 + k.vy * age * (1 - 0.6 * draw);
      dummy.position.set(x, y, z); dummy.rotation.set(age * 3, k.b * 6, 0); dummy.scale.setScalar(k.s * (0.5 + age) * (1 - age / 1.2)); dummy.updateMatrix(); smoke.setMatrixAt(i, dummy.matrix);
    }
    smoke.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < FLOW; i++) {
      const k = flowK[i], q = ((v * 0.35 + k.ph) % 1);
      if (exOn < 0.01) { flow.setMatrixAt(i, hide); continue; }
      dummy.position.copy(flowPath(q, k.lane)); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(exOn * (0.7 + 0.5 * Math.sin(q * Math.PI))); dummy.updateMatrix(); flow.setMatrixAt(i, dummy.matrix);
    }
    flow.instanceMatrix.needsUpdate = true;

    place(v);
    renderer.render(scene, cam);
    const out = {}; for (const [k, f] of Object.entries(anchors)) out[k] = project(f()); return out;
  }
  return { render, PARTS };
}
