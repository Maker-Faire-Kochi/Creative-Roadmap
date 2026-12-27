// The villain costume for the "dimension shift" reel (exploratory design track, 2026-12-22). Makey in full cosplay,
// maker-built (concept C, picked by a random string from four: full armour; tunic and greaves; maker-built; iron
// twin): an iron faceplate with green slit eyes and a grille; every limb plated in bolted sheet steel with visible
// screw heads; a green tunic over the torso (his M disc kept on it, as a patch); a green hood, cowl and knee-length
// cloak; a steel belt with a hex-nut buckle. It reads as an armoured, hooded sorcerer-tyrant (the archetype), drawn
// from our own geometry. No character's name, logo or emblem is used. v1 (hood, cloak and cuffs on a red Makey) is in
// the git history of this file's first draft.
// dress(root, { THREE, K, style, t }) adds the parts to a model from buildMakeyMake (feet on y = 0, about 4.1 tall).
// Two palettes. "green" (the default; the user's choice, 2026-12-27) also repaints the doom world behind him: `world` maps
// the kit's purples, pinks and cyan to greens, colour for colour; orange, red and yellow stay. "magenta" is the kit's own.
const DOOM_GREEN = { "#14061f": "#04130a", "#2b0a3d": "#08271a", "#561049": "#0b3d22", "#7e1a5c": "#115a2c", "#a82474": "#1b7a38", "#ff5fa8": "#7be04e", "#b77be8": "#8fd9a0", // sky
  "#4a1450": "#0a3520", "#a02850": "#23853e", "#1e0930": "#061d10", "#241038": "#072414", "#7a2a86": "#1c7a3c", // ruins, ground and its grid
  "#3a1290": "#08361c", "#6a1fc2": "#125c2b", "#c22ce0": "#22913f", "#ff5fc8": "#66d14a", "#07020d": "#020a05", "#7ff3ff": "#c4ff6e", // portal, lightning
  "#0e0518": "#04130a", "#a3a3d6": "#a9c4ad", "#ff5ad0": "#66d14a", "#7df4ff": "#c4ff6e" }; // cracks, sign post, stars
export const PALETTES = {
  green: { green: "#1f8a3c", greenShade: "#0e4f24", greenDots: "#06301a", inner: "#08321b", hoodLight: "#57c464", steel: "#c4c9ce", steelShade: "#7a8088", steelDots: "#3d434b", dark: "#4a4f56", glow: "#a4ff5a", glowPx: "#a4ff5a", orb: "#2fd35a", night: "#04130a", cap: "#1f8a3c", puff: "#7a9c80", world: DOOM_GREEN },
  magenta: { green: "#b02bd6", greenShade: "#5e1285", greenDots: "#360a50", inner: "#24063a", hoodLight: "#ff5ad0", steel: "#c4c9ce", steelShade: "#7a8088", steelDots: "#3d434b", dark: "#4a4f56", glow: "#7df4ff", glowPx: "#7df4ff", orb: "#ff5ad0", night: "#14061f", cap: "#7d2be0", puff: "#8c7aa8", world: null },
};
export const VC = { ...PALETTES.green };
export const villain = (name = "green") => { if (!PALETTES[name]) throw new Error(`no villain palette "${name}"`); return Object.assign(VC, PALETTES[name]); };

