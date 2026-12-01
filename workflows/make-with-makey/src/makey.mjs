// Makey's cut-out: one transparent PNG still of the motion posters' 3D tableau (workflows/motion-posters/build/stage.js),
// drawn by the awareness carousels' still renderer (workflows/awareness-carousels/src/studio-stills.mjs, used unchanged).
// The pose comes from the teaser spec. Never mirror the still: the M badge would read backwards.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { STAGE, DS, STILLS, rel } from "./paths.mjs";

/** Renders (or reuses) the cut-out for spec.makey; returns the PNG's path. */
export async function makeyCutout(browser, spec, cache) {
  const stageJs = path.join(STAGE, "stage.js");
  if (!fs.existsSync(stageJs)) throw new Error("3D stage missing: cd workflows/motion-posters && npm install && npm run build:stage");
  const { pose, size } = spec.makey;
  const key = crypto.createHash("sha1").update(JSON.stringify([pose, size, fs.statSync(stageJs).mtimeMs])).digest("hex").slice(0, 10);
  const file = path.join(cache, `makey-${key}.png`);
  if (fs.existsSync(file)) return file;
  const manifest = JSON.parse(fs.readFileSync(path.join(DS, "3d/manifest.json"), "utf8"));
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page error:", e.message));
  const roots = { "/x/": STILLS, "/stage/": STAGE, "/ds/": DS };
  await page.route("http://mfk.local/**", (r) => {
    const u = decodeURIComponent(new URL(r.request().url()).pathname);
    if (u === "/r.html") return r.fulfill({ body: "<!doctype html><meta charset=utf-8>", contentType: "text/html" });
    const root = Object.keys(roots).find((p) => u.startsWith(p)), f = root && path.join(roots[root], u.slice(root.length));
    if (!f || !fs.existsSync(f)) return r.fulfill({ status: 404 });
    r.fulfill({ path: f, contentType: /\.m?js$/.test(f) ? "text/javascript" : "application/octet-stream" });
  });
  await page.goto("http://mfk.local/r.html");
  const r = await page.evaluate(async (p) => (await import("/x/studio-stills.mjs")).still(p), { spec: pose, size, manifest });
  await page.close();
  if (r.error) throw new Error(`Makey cut-out: ${r.error}`);
  fs.writeFileSync(file, Buffer.from(r.png.split(",")[1], "base64"));
  console.log(rel(file), `${r.w}×${r.h}`);
  return file;
}
