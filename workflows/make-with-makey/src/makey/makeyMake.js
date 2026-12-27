// The official Make: Makey (Kim Dow's 2012 robot, as drawn on make.co / makerfaire.com and in Make:'s papercraft
// pattern), rebuilt in 3D from our own geometry. Proportions are measured off the official line art
// (the deep-research report on the official Makey, 2026-12-15), in head heights (H = 1):
// dome head 1.9 W with two white eyes and no mouth, no antennae, no visor; rounded torso 2.1 × 1.5 × 1.0 with a white
// disc (red M) and a white seam; shoulder pods, thin upper arms, forearm blocks, C-shaped grippers; square legs with a
// knee band, flared shins and flat feet; about 4 H tall. All red #ea002a with white details and ink hairlines.
// The CC BY-SA STL (thingiverse 40212) is a proportion reference only, never used as geometry.
import * as THREE from "/three/build/three.module.js";
import { mergeVertices } from "/three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "/three/examples/jsm/geometries/RoundedBoxGeometry.js";

THREE.ColorManagement.enabled = false;
export const MK = { red: "#ea002a", redShade: "#b60021", white: "#fbfbf9", whiteShade: "#d6d6d0", ink: "#1b1b1b", dark: "#2b2b2b" };

const L = new THREE.Vector3(-0.45, 0.65, 0.62).normalize();
// ---- the comic style (Spider-Verse track): the same model, printed like a comic page ----
// Shading is not a gradient: lit faces stay flat colour, turning away from the light they fill with a screen-space
// halftone (Ben-Day dots on a 45° screen, dot size grows with the shadow), the deepest shadow gets diagonal ink
// hatching, a hard-edged white highlight shape, and a cyan rim light on the shadow side. Dots are in render pixels.
let STYLE = "flat", DOT = 9;
const DOTS = { "#a3121b": "#4a0a2e", "#ea002a": "#5b1a7a", "#fbfbf9": "#00aeef", "#2b2b2b": "#000000", "#fdc902": "#e8590c", "#9fd5f4": "#2f6fd6", "#c9c9c2": "#5a5a66" };
const COMIC_FS = `uniform vec3 uB,uS,uL,uInk,uRim; uniform float uDot, uTex; uniform sampler2D uT; varying vec3 vN; varying vec3 vV; varying vec2 vU;
  void main(){ vec3 n=normalize(vN); float d=dot(n,uL); vec3 base = uTex>0.5 ? texture2D(uT,vU).rgb : uB;
    float lit=smoothstep(-0.25,0.72,d);
    vec2 p=gl_FragCoord.xy; float a=0.7854; vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p/uDot; vec2 f=fract(q)-0.5;
    float r=0.1+(1.0-lit)*0.66; r*=step(0.08,1.0-lit); float aa=1.0/uDot; float dotm=1.0-smoothstep(r-aa, r+aa, length(f));
    vec3 c=mix(base, uS, dotm*(uTex>0.5?0.55:1.0)); float h1=fract((p.x+p.y)/(uDot*0.55));
    if(lit<0.2){ float h=fract((p.x-p.y)/(uDot*0.55)); c=mix(c,uInk,1.0-smoothstep(0.14,0.22,h)); c=mix(c,uInk,1.0-smoothstep(0.1,0.17,h1)); }
    // no specular glints (a 3D tell); light is the paper itself. Hatching along the shadow edge, cross-hatching in the deepest shadow
    if(lit>0.2 && lit<0.42) c=mix(c,uInk,(1.0-smoothstep(0.1,0.17,h1))*0.85);
    // (no coloured rim: in print it read as a uniform drop shadow; the depth plates do that job)
    gl_FragColor=vec4(c,1.0); }`;
