import path from "node:path"; import { createRequire } from "node:module";
import { outDir, cacheDir, chromePath } from "../../../config/mfk.mjs";

export const SRC = import.meta.dirname;
export const ROOT = path.resolve(SRC, "..");
export const REPO = path.resolve(ROOT, "../..");
export const out = (slug) => path.resolve(REPO, process.env.MFK_OUT || outDir("make-with-makey", slug));
export const CHROME = chromePath(); // the machine config (workflows/README.md § Machine config)
export const STUDIO = path.join(REPO, "workflows/motion-posters/vendor/poster-studio");
export const THREE_DIR = path.join(REPO, "design-system/node_modules/three");
export const rel = (f) => path.relative(REPO, f);
// for carousel.mjs: its content files, this workflow's packages, its output folder, and the cache of CC0 stills (inside
// MFK_OUT when that is set, so a scratch or test run keeps its cache to itself)
export const CAROUSELS = path.join(ROOT, "content/carousels");
export const req = createRequire(path.join(ROOT, "package.json"));
export const outCarousel = (slug) => path.resolve(REPO, process.env.MFK_OUT || outDir("make-with-makey", "carousels", slug));
export const cache = (OUT) => (process.env.MFK_CACHE ? path.resolve(REPO, process.env.MFK_CACHE) : process.env.MFK_OUT ? path.join(OUT, "_cache") : cacheDir("make-with-makey", "_cache"));
