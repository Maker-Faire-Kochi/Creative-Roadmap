// Paths for the Make with Makey carousels. Everything that depends on the computer comes from the machine config
// (config/mfk.mjs; workflows/README.md § Machine config), as in the other workflows:
//   MFK_OUT    this run's output folder (absolute, or relative to the repo root).
//              Default: <outputRoot>/make-with-makey-carousels/<slug>.
//   MFK_CACHE  the CC0 stills cache. Default: <MFK_OUT>/_cache when MFK_OUT is set (a scratch or test run keeps its
//              cache to itself), else <cacheRoot>/make-with-makey-carousels/_cache.
//   Chrome     the config's `chrome` key, else the standard install place for this OS.
// This workflow has no packages of its own: like makey-animations, it uses make-with-makey-fusion's node_modules
// (playwright-core, qrcode, jsqr) and imports that workflow's modules (Makey, poses, paint, kit, the poster composer).
import path from "node:path";
import { createRequire } from "node:module";
import { outDir, cacheDir, chromePath } from "../../../config/mfk.mjs";

const env = process.env;
export const SRC = import.meta.dirname;
export const ROOT = path.resolve(SRC, "..");
export const REPO = path.resolve(ROOT, "../..");
export const CONTENT = path.join(ROOT, "content");
export const FUSION = path.join(REPO, "workflows/make-with-makey-fusion"); // the model, the look, the browser helper
export const req = createRequire(path.join(FUSION, "package.json"));
export const out = (slug) => path.resolve(REPO, env.MFK_OUT || outDir("make-with-makey-carousels", slug));
export const cache = (OUT) => (env.MFK_CACHE ? path.resolve(REPO, env.MFK_CACHE) : env.MFK_OUT ? path.join(OUT, "_cache") : cacheDir("make-with-makey-carousels", "_cache"));
export const CHROME = chromePath();
export const rel = (f) => path.relative(REPO, f);
