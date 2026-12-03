// Every machine-dependent value of this workflow lives here, and only here. Each one comes from the environment and
// falls back to the repo's own layout, so nothing in the workflow names a home folder or a user.
//   MFK_OUT            where renders, QA and the review page go (default output/make-with-makey-pre-event, git-ignored)
//   MFK_CACHE          the 3D stills cache (default <MFK_OUT>/_cache)
//   CHROME_PATH        Google Chrome (default: the macOS application path)
//   MFK_POSTER_STUDIO  the Poster Studio checkout (default: the motion posters' submodule)
//   MFK_STAGE          the motion posters' built 3D stage folder, holding stage.js (default workflows/motion-posters/build)
// A relative MFK_OUT or MFK_CACHE resolves against the repo root.
import path from "node:path";
import { fileURLToPath } from "node:url";

const env = process.env;
export const SRC = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(SRC, "..");
export const REPO = path.resolve(ROOT, "../..");
export const OUT = path.resolve(REPO, env.MFK_OUT || "output/make-with-makey-pre-event");
export const CACHE = env.MFK_CACHE ? path.resolve(REPO, env.MFK_CACHE) : path.join(OUT, "_cache");
export const CHROME = env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
export const STUDIO = env.MFK_POSTER_STUDIO ? path.resolve(REPO, env.MFK_POSTER_STUDIO) : path.join(REPO, "workflows/motion-posters/vendor/poster-studio");
export const STAGE = env.MFK_STAGE ? path.resolve(REPO, env.MFK_STAGE) : path.join(REPO, "workflows/motion-posters/build");
// Code and assets reused unchanged from the rest of the repo.
export const STILLS = path.join(REPO, "workflows/awareness-carousels/src"); // studio-stills.mjs: one transparent 3D still
export const DS = path.join(REPO, "design-system");
export const BRAND = path.join(REPO, "brand");
export const GUIDELINES = path.join(REPO, "guidelines");
export const rel = (f) => path.relative(REPO, f);
