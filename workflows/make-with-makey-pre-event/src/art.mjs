// The 3D stills a track uses (Makey, a CC0 model, a beam-kit assembly): each is one transparent PNG drawn by the
// awareness carousels' still renderer (workflows/awareness-carousels/src/studio-stills.mjs) on the motion posters'
// 3D stage (workflows/motion-posters/build/stage.js). Both are used unchanged. The stage is deterministic, so a still
// repeats exactly. Stills are cached by their spec in CACHE. Never mirror a still: Makey's M badge would read backwards.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { STAGE, STILLS, DS, CACHE, rel } from "./paths.mjs";

const SIZE = 1800; // the stage canvas (square); the still is trimmed to the drawing

/** stills: { id: spec } (content/pieces.mjs `art`) → { id: { file, w, h } }. `cache`: the stills' folder (default
 *  this workflow's CACHE; the awareness carousels pass their own). */
export async function renderArt(browser, stills, { cache = CACHE } = {}) {
  const CACHE_DIR = cache;
  const stageJs = path.join(STAGE, "stage.js");
  if (!fs.existsSync(stageJs)) throw new Error(`3D stage missing (${rel(stageJs)}): (cd workflows/motion-posters && npm install && npm run build:stage)`);
  const manifest = JSON.parse(fs.readFileSync(path.join(DS, "3d/manifest.json"), "utf8"));
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const stageKey = crypto.createHash("sha1").update(fs.readFileSync(stageJs)).digest("hex").slice(0, 8);
  const done = {};
  let page = null;
  for (const [id, spec] of Object.entries(stills)) {
    const key = crypto.createHash("sha1").update(JSON.stringify([spec, SIZE, stageKey])).digest("hex").slice(0, 10);
    const file = path.join(CACHE_DIR, `${id}-${key}.png`), meta = `${file}.json`;
    if (fs.existsSync(file) && fs.existsSync(meta)) { done[id] = { file, ...JSON.parse(fs.readFileSync(meta, "utf8")) }; continue; }
    if (!page) {
      // One page for all stills: the stage is a module singleton and re-initialises per still.
      page = await browser.newPage();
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
    }
    const r = await page.evaluate(async (p) => { window.ST ??= await import("/x/studio-stills.mjs"); return window.ST.still(p); }, { spec, size: SIZE, manifest });
    if (r.error) throw new Error(`3D still "${id}": ${r.error}`);
    fs.writeFileSync(file, Buffer.from(r.png.split(",")[1], "base64"));
    fs.writeFileSync(meta, JSON.stringify({ w: r.w, h: r.h }));
    console.log(rel(file), `${r.w}×${r.h}`);
    done[id] = { file, w: r.w, h: r.h };
  }
  if (page) await page.close();
  return done;
}
