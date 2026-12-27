// Photo cutouts for "cutouts" moments. A photo is listed once in content/photos.json (its source page, author,
// licence and the sha256 of the original). The build downloads it into a git-ignored cache, checks the hash, lifts
// the subject out with macOS Vision (tools/lift.swift) and bakes the sticker edge (tools/sticker.swift: white edge,
// ink hairline). The cache is keyed by hash and settings, so a photo is processed once.
// plateFor (workflows/difference-reels): the whole photo, cover-cropped to a square, on a paper mat with an ink
// hairline; no cutout. fetchPhoto is the download + hash check both share.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { bundled } from "../../../config/mfk.mjs";

const TOOLS = path.join(path.dirname(fileURLToPath(import.meta.url)), "tools");
const sha256 = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");

/** Compiles a Swift tool into the cache when it is missing or older than its source. */
function tool(name, cache) {
  const src = path.join(TOOLS, `${name}.swift`), bin = path.join(cache, "tools", name);
  if (!fs.existsSync(bin) || fs.statSync(bin).mtimeMs < fs.statSync(src).mtimeMs) {
    fs.mkdirSync(path.dirname(bin), { recursive: true });
    execFileSync("swiftc", ["-O", src, "-o", bin], { stdio: ["ignore", "ignore", "inherit"] });
  }
  return bin;
}

/** The original of photo `id`, checked by sha256: from assets/photos, else downloaded once into <cache>/photos. */
export async function fetchPhoto(id, photo, cache) {
  if (!photo) throw new Error(`photo "${id}" is not in content/photos.json`);
  const dir = path.join(cache, "photos"); fs.mkdirSync(dir, { recursive: true });
  const own = bundled("photos", `${id}.jpg`);
  if (own && sha256(own) === photo.sha256) return own;
  const orig = path.join(dir, `${photo.sha256}${path.extname(new URL(photo.url).pathname) || ".jpg"}`);
  if (!fs.existsSync(orig)) {
    const res = await fetch(photo.url, { headers: { "User-Agent": "mfk-live-action-v2/1.0 (campaign build)" } });
    if (!res.ok) throw new Error(`photo "${id}": HTTP ${res.status} for ${photo.url}`);
    fs.writeFileSync(orig, Buffer.from(await res.arrayBuffer()));
  }
  const got = sha256(orig);
  if (got !== photo.sha256) { fs.rmSync(orig); throw new Error(`photo "${id}": sha256 ${got} does not match content/photos.json`); }
  return orig;
}

/** Returns the path of a square plate PNG for photo `id`: the photo cover-cropped to size − 2·(mat + ink), on a paper
 *  mat inside an ink hairline. photo.plate { focus: [x, y] 0–1 (the crop's centre, default [0.5, 0.5]) } */
export async function plateFor(id, photo, cache, { size = 460, mat = 8, ink = 3, paper = "F6F6F3", line = "222222" } = {}) {
  const orig = await fetchPhoto(id, photo, cache);
  const p = { size, mat, ink, paper, line, focus: [0.5, 0.5], ...photo.plate };
  const key = crypto.createHash("sha1").update(JSON.stringify([photo.sha256, p])).digest("hex").slice(0, 12);
  const out = path.join(cache, "photos", `${id}-plate-${key}.png`);
  if (fs.existsSync(out)) return out;
  const inner = size - 2 * (mat + ink), [fx, fy] = p.focus;
  const crop = `scale=${inner}:${inner}:force_original_aspect_ratio=increase:flags=lanczos,crop=${inner}:${inner}:(iw-${inner})*${fx}:(ih-${inner})*${fy}`;
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", orig, "-vf",
    `${crop},pad=${inner + 2 * mat}:${inner + 2 * mat}:${mat}:${mat}:color=0x${paper},pad=${size}:${size}:${ink}:${ink}:color=0x${line},format=rgb24`, out]);
  return out;
}

/** Returns the path of the sticker PNG for photo `id` (an entry of content/photos.json). */
export async function stickerFor(id, photo, cache) {
  const orig = await fetchPhoto(id, photo, cache);
  const dir = path.join(cache, "photos");
  const p = { liftWidth: 1600, trimRight: 0, width: 1000, edge: 12, ink: 3, ...photo.cutout };
  const key = crypto.createHash("sha1").update(JSON.stringify([photo.sha256, p])).digest("hex").slice(0, 12);
  const out = path.join(dir, `${id}-${key}.png`);
  if (fs.existsSync(out)) return out;
  const scaled = path.join(dir, `${id}-${key}-in.jpg`), lifted = path.join(dir, `${id}-${key}-lift.png`), trimmed = path.join(dir, `${id}-${key}-trim.png`);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", orig, "-vf", `scale='min(${p.liftWidth},iw)':-2`, "-q:v", "2", scaled]);
  execFileSync(tool("lift", cache), [scaled, lifted], { stdio: ["ignore", "ignore", "inherit"] });
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", lifted, "-vf", `crop=iw-${p.trimRight}:ih:0:0`, "-pix_fmt", "rgba", trimmed]);
  execFileSync(tool("sticker", cache), [trimmed, out, String(p.width), String(p.edge), String(p.ink)], { stdio: ["ignore", "ignore", "inherit"] });
  for (const f of [scaled, lifted, trimmed]) fs.rmSync(f, { force: true });
  return out;
}
