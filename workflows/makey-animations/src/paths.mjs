import fs from "node:fs"; import path from "node:path";
import { createRequire } from "node:module";
import { outDir, get } from "../../../config/mfk.mjs";

export const SRC = import.meta.dirname;
export const ROOT = path.resolve(SRC, "..");
export const REPO = path.resolve(ROOT, "../..");
export const FUSION = path.join(REPO, "workflows/make-with-makey-fusion"); // the model, the look and the browser helper live there
export const out = (...parts) => path.resolve(REPO, process.env.MFK_OUT || outDir("makey-animations", ...parts));
export const req = createRequire(path.join(FUSION, "package.json"));     // playwright-core, qrcode, jsqr: installed in the fusion workflow
export const sfxDir = () => { const d = get("sfxDir"); return d && fs.existsSync(d) ? d : null; };                               // the machine config (workflows/README.md § Machine config)
export const rel = (f) => path.relative(REPO, f);
export const MOVES = path.join(SRC, "moves");
