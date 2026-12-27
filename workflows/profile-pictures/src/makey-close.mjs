// The official Makey, prepared for a picture seen at 48 px: a clean ink ring round the eyes, no hatching (it turns to
// mud), a wink that reads as a wink, and tools in his claws. It patches the text of the fusion workflow's makeyMake.js
// for this render only; the model itself is never edited. If that file changes so a patch no longer fits, this stops.
const PATCHES = [
  ["e.add(part(eyeGeo(spec, -s), white, 0.032));", `e.add(part(eyeGeo(spec, -s), white, 0)); { const ik = new THREE.MeshBasicMaterial({ color: "#141414" }), eg = eyeGeo(spec, -s); for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; e.add(at(new THREE.Mesh(eg, ik), Math.cos(a) * 0.036, Math.sin(a) * 0.036, -0.012)); } }`],
  ["e.position.set(x, y, zs - 0.005)", "e.position.set(x, y, zs + 0.045)"],
  ["if(lit<0.2){", "if(false){"], ["if(lit>0.2 && lit<0.42)", "if(false)"],
  ["{ sc: 1.05, top: shut() }],", "{ sc: 1.25, sy: 0.8, top: () => 1, bot: (u, x) => -0.9 + 1.6 * (1 - x * x) }],"],
  ["mk = buildMakeyMake(o); scene.add(mk);", "mk = buildMakeyMake(o); if (o.tools) giveTools(mk); if (o.driver) giveDriver(mk); trim(mk, o); scene.add(mk);"],
];
const EXTRA = `
// screwdriver in his left claw (viewer's right): yellow handle, steel shaft, flat tip
function giveDriver(root) { const g = []; root.traverse((x) => { if (x.name === "grip") g.push(x); });
  const steel = flat("#fbfbf9", "#c9c9c2"), yel = flat("#fdc902", "#d9a400"), dark = flat("#2b2b2b", "#141414"), sd = new THREE.Group();
  sd.add(at(part(new THREE.CylinderGeometry(0.3, 0.3, 0.62, 20), yel, 0.04), 0, -0.45, 0)); sd.add(at(part(new THREE.CylinderGeometry(0.3, 0.16, 0.16, 20), yel, 0.04), 0, -0.84, 0));
  for (const x of [-0.15, 0, 0.15]) sd.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 0.03), dark), x, -0.5, 0.31)); // grip ribs
  sd.add(at(part(new THREE.CylinderGeometry(0.065, 0.065, 0.95, 14), steel, 0.04), 0, -1.38, 0)); sd.add(at(part(flatShape([[-0.065, 0.14], [0.065, 0.14], [0.15, -0.02], [0.12, -0.16], [-0.12, -0.16], [-0.15, -0.02]], 0.06), steel, 0.04), 0, -1.92, 0)); g[1].add(sd); }
function trim(root, o) { const hd = root.getObjectByName("head"), inHead = (x) => { for (; x; x = x.parent) if (x === hd) return true; return false; };
  root.traverse((x) => { if (!x.isMesh) return; const t = x.geometry.type, disc = !inHead(x) && (t === "CircleGeometry" || t === "RingGeometry" || (t === "CylinderGeometry" && x.geometry.parameters.height === 0.06)); if ((o.noDisc && disc) || (o.headOnly && !inHead(x))) x.visible = false; }); }
function giveTools(root) { const g = []; root.traverse((x) => { if (x.name === "grip") g.push(x); });
  const steel = flat("#fbfbf9", "#c9c9c2");
  // open-ended spanner, along -y (away from the claw): shaft and a round head with a hex slot
  const sp = new THREE.Group(), n = [], c = [0, -1.5], R = 0.5; n.push([-0.15, 0.25], [-0.15, -1.0]);
  const a0 = Math.PI / 2 + 0.31, a1 = Math.PI * 1.5 - 0.5; for (let i = 0; i <= 24; i++) { const a = a0 + (a1 - a0) * i / 24; n.push([c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R]); }
  n.push([-0.24, -1.56], [0, -1.42], [0.24, -1.56]); for (let i = 24; i >= 0; i--) { const a = Math.PI - (a0 + (a1 - a0) * i / 24); n.push([c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R]); }
  n.push([0.15, -1.0], [0.15, 0.25]); sp.add(part(flatShape(n, 0.16), steel, 0.035)); sp.position.z = 0.1; g[0].add(sp);
  sp.scale.setScalar(1.2); }
`;
export function closeUp(src) {
  for (const [a, b] of PATCHES) { if (!src.includes(a)) throw new Error(`makeyMake.js has changed, so this patch no longer fits: ${a}`); src = src.replace(a, () => b); }
  return src + EXTRA;
}
