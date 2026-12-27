// Paths for the Road to Maker Faire Kochi stops. Everything that depends on the computer comes from the machine config
// (config/mfk.mjs; workflows/README.md § Machine config):
//   MFK_OUT    this run's output folder. Default: <outputRoot>/road-to-maker-faire/<slug>.
//   MFK_CACHE  the music cache. Default: <MFK_OUT>/_cache when MFK_OUT is set, else <cacheRoot>/road-to-maker-faire/_cache.
// No packages of its own: the browser helper and Makey come from make-with-makey-fusion, the move helpers from
// makey-animations, and the shared stage from event-announcements.
import path from "node:path";
import { outDir, cacheDir, need } from "../../../config/mfk.mjs";

const env = process.env;
export const SRC = import.meta.dirname;
export const ROOT = path.resolve(SRC, "..");
export const REPO = path.resolve(ROOT, "../..");
export const CONTENT = path.join(ROOT, "content");
export const EXTRA = { "/anim/": path.join(REPO, "workflows/makey-animations/src"), "/ea/": path.join(REPO, "workflows/event-announcements/src"), "/r/": SRC };
export const out = (slug) => path.resolve(REPO, env.MFK_OUT || outDir("road-to-maker-faire", slug));
export const cache = (OUT) => (env.MFK_CACHE ? path.resolve(REPO, env.MFK_CACHE) : env.MFK_OUT ? path.join(OUT, "_cache") : cacheDir("road-to-maker-faire", "_cache"));
export const sfxDir = () => need("sfxDir", "the SFX library");
export const rel = (f) => path.relative(REPO, f);