const COMIC_VS = `varying vec3 vN; varying vec3 vV; varying vec2 vU; void main(){ vU=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`;
function comic(base, tex = null) {
  return new THREE.ShaderMaterial({
    uniforms: { uB: { value: new THREE.Color(base || "#ffffff") }, uS: { value: new THREE.Color(DOTS[base] || "#00aeef") }, uL: { value: L }, uInk: { value: new THREE.Color("#141414") },
      uRim: { value: new THREE.Color("#00aeef") }, uDot: { value: DOT }, uTex: { value: tex ? 1 : 0 }, uT: { value: tex } },
    vertexShader: COMIC_VS, fragmentShader: COMIC_FS,
  });
}
function flat(base, shade) {
  if (STYLE === "comic") return comic(base);
  return new THREE.ShaderMaterial({
    uniforms: { uB: { value: new THREE.Color(base) }, uS: { value: new THREE.Color(shade) }, uL: { value: L } },
    vertexShader: `varying vec3 vN; void main(){ vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uB,uS,uL; varying vec3 vN; void main(){ float d=dot(normalize(vN),uL); gl_FragColor=vec4(mix(uS,uB,smoothstep(-0.05,0.12,d)),1.); }`,
  });
}
function texMat(tex) {
  if (STYLE === "comic") return comic(null, tex);
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: tex }, uL: { value: L } },
    vertexShader: `varying vec3 vN; varying vec2 vU; void main(){ vU=uv; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D uT; uniform vec3 uL; varying vec3 vN; varying vec2 vU; void main(){ vec3 c=texture2D(uT,vU).rgb; float d=dot(normalize(vN),uL); gl_FragColor=vec4(c*mix(0.82,1.,smoothstep(-0.05,0.12,d)),1.); }`,
  });
}
const INK = (t) => new THREE.ShaderMaterial({
  uniforms: { uC: { value: new THREE.Color(MK.ink) }, uT: { value: t }, uW: { value: STYLE === "comic" ? 0.18 : 0 }, uL: { value: L } }, side: THREE.BackSide,
  // comic: a brush-like line, its width wobbling along the form (hand-inked, not a uniform CG outline)
  vertexShader: `uniform float uT, uW; uniform vec3 uL; void main(){ float w=1.+uW*sin(position.x*9.+position.y*6.3)*sin(position.y*5.1-position.z*7.); if(uW>0.){ float lt=dot(normalize(normalMatrix*normal),uL)*0.5+0.5; w*=mix(2.3,0.6,lt); } gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*uT*w,1.); }`,
  fragmentShader: `uniform vec3 uC; void main(){ gl_FragColor=vec4(uC,1.); }`,
});
let LINE = 0.028; // outline thickness in H
function part(geo, mat, t = LINE) {
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat));
  if (t > 0) { const h = geo.clone(); for (const k of Object.keys(h.attributes)) if (k !== "position") h.deleteAttribute(k); const m = mergeVertices(h, 1e-4); m.computeVertexNormals(); g.add(new THREE.Mesh(m, INK(t))); }
  return g;
}
const at = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const box = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));

const CHEST_M = [[129, 137.5], [202.6, 137.5], [257, 300.3], [309.4, 137.5], [383, 137.5], [383, 372], [334.25, 372], [334.25, 203.5], [276.1, 372], [236.2, 372], [177.75, 205], [177.75, 372], [129, 372]];
function chestTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d");
  g.fillStyle = MK.white; g.fillRect(0, 0, 512, 512);
  // the M as a shape, not a font, so it is the same on every computer
  g.fillStyle = MK.red; g.beginPath(); CHEST_M.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t;
}

