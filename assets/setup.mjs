#!/usr/bin/env node
// Gets everything the workflows need onto a fresh clone, with one command:
//   node assets/setup.mjs            do what is missing, then report
//   node assets/setup.mjs --check    report only, change nothing (exit 1 if something is missing)
// It fetches the git submodules, installs each folder's packages, downloads the sound effects (assets/sfx.json) and
// builds the 3D stage and the Poster Studio. What each file is and its licence: assets/README.md.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { spawnSync } from "node:child_process";
const REPO = path.resolve(import.meta.dirname, ".."), CHECK = process.argv.includes("--check");
if (process.argv.slice(2).some((a) => a !== "--check")) { console.error("usage: node assets/setup.mjs [--check]"); process.exit(2); }
const at = (...p) => path.join(REPO, ...p), has = (...p) => fs.existsSync(at(...p)), missing = [];
const run = (cmd, args) => { console.log(`  $ ${cmd} ${args.join(" ")}`); return spawnSync(cmd, args, { cwd: REPO, stdio: "inherit", shell: process.platform === "win32" }).status === 0; };
/** One thing the workflows need: is it there; if not (and this isn't --check), get it. */
async function step(name, ok, get, hint) {
  if (!ok() && get && !CHECK) { console.log(`${name}: getting it`); try { await get(); } catch (e) { console.error(`  ${e.message}`); } }
  const good = ok(); console.log(`${good ? "ok      " : "MISSING "} ${name}${good || !hint ? "" : `: ${hint}`}`); if (!good) missing.push(name);
}

const STUDIO = "workflows/motion-posters/vendor/poster-studio", SITE = "workflows/motion-posters/vendor/website";
await step("submodules (Poster Studio, website actors)", () => has(STUDIO, "src/treatment.js") && has(SITE, "app/three/core/kit.ts"),
  () => run("git", ["submodule", "update", "--init"]), "clone the repo with git; GitHub's Download ZIP leaves them out");

const packages = ["design-system", ...fs.readdirSync(at("workflows")).map((w) => `workflows/${w}`), STUDIO].filter((d) => has(d, "package.json"));
for (const d of packages) await step(`packages: ${d}`, () => has(d, "node_modules"), () => run("npm", ["--prefix", d, "install", "--no-audit", "--no-fund"]));

const sfx = JSON.parse(fs.readFileSync(at("assets/sfx.json"), "utf8")), sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const good = (f) => has("assets/sfx", f) && sha(fs.readFileSync(at("assets/sfx", f))) === sfx.files[f];
await step(`sound effects (${Object.keys(sfx.files).length})`, () => Object.keys(sfx.files).every(good), async () => {
  fs.mkdirSync(at("assets/sfx"), { recursive: true });
  await Promise.all(Object.keys(sfx.files).filter((f) => !good(f)).map(async (f) => {
    const r = await fetch(sfx.source + f); if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`);
    const b = Buffer.from(await r.arrayBuffer()); if (sha(b) !== sfx.files[f]) throw new Error(`${f}: sha256 is ${sha(b)}, expected ${sfx.files[f]}`);
    fs.writeFileSync(at("assets/sfx", f), b);
  }));
});

/** The newest change under some source folders: an old stage would still draw what the sources no longer say. */
const newest = (d) => (fs.statSync(d).isDirectory() ? Math.max(0, ...fs.readdirSync(d).map((f) => newest(path.join(d, f)))) : fs.statSync(d).mtimeMs);
const STAGE = at("workflows/motion-posters/build/stage.js"), STAGE_SRC = ["workflows/motion-posters/src/stage", "design-system/3d/src", "workflows/make-with-makey-fusion/src/makey/makeyMake.js"];
await step("the 3D stage", () => fs.existsSync(STAGE) && fs.statSync(STAGE).mtimeMs > Math.max(...STAGE_SRC.map((d) => newest(at(d)))), () => run("npm", ["--prefix", "workflows/motion-posters", "run", "build:stage"]));
await step("the Poster Studio", () => has(STUDIO, "dist/index.html"), () => run("npm", ["--prefix", STUDIO, "run", "build"]));
await step("the 3D models", () => spawnSync("node", [at("design-system/3d/fetch.mjs"), "--check"], { cwd: REPO }).status === 0, null, "node design-system/3d/fetch.mjs");

for (const [t, arg, why] of [["ffmpeg", "-version", "every film"], ["magick", "-version", "contact sheets (ImageMagick)"], ["python3", "--version", "voices and transcription"]])
  await step(`${t} (${why})`, () => !spawnSync(t, [arg]).error, null, "install it with your package manager");
await step("Google Chrome (draws every picture)", () => spawnSync("node", ["--input-type=module", "-e", `import { chromePath } from ${JSON.stringify(new URL("../config/mfk.mjs", import.meta.url).href)}; chromePath()`]).status === 0, null, `install it, or set "chrome" in config/local.json`);

console.log(missing.length ? `\n${missing.length} missing: ${missing.join("; ")}` : "\nEverything is here.");
console.log("Not included: your own footage (put it in input/) and the 3 GB Whisper model, which only the transcription tools need (workflows/README.md § Machine config).");
process.exit(missing.length ? 1 : 0);
