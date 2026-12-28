// Paths for the CTA workflow. MFK_OUT picks one run's folder; default <outputRoot>/cta/<track>/<card>. Everything that
// depends on the computer comes from the machine config (config/mfk.mjs; workflows/README.md § Machine config).
// No packages of its own: playwright-core, qrcode and jsqr come from make-with-makey.
import path from "node:path"; import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
import { outDir, need } from "../../../config/mfk.mjs";
export const SRC = import.meta.dirname, ROOT = path.resolve(SRC, ".."), REPO = path.resolve(ROOT, "../.."), WF = path.join(REPO, "workflows"), CONTENT = path.join(ROOT, "content");
export const req = createRequire(path.join(WF, "make-with-makey/package.json"));
export const out = (track, card) => path.resolve(REPO, process.env.MFK_OUT || outDir("cta", track, card));
export const sfxDir = () => need("sfxDir", "the SFX library");
export const rel = (f) => { const r = path.relative(REPO, f); return r.startsWith("..") ? f : r; };
export const said = (f, x = "") => console.log(`→ ${rel(f)}${x}`);
export const ff = (a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a], { stdio: ["ignore", "inherit", "inherit"] });
// BT.709, labelled: without it players show the campaign red as orange-red (workflows/README.md § Colour in video)
export const BT709 = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"];
/** the QR in a picture or in a video's last frame */
export const decode = (file, { video = false, W = 1080, H = 1920 } = {}) => {
  const r = execFileSync("ffmpeg", ["-v", "error", ...(video ? ["-sseof", "-0.2"] : []), "-i", file, "-vf", `scale=${W}:${H}`, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 64 << 20 });
  return req("jsqr")(new Uint8ClampedArray(r.buffer, r.byteOffset, r.length), W, H)?.data || null;
};
/** lays sound effects [[file, seconds, volume], …] under a silent video, padded to its length; the picture is copied */
export const addSound = (video, cues, seconds, file) => {
  const dir = sfxDir();
  ff(["-i", video, ...cues.flatMap(([f]) => ["-i", path.join(dir, f)]), "-filter_complex", `${cues.map(([, t, v], i) => `[${i + 1}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${Math.round(t * 1000)}:all=1,volume=${v}[a${i}]`).join(";")};${cues.map((_, i) => `[a${i}]`).join("")}amix=inputs=${cues.length}:normalize=0,alimiter=limit=0.9,apad=pad_dur=${seconds},atrim=0:${seconds}[o]`, "-map", "0:v", "-map", "[o]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", String(seconds), "-movflags", "+faststart", file]);
};
