// Step 1 of an episode: survey the clips. For each clip: duration, size, frame rate, rotation and when it was shot,
// plus a contact strip (one frame a second, at most 12) so you can see what is in it before reading any transcript.
// usage: node src/tools/ingest.mjs <slug> <clip> [<clip> …]
// Out: output/how-things-work/<slug>/_ingest/clips.json, strips/<clip>.jpg, sheet-<n>.jpg (6 strips a sheet)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { REPO, outDir, resolveInput } from "../../../../config/mfk.mjs";

const [slug, ...names] = process.argv.slice(2);
if (!slug || !names.length) { console.error("usage: node src/tools/ingest.mjs <slug> <clip> [<clip> …]"); process.exit(2); }
// A clip is a path (from the shell's working directory) or a name relative to the machine config's inputDirs.
const clipFile = (c) => (fs.existsSync(c) ? path.resolve(c) : resolveInput(c, "clip"));
const clips = names.map(clipFile);
const OUT = outDir("how-things-work", slug, "_ingest");
fs.mkdirSync(path.join(OUT, "strips"), { recursive: true });
const probe = (f, args) => execFileSync("ffprobe", ["-v", "error", ...args, "-of", "json", f], { encoding: "utf8" });
const rows = [];
for (const clip of clips) {
  const id = path.basename(clip, path.extname(clip));
  const j = JSON.parse(probe(clip, ["-show_entries", "format=duration:format_tags=creation_time:stream=codec_type,width,height,r_frame_rate:stream_side_data=rotation"]));
  const v = j.streams.find((s) => s.codec_type === "video"), dur = Number(j.format.duration);
  const rot = v.side_data_list?.find((d) => d.rotation != null)?.rotation ?? 0;
  const portrait = Math.abs(rot) === 90 ? v.width > v.height : v.height > v.width;
  const k = Math.max(2, Math.min(12, Math.round(dur)));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", clip, "-vf", `fps=${k}/${dur},scale=-1:280,tile=${k}x1`, "-frames:v", "1", path.join(OUT, "strips", `${id}.jpg`)]);
  rows.push({ id, clip, duration: +dur.toFixed(2), fps: v.r_frame_rate, size: `${v.width}×${v.height}`, rotation: rot, portrait, audio: j.streams.some((s) => s.codec_type === "audio"), shot: j.format.tags?.creation_time ?? null });
  console.log(`${id}  ${dur.toFixed(1)} s  ${v.r_frame_rate}${v.r_frame_rate !== "30/1" ? " (not 30 fps: the build retimes it frame for frame)" : ""}  ${portrait ? "portrait" : "landscape"}`);
}
fs.writeFileSync(path.join(OUT, "clips.json"), JSON.stringify(rows, null, 2));
// sheets: 6 strips stacked, padded to one width
for (let s = 0; s * 6 < rows.length; s++) {
  const part = rows.slice(s * 6, s * 6 + 6), args = part.flatMap((r) => ["-i", path.join(OUT, "strips", `${r.id}.jpg`)]);
  const fc = part.map((_, i) => `[${i}]scale=-1:280,pad=2000:284:0:2:0x333333[p${i}];`).join("") + part.map((_, i) => `[p${i}]`).join("") + (part.length > 1 ? `vstack=${part.length}` : "null");
  execFileSync("ffmpeg", ["-v", "error", "-y", ...args, "-filter_complex", fc, path.join(OUT, `sheet-${s + 1}.jpg`)]);
}
console.log(`→ ${path.relative(REPO, OUT)} (clips.json, strips/, sheet-*.jpg)`);