// Expressions live in the eyes only (Makey has no mouth): like a masked hero's lenses they squash, squint, close or
// widen. Each eye is a circle clipped by an upper lid (top) and a lower lid (bot); u is the distance toward the nose.
// sc: size; top(u, x) / bot(u, x) in eye radii; per eye (0 = his right, on the viewer's left; 1 = his left) when an array.
const arch = (h) => (u, x) => -1 + h * (1 - x * x);          // lower lid pushed up (a smile under the eye)
const shut = (d = 0.6) => (u, x) => -0.05 - d * (1 - x * x);  // ‿ an eye closed softly
const LIDS = {
  neutral: {},
  happy: { sc: 1.1, bot: arch(0.95) },                                        // smiling half-moons
  joy: { sc: 1.08, top: () => 1, bot: (u, x) => -0.95 + 1.6 * (1 - x * x) },   // ^ ^
  laugh: { sc: 1.22, sy: 0.78, top: () => 1, bot: (u, x) => -0.9 + 1.65 * (1 - x * x), rot: 0.22 }, // ^ ^ squashed, tipped up
  calm: { sc: 1.05, top: shut() },                                             // ‿ ‿ at ease
  smug: { sc: 1.05, top: () => 0.05, bot: arch(0.7) },                          // half-lidded, smiling
  focused: { top: (u) => 0.4 - 0.22 * u, bot: arch(0.35) },                    // determined
  angry: { sc: 1.05, top: (u) => 0.5 - 0.85 * u, bot: arch(0.25) },            // brows down hard to the nose
  worried: { sc: 0.95, top: (u) => 0.3 + 0.55 * u },                          // brows up to the nose
  sad: { sc: 1.0, sy: 1.1, top: (u) => 0.15 + 0.7 * u, rot: -0.2 },           // droopy, tipped down outward
  surprised: { sc: 1.32, sy: 1.12 },                                          // wide open, stretched
  shocked: { sc: 0.5 },                                                        // pin-point eyes
  curious: [{ sc: 1.28, sy: 1.1 }, { sc: 0.95, top: () => 0.12 }],             // one wide, one narrowed
  wink: [{ sc: 1.12, bot: arch(0.8) }, { sc: 1.05, top: shut() }],
  sly: [{ top: () => 0.08, bot: arch(0.45), sx: 1.15 }, { top: () => 0.08, bot: arch(0.45), sx: 1.15 }],
  sleepy: { top: () => 0.05 },
  starry: { shape: "star", sc: 1.45 },                                         // star eyes: excited, amazed
  love: { shape: "heart", sc: 1.35 },                                          // heart eyes
  dizzy: { shape: "x", sc: 1.15 },                                             // X X knocked out
};
export const EXPRESSIONS = Object.keys(LIDS);
function eyeGeo(spec, inSign, r = 0.17) {
  const sc = spec.sc || 1, R0 = r * sc, sx = spec.sx || 1, sy = spec.sy || 1, rot = (spec.rot || 0) * inSign;
  const done = (pts) => { const c = Math.cos(rot), sn = Math.sin(rot); const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2((p.x * c - p.y * sn) * sx, (p.x * sn + p.y * c) * sy))), { depth: 0.035, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -0.0175); return g; };
  if (spec.shape === "star") { const q = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, rr = i % 2 ? R0 * 0.48 : R0; q.push(new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr)); } return done(q); }
  if (spec.shape === "heart") { const q = []; for (let i = 0; i < 48; i++) { const t = (i / 48) * Math.PI * 2; q.push(new THREE.Vector2(R0 * 0.064 * 16 * Math.sin(t) ** 3, R0 * 0.064 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + R0 * 0.1)); } return done(q); }
  if (spec.shape === "x") { const w = R0 * 0.3, L = R0, q = [[-w, 0], [-L, L - w], [-L + w, L], [0, w], [L - w, L], [L, L - w], [w, 0], [L, -L + w], [L - w, -L], [0, -w], [-L + w, -L], [-L, -L + w]]; return done(q.map(([x, y]) => new THREE.Vector2(x, y))); }
  const pts = [];
  for (let i = 0; i < 64; i++) {
    const t = (i / 64) * Math.PI * 2, x = Math.cos(t), y0 = Math.sin(t), u = x * inSign;
    let y = y0;
    if (y0 >= 0 && spec.top) y = Math.min(y0, spec.top(u, x));
    if (y0 < 0 && spec.bot) y = Math.max(y0, spec.bot(u, x));
    if (spec.top && spec.bot === undefined && y0 < 0) y = Math.min(y, spec.top(u, x) - 0.08);
    pts.push(new THREE.Vector2(x * R0, y * R0));
  }
  return done(pts);
}

function head(mat, white, dark, face = "neutral", gaze = [0, 0]) {
  const g = new THREE.Group();
  // a dome: semicircular top on short straight sides, 1.9 wide, 1.0 tall
  const R = 0.9, side = 0.16, pts = [new THREE.Vector2(0, 0)];
  pts.push(new THREE.Vector2(R - 0.04, 0), new THREE.Vector2(R, 0.03), new THREE.Vector2(R, side));
  for (let i = 1; i <= 24; i++) { const a = (i / 24) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.cos(a) * R, side + Math.sin(a) * (1 - side))); }
  pts[pts.length - 1].x = 0;
  const geo = new THREE.LatheGeometry(pts, 48); geo.scale(1, 1, 0.74);
  g.add(part(geo, mat));
  // eyes: white discs ~0.35 across, centres ±0.43, in the lower half of the dome, with an ink ring
  for (const s of [-1, 1]) {
    const e = new THREE.Group(), x = s * 0.41 + gaze[0] * 0.16, y = 0.42 + gaze[1] * 0.14;
    const zs = 0.74 * Math.sqrt(Math.max(0, 1 - (x / R) ** 2 - ((y - side) / (1 - side)) ** 2 * 0.9)) * R; // on the dome's front
    const L = (typeof face === "object" && face) || LIDS[face] || LIDS.neutral, spec = Array.isArray(L) ? L[s < 0 ? 0 : 1] : L;
    e.add(part(eyeGeo(spec, -s), white, 0.032));
    e.position.set(x, y, zs - 0.005); e.lookAt(x * 2.1, y + 0.25, zs + 1.4);
    g.add(e);
  }
  return g;
}

