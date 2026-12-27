// 3D for the moments, drawn with design-system/3d (build/ds3d.js): CC0 models and the beam kit, restyled to
// 3d/STANDARD.md (opaque Lambert faces, ink hairlines, hemisphere + one directional light, no shadows), on a
// transparent ground in an orthographic view, each frame a pure function of t. Out: a transparent VP9 WebM.
//   object(id): one manifest model or beam-kit assembly with its preset motion (PRESETS below; others sway).
//   year(text): CC0 digits that rise in on a V; a 7 (no CC0 7 exists) is built from straight beams, its blue diagonal
//     swinging down on its pin to close the year. Any other missing digit is an error.
// Needs design-system/build/ds3d.js (cd design-system && npm install && npm run build) and Google Chrome.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { REPO } from "../../live-action/src/studio-page.mjs";
import { chromePath } from "../../../config/mfk.mjs";

const DS = path.join(REPO, "design-system");
const CHROME = chromePath(); // the machine config (workflows/README.md § Machine config)
const FPS = 30;
export const DIGITS = { 0: "digit-0", 1: "digit-1", 2: "digit-2", 6: "digit-6" }; // the CC0 digits in the manifest
export const PRESETS = { "desk-fan": "blades spin", "robot-arm": "works its joints", "beam-gesture": "the blue beam opens its joint (an open invitation)" };

