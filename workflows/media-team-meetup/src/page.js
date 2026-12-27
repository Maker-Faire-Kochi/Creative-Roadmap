// Media team meetup poster (16:9): the official Make: Makey (fusion model, flat style) holding a beam-kit
// clapperboard up in one hand, the Studio lettering headline, Plex Mono details, the official lockup.
import * as THREE from "/three/build/three.module.js";
import { buildMakeyMake, KIT, MK } from "/src/makey/makeyMake.js";
import { layoutTreatment, appendTreatmentArtwork } from "/studio/src/treatment.js";
import { drawPosterScene } from "/studio/src/scene.js";
import { canvas, load, alphaBox } from "/src/kit.js";

// The clapperboard, after design-system/3d beam-clapper (paper slate, two striped ink sticks on one pin, top open),
// in Makey's units (head = 1). Hinge at the origin; the slate hangs below the base stick.
function clapper(open = 0.42) {
  const { part, flat } = KIT, white = flat(MK.white, MK.whiteShade), ink = flat(MK.dark, "#141414");
  const S = 4.2, PITCH = 0.1 * S, WID = PITCH * 0.62, TH = PITCH * 0.5, r = WID / 2, W = 3 * PITCH + 2 * r, H = 2.2 * PITCH, R = PITCH * 0.1;
  const g = new THREE.Group();
  const rr = (x0, y0, w, h, rad) => { const s = new THREE.Shape(); s.moveTo(x0 + rad, y0); s.lineTo(x0 + w - rad, y0); s.absarc(x0 + w - rad, y0 + rad, rad, -Math.PI / 2, 0); s.lineTo(x0 + w, y0 + h - rad); s.absarc(x0 + w - rad, y0 + h - rad, rad, 0, Math.PI / 2); s.lineTo(x0 + rad, y0 + h); s.absarc(x0 + rad, y0 + h - rad, rad, Math.PI / 2, Math.PI); s.lineTo(x0, y0 + rad); s.absarc(x0 + rad, y0 + rad, rad, Math.PI, Math.PI * 1.5); return s; };
  const slateGeo = new THREE.ExtrudeGeometry(rr(-r, -H - r * 1.1, W, H, R), { depth: TH, bevelEnabled: false, curveSegments: 8 });
  g.add(part(slateGeo, white));
  for (const y of [0.25, 0.5, 0.75]) { const m = new THREE.Mesh(new THREE.BoxGeometry(W * 0.8, PITCH * 0.035, 0.01), ink); m.position.set(-r + W / 2, -H - r * 1.1 + H * y, TH + 0.006); g.add(m); }
  const stick = (lean) => {
    const s = new THREE.Group(), L = 3 * PITCH, sh = new THREE.Shape();
    sh.moveTo(0, -r); sh.lineTo(L, -r); sh.absarc(L, 0, r, -Math.PI / 2, Math.PI / 2); sh.lineTo(0, r); sh.absarc(0, 0, r, Math.PI / 2, Math.PI * 1.5);
    s.add(part(new THREE.ExtrudeGeometry(sh, { depth: TH, bevelEnabled: false, curveSegments: 16 }), ink));
    for (let x = 0.07 * S; x < L - 0.03 * S; x += 0.06 * S) { const p = new THREE.Shape(); p.moveTo(x, -r); p.lineTo(x + 0.025 * S, -r); p.lineTo(x + 0.025 * S + lean * S, r); p.lineTo(x + lean * S, r); p.closePath();
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(p, { depth: 0.01, bevelEnabled: false }), white); m.position.z = TH + 0.004; s.add(m); }
    return s;
  };
  g.add(stick(0.03));
  const pin = part(new THREE.CylinderGeometry(r * 0.55, r * 0.55, TH * 2.4, 20), flat("#c9c9c2", "#9a9a92")); pin.rotation.x = Math.PI / 2; pin.position.z = TH; g.add(pin);
  const top = new THREE.Group(); top.position.z = TH * 1.08; top.rotation.z = open; top.add(stick(-0.03)); g.add(top);
  g.userData = { W, H, r };
  return g;
}