export function dress(root, { THREE, K, style, t = 0, glow = 1, cape = 0 }) {
  const mat = (base, shade, dots) => { const m = K.flat(base, shade); if (style === "comic" && m.uniforms?.uS) m.uniforms.uS.value = new THREE.Color(dots); return m; };
  const green = mat(VC.green, VC.greenShade, VC.greenDots), steel = mat(VC.steel, VC.steelShade, VC.steelDots);
  const inner = new THREE.MeshBasicMaterial({ color: VC.inner, side: THREE.BackSide });
  const ink = new THREE.MeshBasicMaterial({ color: "#141414" });
  const glowM = new THREE.MeshBasicMaterial({ color: new THREE.Color(VC.glow).multiplyScalar(0.55 + 0.45 * glow) });
  const LINE = style === "comic" ? 0.05 : 0.028, P = (g, m, l = LINE) => K.part(g, m, l);
  const head = root.getObjectByName("head"), torso = head.parent, waist = torso.parent, body = waist.parent;
  const darkM = mat(VC.dark, "#2e3238", "#1b1e22");
  // a screw head: a steel disc with a cross slot, its face along +z of `parent` at (x, y, z)
  const screw = (parent, x, y, z, r = 0.05, ry = 0) => { const g = new THREE.Group(); g.add(P(new THREE.CylinderGeometry(r, r, 0.03, 16).rotateX(Math.PI / 2), steel, 0.012));
    for (const a of [0, Math.PI / 2]) { const sl = new THREE.Mesh(new THREE.BoxGeometry(r * 1.5, r * 0.3, 0.02), ink); sl.rotation.z = a + 0.4; sl.position.z = 0.016; g.add(sl); }
    g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g; };
  const isRed = (m) => m?.uniforms?.uB?.value?.getHexString?.() === "ea002a", isDark = (m) => ["a3121b", "2b2b2b"].includes(m?.uniforms?.uB?.value?.getHexString?.()) || m?.color?.getHexString?.() === "2b2b2b";
  // plate everything, the hands too: steel gauntlets that match the outfit (the user, 2026-12-27; they were Makey's own red)
  const plate = (grp) => { grp.traverse((o) => { if (!o.isMesh) return; if (isRed(o.material)) o.material = steel; else if (isDark(o.material)) o.material = darkM; }); };
  const tape = mat("#e9d58c", "#b9a35a", "#7a6a30"); // masking tape: the home-made cue
  // ---- every limb in sheet steel: arms (shoulder pod to gripper) and legs (thigh to foot), screws on the plates ----
  const arms = torso.children.filter((o) => o.userData.grip), legs = body.children.filter((o) => o !== waist);
  for (const a of arms) { plate(a); const elbow = a.userData.grip.parent;
    for (const [x, y] of [[-0.18, -0.16], [0.18, -0.16], [-0.18, -0.7], [0.18, -0.7]]) screw(elbow, x, y, 0.315);
    for (const y of [0.2, -0.18]) screw(a, 0, y, 0.41);
    const band = P(new THREE.CylinderGeometry(0.235, 0.235, 0.08, 24), darkM, 0.02); band.position.set(0, -0.42, 0); a.add(band);
    const cuff = P(K.box(0.7, 0.16, 0.7, 0.05), darkM, 0.02); cuff.position.set(0, -0.86, 0); elbow.add(cuff); } // a dark cuff where the gauntlet starts
  for (const l of legs) { plate(l); for (const x of [-0.17, 0.17]) screw(l, x, -0.3, 0.29);
    const knee = l.children.find((o) => o.isGroup && Math.abs(o.position.y + 0.6) < 1e-3); if (knee) { for (const x of [-0.16, 0.16]) screw(knee, x, -0.3, 0.33);
      if (l.position.x > 0) { const tp = P(K.box(0.56, 0.12, 0.04, 0.01), tape, 0.015); tp.position.set(0, -0.48, 0.36); tp.rotation.z = 0.35; knee.add(tp); } } } // tape round one shin
  // ---- the tunic: green over the torso and down over the hips; his M disc moved onto it as a patch ----
  const disc = torso.children.filter((o) => o.isMesh && o.position.z > 0.49);
  const tunic = P(K.box(2.2, 1.6, 1.12, 0.28), green); tunic.position.set(0, -0.02, 0); torso.add(tunic);
  const sk = new THREE.CylinderGeometry(1.1, 1.32, 0.72, 40, 1, true); sk.scale(1, 1, 0.56); const skirt = P(sk, green); skirt.position.set(0, -1.05, 0); torso.add(skirt);
  const ski = new THREE.Mesh(sk, inner); ski.position.copy(skirt.position); torso.add(ski);
  for (const d of disc) { const c = d.clone(); c.position.z += 0.08; torso.add(c); }
  const gorget = P(new THREE.CylinderGeometry(0.78, 1.0, 0.24, 32).scale(1, 1, 0.72), steel); gorget.position.set(0, 0.8, 0.02); torso.add(gorget); // a steel collar between the hood and the tunic
  for (const x of [-0.45, 0.45]) screw(torso, x, 0.8, 0.66, 0.045);
  const trim = P(new THREE.TorusGeometry(0.64, 0.045, 8, 48), steel, 0.015); trim.position.set(0, 0, 0.62); torso.add(trim); // a steel ring round the patch
  // the dome: semicircle on short sides, radius 0.9, 1.0 tall, z scaled 0.74. A sphere fitted to it:
  const dome = (r, sx, sy, sz, phi0, phiL, th0, thL) => { const g = new THREE.SphereGeometry(r, 48, 32, phi0, phiL, th0, thL); g.scale(sx, sy, sz); g.translate(0, 0.14, 0); return g; };

  // ---- the faceplate: the front of the dome in iron, brow ridge, nose ridge, slit eyes, a grille, rivets ----
  const face = new THREE.Group(); head.add(face);
  face.add(P(dome(1, 0.955, 0.93, 0.72, Math.PI / 2 - 1.12, 2.24, 0.3, 1.52), steel));
  const front = (x, y, lift = 0.02) => { const nx = x / 0.955, ny = (y - 0.14) / 0.93; return 0.72 * Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) + lift; };
  const onFace = (mesh, x, y, lift) => { const z = front(x, y, lift); mesh.position.set(x, y, z); mesh.lookAt(x * 2.0, y + (y - 0.14) * 0.6, z + 1.4); face.add(mesh); return mesh; };
  // brow: a heavy ridge over both eyes, dipping at the middle (a frown built into the metal)
  for (const s of [-1, 1]) { const b = P(K.box(0.62, 0.13, 0.1, 0.04), steel); onFace(b, s * 0.36, 0.7, 0.03); b.rotateZ(s * -0.2); }
  onFace(P(K.box(0.12, 0.62, 0.09, 0.04), steel), 0, 0.42, 0.04); // nose ridge
  // slit eyes: glowing green, narrowed (Makey's own eyes are behind the plate)
  for (const s of [-1, 1]) { const sh = new THREE.Shape([[-0.2, -0.045], [0.2, -0.065], [0.22, 0.04], [-0.18, 0.06]].map(([x, y]) => new THREE.Vector2(x * s, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }); onFace(new THREE.Mesh(g, ink), s * 0.36, 0.52, 0.035);
    const gl = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[-0.16, -0.025], [0.16, -0.04], [0.17, 0.025], [-0.14, 0.035]].map(([x, y]) => new THREE.Vector2(x * s, y))), { depth: 0.03, bevelEnabled: false }), glowM);
    onFace(gl, s * 0.36, 0.52, 0.05); }
  // a strip of masking tape across the brow's corner, holding the plate on
  { const tp = P(K.box(0.5, 0.13, 0.03, 0.01), tape, 0.015); onFace(tp, 0.55, 0.86, 0.04); tp.rotateZ(-0.6); }
  // grille: four dark slots low on the plate
  for (let i = 0; i < 4; i++) onFace(new THREE.Mesh(new THREE.BoxGeometry(0.42 - i * 0.06, 0.035, 0.03), ink), 0, 0.27 - i * 0.065, 0.025);
  // screws round the plate's edge
  for (const [x, y] of [[-0.8, 0.5], [0.8, 0.5], [-0.76, 0.28], [0.76, 0.28], [-0.62, 0.8], [0.62, 0.8], [-0.62, 0.08], [0.62, 0.08], [-0.3, 0.02], [0.3, 0.02]]) { const g = new THREE.Group(); screw(g, 0, 0, 0, 0.042); onFace(g, x, y, 0.01); }

  // ---- the hood: a green shell round the back and sides of the dome, open at the front, dark inside ----
  const hood = new THREE.Group(); head.add(hood);
  const hg = dome(1.14, 1.0, 1.0, 0.86, Math.PI / 2 + 0.62, Math.PI * 2 - 1.24, 0, 1.95); hg.translate(0, 0.0, -0.02);
  hood.add(P(hg, green)); hood.add(new THREE.Mesh(hg, inner));
  // a peak at the top: the hood's fold comes forward a little over the brow
  hood.add(P(new THREE.TorusGeometry(1.08, 0.1, 10, 40, Math.PI * 0.62).rotateZ(Math.PI * 0.19).scale(1, 1.02, 1).translate(0, 0.12, 0.0), green));
  // cowl: drapes from the hood down over the shoulders, open at the front so the M stays visible
  const cw = new THREE.CylinderGeometry(1.0, 1.55, 0.75, 40, 1, true, 0.75, Math.PI * 2 - 1.5); cw.scale(1, 1, 0.7);
  const cowl = P(cw, green); cowl.position.set(0, 0.62, -0.02); torso.add(cowl); const ci = new THREE.Mesh(cw, inner); ci.position.copy(cowl.position); torso.add(ci);

  // ---- the cloak: from the shoulders down to the calves, behind him, swinging with `cape` ----
  const cl = new THREE.CylinderGeometry(1.35, 1.9, 2.4, 40, 6, true, Math.PI / 2 + 0.35, Math.PI - 0.7); cl.scale(1, 1, 0.55);
  { const p = cl.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = (1.2 - y) / 2.4, x = p.getX(i); p.setZ(i, p.getZ(i) - k * k * 0.5 * cape + 0.05 * Math.sin(x * 3 + t * 6) * k); p.setX(i, x + k * k * 0.25 * cape * Math.sign(x)); } cl.computeVertexNormals(); }
  const cloak = P(cl, green); cloak.position.set(0, -0.55, -0.15); torso.add(cloak); const clin = new THREE.Mesh(cl, inner); clin.position.copy(cloak.position); torso.add(clin);
  // a clasp at each side of the collar
  for (const s of [-1, 1]) { const c = P(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 20), steel, 0.02); c.rotation.x = Math.PI / 2; c.position.set(s * 0.82, 0.62, 0.42); torso.add(c); }

  // ---- the belt: steel, with a hex nut for a buckle ----
  const belt = P(K.box(2.26, 0.22, 1.18, 0.09), steel); belt.position.set(0, -0.66, 0); torso.add(belt);
  const nut = P(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 6).rotateX(Math.PI / 2).rotateZ(Math.PI / 6), steel, 0.02); nut.position.set(0, -0.66, 0.62); torso.add(nut);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), ink); hole.position.set(0, -0.66, 0.675); torso.add(hole);
  return root;
}
