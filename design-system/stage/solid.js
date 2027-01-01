// Solids in page pixels, shared by the boats and net scenes. World groups: x right; tilt() lays them out; solid letters are the Studio's outlines, extruded.
import { THREE, KIT, C } from "/ann/stage.js"; import { SVGLoader } from "/three/examples/jsm/loaders/SVGLoader.js"; import { buildMakeyMake } from "/src/makey/makeyMake.js";
import { layoutTreatment, appendTreatmentArtwork } from "/studio/src/treatment.js";
export { THREE, KIT, C };
/** the letter weight for a word w × h: a W or an M in a narrow cell closes up at full weight and reads as a V, so it is set lighter */
export const weight = (t, w, h, p) => (/[WM]/.test(t) && w / t.length / h < 0.62 ? Math.min(p, 0.36) : p);
export function solids(S) {
  const { W, H, rd } = S, sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, W, H, 0, 1, 20000); cam.position.z = 10000; rd.setClearColor(0, 0);
  const basic = (c) => new THREE.MeshBasicMaterial({ color: c }), loader = new SVGLoader();
  // sides: two flat tones, by which way the wall faces on the page
  const side = (a, b) => new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color().setStyle(a, THREE.LinearSRGBColorSpace) }, b: { value: new THREE.Color().setStyle(b, THREE.LinearSRGBColorSpace) } }, side: THREE.DoubleSide, vertexShader: "varying vec3 n; void main(){ n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "uniform vec3 a,b; varying vec3 n; void main(){ gl_FragColor=vec4(mix(a,b,step(.2,n.x)),1.); }" });
  const outline = (text, w, h, pressure = 0.62) => { const r = { x: 0, y: 0, w, h }, L = layoutTreatment(text, r, "air", 0, 1, { font: "original", layout: "stack", contrast: 0, variation: 0, pressure }, "smooth"), one = { width: w, height: h, background: "x", ops: [] }; appendTreatmentArtwork(one, L, { fg: "#fff", bg: "#000" }, r); return one.ops.filter((o) => o.kind === "path"); };
  /** solid letters standing d high on z; origin at the rect's top-left, y down the page is negative */
  const letters = (text, w, h, d, { top = C.white, a = "#1b1b1b", b = "#6a060d", pressure } = {}) => { const G = new THREE.Group(), ops = outline(text, w, h, pressure), mt = side(a, b), hide = new THREE.MeshBasicMaterial({ visible: false });
    if (d) for (const op of ops) for (const pth of loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${op.d}" fill="#fff" transform="matrix(${op.matrix.join(" ")})"/></svg>`).paths) for (const s of pth.toShapes()) { const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 14 }); e.scale(1, -1, 1); const n = e.attributes.normal; for (let i = 0; i < n.count; i++) n.setY(i, n.getY(i)); G.add(new THREE.Mesh(e, [hide, mt])); }
    const m = S.plane(w, h, (g) => { g.fillStyle = top; for (const op of ops) { g.save(); g.transform(...op.matrix); g.fill(new Path2D(op.d)); g.restore(); } }, 6); m.position.set(w / 2, -h / 2, d + 0.6); G.add(m); return G; };
  const box = (w, h, d, a, b = a, ln = 3) => KIT.part(new THREE.BoxGeometry(w, h, d), KIT.flat(a, b), ln);
  const put = (p, m, x, y, z = 0) => { m.position.set(x, y, z); p.add(m); return m; };
  const man = (s, o = {}) => { const m = buildMakeyMake({ style: "flat", liveLegs: true, line: 0.04, ...o }), g = new THREE.Group(); m.rotation.y = o.turn || 0; g.add(m); g.scale.setScalar(s); return g; };
  const over = document.createElement("canvas"); over.width = W * 2; over.height = H * 2; over.className = "abs"; over.style.cssText = `width:${W}px;height:${H}px`; S.over.appendChild(over); const g = over.getContext("2d"); g.scale(2, 2);
  const flat = { g, outline, word: (t, x, y, w, h, col, p) => { g.fillStyle = col; for (const op of outline(t, w, h, p)) { g.save(); g.translate(x, y); g.transform(...op.matrix); g.fill(new Path2D(op.d)); g.restore(); } },
    anton: (t, x, y, w, col, align = "left", max = 200) => { let z = max; g.font = `${z}px Anton`; while (g.measureText(t).width > w) g.font = `${--z}px Anton`; g.fillStyle = col; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillText(t, x, y); return z; },
    rect: (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, qr: (mods, x, y, q) => { const e = Math.floor((q * 2) / (mods.length + 8)) / 2, o = (q - e * mods.length) / 2; g.fillStyle = "#fff"; g.fillRect(x, y, q, q); g.fillStyle = "#1b1b1b"; mods.forEach((r, j) => r.forEach((v, i) => v && g.fillRect(x + o + i * e, y + o + j * e, e, e))); } };
  // the optional date and venue (spec.when, spec.venue), Anton, one under the other
  flat.info = (lines, x, y, w, size, col = C.white) => { const z = Math.min(...(lines || []).map((l) => flat.anton(l, x, -999, w, col, "left", size))); (lines || []).forEach((l, i) => flat.anton(l, x, y + z * (1 + i * 1.22), 1e4, col, "left", z)); };
  return { sc, cam, basic, side, letters, box, put, man, flat, render: () => rd.render(sc, cam) };
}