function arm(mats, a = {}) {
  // pivot at the shoulder pod's centre; the arm hangs along -y, raise rotates it out/up about z, forward about x
  const sh = new THREE.Group();
  sh.add(part(box(0.62, 0.78, 0.8, 0.27), mats.red));                         // shoulder pod (rounded)
  const upper = at(new THREE.Group(), 0, -0.3, 0);
  upper.add(at(part(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 24), mats.red), 0, -0.15, 0));
  const elbow = at(new THREE.Group(), 0, -0.32, 0);
  elbow.add(at(part(box(0.6, 0.86, 0.6, 0.1), mats.red), 0, -0.43, 0));     // forearm block
  const grip = at(new THREE.Group(), 0, -0.88, 0);                            // C-shaped gripper, open toward the front
  // the claw: a quarter-round block as wide as the forearm with a slot between its two jaws (Make:'s line art)
  // the notch opens toward the body (inner side, +x for the left arm, mirrored for the right)
  const m = a.side || 1, P = (x, y) => [x * m, y], q = [P(-0.3, 0), P(0.3, 0), P(0.3, -0.08), P(0.02, -0.11), P(0.02, -0.19), P(0.27, -0.17)];
  for (let i = 0; i <= 20; i++) { const t = -0.55 - (i / 20) * (Math.PI - 0.55); q.push(P(Math.cos(t) * 0.3, -0.02 + Math.sin(t) * 0.3)); }
  q.push(P(-0.3, 0)); if (m < 0) q.reverse();
  const cs = new THREE.Shape(q.map(([x, y]) => new THREE.Vector2(x, y)));
  const cg = new THREE.ExtrudeGeometry(cs, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 20 }); cg.translate(0, 0, -0.25);
  grip.add(at(part(cg, mats.red), 0, -0.02, 0));
  elbow.add(grip); upper.add(elbow); sh.add(upper);
  sh.rotation.set(-(a.forward || 0), 0, a.raise || 0, "XZY");
  elbow.rotation.set(-(a.bend || 0), 0, a.bendZ || 0);
  grip.rotation.set(a.wrist || 0, 0, 0);
  sh.userData.grip = grip; grip.name = "grip";
  return sh;
}

// hip → thigh → knee → shin → foot. l: { lift (hip, + forward), splay (hip, + outward), knee (bend, + back), foot (ankle) }
function leg(mats, l = {}, side = 1) {
  const g = new THREE.Group();
  g.add(at(part(box(0.58, 0.48, 0.56, 0.06), mats.red), 0, -0.3, 0));        // thigh
  const knee = at(new THREE.Group(), 0, -0.6, 0); g.add(knee);
  knee.add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 20), mats.dark)); // knee band
  const shin = new THREE.CylinderGeometry(0.42, 0.5, 0.62, 4, 1); shin.rotateY(Math.PI / 4); shin.scale(1, 1, 0.92);
  knee.add(at(part(shin, mats.red), 0, -0.37, 0));                            // flared shin, square section
  const ankle = at(new THREE.Group(), 0, -0.64, 0); knee.add(ankle);
  ankle.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.58), mats.dark)); // ankle
  ankle.add(at(part(box(0.98, 0.15, 0.86, 0.04), mats.red), 0, -0.13, 0.08)); // flat foot plate
  g.rotation.set(-(l.lift || 0), 0, (l.splay || 0) * side);
  knee.rotation.x = l.knee || 0; ankle.rotation.x = l.foot ?? ((l.lift || 0) - (l.knee || 0)); // feet stay level unless told
  return g;
}

