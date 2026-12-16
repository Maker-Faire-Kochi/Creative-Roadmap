import path from "node:path";
import { outDir, chromePath } from "../../../config/mfk.mjs";

export const SRC = import.meta.dirname;
export const ROOT = path.resolve(SRC, "..");
export const REPO = path.resolve(ROOT, "../..");
export const out = (slug) => path.resolve(REPO, process.env.MFK_OUT || outDir("make-with-makey-fusion", slug));
export const CHROME = chromePath(); // the machine config (workflows/README.md § Machine config)
export const STUDIO = path.join(REPO, "workflows/motion-posters/vendor/poster-studio");
export const THREE_DIR = path.join(REPO, "design-system/node_modules/three");
export const rel = (f) => path.relative(REPO, f);
