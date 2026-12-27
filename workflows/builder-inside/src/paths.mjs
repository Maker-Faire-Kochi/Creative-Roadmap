// Paths for the BuilderInside reels. Everything that depends on the computer comes from the machine config
// (config/mfk.mjs; workflows/README.md § Machine config). MFK_OUT picks one run's folder; default <outputRoot>/builder-inside/<slug>.
// Specs of real people (names, handles, what they said) are private, and this repository is public. So a spec is looked for
// in content/ (the sample only), then as builder-inside/<slug>.json in the config's inputDirs, beside the footage.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
import { REPO, outDir, cacheDir, findInput, get, fail } from "../../../config/mfk.mjs";
export { REPO };
export const SRC = import.meta.dirname, CONTENT = path.resolve(SRC, "../content"), KIT = path.join(REPO, "assets/BuilderInside"), FPS = 30, W = 1080, H = 1920;
export const rel = (f) => { const r = path.relative(REPO, f); return r.startsWith("..") ? f : r; };
export const out = (slug) => path.resolve(REPO, process.env.MFK_OUT || outDir("builder-inside", slug));
export const cache = (...p) => cacheDir("builder-inside", "_cache", ...p);
export const ff = (args, o = {}) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: ["ignore", "inherit", "inherit"], ...o });
export const probe = (f) => JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:format_tags=creation_time:stream=codec_type,width,height,r_frame_rate,color_transfer:stream_side_data=rotation", "-of", "json", f], { encoding: "utf8" }));
/** A clip or photo: a path from the shell's folder, else a name relative to inputDirs. */
export const input = (name, what) => { const r = fs.existsSync(name) ? { path: path.resolve(name) } : findInput(name); if (r.error) fail(`${what} missing: ${r.error}`); return r.path; };
export function findSpec(slug) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug || "")) fail(`a slug is lower-case letters, numbers and hyphens, got "${slug}"`);
  const places = [path.join(CONTENT, `${slug}.json`), ...(get("inputDirs") || []).map((d) => path.join(d, "builder-inside", `${slug}.json`))], file = places.find((f) => fs.existsSync(f));
  return { file, places };
}
export function readSpec(slug) {
  const { file, places } = findSpec(slug); if (!file) fail(`no spec for "${slug}". Looked at:\n  ${places.map(rel).join("\n  ")}`);
  let spec; try { spec = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { fail(`${rel(file)}: ${e.message}`); }
  return { file, spec, bad: (m) => fail(`${rel(file)}: ${m}`) };
}