/** o: { arms: [left, right] each { raise, forward, bend, bendZ, wrist }, legs, liveLegs, crouch, jump, bow, twist, sway, face (a name in LIDS or an eye spec), gaze, headYaw, headTilt, headRoll, lean, line, style, fx } */
export function buildMakeyMake(o = {}) {
  if ((o.style || "flat") !== STYLE) { STYLE = o.style || "flat"; for (const k of Object.keys(EM)) delete EM[k]; }
  DOT = o.dot ?? (STYLE === "comic" ? 21 : 9);
  LINE = o.line ?? (STYLE === "comic" ? 0.05 : 0.028);
  const mats = { red: flat(MK.red, MK.redShade), white: flat(MK.white, MK.whiteShade), dark: STYLE === "comic" ? comic("#a3121b") : flat(MK.dark, "#141414") };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  // feet on y = 0; legs 1.47, hip gap, torso 1.5, neck, head 1.0 → about 4.1 H
  const hipY = 1.47;
  // body language: crouch (knees bend, he sinks), jump (he leaves the ground), bow (+ leans forward), twist, legs per side
  const crouch = o.crouch || 0, LG = o.legs || [{}, {}];
  for (const [i, s] of [[0, -1], [1, 1]]) { const l = { ...LG[i] }; if (crouch) { l.lift = (l.lift || 0) + crouch; l.knee = (l.knee || 0) + crouch * 2; } const lg = at(leg(mats, l, s), s * 0.55, hipY, 0);
    // at() zeroes the hip rotation leg() set, so lift and splay never reached the posters (their approved look keeps it
    // that way); liveLegs applies them, for the animations
    if (o.liveLegs) lg.rotation.set(-(l.lift || 0), 0, (l.splay || 0) * s); body.add(lg); }
  body.position.y = -1.45 * (1 - Math.cos(crouch)) + (o.jump || 0);
  body.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.7), mats.dark), 0, hipY + 0.02, 0)); // hip
  const waist = at(new THREE.Group(), 0, hipY + 0.08, 0); body.add(waist); waist.rotation.set(o.bow || 0, o.twist || 0, o.sway || 0);
  const torso = new THREE.Group(); torso.position.y = 0.75; waist.add(torso);
  torso.add(part(box(2.1, 1.5, 1.0, 0.26), mats.red));
  { // the white seam, all round the torso to both edges: a slice of its rounded outline
    const w = 2.11, d = 1.01, r = 0.265, sh = new THREE.Shape(); sh.moveTo(-w / 2 + r, -d / 2); sh.lineTo(w / 2 - r, -d / 2); sh.absarc(w / 2 - r, -d / 2 + r, r, -Math.PI / 2, 0); sh.lineTo(w / 2, d / 2 - r); sh.absarc(w / 2 - r, d / 2 - r, r, 0, Math.PI / 2); sh.lineTo(-w / 2 + r, d / 2); sh.absarc(-w / 2 + r, d / 2 - r, r, Math.PI / 2, Math.PI); sh.lineTo(-w / 2, -d / 2 + r); sh.absarc(-w / 2 + r, -d / 2 + r, r, Math.PI, Math.PI * 1.5);
    const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 12 }); sg.translate(0, 0, -0.025); sg.rotateX(Math.PI / 2);
    torso.add(new THREE.Mesh(sg, mats.white)); }
  // the chest disc: a white puck with the red M on a flat face (uv x→right, y→up), ink ring round it
  torso.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.575, 0.575, 0.06, 64), mats.white), 0, 0, 0.5, Math.PI / 2));
  torso.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.575, 64), texMat(chestTexture())), 0, 0, 0.532));
  const ringG = new THREE.RingGeometry(0.575, 0.575 + LINE * 1.3, 64); torso.add(at(new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: MK.ink })), 0, 0, 0.533));
  // neck and head
  const neck = at(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.14, 24), mats.dark), 0, 0.8, 0); torso.add(neck);
  const hd = head(mats.red, mats.white, mats.dark, o.face, o.gaze); hd.name = "head"; hd.position.set(0, 0.84, 0); hd.rotation.set(o.headTilt || 0, o.headYaw || 0, o.headRoll || 0); torso.add(hd);
  // arms: pods against the torso's upper sides
  const A = o.arms || [{}, {}];
  for (const [i, s] of [[0, -1], [1, 1]]) {
    const a = A[i] || {}, sh = arm(mats, { ...a, side: -s, raise: (a.raise || 0) * s, bendZ: (a.bendZ || 0) * s });
    sh.position.set(s * 1.29, 0.36, 0); torso.add(sh);
  }
  body.rotation.z = o.lean || 0;
  if (o.fx && o.fx.length) { root.updateMatrixWorld(true); emanata(o.fx, { root, head: hd, mats }); }
  return root;
}

