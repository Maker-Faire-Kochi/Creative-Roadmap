// Paths for the event announcements. Everything that depends on the computer comes from the machine config
// (config/mfk.mjs; workflows/README.md § Machine config):
//   MFK_OUT    this run's output folder. Default: <outputRoot>/event-announcements/<slug>.
//   MFK_CACHE  the music cache. Default: <MFK_OUT>/_cache when MFK_OUT is set, else <cacheRoot>/event-announcements/_cache.
// No packages of its own: playwright-core, qrcode and jsqr come from make-with-makey-fusion.
import path from "node:path"; import { createRequire } from "node:module";
import { outDir, cacheDir, need } from "../../../config/mfk.mjs";
const env = process.env;
export const SRC = import.meta.dirname, ROOT = path.resolve(SRC, ".."), REPO = path.resolve(ROOT, "../.."), CONTENT = path.join(ROOT, "content");
export const ANIM = path.join(REPO, "workflows/makey-animations/src");
export const req = createRequire(path.join(REPO, "workflows/make-with-makey-fusion/package.json"));
export const out = (slug) => path.resolve(REPO, env.MFK_OUT || outDir("event-announcements", slug));
export const cache = (OUT) => (env.MFK_CACHE ? path.resolve(REPO, env.MFK_CACHE) : env.MFK_OUT ? path.join(OUT, "_cache") : cacheDir("event-announcements", "_cache"));
export const sfxDir = () => need("sfxDir", "the SFX library");
export const rel = (f) => path.relative(REPO, f);
