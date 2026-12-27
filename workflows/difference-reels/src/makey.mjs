// Makey's poses for the difference reels: trimmed transparent PNG stills of the motion posters' 3D tableau
// (workflows/motion-posters/build/stage.js), drawn by the awareness carousels' still renderer
// (workflows/awareness-carousels/src/studio-stills.mjs, used unchanged). Makey has no pointing pose (the website's
// rig bakes the limbs inside frame()), so a gesture is a raised hand, the head turned to that picture and the body
// turned a little toward it. Never mirror a still: the M badge would read backwards.
// usage (preview the poses): node src/makey.mjs   → output/difference-reels/_cache/makey/*.png
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { cacheDir, chromePath } from "../../../config/mfk.mjs";

const SRC = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(SRC, "../../..");
const STAGE = path.join(REPO, "workflows/motion-posters/build");
const DS = path.join(REPO, "design-system");
const STILLS = path.join(REPO, "workflows/awareness-carousels/src");
const CHROME = chromePath(); // the machine config (workflows/README.md § Machine config)
const SIZE = 1400; // px, the square canvas a still is drawn on before trimming

// Near-frontal camera so Makey faces the viewer and the raised hand reads left or right.
const FRAME = { yaw: 0, pitch: 0.12 };
// Makey's own left arm (wave side +1) is on the viewer's right when it faces the camera.
// A small turn: his eyes sit wide on the dome, so a bigger one hides the far eye.
const gesture = (side) => ({
  actors: [{ name: "makey", kind: "makey", yaw: 0.3 * side }],
  act: [["look", "makey", 0, { at: [0.3 * side, 0.5, 2] }], ["wave", "makey", 0.2, { side }]],
  frame: FRAME, t: 1.0,
});
export const POSES = {
  right: gesture(1),
  left: gesture(-1),
  front: { actors: [{ name: "makey", kind: "makey", yaw: 0 }], act: [["look", "makey", 0, { at: [0, 0.35, 3] }]], frame: FRAME, t: 0.8 },
  // The sign-off (awareness-carousels/content/studio-assets.mjs SIGNOFF): both arms, the big wave.
  wave: { actors: [{ name: "makey", kind: "makey", yaw: 0 }], act: [["look", "makey", 0, { at: [0, 0.35, 3] }], ["wave", "makey", 0.2, { side: 0 }]], frame: FRAME, t: 1.0 },
};

/** Renders (or reuses) every pose; returns { pose: { file, w, h, feetX } } (px of the trimmed PNG). */
export async function makeyStills({ cache, poses = POSES }) {
  const dir = path.join(cache, "makey"); fs.mkdirSync(dir, { recursive: true });
  const stamp = fs.statSync(path.join(STAGE, "stage.js")).mtimeMs;
  const want = Object.entries(poses).map(([k, spec]) => {
    const key = crypto.createHash("sha1").update(JSON.stringify([spec, stamp, SIZE, 2])).digest("hex").slice(0, 10);
    return [k, spec, path.join(dir, `${k}-${key}.png`)];
  });
  const todo = want.filter(([, , f]) => !fs.existsSync(f) || !fs.existsSync(f.replace(/\.png$/, ".json")));
  if (todo.length) {
    if (!fs.existsSync(path.join(STAGE, "stage.js"))) throw new Error("3D stage missing: cd workflows/motion-posters && npm install && npm run build:stage");
    const manifest = JSON.parse(fs.readFileSync(path.join(DS, "3d/manifest.json"), "utf8"));
    const browser = await chromium.launch({ executablePath: CHROME, args: ["--force-color-profile=srgb"] });
    try {
      for (const [k, spec, file] of todo) {
        // One page per still: the stage is a module singleton.
        const page = await browser.newPage();
        page.on("pageerror", (e) => console.error("page error:", e.message));
        const ROOTS = { "/x/": STILLS, "/stage/": STAGE, "/ds/": DS };
        await page.route("http://mfk.local/**", (r) => {
          const u = decodeURIComponent(new URL(r.request().url()).pathname);
          if (u === "/r.html") return r.fulfill({ body: "<!doctype html><meta charset=utf-8>", contentType: "text/html" });
          const root = Object.keys(ROOTS).find((p) => u.startsWith(p)), f = root && path.join(ROOTS[root], u.slice(root.length));
          if (!f || !f.startsWith(ROOTS[root]) || !fs.existsSync(f)) return r.fulfill({ status: 404 });
          r.fulfill({ path: f, contentType: /\.m?js$/.test(f) ? "text/javascript" : "application/octet-stream" });
        });
        await page.goto("http://mfk.local/r.html");
        const r = await page.evaluate(async (p) => {
          const r = await (await import("/x/studio-stills.mjs")).still(p);
          if (r.error) return r;
          // Where the feet are: the centre of the drawn pixels in the bottom 6% (poses line up on it).
          const img = new Image(); img.src = r.png; await img.decode();
          const c = document.createElement("canvas"); c.width = r.w; c.height = r.h;
          const g = c.getContext("2d"); g.drawImage(img, 0, 0);
          const y0 = Math.floor(r.h * 0.94), { data } = g.getImageData(0, y0, r.w, r.h - y0);
          let x0 = r.w, x1 = -1;
          for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 128) { const x = (i / 4) % r.w; if (x < x0) x0 = x; if (x > x1) x1 = x; }
          return { ...r, feetX: (x0 + x1) / 2 };
        }, { spec, size: SIZE, manifest });
        if (r.error) throw new Error(`makey ${k}: ${r.error}`);
        fs.writeFileSync(file, Buffer.from(r.png.split(",")[1], "base64"));
        fs.writeFileSync(file.replace(/\.png$/, ".json"), JSON.stringify({ w: r.w, h: r.h, feetX: r.feetX }));
        console.log(`makey ${k}: ${r.w}×${r.h}, feet at x ${r.feetX}`);
        await page.close();
      }
    } finally { await browser.close(); }
  }
  return Object.fromEntries(want.map(([k, , f]) => [k, { file: f, ...JSON.parse(fs.readFileSync(f.replace(/\.png$/, ".json"), "utf8")) }]));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cache = path.resolve(REPO, process.env.MFK_CACHE || cacheDir("difference-reels", "_cache"));
  const got = await makeyStills({ cache });
  for (const [k, f] of Object.entries(got)) console.log(`${k}: ${path.relative(REPO, f.file)} (${f.w}×${f.h}, feet ${f.feetX})`);
}
