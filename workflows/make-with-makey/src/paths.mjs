import path from "node:path";
import { fileURLToPath } from "node:url";
import { outDir, chromePath } from "../../../config/mfk.mjs";

export const SRC = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(SRC, "..");
export const REPO = path.resolve(ROOT, "../..");
export const OUT = path.resolve(REPO, process.env.MFK_OUT || outDir("make-with-makey"));
export const CHROME = chromePath(); // the machine config (workflows/README.md § Machine config)
export const STUDIO = path.join(REPO, "workflows/motion-posters/vendor/poster-studio");
export const STAGE = path.join(REPO, "workflows/motion-posters/build");
export const DS = path.join(REPO, "design-system");
export const STILLS = path.join(REPO, "workflows/awareness-carousels/src");
export const rel = (f) => path.relative(REPO, f);