function renderMakey(o, { w, h }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setClearColor(0, 0); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), mk = buildMakeyMake(o); scene.add(mk);
  mk.updateMatrixWorld(true);
  const grips = []; mk.traverse((x) => { if (x.name === "grip") grips.push(x); });
  const hand = grips[o.hand ?? 1], hp = mk.worldToLocal(hand.localToWorld(new THREE.Vector3(0, -0.12, 0)));
  const cl = clapper(o.open ?? 0.42), { W, H, r } = cl.userData;
  // the claw grips the slate near its lower corner nearest the body; the board tilts a little
  const [gx, gy] = o.gripAt || [0.22, 0.15];
  cl.position.set(hp.x - (-r + W * gx), hp.y - (-H - r * 1.1 + H * gy), hp.z + (o.clapZ ?? 0.2));
  const piv = new THREE.Group(); piv.position.copy(hp); mk.add(piv); cl.position.sub(hp); piv.add(cl); piv.rotation.set(0, o.clapYaw ?? 0.25, o.clapTilt ?? 0.12);
  mk.rotation.y = o.turn ?? -0.28;
  const bb = new THREE.Box3().setFromObject(mk), size = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3());
  const cam = new THREE.PerspectiveCamera(20, w / h, 0.1, 200), fitH = Math.max(size.y, (size.x * h) / w) * 1.2, dist = fitH / 2 / Math.tan((20 * Math.PI) / 360);
  cam.position.set(ctr.x, ctr.y + dist * 0.1, ctr.z + dist); cam.lookAt(ctr);
  renderer.render(scene, cam); const url = renderer.domElement.toDataURL("image/png"); renderer.dispose(); return url;
}

function lettering(text, rect, W, H, fg, bg, pressure) {
  const [c, g] = canvas(W, H);
  const L = layoutTreatment(text, rect, "air", 0, 1, { font: "original", layout: "stack", contrast: 0, variation: 0, pressure }, "smooth");
  const scene = { width: W, height: H, background: "rgba(0,0,0,0)", ops: [] }; appendTreatmentArtwork(scene, L, { fg, bg }, rect); drawPosterScene(g, scene); return c;
}

export async function compose({ ground, pose, when, where, logo, headline: [h1, h2, h3], foot }) {
  const W = 1920, H = 1080, red = "#ea002a", ink = "#222222", paper = "#f6f6f3";
  const bg = ground === "red" ? red : paper, head = ground === "red" ? "#ffffff" : red, text = ground === "red" ? "#ffffff" : ink;
  document.head.insertAdjacentHTML("beforeend", `<style>
    @font-face{font-family:Plex;font-weight:400;src:url(/repo/guidelines/brand-guidelines/fonts/IBMPlexMono-Regular.ttf)}
    @font-face{font-family:Plex;font-weight:500;src:url(/repo/guidelines/brand-guidelines/fonts/IBMPlexMono-Medium.ttf)}
    *{box-sizing:border-box;margin:0} .abs{position:absolute} .when{font:500 46px/1.32 Plex;color:${text};white-space:pre;letter-spacing:.01em}
    .foot{font:500 22px/1 Plex;color:${text};letter-spacing:.06em;white-space:pre}</style>`);
  await document.fonts.load("500 20px Plex"); await document.fonts.load("400 20px Plex");
  const P = document.createElement("div"); P.id = "poster"; P.style.cssText = `position:relative;overflow:hidden;width:${W}px;height:${H}px;background:${bg}`; document.body.appendChild(P);
  P.appendChild(lettering(h1, { x: 80, y: 84, w: 540, h: 230 }, W, H, head, bg, 0.42));
  P.appendChild(lettering(h2, { x: 660, y: 84, w: 420, h: 230 }, W, H, head, bg, 0.42));
  P.appendChild(lettering(h3, { x: 80, y: 352, w: 1000, h: 236 }, W, H, ink, bg, 0.62));
  P.insertAdjacentHTML("beforeend", `<div class="abs when" style="left:80px;top:628px">${when}\n${where}</div>`);
  const lg = await load(logo); const lw = 470, lh = (lg.height / lg.width) * lw; lg.className = "abs"; lg.style.cssText = `left:80px;top:${H - 80 - lh}px;width:${lw}px;height:${lh}px`; P.appendChild(lg);
  P.insertAdjacentHTML("beforeend", `<div class="abs foot" style="right:80px;bottom:76px">${foot}</div>`);
  // Makey: rendered big, cropped to his opaque box, set on the right
  const url = renderMakey(pose, { w: 1600, h: 2000 }), im = await load(url), bx = alphaBox(im);
  const c = document.createElement("canvas"); c.width = bx.x1 - bx.x0 + 1; c.height = bx.y1 - bx.y0 + 1; c.getContext("2d").drawImage(im, -bx.x0, -bx.y0);
  const mh = pose.height || 930, mw = (c.width / c.height) * mh; c.className = "abs"; c.style.cssText = `left:${pose.cx - mw / 2}px;top:${pose.top ?? 70}px;width:${mw}px;height:${mh}px`; P.appendChild(c);
  // the details block must stay left of Makey and above the lockup
  const box = (e) => e.getBoundingClientRect(), wb = box(P.querySelector(".when")), lb = box(lg), problems = [];
  if (wb.right > 1080) problems.push(`the details run to x ${Math.round(wb.right)}, past 1080: shorten the venue or put it on two lines`);
  if (wb.bottom > lb.top - 24) problems.push("the details run into the lockup: fewer lines");
  return { problems };
}
