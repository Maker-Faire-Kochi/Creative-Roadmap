// Paths for the pre-event workflow. Everything that depends on the computer comes from the machine config
// (config/mfk.mjs; workflows/README.md § Machine config), as in the other workflows:
//   MFK_OUT    this run's output folder (absolute, or relative to the repo root).
//              Default: <outputRoot>/make-with-makey-campaign/carousels (the config's output root, default output/).
//   MFK_CACHE  the 3D stills cache. Default: <MFK_OUT>/_cache when MFK_OUT is set, so a scratch or test run keeps its
//              cache to itself; else <cacheRoot>/make-with-makey-campaign/_cache.
//   Chrome     the config's `chrome` key, else the standard install place for this OS.
// Everything else is a path inside the repo.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { outDir, cacheDir, chromePath } from "../../../config/mfk.mjs";

const env = process.env;
export const SRC = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(SRC, "..");
export const REPO = path.resolve(ROOT, "../..");
export const OUT = path.resolve(REPO, env.MFK_OUT || outDir("make-with-makey-campaign", "carousels"));
export const CACHE = env.MFK_CACHE ? path.resolve(REPO, env.MFK_CACHE) : env.MFK_OUT ? path.join(OUT, "_cache") : cacheDir("make-with-makey-campaign", "_cache");
export const CHROME = chromePath();
// Code and assets reused unchanged from the rest of the repo.
export const STUDIO = path.join(REPO, "workflows/motion-posters/vendor/poster-studio"); // Studio Sans (submodule)
export const STAGE = path.join(REPO, "workflows/motion-posters/build"); // the 3D stage, stage.js (npm run build:stage)
export const STILLS = path.join(REPO, "workflows/awareness-carousels/src"); // studio-stills.mjs: one transparent 3D still
export const DS = path.join(REPO, "design-system");
export const BRAND = path.join(REPO, "brand");
export const GUIDELINES = path.join(REPO, "guidelines");
export const rel = (f) => path.relative(REPO, f);
