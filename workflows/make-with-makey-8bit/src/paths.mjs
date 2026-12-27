// Paths for the 8-bit dimension. Everything that depends on the computer comes from the machine config (config/mfk.mjs;
// workflows/README.md § Machine config). The pixel kit is an outside input: the folder named in the spec's `kit`
// (Makey-8bit-Universe), looked up in the config's inputDirs. No packages here: like makey-animations, this workflow
// uses make-with-makey-fusion's node_modules (playwright-core, qrcode, jsqr) and its browser helper.
import path from "node:path"; import { createRequire } from "node:module";
import { outDir, get, resolveInput } from "../../../config/mfk.mjs";
export const SRC = import.meta.dirname, ROOT = path.resolve(SRC, ".."), REPO = path.resolve(ROOT, "../.."), CONTENT = path.join(ROOT, "content");
export const FUSION = path.join(REPO, "workflows/make-with-makey-fusion"), ANIM = path.join(REPO, "workflows/makey-animations/src");
export const out = (slug) => path.resolve(REPO, process.env.MFK_OUT || outDir("make-with-makey-8bit", slug));
export const req = createRequire(path.join(FUSION, "package.json"));
export const sfxDir = () => get("sfxDir");
export const kitDir = (name) => resolveInput(name, "the 8-bit Makey kit");
export const rel = (f) => path.relative(REPO, f);