/** As renderMakeyMake, plus anchors in image px for the comic marks: head centre and radius, dome top, hands, eyes. */
export async function renderMakeyMakeInfo(o = {}, size = {}) { const info = {}; const url = await renderMakeyMake({ ...o, _info: info }, size); return { url, ...info }; }
export async function renderMakeyMake(o = {}, { w = 1100, h = 1400 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), mk = buildMakeyMake(o); scene.add(mk); mk.rotation.y = o.turn ?? -0.28;
  const bb = new THREE.Box3().setFromObject(mk), size = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3());
  const cam = new THREE.PerspectiveCamera(20, w / h, 0.1, 200);
  const fitH = Math.max(size.y, (size.x * h) / w) * 1.08, dist = fitH / 2 / Math.tan((20 * Math.PI) / 360);
  cam.position.set(ctr.x, ctr.y + dist * (o.camUp ?? 0.12), ctr.z + dist); cam.lookAt(ctr);
  renderer.render(scene, cam);
  let plates = null;
  if (o.plates) {
    const url0 = renderer.domElement.toDataURL("image/png"); mk.updateMatrixWorld(true);
    const focus = new THREE.Vector3(); (mk.getObjectByName("head")?.parent || mk).getWorldPosition(focus);
    plates = [];
    // pivot the camera itself round his chest (position and orientation together), so the chest stays put on screen
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    for (const s of [1, -1]) { const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s * (o.plates.angle ?? 0.045)).multiply(new THREE.Quaternion().setFromAxisAngle(right, s * (o.plates.lift ?? 0.02)));
      const c2 = cam.clone(); c2.position.copy(cam.position).sub(focus).applyQuaternion(q).add(focus); c2.quaternion.copy(q).multiply(cam.quaternion); c2.updateMatrixWorld(true);
      renderer.render(scene, c2); plates.push(renderer.domElement.toDataURL("image/png")); }
    renderer.render(scene, cam); o._url0 = url0;
  }
  if (o.closeup && o._info) {
    const hd = mk.getObjectByName("head"); mk.updateMatrixWorld(true);
    const hc = hd.localToWorld(new THREE.Vector3(0, 0.3, 0.2)), [cw, ch] = o.closeup, c3 = new THREE.PerspectiveCamera(20, cw / ch, 0.1, 200);
    const dir = cam.position.clone().sub(hc).normalize(), span = 1.25; // head units across the frame height
    c3.position.copy(hc).addScaledVector(dir, span / 2 / Math.tan((20 * Math.PI) / 360)); c3.lookAt(hc);
    renderer.setSize(cw, ch, false); renderer.render(scene, c3); o._info.closeup = renderer.domElement.toDataURL("image/png");
    renderer.setSize(w, h, false); renderer.render(scene, cam);
  }
  if (o.bodyMask && o._info) { // his body alone (the emanata hidden), same camera: for an outline that hugs only him
    const em = []; mk.traverse((x) => { if (x.userData.em && x.visible) { em.push(x); x.visible = false; } });
    renderer.render(scene, cam); o._info.body = renderer.domElement.toDataURL("image/png"); em.forEach((x) => (x.visible = true)); renderer.render(scene, cam);
  }
  if (o._info) {
    mk.updateMatrixWorld(true);
    const px = (v) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; };
    const hd = mk.getObjectByName("head"), c = hd.localToWorld(new THREE.Vector3(0, 0.45, 0)), top = hd.localToWorld(new THREE.Vector3(0, 1, 0));
    const side = hd.localToWorld(new THREE.Vector3(0.9, 0.45, 0)), hc = px(c);
    o._info.head = [...hc, Math.hypot(px(side)[0] - hc[0], px(side)[1] - hc[1])];
    o._info.top = px(top); if (plates) o._info.plates = plates; o._info.ground = px(mk.localToWorld(new THREE.Vector3(0, 0, 0))); o._info.earL = px(hd.localToWorld(new THREE.Vector3(-0.92, 0.3, 0))); o._info.earR = px(hd.localToWorld(new THREE.Vector3(0.92, 0.3, 0)));
    const g = []; mk.traverse((x) => { if (x.name === "grip") g.push(px(x.localToWorld(new THREE.Vector3(0, -0.15, 0)))); }); o._info.hands = g; // [his right (viewer's left), his left]
    const em = []; mk.traverse((x) => { if (x.userData.em) { const bb = new THREE.Box3().setFromObject(x); for (const v of [bb.getCenter(new THREE.Vector3()), bb.min, bb.max]) em.push(px(v)); } }); o._info.marks = em; // emanata points, for the comet to avoid
  }
  const url = renderer.domElement.toDataURL("image/png"); renderer.dispose(); return url;
}

