// Shared paths and config for the awareness-carousel scripts.
//   MFK_OUT    where artwork and working files are written (absolute, or relative to the repo root).
//              Default: <outputRoot>/awareness-carousels-pre-event (the config's output root, default output/).
//              Never output/awareness-carousels/ or another older set: those are already scheduled.
//   MFK_CACHE  the 3D stills cache. Default: <MFK_OUT>/build/_cache when MFK_OUT is set (a scratch or test run keeps
//              its cache to itself); else <cacheRoot>/awareness-carousels/_cache.
// Chrome, the output root and the cache root come from the machine config (config/, workflows/README.md § Machine config).
// The look's code is the Make with Makey pre-event workflow's (PRE), reused unchanged.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { outDir, cacheDir, chromePath } from "../../../config/mfk.mjs";

const SRC = path.dirname(fileURLToPath(import.meta.url));
const env = process.env;
export const PKG = path.resolve(SRC, ".."); // workflows/awareness-carousels
export const REPO = path.resolve(PKG, "../..");
export const BRAND = path.join(REPO, "brand"); // tokens, fonts and the official logos
export const GUIDELINES = path.join(REPO, "guidelines");
export const CONTENT = path.join(PKG, "content");
export const PRE = path.join(REPO, "workflows/make-with-makey-pre-event"); // the pre-event look: compose, kit, browser, art
export const STUDIO = path.join(REPO, "workflows/motion-posters/vendor/poster-studio"); // Studio Sans (submodule)
export const STAGE = path.join(REPO, "workflows/motion-posters/build"); // the 3D stage, stage.js (npm run build:stage)
export const OUT = path.resolve(REPO, env.MFK_OUT || outDir("awareness-carousels-pre-event"));
export const WORK = path.join(OUT, "build"); // QA reports, look.json
export const CACHE = env.MFK_CACHE ? path.resolve(REPO, env.MFK_CACHE) : env.MFK_OUT ? path.join(WORK, "_cache") : cacheDir("awareness-carousels", "_cache");
export const CHROME = chromePath();
export const posix = (p) => p.split(path.sep).join("/");
export const relFrom = (from, to) => posix(path.relative(from, to));
export const rel = (f) => path.relative(REPO, f);
