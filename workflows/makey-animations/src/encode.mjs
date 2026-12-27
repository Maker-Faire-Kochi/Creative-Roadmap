// ffmpeg encodes shared by animate.mjs and cta.mjs.
import { execFileSync } from "node:child_process";
import path from "node:path";
export const ff = (args) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit" });
/** transparent PNG frames → WebM (VP9 alpha), HEVC .mov with alpha (macOS VideoToolbox only), ProRes 4444, GIF, APNG */
export function encodeAlpha(frames, fps, dir, name) {
  const inp = ["-framerate", String(fps), "-i", path.join(frames, "f%04d.png")], made = [];
  ff([...inp, "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", "24", "-auto-alt-ref", "0", path.join(dir, `${name}.webm`)]); made.push(`${name}.webm`);
  if (process.platform === "darwin") { ff([...inp, "-c:v", "hevc_videotoolbox", "-alpha_quality", "0.9", "-q:v", "70", "-tag:v", "hvc1", "-pix_fmt", "bgra", path.join(dir, `${name}-hevc.mov`)]); made.push(`${name}-hevc.mov`); }
  ff([...inp, "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le", "-vendor", "apl0", path.join(dir, `${name}.mov`)]); made.push(`${name}.mov`);
  ff([...inp, "-vf", "scale=540:-1:flags=lanczos,split[a][b];[a]palettegen=reserve_transparent=1:stats_mode=full[p];[b][p]paletteuse=alpha_threshold=128", "-loop", "0", path.join(dir, `${name}.gif`)]); made.push(`${name}.gif`);
  ff([...inp, "-plays", "0", path.join(dir, `${name}.apng`)]); made.push(`${name}.apng`);
  return made;
}