// ---------- comic emanata in 3D: the 2–3 lines and marks a cartoonist draws round a character to show a feeling ----------
// White, yellow, sky or red solids with the same ink hairline, floating round Makey; head marks ride on his head.
const EM = {};
const emMats = (m) => Object.assign(EM, { white: m.white, yellow: EM.yellow || flat("#fdc902", "#d9a400"), sky: EM.sky || flat("#9fd5f4", "#6fb3e3"), red: m.red, grey: EM.grey || flat("#c9c9c2", "#9a9a92") });
const T = 0.02; // emanata hairline
function stroke(len, r0 = 0.05, r1 = 0.03) { // a tapered comic stroke along +y from the origin, rounded ends
  const pts = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.cos(a) * r0, Math.sin(a) * r0)); }
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.cos(a) * r1, len + Math.sin(a) * r1)); }
  pts[pts.length - 1].x = 0; return new THREE.LatheGeometry(pts, 14);
}
function arc(radius, span, tube = 0.04) { const g = new THREE.TorusGeometry(radius, tube, 8, 28, span); g.rotateZ(-span / 2); return g; }
function flatShape(pts, depth = 0.06) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }); g.translate(0, 0, -depth / 2); return g; }
const add = (parent, mesh, x, y, z, rz = 0, ry = 0) => { mesh.position.set(x, y, z); mesh.rotation.set(0, ry, rz); mesh.userData.em = true; parent.add(mesh); return mesh; };
function emanata(fx, { root, head, mats }) {
  const M = emMats(mats), grips = []; root.traverse((x) => { if (x.name === "grip") grips.push(x); });
  const local = (obj, v = new THREE.Vector3()) => root.worldToLocal(obj.localToWorld(v.clone()));
  const radial = (parent, cx, cy, z, r, a, len, col = M.white) => add(parent, part(stroke(len), col, T), cx + Math.cos(a) * r, cy + Math.sin(a) * r, z, a - Math.PI / 2);
  for (const f of fx) {
    if (f === "lines") for (const a of [0.62, 0.95, 1.28]) radial(head, -0.02, 0.45, 0.35, 1.18, Math.PI - a + 0.18, 0.36);          // 3 strokes over his right brow
    if (f === "burst") for (const a of [0.35, 0.78, 1.57, 2.36, 2.79]) radial(head, 0, 0.45, 0.2, 1.22, a, a === 1.57 ? 0.46 : 0.36); // a crown of strokes
    if (f === "linesR") for (const a of [0.45, 0.8, 1.15]) radial(head, 0, 0.45, 0.35, 1.18, a, 0.34);                               // 3 strokes over his left brow
    if (f === "drop") { const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, y = -0.15 + t * 0.47, w = t < 0.32 ? Math.sqrt(Math.max(0, 0.15 ** 2 - (y + 0.0) ** 2)) : 0.15 * Math.pow(1 - (t - 0.32) / 0.68, 1.4); pts.push(new THREE.Vector2(Math.max(w, 0), y)); }
      pts[0].x = 0; pts[pts.length - 1].x = 0; add(head, part(new THREE.LatheGeometry(pts, 20), M.sky, T), -1.0, 0.8, 0.25, 0.35); }
    if (f === "bulb") { const g = new THREE.Group(); g.add(part(new THREE.SphereGeometry(0.24, 24, 16), M.yellow, T)); g.add(at(part(new THREE.CylinderGeometry(0.12, 0.13, 0.16, 16), M.grey, T), 0, -0.27, 0));
      for (const a of [0.3, 0.95, 1.57, 2.19, 2.84]) radial(g, 0, 0, 0, 0.36, a, 0.16); add(head, g, 1.15, 1.3, 0.1); } // off to the side: the comet star lands on his crown
    if (f === "bang") { const g = new THREE.Group(); g.add(part(flatShape([[-0.09, 0.55], [0.09, 0.55], [0.045, 0.05], [-0.045, 0.05]]), M.yellow, T)); g.add(at(part(new THREE.SphereGeometry(0.065, 16, 12), M.yellow, T), 0, -0.07, 0)); add(head, g, -0.78, 1.2, 0.2, 0.22); }
    if (f === "heart") { const h = []; for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2; h.push([0.016 * 16 * Math.sin(t) ** 3, 0.016 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); } add(head, part(flatShape(h, 0.08), M.red, T), -1.15, 1.15, 0.2, 0.28); }
    if (f === "sparkle") for (const [x, y, sc] of [[-1.2, 1.35, 1], [1.25, 1.45, 0.75]]) { const q = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? 0.06 : 0.22; q.push([Math.cos(a) * rr * sc, Math.sin(a) * rr * sc]); } add(head, part(flatShape(q, 0.05), M.white, T), x, y, 0.15); } // white: yellow stars belong to the comet
    if (f === "notes") for (const [x, y, sc, rz] of [[1.75, 1.15, 1, -0.15], [2.15, 0.6, 0.8, 0.12]]) { const g = new THREE.Group(); g.add(at(part(new THREE.SphereGeometry(0.11, 16, 12), M.yellow, T), 0, 0, 0)); g.children[0].scale.set(1.3, 0.95, 0.7);
      g.add(at(part(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8), M.yellow, T), 0.12, 0.21, 0)); g.add(at(part(box(0.18, 0.06, 0.05, 0.02), M.yellow, T), 0.2, 0.39, 0, 0, 0, -0.5)); g.scale.setScalar(sc); add(head, g, x, y, 0.1, rz); }
    if (f === "sound") { for (const [i, rr] of [[0, 0.42], [1, 0.62], [2, 0.82]]) add(head, part(arc(rr, 1.1, 0.045 - i * 0.006), M.white, T), 1.05, 0.4, 0.05, 0.15); }
    if (f === "breeze") for (const [i, y] of [[0, 1.05], [1, 0.55], [2, 0.05]]) { const x0 = -2.15 + i * 0.15, c = new THREE.CatmullRomCurve3([[x0, y], [x0 + 0.35, y + 0.12], [x0 + 0.7, y - 0.05], [x0 + 0.95, y + 0.05], [x0 + 1.02, y + 0.22], [x0 + 0.9, y + 0.3], [x0 + 0.8, y + 0.2]].map(([a, b]) => new THREE.Vector3(a, b, 0)));
      add(head, part(new THREE.TubeGeometry(c, 40, 0.035, 8), M.white, T), 0, 0, 0.3); }
    if (f === "hop") for (const s of [-1, 1]) add(root, part(arc(0.36, 1.2, 0.04), M.white, T), s * 0.55, 0.32, 0.3, -Math.PI / 2);                  // landing/jump marks under his feet
    if (f === "speed") for (const [y, l] of [[2.6, 0.9], [1.9, 1.3], [1.2, 0.8]]) add(root, part(stroke(l, 0.045, 0.02), M.white, T), -1.9, y, -0.2, Math.PI / 2); // speed lines behind
    if (f === "dots") for (const [i, x] of [[0, 0.95], [1, 1.25], [2, 1.55]]) add(head, part(new THREE.SphereGeometry(0.07 + i * 0.015, 12, 10), M.white, T), x, 1.05 + i * 0.12, 0.1); // … thinking
    if (f === "hearts") for (const [x, y, sc, rz] of [[-1.25, 1.2, 1, 0.3], [1.3, 1.45, 0.7, -0.25], [-0.6, 1.75, 0.55, 0.1]]) { const h = []; for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2; h.push([0.016 * sc * 16 * Math.sin(t) ** 3, 0.016 * sc * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); } add(head, part(flatShape(h, 0.08), M.red, T), x, y, 0.2, rz); }
    if (f === "swirl") for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.4, q = []; for (let j = 0; j < 8; j++) { const b = (j / 8) * Math.PI * 2 + Math.PI / 2, rr = j % 2 ? 0.06 : 0.19; q.push([Math.cos(b) * rr, Math.sin(b) * rr]); } add(head, part(flatShape(q, 0.05), M.yellow, T), Math.cos(a) * 0.95, 1.2 + Math.sin(a) * 0.22, Math.sin(a) * 0.6); } // stars circling: dizzy
    if (f === "tear") { const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, y = -0.11 + t * 0.34, w = t < 0.32 ? Math.sqrt(Math.max(0, 0.11 ** 2 - y ** 2)) : 0.11 * Math.pow(1 - (t - 0.32) / 0.68, 1.4); pts.push(new THREE.Vector2(Math.max(w, 0), y)); } pts[0].x = 0; pts[pts.length - 1].x = 0; add(head, part(new THREE.LatheGeometry(pts, 20), M.sky, T), 0.45, 0.05, 0.72); }
    if (f === "wave" && grips[1]) { const p = local(grips[1], new THREE.Vector3(0, -0.2, 0)); for (const [rr, rz] of [[0.5, 0.15], [0.72, 0.15], [0.5, Math.PI + 0.15]]) add(root, part(arc(rr, 1.0, 0.045), M.white, T), p.x, p.y, p.z + 0.1, rz); }
    if (f === "point" && grips[0]) { const p = local(grips[0], new THREE.Vector3(0, -0.2, 0)); for (const a of [Math.PI - 0.45, Math.PI, Math.PI + 0.45]) add(root, part(stroke(0.3), M.white, T), p.x + Math.cos(a) * 0.42, p.y + Math.sin(a) * 0.42, p.z + 0.1, a - Math.PI / 2); }
  }
}

// for animations (workflows/makey-animations): tween eye specs (a face may be a spec object instead of a name) and build marks
// with the same materials and ink line
export const KIT = { LIDS, part, flat, stroke, arc, flatShape, at, box, MK };
