// The reel's cover: everything inside the middle 1080 x 1350 of 1080 x 1920, so the 3:4 and 4:5 profile grids cut only red. No QR (a thumbnail can't be scanned).
import { THREE, KIT, C } from "/ann/stage.js";
export const T = 1, still = 0, sfx = [];
export async function create(S) {
  const { W, H, Y } = S; S.P.style.background = C.red;
  const add = (m, x, y, z) => { S.put(m, x, y, z); S.scene.add(m); return m; };
  add(S.letters("REGISTRATIONS\nARE\nOPEN", W - 128, 690, C.white), 64, 312, -300);
  add(S.plane(470, 146, (g, w, h) => { g.fillStyle = C.white; g.fillRect(0, 0, w, h); g.font = "104px Anton"; g.fillStyle = C.red; g.textAlign = "center"; const m = g.measureText("FREE ENTRY"); g.fillText("FREE ENTRY", w / 2, h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }), 64, 1275, -300);
  const im = new Image(); im.src = "/repo/brand/logo/official/MF_Kochi_Logo_border.png"; await im.decode(); const lw = 470, lh = (lw * im.height) / im.width; add(S.plane(lw, lh, (g) => { g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, lw, lh); }), 64, 1455, -300);
  const s = 112, x = 790, y = 1470, him = S.makey({ aR: 1.95, aL: 0.3, zL: 0, lR: 0.15, kR: 0.3, turn: -0.22, hR: 0.06 }, { x, y, s, z: 300, face: "starry" });
  const flame = (len, w, a, c, z) => { const f = KIT.part(KIT.flatShape([[-w, 0], [-w * 0.92, -len * 0.3], [-w * 0.55, -len * 0.62], [-w * 0.12, -len * 0.9], [0, -len], [w * 0.12, -len * 0.9], [w * 0.55, -len * 0.62], [w * 0.92, -len * 0.3], [w, 0], [0, w * 0.35]], 0.06), KIT.flat(a, c), 0.022); f.position.z = z; return f; };
  for (const k of [-1, 1]) { const q = new THREE.Group(); q.userData.em = true; q.position.set(k * 0.55, 0.02, 0.1); q.add(flame(1.25, 0.42, "#fdc902", "#d9a400", 0), flame(0.72, 0.21, "#fbfbf9", "#d6d6d0", 0.08)); him.children[0].add(q); }
  him.traverse((o) => { delete o.userData.par; }); him.userData = {};
  const edge = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*.11,1.); }", fragmentShader: "void main(){ gl_FragColor=vec4(1.); }" }), c = him.clone(true), kill = [];
  c.traverse((o) => { if (o.userData.em) kill.push(o); else if (o.isMesh) { if (o.material.uniforms?.uC) o.material = edge; else o.visible = false; } }); kill.forEach((o) => o.parent?.remove(o)); c.position.z -= 230;
  const v = new THREE.Group(), cy = Y(y) + 2 * s; v.position.set(x, cy, 0); for (const o of [him, c]) { o.position.x -= x; o.position.y -= cy; v.add(o); } v.rotation.z = 0.1; S.scene.add(v);
  return { frame() { S.render(); } };
}
