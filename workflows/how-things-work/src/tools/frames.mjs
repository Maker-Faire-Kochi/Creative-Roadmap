// Checks a rendered episode for held (repeated) frames: a frame that equals the one before it reads as a stutter.
// The end card's last still frames are expected; anything else is a fault to fix before release (it was: a cut half a
// frame off the source's grid, a clip placed half a frame off the timeline's grid, a 29.97 fps source resampled, an
// incoming clip not drawn on its first frame; the build now prevents all four).
// usage: node src/tools/frames.mjs <video.mp4> [--still <seconds at the end that may hold, default 1.2>]
// Exit 1 if a held frame falls outside the final still.
import { execFileSync, spawnSync } from "node:child_process";

const args = process.argv.slice(2), file = args.find((a) => !a.startsWith("--"));
const si = args.indexOf("--still"), still = si >= 0 ? Number(args[si + 1]) : 1.2;
if (!file) { console.error("usage: node src/tools/frames.mjs <video.mp4> [--still 1.2]"); process.exit(2); }
const dur = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }));
// ffmpeg prints the per-frame stats on stderr
const err = spawnSync("ffmpeg", ["-i", file, "-an", "-vf", "scale=270:-1,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 1 << 28 }).stderr ?? "";
const held = [];
let t = null;
for (const line of err.split("\n")) {
  const pt = line.match(/pts_time:([0-9.]+)/); if (pt) t = Number(pt[1]);
  const y = line.match(/YAVG=([0-9.]+)/); if (y && t != null && Number(y[1]) < 0.05) held.push(t);
}
const faults = held.filter((x) => x < dur - still);
console.log(`${file}: ${dur.toFixed(2)} s, ${held.length} held frame(s)${held.length ? `: ${held.map((x) => x.toFixed(2)).join(" ")}` : ""}`);
if (faults.length) { console.log(`FAULT: held frames before the final still: ${faults.map((x) => x.toFixed(2)).join(" ")}`); process.exit(1); }
console.log("ok: no stutter");