/** Renders { kind: "object", id } or { kind: "year", text, color } to `out` (transparent WebM), W×H, dur s. */
export async function render3d({ scene, out, width: W, height: H, dur, still }) {
  if (!fs.existsSync(path.join(DS, "build/ds3d.js"))) throw new Error("design-system/build/ds3d.js missing: cd design-system && npm install && npm run build");
  const manifest = JSON.parse(fs.readFileSync(path.join(DS, "3d/manifest.json"), "utf8")).models;
  if (scene.kind === "year") for (const ch of scene.text) if (!(ch in DIGITS) && ch !== "7") throw new Error(`year: no 3D digit "${ch}" (CC0 digits ${Object.keys(DIGITS).join(" ")}, plus a beam-built 7)`);
  const { chromium } = createRequire(path.join(DS, "package.json"))("playwright-core");
  const browser = await chromium.launch({ executablePath: CHROME, args: ["--force-color-profile=srgb", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page error:", e.message));
  await page.route("http://ds.local/**", (r) => {
    const u = decodeURIComponent(new URL(r.request().url()).pathname);
    if (u === "/") return r.fulfill({ body: "<!doctype html><meta charset=utf-8>", contentType: "text/html" });
    const file = path.join(DS, u.slice(4));
    if (!u.startsWith("/ds/") || !file.startsWith(DS + path.sep) || !fs.existsSync(file)) return r.fulfill({ status: 404 });
    r.fulfill({ path: file, contentType: file.endsWith(".js") ? "text/javascript" : file.endsWith(".png") ? "image/png" : "model/gltf-binary" });
  });
  await page.goto("http://ds.local/");
  await page.evaluate(setup, { scene, W, H, specs: manifest, digits: DIGITS });
  const frame = (t) => page.evaluate((t) => window.frame(t), t).then((d) => Buffer.from(d.split(",")[1], "base64"));
  if (still != null) fs.writeFileSync(out, await frame(still));
  else {
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", "18", "-auto-alt-ref", "0", out], { stdio: ["pipe", "inherit", "inherit"] });
    const done = new Promise((ok, fail) => ff.on("close", (c) => (c ? fail(new Error(`ffmpeg ${c}`)) : ok())));
    for (let i = 0, n = Math.round(dur * FPS); i < n; i++) { const b = await frame(i / FPS); if (!ff.stdin.write(b)) await new Promise((ok) => ff.stdin.once("drain", ok)); }
    ff.stdin.end(); await done;
  }
  await browser.close();
}

// Runs in the page.
async function setup({ scene, W, H, specs, digits }) {
  const ds = await import("/ds/build/ds3d.js"); const THREE = ds.THREE;
  const m = ds.createMaterials();
  const load = (id) => ds.loadModel(`/ds/3d/models/${specs[id].file}`, { id, ...specs[id] }, m);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0); renderer.setSize(W, H, false);
  const sc = new THREE.Scene(); ds.addLights(sc);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
  const view = (yaw, el, cy, viewH) => { const d = 4; cam.position.set(Math.sin(yaw) * Math.cos(el) * d, cy + Math.sin(el) * d, Math.cos(yaw) * Math.cos(el) * d); cam.lookAt(0, cy, 0); ds.fitOrtho(cam, W, H, viewH); };
  const wrap = (root) => { const g = new THREE.Group(); g.add(root); sc.add(g); return g; };
  let frame;
  if (scene.kind === "object" && scene.id in ds.BEAMS) {
    // A beam-kit assembly; beam-gesture opens its last joint (the blue beam reaching out).
    const model = ds.BEAMS[scene.id].build(m); const g = wrap(model.root); const s = model.size;
    const j = model.parts.joint3, rest = j?.rotation.clone();
    frame = (t) => { if (j) { j.rotation.copy(rest); j.rotation.z += 0.75 * ds.smoother((t - 0.35) / 0.9) - 0.75 + 0.06 * Math.sin(t * 2.2); }
      g.rotation.y = 0.18 * Math.sin(t * 0.8); view(-0.3, 0.25, s.y / 2, Math.max(s.x, s.y) * 1.2); };
  } else if (scene.kind === "object") {
    const model = await load(scene.id); const g = wrap(model.root); const s = model.size;
    const nodes = {}; model.root.traverse((o) => { if (o.name) nodes[o.name] = { o, r: o.rotation.clone() }; });
    if (scene.id === "desk-fan") {
      const blades = model.parts.blades, rest = blades.rotation.clone();
      frame = (t) => { blades.rotation.copy(rest); blades.rotateZ(t * 14); g.rotation.y = 0.5 * Math.sin(t * 0.8) - 0.25; view(-0.62, 0.4, s.y / 2, s.y * 1.25); };
    } else if (scene.id === "robot-arm") {
      frame = (t) => {
        for (const { o, r } of Object.values(nodes)) o.rotation.copy(r);
        const J = (k) => nodes[k]?.o;
        J("element-a") && (J("element-a").rotation.y += 0.7 * Math.sin(t * 1.3));
        J("element-b") && (J("element-b").rotation.z += 0.5 + 0.2 * Math.sin(t * 1.8));
        J("element-d") && (J("element-d").rotation.z -= 0.85 + 0.25 * Math.sin(t * 1.8 + 0.8));
        J("element-f") && (J("element-f").rotation.z -= 0.5 + 0.2 * Math.sin(t * 2.2 + 1.6));
        J("claw-a") && (J("claw-a").rotation.z += 0.18 * (1 + Math.sin(t * 3)));
        J("claw-b") && (J("claw-b").rotation.z -= 0.18 * (1 + Math.sin(t * 3)));
        view(-0.62 + 0.15 * Math.sin(t * 0.7), 0.42, s.y / 2, s.y * 1.12);
      };
    } else {
      frame = (t) => { g.rotation.y = 0.35 * Math.sin(t * 0.9); view(-0.62, 0.5, s.y / 2, Math.max(s.x, s.y, s.z) * 1.3); };
    }
  } else if (scene.kind === "year") {
    const P = ds.PITCH, THICK = P * 0.14, HOLE = P * 0.11, CAP = P * 0.2;
    const beam = (pitches, key) => { const geo = ds.beamGeometry(pitches, true); const g = new THREE.Group(); g.add(new THREE.Mesh(geo, m.face[key])); if (key !== "dark") g.add(ds.edgesFor(geo, m, 20)); return g; };
    const pin = () => { const g = new THREE.Group(); const capGeo = new THREE.CylinderGeometry(CAP, CAP, THICK * 0.35, 28).rotateX(Math.PI / 2);
      for (const z of [-THICK * 0.2, THICK * 2.3]) { const c = new THREE.Mesh(capGeo, m.face.light); c.position.z = z; g.add(c, ds.edgesFor(capGeo, m, 20).translateZ(z));
        const d = new THREE.Mesh(new THREE.CylinderGeometry(HOLE * 0.45, HOLE * 0.45, THICK * 0.4, 16).rotateX(Math.PI / 2), m.face.dark); d.position.z = z + (z < 0 ? -0.004 : 0.004); g.add(d); }
      return g; };
    const chars = [...scene.text], n = chars.length, GAP = 0.24, Y7 = 0.27, restAngle = -(Math.PI - 1.16);
    const items = []; let hinge = null;
    for (const [i, ch] of chars.entries()) {
      const x = (i - (n - 1) / 2) * GAP;
      if (ch === "7") {
        // the 7: a paper top bar and a blue diagonal on a pin at its right end
        const seven = new THREE.Group(); sc.add(seven);
        seven.add(beam(2, "light"));
        hinge = new THREE.Group(); hinge.position.set(2 * P, 0, THICK * 1.05); seven.add(hinge);
        hinge.add(beam(3, "accent")); hinge.add(pin());
        items.push({ o: seven, x: x - 0.1, y: Y7 });
      } else {
        const mo = await load(digits[ch]); mo.root.rotation.y = Math.PI / 2;
        // The year is the stressed word: a palette colour with a purpose (3d/STANDARD.md), ink edges kept.
        mo.root.traverse((o) => { if (o.isMesh && m.face[scene.color]) o.material = m.face[scene.color]; });
        items.push({ o: wrap(mo.root), x, y: 0 });
      }
    }
    frame = (t) => {
      items.forEach(({ o, x, y }, i) => {
        const s = (t - 0.12 * i) / 0.5, k = ds.backOut(s), side = i % 2 ? 1 : -1;
        o.visible = s > 0;
        o.position.set(x + side * 0.35 * (1 - k), y - 0.45 * (1 - k), 0);
        o.rotation.z = side * 0.5 * (1 - k);
      });
      if (hinge) hinge.rotation.z = 0.35 + (restAngle - 0.35) * ds.backOut((t - 0.75) / 0.55);
      sc.rotation.y = 0.08 * Math.sin(t * 1.1);
      view(-0.35, 0.3, 0.15, 0.62);
    };
  }
  window.frame = (t) => { frame(t); renderer.render(sc, cam); return renderer.domElement.toDataURL("image/png"); };
}
